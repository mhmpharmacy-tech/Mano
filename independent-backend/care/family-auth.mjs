import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { digest, tokenPattern } from '../policy.mjs';
import { transaction, CareError } from './database.mjs';
import { emailAddress, familyKey, emailLookup, decryptEmail, passwordHash, passwordMatches, passwordValue } from './family-crypto.mjs';
import { createFamilyMailer } from './family-mail.mjs';
const denied=()=>new CareError(401,'AUTH_FAILED');
const lock=(client,id)=>client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);

// An incomplete optional mail setup disables this login method, while the existing
// Care service and Passkey sign-in continue serving normally.
export async function prepareFamilyAuth(pool,env=process.env) {
  try{return await createFamilyAuth(pool,env);}
  catch{console.error('CARE_FAMILY_AUTH_UNAVAILABLE');return null;}
}

// Limits are committed before verification; failures cannot roll them back.
async function attempt(pool,id) {
  const result=await pool.query(`UPDATE mano_care.family_auth_limits SET
    attempts=CASE WHEN window_at<=now()-interval '15 minutes' THEN 1 ELSE attempts+1 END,
    window_at=CASE WHEN window_at<=now()-interval '15 minutes' THEN now() ELSE window_at END
    WHERE account_id=$1 AND (attempts<10 OR window_at<=now()-interval '15 minutes') RETURNING account_id`,[id]);
  if(!result.rowCount)throw new CareError(429,'RATE_LIMIT');
}

