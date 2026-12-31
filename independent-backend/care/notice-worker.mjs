import { pathToFileURL } from 'node:url';
import { connectDatabase } from './database.mjs';
import { familyKey, decryptEmail, emailLookup } from './family-crypto.mjs';
import { createCareNoticeMailer } from './care-notice-mailer.mjs';

// A single dedicated connection owns the global, family and case session locks.
// Never return that connection to a reusable pool; a crash leaves an ambiguous
// sending event, which is deliberately not replayed.
export async function dispatchOneNotice(pool,send,key,directCardLinks=false){
  const client=await pool.connect();
  try{
    const {rows:[lock]}=await client.query("SELECT pg_try_advisory_lock(hashtextextended('mano-notice-worker-v1',9)) AS acquired");
    if(!lock?.acquired)return 'busy';
    await client.query('SELECT mano_care.notice_recover_uncertain()');
    const {rows:[job]}=await client.query('SELECT * FROM mano_care.notice_claim()');
    if(!job)return 'idle';
    let outcome='uncertain';
    try{
      const email=decryptEmail(job.email_cipher,job.family_id,key);
      if(emailLookup(email,key)!==job.email_lookup)throw Error('Notice binding mismatch');
      const target=directCardLinks&&['card','replacement'].includes(job.kind)
        ? (await client.query('SELECT mano_care.notice_card_target($1) AS id',[job.id])).rows[0]?.id
        : null;
      const result=target ? await send(email,job.kind,target) : await send(email,job.kind);
      if(result?.acceptedByProvider===true)outcome='accepted';
    }catch{/* No recipient, credentials, SMTP response or clinical information in logs. */}
    const {rows:[settled]}=await client.query('SELECT mano_care.notice_settle($1,$2) AS ok',[job.id,outcome]);
    if(!settled?.ok)throw Error('Notice settlement unavailable');
    return outcome;
  }finally{client.release(true);}
}
export async function startNoticeWorker(env=process.env){
  if(env.MANO_CARE_NOTICE_WORKER_ENABLED!=='true'||env.MANO_CARE_NOTICE_EMAIL_ENABLED!=='true')throw Error('Notice worker disabled');
  const url=new URL(env.MANO_CARE_NOTICE_DATABASE_URL);
  if(url.username!=='mano_care_notice_worker')throw Error('Dedicated notice worker role required');
  const key=familyKey(env),send=createCareNoticeMailer(env);
  // Independent transport opt-in; no operator URL or implicit plaintext fallback.
  const pool=connectDatabase(url.href,env.MANO_CARE_NOTICE_DB_CA_FILE,true,{
    MANO_CARE_OPERATOR_TRANSPORT:env.MANO_CARE_NOTICE_DB_TRANSPORT,
    MANO_CARE_OPERATOR_DB_CLIENT_CERT_FILE:env.MANO_CARE_NOTICE_DB_CLIENT_CERT_FILE,
    MANO_CARE_OPERATOR_DB_CLIENT_KEY_FILE:env.MANO_CARE_NOTICE_DB_CLIENT_KEY_FILE,
    MANO_CARE_ACCEPT_UNENCRYPTED_OPERATOR_DB:env.MANO_CARE_NOTICE_ACCEPT_UNENCRYPTED_DB,
  });
  try{
    const {rows:[role]}=await pool.query(`SELECT current_user='mano_care_notice_worker' AND current_database()='mano_care'
      AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls OR rolreplication)
      AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=pg_roles.oid)
      AND NOT has_database_privilege(current_user,current_database(),'CREATE')
      AND NOT has_schema_privilege(current_user,'mano_care','CREATE')
      AND NOT has_any_column_privilege(current_user,'mano_care.accounts','SELECT,INSERT,UPDATE')
      AND NOT has_any_column_privilege(current_user,'mano_care.sessions','SELECT,INSERT,UPDATE')
      AND NOT has_any_column_privilege(current_user,'mano_care.children','SELECT,INSERT,UPDATE')
      AND NOT has_any_column_privilege(current_user,'mano_care.cases','SELECT,INSERT,UPDATE')
      AND NOT has_table_privilege(current_user,'mano_care.notice_outbox','SELECT,INSERT,UPDATE,DELETE')
      AND NOT has_table_privilege(current_user,'mano_care.notice_email_consent','SELECT,INSERT,UPDATE,DELETE')
      AND NOT has_any_column_privilege(current_user,'mano_care.cards','SELECT,INSERT,UPDATE')
      AND NOT has_any_column_privilege(current_user,'mano_care.family_email_bindings','SELECT,INSERT,UPDATE')
      AS ok FROM pg_roles WHERE rolname=current_user`);
    if(!role?.ok)throw Error('Notice worker grants unsuitable');
    const directCardLinks=env.MANO_CARE_NOTICE_DIRECT_CARD_LINKS_ENABLED==='true';
    if(directCardLinks){
      const {rows:[link]}=await pool.query("SELECT CASE WHEN to_regprocedure('mano_care.notice_card_target(uuid)') IS NULL THEN false ELSE has_function_privilege(current_user,'mano_care.notice_card_target(uuid)','EXECUTE') END AS ok");
      if(!link?.ok)throw Error('Direct card notice migration required');
    }
    let stopped=false;
    const stop=()=>{stopped=true;};
    process.once('SIGTERM',stop);process.once('SIGINT',stop);
    try{
      while(!stopped){
        let status='idle';
        try{status=await dispatchOneNotice(pool,send,key,directCardLinks);}
        catch{console.error('CARE_NOTICE_WORKER_UNAVAILABLE');}
        if(!stopped)await new Promise(resolve=>setTimeout(resolve,status==='accepted'?1000:10000));
      }
    }finally{process.removeListener('SIGTERM',stop);process.removeListener('SIGINT',stop);}
  }finally{await pool.end();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  startNoticeWorker().catch(()=>{console.error('CARE_NOTICE_WORKER_START_FAILED');process.exitCode=1;});
}
