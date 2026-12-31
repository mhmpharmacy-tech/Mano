import {createHmac,randomBytes,randomInt,randomUUID} from 'node:crypto';
import {digest,tokenPattern} from '../policy.mjs';
import {CareError,verifyDatabase} from './database.mjs';
import {emailAddress,emailLookup,encryptEmail,passwordHash,passwordValue} from './family-crypto.mjs';

export async function prepareFamilySignup(pool,env,key,send) {
  if(env.MANO_CARE_FAMILY_SELF_SIGNUP_ENABLED!=='true')return null;
  try {
    if(!(await verifyDatabase(pool)).databaseTls)return null;
    const {rows:[result]}=await pool.query(`SELECT
      to_regclass('mano_care.family_signup_challenges') IS NOT NULL AND
      to_regclass('mano_care.family_signup_budget') IS NOT NULL AND
      has_function_privilege(current_user,to_regprocedure('mano_care.consume_family_signup_budget(text)'),'EXECUTE') AND
      has_function_privilege(current_user,to_regprocedure('mano_care.finish_family_signup(text,text,text,text)'),'EXECUTE') AS ready`);
    if(!result?.ready)return null;
  } catch{return null;}
  return createFamilySignup(pool,key,send);
}

export function createFamilySignup(pool,key,send) {
  const consume=async purpose=>{
    const {rows:[result]}=await pool.query('SELECT mano_care.consume_family_signup_budget($1) AS allowed',[purpose]);
    if(result?.allowed!==true)throw new CareError(429,'RATE_LIMIT');
  };
  const prove=(flow,code)=>createHmac('sha256',key).update('mano-family-signup-v1:'+flow+':'+code).digest('hex');
  return {
    async begin(rawEmail) {
      let email;
      try{email=emailAddress(rawEmail);}catch{throw new CareError(400,'INVALID_INPUT');}
      await consume('begin');
      const lookup=emailLookup(email,key),flow=randomBytes(32).toString('base64url'),id=randomUUID();
      const code=String(randomInt(100000000)).padStart(8,'0');
      await pool.query("DELETE FROM mano_care.family_signup_challenges WHERE created_at<=now()-interval '10 minutes'");
      const added=await pool.query(`INSERT INTO mano_care.family_signup_challenges(email_lookup,flow_digest,code_digest,account_id,email_cipher,attempts)
        SELECT $1,$2,$3,$4,$5,5 WHERE NOT EXISTS(SELECT 1 FROM mano_care.family_email_bindings WHERE email_lookup=$1)
        ON CONFLICT(email_lookup) DO UPDATE SET flow_digest=excluded.flow_digest,code_digest=excluded.code_digest,
          account_id=excluded.account_id,email_cipher=excluded.email_cipher,created_at=excluded.created_at,attempts=5
        WHERE mano_care.family_signup_challenges.created_at<=now()-interval '60 seconds'
        RETURNING account_id`,[lookup,digest(flow),prove(flow,code),id,encryptEmail(email,id,key)]);
      // Keep every flow locked until SMTP accepts the message. A late completion
      // must never enable a replacement flow, even for the same recipient.
      setImmediate(async()=>{
        if(added.rowCount!==1)return;
        try{
          await send(email,code,false,'signup');
          await pool.query(`UPDATE mano_care.family_signup_challenges SET attempts=0
            WHERE flow_digest=$1 AND account_id=$2 AND attempts=5
            AND created_at>now()-interval '10 minutes'`,[digest(flow),id]);
        }catch{
          // No retries or sensitive error details. A failed send stays locked.
          console.error('CARE_SIGNUP_DELIVERY_UNCONFIRMED');
        }
      });
      return {flow,expiresIn:600};
    },
    async finish(flow,code,password) {
      if(!tokenPattern.test(flow)||typeof code!=='string'||!/^[0-9]{8}$/.test(code))throw new CareError(401,'AUTH_FAILED');
      passwordValue(password);
      await consume('finish');
      const record=await passwordHash(password);
      const {rows:[result]}=await pool.query('SELECT mano_care.finish_family_signup($1,$2,$3,$4) AS account_id',
        [digest(flow),prove(flow,code),record.salt,record.hash]);
      if(!result?.account_id)throw new CareError(401,'AUTH_FAILED');
      // Continue through normal sign-in; account enrollment never grants a session.
      return {ok:true};
    }
  };
}