export async function createFamilyAuth(pool,env=process.env,mail) {
  if(env.MANO_CARE_FAMILY_PASSWORD_ENABLED!=='true')return null;
  const key=familyKey(env),send=mail??createFamilyMailer(env);
  // Verify migration and restricted runtime grants before exposing the feature.
  const {rows:[grants]}=await pool.query(`SELECT
    has_table_privilege(current_user,'mano_care.family_email_bindings','SELECT') AND
    NOT has_any_column_privilege(current_user,'mano_care.family_email_bindings','INSERT') AND
    NOT has_any_column_privilege(current_user,'mano_care.family_email_bindings','UPDATE') AND
    NOT has_table_privilege(current_user,'mano_care.family_email_bindings','DELETE,TRUNCATE') AND
    NOT has_any_column_privilege(current_user,'mano_care.family_passwords','UPDATE') AND
    NOT has_table_privilege(current_user,'mano_care.family_passwords','DELETE,TRUNCATE') AS ok`);
  if(!grants?.ok)throw Error('Family authentication grants unsuitable');
  const emailOnly=env.MANO_CARE_FAMILY_EMAIL_ONLY_REVIEW_ENABLED==='true';
  if(emailOnly){
    const {rows:[r]}=await pool.query(`SELECT
      has_column_privilege(current_user,'mano_care.family_email_bindings','email_only_review','SELECT')
      AND NOT has_column_privilege(current_user,'mano_care.family_email_bindings','email_only_review','UPDATE')
      AND EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='mano_care.family_login_challenges'::regclass
        AND contype='f' AND confrelid='mano_care.family_email_bindings'::regclass AND convalidated) AS ok`);
    if(!r?.ok)throw Error('Email-only review migration required');
  }
  return {
    emailOnly,
    async enroll(invitation,password) {
      passwordValue(password);
      if(typeof invitation!=='string'||!/^[a-f0-9]{32}$/.test(invitation))throw denied();
      const {rows:[binding]}=await pool.query(`SELECT a.id FROM mano_care.eligible_accounts a
        JOIN mano_care.invitations i ON i.account_id=a.id
        JOIN mano_care.family_email_bindings e ON e.account_id=a.id
        WHERE a.role='family' AND i.digest=$1 AND i.expires_at>now()`,[digest(invitation)]);
      if(!binding)throw denied();
      await attempt(pool,binding.id);
      const record=await passwordHash(password);
      await transaction(pool,async client=>{
        await lock(client,binding.id);
        const used=await client.query(`DELETE FROM mano_care.invitations i USING mano_care.eligible_accounts a
          WHERE i.account_id=a.id AND a.id=$1 AND a.role='family' AND i.digest=$2 AND i.expires_at>now()
          AND NOT EXISTS(SELECT 1 FROM mano_care.credentials WHERE account_id=a.id)
          AND NOT EXISTS(SELECT 1 FROM mano_care.family_passwords WHERE account_id=a.id) RETURNING a.id`,[binding.id,digest(invitation)]);
        if(!used.rowCount)throw denied();
        await client.query('INSERT INTO mano_care.family_passwords(account_id,salt,hash) VALUES($1,$2,$3)',[binding.id,record.salt,record.hash]);
        await client.query('DELETE FROM mano_care.challenges WHERE account_id=$1',[binding.id]);
      });
      return {ok:true}; // Enrollment never grants a session.
    },
    async begin(email,password) {
      email=emailAddress(email);
      const withoutPassword=password===undefined;
      if(withoutPassword && !emailOnly)throw denied();
      if(!withoutPassword)passwordValue(password);
      const {rows:[binding]}=withoutPassword
        ? await pool.query(`SELECT a.id,e.email_cipher FROM mano_care.eligible_accounts a
          JOIN mano_care.family_email_bindings e ON e.account_id=a.id
          WHERE a.role='family' AND a.label ~ '^demo-[a-z0-9-]{1,40}(`SELECT a.id,p.salt,p.hash,e.email_cipher FROM mano_care.eligible_accounts a
        JOIN mano_care.family_email_bindings e ON e.account_id=a.id
        JOIN mano_care.family_passwords p ON p.account_id=a.id WHERE a.role='family' AND e.email_lookup=$1`,[emailLookup(email,key)]);
      if(binding)await attempt(pool,binding.id);
      if(withoutPassword ? !binding : !await passwordMatches(password,binding))throw denied();
      // Bind mail to the operator-approved identity, never to a request-supplied destination.
      const recipient=decryptEmail(binding.email_cipher,binding.id,key);
      if(recipient!==email)throw denied();
      const flow=randomBytes(32).toString('base64url'),code=String(randomInt(100000000)).padStart(8,'0');
      await transaction(pool,async client=>{
        await lock(client,binding.id);
        const valid=withoutPassword
          ? await client.query(`SELECT a.id FROM mano_care.eligible_accounts a JOIN mano_care.family_email_bindings e ON e.account_id=a.id
            WHERE a.id=$1 AND a.role='family' AND a.label ~ '^demo-[a-z0-9-]{1,40}
          WHERE a.id=$1 AND a.role='family' AND p.hash=$2`,[binding.id,binding.hash]);
        if(!valid.rowCount)throw denied();
        const sent=await client.query(`UPDATE mano_care.family_auth_limits SET last_sent=now() WHERE account_id=$1
          AND (last_sent IS NULL OR last_sent<=now()-interval '60 seconds') RETURNING account_id`,[binding.id]);
        if(!sent.rowCount)throw new CareError(429,'RATE_LIMIT');
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE account_id=$1',[binding.id]);
        await client.query('INSERT INTO mano_care.family_login_challenges(digest,account_id,code_digest) VALUES($1,$2,$3)',[digest(flow),binding.id,digest(flow+':'+code)]);
      });
      try {await send(recipient,code);}
      catch {
        await pool.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        throw new CareError(503,'EMAIL_UNAVAILABLE');
      }
      return {flow,expiresIn:600};
    },
    async finish(flow,code,previousSession) {
      if(!tokenPattern.test(flow)||typeof code!=='string'||!/^[0-9]{8}$/.test(code))throw denied();
      const token=await transaction(pool,async client=>{
        const {rows:[first]}=await client.query('SELECT account_id FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(!first)return null;
        await lock(client,first.account_id);
        const {rows:[challenge]}=await client.query(`SELECT c.* FROM mano_care.family_login_challenges c
          JOIN mano_care.eligible_accounts a ON a.id=c.account_id WHERE c.digest=$1 AND a.role='family' FOR UPDATE OF c`,[digest(flow)]);
        if(!challenge)return null;
        // Recheck authentication mode at redemption, including after recovery or feature shutdown.
        const {rows:[mode]}=await client.query(emailOnly
          ? `SELECT EXISTS(SELECT 1 FROM mano_care.family_passwords WHERE account_id=$1) OR EXISTS(
             SELECT 1 FROM mano_care.family_email_bindings e JOIN mano_care.eligible_accounts a ON a.id=e.account_id
             WHERE a.id=$1 AND a.role='family' AND a.label ~ '^demo-[a-z0-9-]{1,40}(challenge.expires_at)<=new Date()||challenge.attempts>=5){
          await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);return null;
        }
        const correct=timingSafeEqual(Buffer.from(challenge.code_digest,'hex'),Buffer.from(digest(flow+':'+code),'hex'));
        if(!correct){
          if(challenge.attempts>=4)await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
          else await client.query('UPDATE mano_care.family_login_challenges SET attempts=attempts+1 WHERE digest=$1',[digest(flow)]);
          return null;
        }
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(tokenPattern.test(previousSession)){
          await client.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previousSession)]);
          await client.query('SELECT mano_care.logout()');
        }
        const session=randomBytes(32).toString('base64url');
        await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(session),challenge.account_id]);
        return session;
      });
      if(!token)throw denied();
      return token;
    },
  };
}
 AND e.email_only_review
            AND e.email_lookup=$1 AND NOT EXISTS(SELECT 1 FROM mano_care.family_passwords p WHERE p.account_id=a.id)
            AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)`,[emailLookup(email,key)])
        : await pool.query(`SELECT a.id,p.salt,p.hash,e.email_cipher FROM mano_care.eligible_accounts a
        JOIN mano_care.family_email_bindings e ON e.account_id=a.id
        JOIN mano_care.family_passwords p ON p.account_id=a.id WHERE a.role='family' AND e.email_lookup=$1`,[emailLookup(email,key)]);
      if(binding)await attempt(pool,binding.id);
      if(!await passwordMatches(password,binding))throw denied();
      // Bind mail to the operator-approved identity, never to a request-supplied destination.
      const recipient=decryptEmail(binding.email_cipher,binding.id,key);
      if(recipient!==email)throw denied();
      const flow=randomBytes(32).toString('base64url'),code=String(randomInt(100000000)).padStart(8,'0');
      await transaction(pool,async client=>{
        await lock(client,binding.id);
        const valid=await client.query(`SELECT a.id FROM mano_care.eligible_accounts a JOIN mano_care.family_passwords p ON p.account_id=a.id
          WHERE a.id=$1 AND a.role='family' AND p.hash=$2`,[binding.id,binding.hash]);
        if(!valid.rowCount)throw denied();
        const sent=await client.query(`UPDATE mano_care.family_auth_limits SET last_sent=now() WHERE account_id=$1
          AND (last_sent IS NULL OR last_sent<=now()-interval '60 seconds') RETURNING account_id`,[binding.id]);
        if(!sent.rowCount)throw new CareError(429,'RATE_LIMIT');
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE account_id=$1',[binding.id]);
        await client.query('INSERT INTO mano_care.family_login_challenges(digest,account_id,code_digest) VALUES($1,$2,$3)',[digest(flow),binding.id,digest(flow+':'+code)]);
      });
      try {await send(recipient,code);}
      catch {
        await pool.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        throw new CareError(503,'EMAIL_UNAVAILABLE');
      }
      return {flow,expiresIn:600};
    },
    async finish(flow,code,previousSession) {
      if(!tokenPattern.test(flow)||typeof code!=='string'||!/^[0-9]{8}$/.test(code))throw denied();
      const token=await transaction(pool,async client=>{
        const {rows:[first]}=await client.query('SELECT account_id FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(!first)return null;
        await lock(client,first.account_id);
        const {rows:[challenge]}=await client.query(`SELECT c.* FROM mano_care.family_login_challenges c
          JOIN mano_care.eligible_accounts a ON a.id=c.account_id WHERE c.digest=$1 AND a.role='family' FOR UPDATE OF c`,[digest(flow)]);
        if(!challenge)return null;
        if(new Date(challenge.expires_at)<=new Date()||challenge.attempts>=5){
          await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);return null;
        }
        const correct=timingSafeEqual(Buffer.from(challenge.code_digest,'hex'),Buffer.from(digest(flow+':'+code),'hex'));
        if(!correct){
          if(challenge.attempts>=4)await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
          else await client.query('UPDATE mano_care.family_login_challenges SET attempts=attempts+1 WHERE digest=$1',[digest(flow)]);
          return null;
        }
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(tokenPattern.test(previousSession)){
          await client.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previousSession)]);
          await client.query('SELECT mano_care.logout()');
        }
        const session=randomBytes(32).toString('base64url');
        await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(session),challenge.account_id]);
        return session;
      });
      if(!token)throw denied();
      return token;
    },
  };
}
 AND e.email_only_review
            AND NOT EXISTS(SELECT 1 FROM mano_care.family_passwords p WHERE p.account_id=a.id)
            AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)`,[binding.id])
          : await client.query(`SELECT a.id FROM mano_care.eligible_accounts a JOIN mano_care.family_passwords p ON p.account_id=a.id
          WHERE a.id=$1 AND a.role='family' AND p.hash=$2`,[binding.id,binding.hash]);
        if(!valid.rowCount)throw denied();
        const sent=await client.query(`UPDATE mano_care.family_auth_limits SET last_sent=now() WHERE account_id=$1
          AND (last_sent IS NULL OR last_sent<=now()-interval '60 seconds') RETURNING account_id`,[binding.id]);
        if(!sent.rowCount)throw new CareError(429,'RATE_LIMIT');
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE account_id=$1',[binding.id]);
        await client.query('INSERT INTO mano_care.family_login_challenges(digest,account_id,code_digest) VALUES($1,$2,$3)',[digest(flow),binding.id,digest(flow+':'+code)]);
      });
      try {await send(recipient,code);}
      catch {
        await pool.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        throw new CareError(503,'EMAIL_UNAVAILABLE');
      }
      return {flow,expiresIn:600};
    },
    async finish(flow,code,previousSession) {
      if(!tokenPattern.test(flow)||typeof code!=='string'||!/^[0-9]{8}$/.test(code))throw denied();
      const token=await transaction(pool,async client=>{
        const {rows:[first]}=await client.query('SELECT account_id FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(!first)return null;
        await lock(client,first.account_id);
        const {rows:[challenge]}=await client.query(`SELECT c.* FROM mano_care.family_login_challenges c
          JOIN mano_care.eligible_accounts a ON a.id=c.account_id WHERE c.digest=$1 AND a.role='family' FOR UPDATE OF c`,[digest(flow)]);
        if(!challenge)return null;
        if(new Date(challenge.expires_at)<=new Date()||challenge.attempts>=5){
          await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);return null;
        }
        const correct=timingSafeEqual(Buffer.from(challenge.code_digest,'hex'),Buffer.from(digest(flow+':'+code),'hex'));
        if(!correct){
          if(challenge.attempts>=4)await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
          else await client.query('UPDATE mano_care.family_login_challenges SET attempts=attempts+1 WHERE digest=$1',[digest(flow)]);
          return null;
        }
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(tokenPattern.test(previousSession)){
          await client.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previousSession)]);
          await client.query('SELECT mano_care.logout()');
        }
        const session=randomBytes(32).toString('base64url');
        await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(session),challenge.account_id]);
        return session;
      });
      if(!token)throw denied();
      return token;
    },
  };
}
 AND e.email_only_review
            AND e.email_lookup=$1 AND NOT EXISTS(SELECT 1 FROM mano_care.family_passwords p WHERE p.account_id=a.id)
            AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)`,[emailLookup(email,key)])
        : await pool.query(`SELECT a.id,p.salt,p.hash,e.email_cipher FROM mano_care.eligible_accounts a
        JOIN mano_care.family_email_bindings e ON e.account_id=a.id
        JOIN mano_care.family_passwords p ON p.account_id=a.id WHERE a.role='family' AND e.email_lookup=$1`,[emailLookup(email,key)]);
      if(binding)await attempt(pool,binding.id);
      if(!await passwordMatches(password,binding))throw denied();
      // Bind mail to the operator-approved identity, never to a request-supplied destination.
      const recipient=decryptEmail(binding.email_cipher,binding.id,key);
      if(recipient!==email)throw denied();
      const flow=randomBytes(32).toString('base64url'),code=String(randomInt(100000000)).padStart(8,'0');
      await transaction(pool,async client=>{
        await lock(client,binding.id);
        const valid=await client.query(`SELECT a.id FROM mano_care.eligible_accounts a JOIN mano_care.family_passwords p ON p.account_id=a.id
          WHERE a.id=$1 AND a.role='family' AND p.hash=$2`,[binding.id,binding.hash]);
        if(!valid.rowCount)throw denied();
        const sent=await client.query(`UPDATE mano_care.family_auth_limits SET last_sent=now() WHERE account_id=$1
          AND (last_sent IS NULL OR last_sent<=now()-interval '60 seconds') RETURNING account_id`,[binding.id]);
        if(!sent.rowCount)throw new CareError(429,'RATE_LIMIT');
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE account_id=$1',[binding.id]);
        await client.query('INSERT INTO mano_care.family_login_challenges(digest,account_id,code_digest) VALUES($1,$2,$3)',[digest(flow),binding.id,digest(flow+':'+code)]);
      });
      try {await send(recipient,code);}
      catch {
        await pool.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        throw new CareError(503,'EMAIL_UNAVAILABLE');
      }
      return {flow,expiresIn:600};
    },
    async finish(flow,code,previousSession) {
      if(!tokenPattern.test(flow)||typeof code!=='string'||!/^[0-9]{8}$/.test(code))throw denied();
      const token=await transaction(pool,async client=>{
        const {rows:[first]}=await client.query('SELECT account_id FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(!first)return null;
        await lock(client,first.account_id);
        const {rows:[challenge]}=await client.query(`SELECT c.* FROM mano_care.family_login_challenges c
          JOIN mano_care.eligible_accounts a ON a.id=c.account_id WHERE c.digest=$1 AND a.role='family' FOR UPDATE OF c`,[digest(flow)]);
        if(!challenge)return null;
        if(new Date(challenge.expires_at)<=new Date()||challenge.attempts>=5){
          await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);return null;
        }
        const correct=timingSafeEqual(Buffer.from(challenge.code_digest,'hex'),Buffer.from(digest(flow+':'+code),'hex'));
        if(!correct){
          if(challenge.attempts>=4)await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
          else await client.query('UPDATE mano_care.family_login_challenges SET attempts=attempts+1 WHERE digest=$1',[digest(flow)]);
          return null;
        }
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(tokenPattern.test(previousSession)){
          await client.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previousSession)]);
          await client.query('SELECT mano_care.logout()');
        }
        const session=randomBytes(32).toString('base64url');
        await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(session),challenge.account_id]);
        return session;
      });
      if(!token)throw denied();
      return token;
    },
  };
}
 AND e.email_only_review
             AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)) AS allowed`
          : 'SELECT EXISTS(SELECT 1 FROM mano_care.family_passwords WHERE account_id=$1) AS allowed',[challenge.account_id]);
        if(!mode?.allowed){await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);return null;}
        if(new Date(challenge.expires_at)<=new Date()||challenge.attempts>=5){
          await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);return null;
        }
        const correct=timingSafeEqual(Buffer.from(challenge.code_digest,'hex'),Buffer.from(digest(flow+':'+code),'hex'));
        if(!correct){
          if(challenge.attempts>=4)await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
          else await client.query('UPDATE mano_care.family_login_challenges SET attempts=attempts+1 WHERE digest=$1',[digest(flow)]);
          return null;
        }
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(tokenPattern.test(previousSession)){
          await client.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previousSession)]);
          await client.query('SELECT mano_care.logout()');
        }
        const session=randomBytes(32).toString('base64url');
        await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(session),challenge.account_id]);
        return session;
      });
      if(!token)throw denied();
      return token;
    },
  };
}
 AND e.email_only_review
            AND e.email_lookup=$1 AND NOT EXISTS(SELECT 1 FROM mano_care.family_passwords p WHERE p.account_id=a.id)
            AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)`,[emailLookup(email,key)])
        : await pool.query(`SELECT a.id,p.salt,p.hash,e.email_cipher FROM mano_care.eligible_accounts a
        JOIN mano_care.family_email_bindings e ON e.account_id=a.id
        JOIN mano_care.family_passwords p ON p.account_id=a.id WHERE a.role='family' AND e.email_lookup=$1`,[emailLookup(email,key)]);
      if(binding)await attempt(pool,binding.id);
      if(!await passwordMatches(password,binding))throw denied();
      // Bind mail to the operator-approved identity, never to a request-supplied destination.
      const recipient=decryptEmail(binding.email_cipher,binding.id,key);
      if(recipient!==email)throw denied();
      const flow=randomBytes(32).toString('base64url'),code=String(randomInt(100000000)).padStart(8,'0');
      await transaction(pool,async client=>{
        await lock(client,binding.id);
        const valid=await client.query(`SELECT a.id FROM mano_care.eligible_accounts a JOIN mano_care.family_passwords p ON p.account_id=a.id
          WHERE a.id=$1 AND a.role='family' AND p.hash=$2`,[binding.id,binding.hash]);
        if(!valid.rowCount)throw denied();
        const sent=await client.query(`UPDATE mano_care.family_auth_limits SET last_sent=now() WHERE account_id=$1
          AND (last_sent IS NULL OR last_sent<=now()-interval '60 seconds') RETURNING account_id`,[binding.id]);
        if(!sent.rowCount)throw new CareError(429,'RATE_LIMIT');
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE account_id=$1',[binding.id]);
        await client.query('INSERT INTO mano_care.family_login_challenges(digest,account_id,code_digest) VALUES($1,$2,$3)',[digest(flow),binding.id,digest(flow+':'+code)]);
      });
      try {await send(recipient,code);}
      catch {
        await pool.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        throw new CareError(503,'EMAIL_UNAVAILABLE');
      }
      return {flow,expiresIn:600};
    },
    async finish(flow,code,previousSession) {
      if(!tokenPattern.test(flow)||typeof code!=='string'||!/^[0-9]{8}$/.test(code))throw denied();
      const token=await transaction(pool,async client=>{
        const {rows:[first]}=await client.query('SELECT account_id FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(!first)return null;
        await lock(client,first.account_id);
        const {rows:[challenge]}=await client.query(`SELECT c.* FROM mano_care.family_login_challenges c
          JOIN mano_care.eligible_accounts a ON a.id=c.account_id WHERE c.digest=$1 AND a.role='family' FOR UPDATE OF c`,[digest(flow)]);
        if(!challenge)return null;
        if(new Date(challenge.expires_at)<=new Date()||challenge.attempts>=5){
          await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);return null;
        }
        const correct=timingSafeEqual(Buffer.from(challenge.code_digest,'hex'),Buffer.from(digest(flow+':'+code),'hex'));
        if(!correct){
          if(challenge.attempts>=4)await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
          else await client.query('UPDATE mano_care.family_login_challenges SET attempts=attempts+1 WHERE digest=$1',[digest(flow)]);
          return null;
        }
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(tokenPattern.test(previousSession)){
          await client.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previousSession)]);
          await client.query('SELECT mano_care.logout()');
        }
        const session=randomBytes(32).toString('base64url');
        await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(session),challenge.account_id]);
        return session;
      });
      if(!token)throw denied();
      return token;
    },
  };
}
 AND e.email_only_review
            AND NOT EXISTS(SELECT 1 FROM mano_care.family_passwords p WHERE p.account_id=a.id)
            AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)`,[binding.id])
          : await client.query(`SELECT a.id FROM mano_care.eligible_accounts a JOIN mano_care.family_passwords p ON p.account_id=a.id
          WHERE a.id=$1 AND a.role='family' AND p.hash=$2`,[binding.id,binding.hash]);
        if(!valid.rowCount)throw denied();
        const sent=await client.query(`UPDATE mano_care.family_auth_limits SET last_sent=now() WHERE account_id=$1
          AND (last_sent IS NULL OR last_sent<=now()-interval '60 seconds') RETURNING account_id`,[binding.id]);
        if(!sent.rowCount)throw new CareError(429,'RATE_LIMIT');
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE account_id=$1',[binding.id]);
        await client.query('INSERT INTO mano_care.family_login_challenges(digest,account_id,code_digest) VALUES($1,$2,$3)',[digest(flow),binding.id,digest(flow+':'+code)]);
      });
      try {await send(recipient,code);}
      catch {
        await pool.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        throw new CareError(503,'EMAIL_UNAVAILABLE');
      }
      return {flow,expiresIn:600};
    },
    async finish(flow,code,previousSession) {
      if(!tokenPattern.test(flow)||typeof code!=='string'||!/^[0-9]{8}$/.test(code))throw denied();
      const token=await transaction(pool,async client=>{
        const {rows:[first]}=await client.query('SELECT account_id FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(!first)return null;
        await lock(client,first.account_id);
        const {rows:[challenge]}=await client.query(`SELECT c.* FROM mano_care.family_login_challenges c
          JOIN mano_care.eligible_accounts a ON a.id=c.account_id WHERE c.digest=$1 AND a.role='family' FOR UPDATE OF c`,[digest(flow)]);
        if(!challenge)return null;
        if(new Date(challenge.expires_at)<=new Date()||challenge.attempts>=5){
          await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);return null;
        }
        const correct=timingSafeEqual(Buffer.from(challenge.code_digest,'hex'),Buffer.from(digest(flow+':'+code),'hex'));
        if(!correct){
          if(challenge.attempts>=4)await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
          else await client.query('UPDATE mano_care.family_login_challenges SET attempts=attempts+1 WHERE digest=$1',[digest(flow)]);
          return null;
        }
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(tokenPattern.test(previousSession)){
          await client.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previousSession)]);
          await client.query('SELECT mano_care.logout()');
        }
        const session=randomBytes(32).toString('base64url');
        await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(session),challenge.account_id]);
        return session;
      });
      if(!token)throw denied();
      return token;
    },
  };
}
 AND e.email_only_review
            AND e.email_lookup=$1 AND NOT EXISTS(SELECT 1 FROM mano_care.family_passwords p WHERE p.account_id=a.id)
            AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)`,[emailLookup(email,key)])
        : await pool.query(`SELECT a.id,p.salt,p.hash,e.email_cipher FROM mano_care.eligible_accounts a
        JOIN mano_care.family_email_bindings e ON e.account_id=a.id
        JOIN mano_care.family_passwords p ON p.account_id=a.id WHERE a.role='family' AND e.email_lookup=$1`,[emailLookup(email,key)]);
      if(binding)await attempt(pool,binding.id);
      if(!await passwordMatches(password,binding))throw denied();
      // Bind mail to the operator-approved identity, never to a request-supplied destination.
      const recipient=decryptEmail(binding.email_cipher,binding.id,key);
      if(recipient!==email)throw denied();
      const flow=randomBytes(32).toString('base64url'),code=String(randomInt(100000000)).padStart(8,'0');
      await transaction(pool,async client=>{
        await lock(client,binding.id);
        const valid=await client.query(`SELECT a.id FROM mano_care.eligible_accounts a JOIN mano_care.family_passwords p ON p.account_id=a.id
          WHERE a.id=$1 AND a.role='family' AND p.hash=$2`,[binding.id,binding.hash]);
        if(!valid.rowCount)throw denied();
        const sent=await client.query(`UPDATE mano_care.family_auth_limits SET last_sent=now() WHERE account_id=$1
          AND (last_sent IS NULL OR last_sent<=now()-interval '60 seconds') RETURNING account_id`,[binding.id]);
        if(!sent.rowCount)throw new CareError(429,'RATE_LIMIT');
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE account_id=$1',[binding.id]);
        await client.query('INSERT INTO mano_care.family_login_challenges(digest,account_id,code_digest) VALUES($1,$2,$3)',[digest(flow),binding.id,digest(flow+':'+code)]);
      });
      try {await send(recipient,code);}
      catch {
        await pool.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        throw new CareError(503,'EMAIL_UNAVAILABLE');
      }
      return {flow,expiresIn:600};
    },
    async finish(flow,code,previousSession) {
      if(!tokenPattern.test(flow)||typeof code!=='string'||!/^[0-9]{8}$/.test(code))throw denied();
      const token=await transaction(pool,async client=>{
        const {rows:[first]}=await client.query('SELECT account_id FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(!first)return null;
        await lock(client,first.account_id);
        const {rows:[challenge]}=await client.query(`SELECT c.* FROM mano_care.family_login_challenges c
          JOIN mano_care.eligible_accounts a ON a.id=c.account_id WHERE c.digest=$1 AND a.role='family' FOR UPDATE OF c`,[digest(flow)]);
        if(!challenge)return null;
        if(new Date(challenge.expires_at)<=new Date()||challenge.attempts>=5){
          await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);return null;
        }
        const correct=timingSafeEqual(Buffer.from(challenge.code_digest,'hex'),Buffer.from(digest(flow+':'+code),'hex'));
        if(!correct){
          if(challenge.attempts>=4)await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
          else await client.query('UPDATE mano_care.family_login_challenges SET attempts=attempts+1 WHERE digest=$1',[digest(flow)]);
          return null;
        }
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE digest=$1',[digest(flow)]);
        if(tokenPattern.test(previousSession)){
          await client.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previousSession)]);
          await client.query('SELECT mano_care.logout()');
        }
        const session=randomBytes(32).toString('base64url');
        await client.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(session),challenge.account_id]);
        return session;
      });
      if(!token)throw denied();
      return token;
    },
  };
}
