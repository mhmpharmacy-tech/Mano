// Explicit first-view SMS, separate from viewing OTP and registered reminders.
// No raw locator persistence, no clinical payload, no retry after a claim.
import {createHmac} from 'node:crypto';
import {guestDigest,openGuestPhone} from './guest-card-envelope.mjs';
import {smsRecipientDigest} from './family-sms-protocol.mjs';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hex=/^[a-f0-9]{64}$/;
export const inviteStates=['pending','sending','accepted','uncertain','cancelled'];
export async function prepareGuestInviteQueue(pool,enabled){
 if(enabled!==true)return null;
 try{
  const {rows:[r]}=await pool.query(`SELECT current_user='mano_care_app' AND NOT has_schema_privilege(current_user,'mano_guest_delivery','USAGE')
   AND EXISTS(SELECT 1 FROM pg_proc p WHERE p.oid=to_regprocedure('mano_care.queue_guest_invite(text,uuid)') AND p.prosecdef
    AND p.proconfig=ARRAY['search_path=pg_catalog']::text[] AND p.proowner<>(SELECT oid FROM pg_roles WHERE rolname=current_user) AND has_function_privilege(current_user,p.oid,'EXECUTE')
    AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE'))
   AND NOT has_table_privilege(current_user,'mano_care.guest_invite_jobs','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
   AND NOT has_any_column_privilege(current_user,'mano_care.guest_invite_jobs','SELECT,INSERT,UPDATE,REFERENCES') AS ok`);
  if(!r?.ok)return null;
  return async(client,locator,requestId)=>{
   if(!uuid.test(requestId))throw Error('GUEST_INVITE_INVALID');
   const {rows:[r]}=await client.query('SELECT mano_care.queue_guest_invite($1,$2) AS state',[guestDigest(locator),requestId]);
   return inviteStates.includes(r?.state)?r.state:null;
  };
 }catch{return null;}
}
export async function verifyGuestInvitePool(pool){
 try{
 const {rows:[r]}=await pool.query(`SELECT current_user='mano_care_sms_notice_worker'
 AND has_schema_privilege(current_user,'mano_guest_delivery','USAGE') AND NOT has_schema_privilege(current_user,'mano_guest_delivery','CREATE')
 AND NOT EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='mano_guest_delivery' AND c.relkind IN ('r','v','p','m')
 AND (has_table_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') OR has_any_column_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')))
 AND (SELECT count(*)=3 AND bool_and(p.prosecdef AND p.proconfig=ARRAY['search_path=pg_catalog']::text[]
 AND p.proowner<>r.oid AND p.oid IN (to_regprocedure('mano_guest_delivery.claim()'),to_regprocedure('mano_guest_delivery.settle(text,text)'),to_regprocedure('mano_guest_delivery.recover_uncertain()'))
 AND has_function_privilege(current_user,p.oid,'EXECUTE') AND NOT has_function_privilege('mano_care_app',p.oid,'EXECUTE')
 AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE'))
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='mano_guest_delivery') AS ok
 FROM pg_roles r WHERE r.rolname=current_user`);
 return r?.ok===true;
 }catch{return false;}
}
export async function dispatchOneGuestInvite(pool,provider,smsKey,guestKey){
 const client=await pool.connect();
 try{
  const {rows:[locked]}=await client.query("SELECT pg_try_advisory_lock(hashtextextended('mano-sms-notice-worker-v1',9)) AS acquired");
  if(!locked?.acquired)return 'busy';
  await client.query('SELECT mano_guest_delivery.recover_uncertain()');
  const {rows:[job]}=await client.query('SELECT * FROM mano_guest_delivery.claim()');
  if(!job)return 'idle';
  let outcome='uncertain';
  try{
   if(![job.issuer_id,job.pharmacy_id,job.request_id].every(v=>typeof v==='string'&&uuid.test(v))||!hex.test(job.locator_digest)||!hex.test(job.recipient_digest))throw Error('GUEST_INVITE_INVALID');
   const locator=createHmac('sha256',guestKey).update(JSON.stringify(['guest-invite-v1',job.issuer_id,job.pharmacy_id,job.request_id])).digest('base64url');
   if(guestDigest(locator)!==job.locator_digest)throw Error('GUEST_INVITE_INVALID');
   const to=openGuestPhone(job.phone_cipher,guestKey,{locatorDigest:job.locator_digest,issuerId:job.issuer_id,pharmacyId:job.pharmacy_id});
   if(smsRecipientDigest(to,smsKey)!==job.recipient_digest)throw Error('GUEST_INVITE_INVALID');
   if((await provider.dispatchGuestInvite({to,locator,consent:true}))?.acceptedByProvider===true)outcome='accepted';
  }catch{/* No blind retry or PII in logs. */}
  const {rows:[settled]}=await client.query('SELECT mano_guest_delivery.settle($1,$2) AS ok',[job.locator_digest,outcome]);
  if(!settled?.ok)throw Error('GUEST_INVITE_SETTLEMENT_UNAVAILABLE');
  return outcome;
 }finally{client.release(true);}
}
