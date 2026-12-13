import {randomBytes,randomInt,timingSafeEqual,createHmac} from 'node:crypto';
import {digest,tokenPattern} from '../policy.mjs';
import {transaction,CareError,verifyDatabase} from './database.mjs';
import {emailAddress,familyKey,emailLookup,decryptEmail,passwordHash,passwordMatches,passwordValue} from './family-crypto.mjs';
import {createFamilyMailer} from './family-mail.mjs';
const denied=()=>new CareError(401,'AUTH_FAILED');
const lock=(c,id)=>c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
export const staffKey=env=>createHmac('sha256',familyKey(env)).update('mano-staff-auth-v1').digest();
const eligible="a.role='pharmacist' AND a.label !~* '^demo-'";
const findStaff=`SELECT a.id,e.email_cipher,p.salt,p.hash FROM mano_care.eligible_accounts a
 JOIN mano_care.staff_email_bindings e ON e.account_id=a.id
 JOIN mano_care.staff_passwords p ON p.account_id=a.id WHERE ${eligible} AND e.email_lookup=$1`;
async function attempt(pool,id){
 const r=await pool.query(`UPDATE mano_care.staff_auth_limits SET attempts=CASE WHEN window_at<=now()-interval '15 minutes' THEN 1 ELSE attempts+1 END,
 window_at=CASE WHEN window_at<=now()-interval '15 minutes' THEN now() ELSE window_at END
 WHERE account_id=$1 AND (attempts<10 OR window_at<=now()-interval '15 minutes') RETURNING account_id`,[id]);
 if(!r.rowCount)throw new CareError(429,'RATE_LIMIT');
}
export async function prepareStaffAuth(pool,env=process.env){
 if(env.MANO_CARE_STAFF_EMAIL_ENABLED!=='true')return null;
 try{
  // Professional access requires verified encrypted database transport.
  if(!(await verifyDatabase(pool)).databaseTls)throw Error('TLS required');
  return await createStaffAuth(pool,env);
 }catch{console.error('CARE_STAFF_EMAIL_UNAVAILABLE');return null;}
}
export async function createStaffAuth(pool,env=process.env,mail){
 const key=staffKey(env),send=mail??createFamilyMailer(env,undefined,'pharmacist');
 const {rows:[r]}=await pool.query(`SELECT has_table_privilege(current_user,'mano_care.staff_email_bindings','SELECT')
 AND NOT has_any_column_privilege(current_user,'mano_care.staff_email_bindings','INSERT,UPDATE')
 AND NOT has_table_privilege(current_user,'mano_care.staff_email_bindings','DELETE,TRUNCATE')
 AND NOT has_any_column_privilege(current_user,'mano_care.staff_setup_tokens','INSERT,UPDATE')
 AND NOT has_any_column_privilege(current_user,'mano_care.staff_passwords','UPDATE')
 AND NOT has_table_privilege(current_user,'mano_care.staff_passwords','DELETE,TRUNCATE') AS ok`);
 if(!r?.ok)throw Error('Staff grants unsuitable');
 return {
 async enroll(setup,password){
  passwordValue(password);
  if(!tokenPattern.test(setup))throw denied();
  const {rows:[entry]}=await pool.query(`SELECT a.id FROM mano_care.eligible_accounts a
   JOIN mano_care.staff_setup_tokens t ON t.account_id=a.id WHERE ${eligible}
   AND t.digest=$1 AND t.expires_at>now() AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)
   AND NOT EXISTS(SELECT 1 FROM mano_care.staff_passwords p WHERE p.account_id=a.id)`,[digest(setup)]);
  if(!entry)throw denied();
  await attempt(pool,entry.id);
  const p=await passwordHash(password);
  await transaction(pool,async c=>{
   await lock(c,entry.id);
   const used=await c.query(`DELETE FROM mano_care.staff_setup_tokens t USING mano_care.eligible_accounts a
    WHERE t.account_id=a.id AND a.id=$1 AND ${eligible} AND t.digest=$2 AND t.expires_at>now()
    AND NOT EXISTS(SELECT 1 FROM mano_care.credentials k WHERE k.account_id=a.id)
    AND NOT EXISTS(SELECT 1 FROM mano_care.staff_passwords p WHERE p.account_id=a.id) RETURNING t.account_id`,[entry.id,digest(setup)]);
   if(!used.rowCount)throw denied();
   await c.query('INSERT INTO mano_care.staff_passwords(account_id,salt,hash) VALUES($1,$2,$3)',[entry.id,p.salt,p.hash]);
  });
  return {ok:true};
 },
 async begin(email,password){
  email=emailAddress(email);passwordValue(password);
  const {rows:[b]}=await pool.query(findStaff,[emailLookup(email,key)]);
  if(b)await attempt(pool,b.id);
  if(!await passwordMatches(password,b))throw denied();
  let recipient;
  try{recipient=decryptEmail(b.email_cipher,b.id,key);}catch{throw denied();}
  if(recipient!==email)throw denied();
  const flow=randomBytes(32).toString('base64url'),code=String(randomInt(100000000)).padStart(8,'0');
  await transaction(pool,async c=>{
   await lock(c,b.id);
   const valid=await c.query(`SELECT a.id FROM mano_care.eligible_accounts a JOIN mano_care.staff_passwords p ON p.account_id=a.id
    WHERE a.id=$1 AND ${eligible} AND p.hash=$2`,[b.id,b.hash]);
   if(!valid.rowCount)throw denied();
   const sent=await c.query(`UPDATE mano_care.staff_auth_limits SET last_sent=now() WHERE account_id=$1
    AND (last_sent IS NULL OR last_sent<=now()-interval '60 seconds') RETURNING account_id`,[b.id]);
   if(!sent.rowCount)throw new CareError(429,'RATE_LIMIT');
   await c.query('DELETE FROM mano_care.staff_login_challenges WHERE account_id=$1',[b.id]);
   await c.query('INSERT INTO mano_care.staff_login_challenges(account_id,digest,code_digest) VALUES($1,$2,$3)',[b.id,digest(flow),digest(flow+':'+code)]);
  });
  try{await send(recipient,code);}catch{
   await pool.query('DELETE FROM mano_care.staff_login_challenges WHERE digest=$1',[digest(flow)]);
   throw new CareError(503,'EMAIL_UNAVAILABLE');
  }
  return {flow,expiresIn:300};
 },
 async finish(flow,code,previous){
  if(!tokenPattern.test(flow)||typeof code!=='string'||!/^[0-9]{8}$/.test(code))throw denied();
  const session=await transaction(pool,async c=>{
   const {rows:[first]}=await c.query('SELECT account_id FROM mano_care.staff_login_challenges WHERE digest=$1',[digest(flow)]);
   if(!first)return null;
   await lock(c,first.account_id);
   const {rows:[challenge]}=await c.query(`SELECT t.* FROM mano_care.staff_login_challenges t JOIN mano_care.eligible_accounts a ON a.id=t.account_id
    WHERE t.digest=$1 AND ${eligible} FOR UPDATE OF t`,[digest(flow)]);
   if(!challenge)return null;
   if(new Date(challenge.expires_at)<=new Date()||challenge.attempts>=5){
    await c.query('DELETE FROM mano_care.staff_login_challenges WHERE digest=$1',[digest(flow)]);return null;
   }
   if(!timingSafeEqual(Buffer.from(challenge.code_digest,'hex'),Buffer.from(digest(flow+':'+code),'hex'))){
    if(challenge.attempts>=4)await c.query('DELETE FROM mano_care.staff_login_challenges WHERE digest=$1',[digest(flow)]);
    else await c.query('UPDATE mano_care.staff_login_challenges SET attempts=attempts+1 WHERE digest=$1',[digest(flow)]);
    return null;
   }
   await c.query('DELETE FROM mano_care.staff_login_challenges WHERE digest=$1',[digest(flow)]);
   if(tokenPattern.test(previous)){
    await c.query("SELECT set_config('mano_care.session_digest',$1,true)",[digest(previous)]);
    await c.query('SELECT mano_care.logout()');
   }
   const session=randomBytes(32).toString('base64url');
   await c.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[digest(session),challenge.account_id]);
   return session;
  });
  if(!session)throw denied();
  return session;
 }
 };
}
