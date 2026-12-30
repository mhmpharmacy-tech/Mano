// Distinct, narrowly scoped worker. Does not use Care app or owner DB login.
import {createDecipheriv,createHmac} from 'node:crypto';
import {constants,lstatSync,openSync,fstatSync,readFileSync,closeSync} from 'node:fs';
import {join} from 'node:path';
import {checkServerIdentity} from 'node:tls';
import {normalizeIranMobile,smsRecipientDigest} from './family-sms-protocol.mjs';
import {readHostIranSmsConfig,createHostIranSms} from './hostiran-sms.mjs';
import {readGuestRuntimeKeys} from './guest-runtime.mjs';
import {dispatchOneGuestInvite,verifyGuestInvitePool} from './guest-invite-delivery.mjs';
const role='mano_care_sms_notice_worker',root='/run/mano-client-secrets/app/sms-notice';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
function openPhone(job,key){
 if(!uuid.test(job.family_id)||typeof job.recipient_digest!=='string'||!(/^[a-f0-9]{64}$/).test(job.recipient_digest)||typeof job.phone_cipher!=='string')throw Error('SMS_NOTICE_INVALID');
 const parts=job.phone_cipher.split('.').map(v=>Buffer.from(v,'base64url'));
 if(parts.length!==3||parts[0].length!==12||parts[1].length!==16||parts[2].length>64)throw Error('SMS_NOTICE_INVALID');
 const subkey=createHmac('sha256',key).update('mano-family-phone-cipher-v1').digest();
 const decipher=createDecipheriv('aes-256-gcm',subkey,parts[0]);
 decipher.setAAD(Buffer.from(JSON.stringify([job.family_id,job.recipient_digest])));decipher.setAuthTag(parts[1]);
 const phone=normalizeIranMobile(Buffer.concat([decipher.update(parts[2]),decipher.final()]).toString('utf8'));
 if(smsRecipientDigest(phone,key)!==job.recipient_digest)throw Error('SMS_NOTICE_INVALID');
 return phone;
}
export async function dispatchOneSmsNotice(pool,provider,key){
 const client=await pool.connect();
 try{
  const {rows:[locked]}=await client.query("SELECT pg_try_advisory_lock(hashtextextended('mano-sms-notice-worker-v1',9)) AS acquired");
  if(!locked?.acquired)return 'busy';
  // A prior crash may have accepted the send. Never blindly replay.
  await client.query('SELECT mano_sms_delivery.recover_uncertain()');
  const {rows:[job]}=await client.query('SELECT * FROM mano_sms_delivery.claim()');
  if(!job)return 'idle';
  let outcome='uncertain';
  try{
   if(!uuid.test(job.id)||!uuid.test(job.case_id)||!['card','reply'].includes(job.kind))throw Error('SMS_NOTICE_INVALID');
   const to=openPhone(job,key);
   const result=await provider.dispatchNotice({kind:job.kind,to,caseId:job.kind==='card'?job.case_id:undefined,consent:true});
   if(result?.acceptedByProvider===true)outcome='accepted';
  }catch{/* No phone, code, clinical text or provider error logging. */}
  const {rows:[settled]}=await client.query('SELECT mano_sms_delivery.settle($1,$2) AS ok',[job.id,outcome]);
  if(!settled?.ok)throw Error('SMS_NOTICE_SETTLEMENT_UNAVAILABLE');
  return outcome;
 }finally{client.release(true);}
}
function readProtected(directory,name,limit=131072){
 const dir=lstatSync(directory),uid=process.getuid();
 if(!dir.isDirectory()||dir.uid!==uid||(dir.mode&0o777)!==0o700)throw Error('SMS_NOTICE_PRIVATE_CONFIG_REQUIRED');
 const fd=openSync(join(directory,name),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const s=fstatSync(fd);if(!s.isFile()||s.uid!==uid||s.nlink!==1||(s.mode&0o777)!==0o600||s.size<2||s.size>limit)throw Error('SMS_NOTICE_PRIVATE_CONFIG_REQUIRED');return readFileSync(fd,'utf8');}finally{closeSync(fd);}
}
export function readSmsNoticeConnection(env,directory=root){
 if(env.MANO_CARE_SMS_NOTICE_ENABLED!=='true'||env.MANO_CARE_EDGE_CONFIRMED!=='true'||env.MANO_CARE_MOUNTED_SECRETS_ENABLED!=='true'||
 env.MANO_CARE_DB_TRANSPORT!=='tls'||env.MANO_CARE_OPERATOR_URL||!env.MANO_CARE_DB_CA_FILE)throw Error('SMS_NOTICE_PRIVATE_CONFIG_REQUIRED');
 const config=JSON.parse(readProtected(directory,'connection.json',4096));
 if(!config||typeof config.url!=='string'||Object.keys(config).length!==1)throw Error('SMS_NOTICE_PRIVATE_CONFIG_REQUIRED');
 const url=new URL(config.url),care=new URL(env.MANO_CARE_DATABASE_URL);
 if(!['postgresql:','postgres:'].includes(url.protocol)||url.username!==role||!url.password||url.password===care.password||url.pathname!=='/mano_care'||url.search||url.hash||
 url.hostname!==care.hostname||(url.port||'5432')!==(care.port||'5432'))throw Error('SMS_NOTICE_PRIVATE_CONFIG_REQUIRED');
 const cert=readProtected(directory,'client.crt'),key=readProtected(directory,'client.key');
 if(!env.MANO_CARE_DB_CLIENT_CERT_FILE||cert.trim()===readFileSync(env.MANO_CARE_DB_CLIENT_CERT_FILE,'utf8').trim())throw Error('SMS_NOTICE_PRIVATE_CONFIG_REQUIRED');
 return {connectionString:config.url,ssl:{rejectUnauthorized:true,ca:readFileSync(env.MANO_CARE_DB_CA_FILE,'utf8'),cert,key,checkServerIdentity:(_name,certificate)=>checkServerIdentity(url.hostname,certificate)}};
}
export async function verifySmsNoticePool(pool){
 const {rows:[r]}=await pool.query(`SELECT t.ssl AND t.client_dn='CN=mano_care_sms_notice_worker' AS tls,
 current_user='mano_care_sms_notice_worker' AND current_database()='mano_care'
 AND NOT (r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolbypassrls OR r.rolreplication OR r.rolinherit)
 AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid)
 AND NOT has_database_privilege(current_user,current_database(),'CREATE')
 AND NOT has_schema_privilege(current_user,'mano_care','USAGE')
 AND has_schema_privilege(current_user,'mano_sms_delivery','USAGE')
 AND NOT has_schema_privilege(current_user,'mano_sms_delivery','CREATE')
 AND NOT EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname IN ('mano_care','mano_sms_delivery') AND c.relkind IN ('r','v','p','m')
 AND (has_table_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') OR has_any_column_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')))
 AND (SELECT count(*)=3 AND bool_and(p.prosecdef AND p.proconfig=ARRAY['search_path=pg_catalog']::text[]
 AND p.proowner<>r.oid AND p.oid IN (to_regprocedure('mano_sms_delivery.claim()'),to_regprocedure('mano_sms_delivery.settle(uuid,text)'),to_regprocedure('mano_sms_delivery.recover_uncertain()'))
 AND has_function_privilege(current_user,p.oid,'EXECUTE') AND NOT has_function_privilege('mano_care_app',p.oid,'EXECUTE')
 AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE'))
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='mano_sms_delivery') AS restricted
 FROM pg_roles r CROSS JOIN pg_stat_ssl t WHERE r.rolname=current_user AND t.pid=pg_backend_pid()`);
 if(!r?.tls||!r.restricted)throw Error('SMS_NOTICE_WORKER_GRANTS');
}
// Default off. If and only if a distinct encrypted worker role, confirmed line
// and approved canonical links are all configured, a bounded loop can run in
// the existing Liara process (no new service).
export async function prepareSmsNoticeWorker(env=process.env){
 if(env.MANO_CARE_SMS_NOTICE_ENABLED!=='true'||env.MANO_CARE_SMS_LINKS_APPROVED!=='true')return null;
 let pool;
 try{
  const config=readHostIranSmsConfig(env);
  if(!config)return null;
  const connection=readSmsNoticeConnection(env),{smsKey,guestKey}=readGuestRuntimeKeys(),{default:pg}=await import('pg');
  const provider=createHostIranSms(config,{linksApproved:true});
  pool=new pg.Pool({...connection,max:1,connectionTimeoutMillis:4000,idleTimeoutMillis:15000,statement_timeout:5000,application_name:'mano-sms-notice'});
  pool.on('error',()=>console.error('SMS notice database unavailable'));
  await verifySmsNoticePool(pool);
  const guestInviteReady=env.MANO_CARE_GUEST_INVITE_DELIVERY_ENABLED==='true'&&env.MANO_CARE_GUEST_PREVIEW_ENABLED==='true'&&env.MANO_CARE_GUEST_ISSUE_ENABLED==='true'&&await verifyGuestInvitePool(pool);
  let stop=false,timer=null,active=Promise.resolve();
  const schedule=()=>{if(!stop){timer=setTimeout(()=>{active=(async()=>{
   await dispatchOneSmsNotice(pool,provider,smsKey).catch(()=>console.error('CARE_SMS_NOTICE_UNAVAILABLE'));
   if(guestInviteReady)await dispatchOneGuestInvite(pool,provider,smsKey,guestKey).catch(()=>console.error('CARE_GUEST_INVITE_UNAVAILABLE'));
  })().finally(schedule);},10000);timer.unref();}};
  schedule();
  return {guestInviteReady,close:async()=>{stop=true;if(timer)clearTimeout(timer);await active;await pool.end();}};
 }catch{await pool?.end().catch(()=>{});return null;}
}
