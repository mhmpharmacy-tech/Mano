import {transaction,setSession} from './database.mjs';
import {tokenPattern} from '../policy.mjs';
import {CareError} from './errors.mjs';
export async function prepareSmsNoticeConsent(pool,deliveryAvailable=false){
 try{
  const {rows:[r]}=await pool.query(`SELECT
  to_regclass('mano_care.family_sms_notice_consent') IS NOT NULL AND to_regclass('mano_care.sms_notice_jobs') IS NOT NULL
  AND NOT has_any_column_privilege(current_user,to_regclass('mano_care.family_sms_notice_consent'),'SELECT,INSERT,UPDATE,REFERENCES')
  AND NOT has_table_privilege(current_user,to_regclass('mano_care.family_sms_notice_consent'),'DELETE,TRUNCATE')
  AND NOT has_any_column_privilege(current_user,to_regclass('mano_care.sms_notice_jobs'),'SELECT,INSERT,UPDATE,REFERENCES')
  AND NOT has_table_privilege(current_user,to_regclass('mano_care.sms_notice_jobs'),'DELETE,TRUNCATE')
  AND has_function_privilege(current_user,to_regprocedure('mano_care.family_sms_notice_preference()'),'EXECUTE')
  AND has_function_privilege(current_user,to_regprocedure('mano_care.set_family_sms_notice_preference(boolean)'),'EXECUTE') AS ok`);
  if(!r?.ok)return null;
  return createSmsNoticeConsent(pool,deliveryAvailable);
 }catch{return null;}
}
export function createSmsNoticeConsent(pool,deliveryAvailable=false){
 async function run(session,context,enabled){
  if(typeof session!=='string'||!tokenPattern.test(session)||typeof context!=='string')throw new CareError(401,'AUTH_FAILED');
  return transaction(pool,async client=>{
   await setSession(client,session);
   const {rows:[actor]}=await client.query("SELECT id,context,role FROM mano_care.actor() WHERE role='family'");
   if(!actor||actor.role!=='family'||actor.context!==context)throw new CareError(403,'NOT_ALLOWED');
   if(enabled!==undefined){
    if(typeof enabled!=='boolean'||(enabled&&!deliveryAvailable))throw new CareError(503,'NOTICE_SMS_UNAVAILABLE');
    // Revoke remains available even when delivery is disabled or provider fails.
    await client.query('SELECT mano_care.set_family_sms_notice_preference($1)',[enabled]);
   }
   const {rows:[r]}=await client.query('SELECT mano_care.family_sms_notice_preference() AS preference');
   if(!r?.preference)throw new CareError(503,'NOTICE_SMS_UNAVAILABLE');
   return {verified:r.preference.verified===true,enabled:r.preference.enabled===true,deliveryAvailable};
  });
 }
 return {status:(session,context)=>run(session,context),set:(session,context,value)=>run(session,context,value)};
}
