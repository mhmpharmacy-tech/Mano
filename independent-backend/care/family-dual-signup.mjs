// Explicit family-only enrollment with independent mobile and email proofs.
import {createHmac,randomInt,randomUUID} from 'node:crypto';
import {tokenPattern} from '../policy.mjs';
import {CareError} from './errors.mjs';
import {emailAddress,emailLookup,encryptEmail,passwordHash,passwordValue,familyKey} from './family-crypto.mjs';
import {createFamilyMailer} from './family-mail.mjs';
import {createSmsChallenge,deriveSmsVerification,newSmsFlow,normalizeIranMobile} from './family-sms-protocol.mjs';
import {sealFamilyPhone} from './family-phone.mjs';
import {readGuestRuntimeKeys} from './guest-runtime.mjs';
import {readHostIranSmsConfig,createHostIranSms} from './hostiran-sms.mjs';
const fail=()=>new CareError(401,'AUTH_FAILED');
const validCode=c=>typeof c==='string'&&/^[0-9]{8}$/.test(c);
const proveEmail=(key,id,flow,code)=>createHmac('sha256',key).update(JSON.stringify(['mano-family-dual-signup-email-v1',id,flow,code])).digest('hex');
export function createFamilyDualSignup(pool,{smsKey,emailKey,dispatchOtp,sendEmail,hashPassword=passwordHash}){
 if(!Buffer.isBuffer(smsKey)||!Buffer.isBuffer(emailKey)||smsKey.length!==32||emailKey.length!==32||smsKey.equals(emailKey)||typeof dispatchOtp!=='function'||typeof sendEmail!=='function')throw Error('CARE_DUAL_SIGNUP_CONFIGURATION');
 return {
  async begin(input){
   const flow=newSmsFlow(),dummy={flow,id:newSmsFlow(),expiresIn:300};
   if(input.consent!=='family-dual-signup-v1')throw new CareError(400,'INVALID_INPUT');
   let phone,email;
   try{phone=normalizeIranMobile(input.phone);email=emailAddress(input.email);}catch{return dummy;}
   let queued=null;
   try{
    const account=randomUUID(),emailCode=String(randomInt(100000000)).padStart(8,'0');
    const challenge=createSmsChallenge({purpose:'signup',role:'family',consent:true,phone,flow,key:smsKey});
    const {id,recipientDigest,flowDigest,codeDigest}=challenge.record;
    const {rows:[r]}=await pool.query('SELECT mano_care.begin_family_dual_signup($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) AS ok',[
     id,recipientDigest,flowDigest,codeDigest,account,emailLookup(email,emailKey),encryptEmail(email,account,emailKey),
     proveEmail(emailKey,id,flow,emailCode),sealFamilyPhone(phone,account,recipientDigest,smsKey),input.consent
    ]);
    if(r?.ok===true)queued={id,delivery:challenge.delivery,email,emailCode};
   }catch{/* Same unavailable response; no details. */}
   if(!queued)return dummy;
   // Both providers must accept before either proof can be used. No retry
   // after rejection, ambiguous result, or crash. No account/session yet.
   setImmediate(async()=>{
    let accepted=false;
    try{
     if((await dispatchOtp(queued.delivery))?.acceptedByProvider===true)
      accepted=(await sendEmail(queued.email,queued.emailCode,false,'dual-signup'))?.acceptedByProvider===true;
    }catch{/* No raw address, code or provider error logging. */}
    try{await pool.query('SELECT mano_care.settle_family_dual_signup($1,$2)',[queued.id,accepted]);}catch{/* Challenge remains locked. */}
   });
   return {flow,id:queued.id,expiresIn:300};
  },
  async finish(input,flow,id){
   if(!tokenPattern.test(flow)||!tokenPattern.test(id)||!validCode(input.code)||!validCode(input.emailCode))throw fail();
   let proof;try{proof=deriveSmsVerification({id,purpose:'signup',phone:normalizeIranMobile(input.phone),flow,code:input.code,key:smsKey});}catch{throw fail();}
   const record=await hashPassword(passwordValue(input.password));
   const {rows:[r]}=await pool.query('SELECT mano_care.finish_family_dual_signup($1,$2,$3,$4,$5,$6,$7) AS account_id',
    [id,proof.recipientDigest,proof.flowDigest,proof.codeDigest,proveEmail(emailKey,id,flow,input.emailCode),record.salt,record.hash]);
   if(!r?.account_id)throw fail();
   // Enrollment never grants a session. Standard password + SMS/email login.
   return {ok:true};
  }
 };
}
export async function prepareFamilyDualSignup(pool,status,env,ready){
 if(ready!==true||env.MANO_CARE_FAMILY_DUAL_SIGNUP_ENABLED!=='true'||env.MANO_CARE_FAMILY_SELF_SIGNUP_ENABLED!=='true'||
 env.MANO_CARE_FAMILY_PHONE_ENABLED!=='true'||env.MANO_CARE_FAMILY_PHONE_RECOVERY_ENABLED!=='true'||
 status?.databaseTls!==true||env.MANO_CARE_EDGE_CONFIRMED!=='true')return null;
 try{
  const {rows:[r]}=await pool.query(`WITH expected(signature) AS (VALUES ('begin_family_dual_signup(text,text,text,text,uuid,text,text,text,text,text)'),('settle_family_dual_signup(text,boolean)'),('finish_family_dual_signup(text,text,text,text,text,text,text)')),
  tables(name) AS (VALUES ('family_dual_signup_flows'),('family_dual_signup_email_budget'))
 SELECT current_database()='mano_care' AND current_user='mano_care_app'
 AND (SELECT count(*)=2 AND bool_and(c.relowner<>r.oid AND NOT has_any_column_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,REFERENCES') AND NOT has_table_privilege(current_user,c.oid,'DELETE,TRUNCATE')) FROM tables e JOIN pg_class c ON c.oid=to_regclass('mano_care.'||e.name) CROSS JOIN pg_roles r WHERE r.rolname=current_user)
 AND (SELECT count(*)=3 AND bool_and(p.prosecdef AND p.proowner<>r.oid AND p.proconfig=ARRAY['search_path=pg_catalog']::text[]
 AND has_function_privilege(current_user,p.oid,'EXECUTE')
 AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE'))
 FROM expected e JOIN pg_proc p ON p.oid=to_regprocedure('mano_care.'||e.signature) CROSS JOIN pg_roles r WHERE r.rolname=current_user) AS ok`);
  if(!r?.ok)return null;
  const config=readHostIranSmsConfig(env);
  if(!config)return null;
  const {smsKey}=readGuestRuntimeKeys(),emailKey=familyKey(env),provider=createHostIranSms(config),sendEmail=createFamilyMailer(env);
  return createFamilyDualSignup(pool,{smsKey,emailKey,dispatchOtp:provider.dispatchOtp,sendEmail});
 }catch{return null;}
}
