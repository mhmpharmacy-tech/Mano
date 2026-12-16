import {pathToFileURL} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
import {createPushTransport} from './transport.mjs';
import {dispatchOnePush} from '../care/push-dispatch.mjs';

// Worker-only configuration. Never use the web runtime or owner database role.
export function pushWorkerConfig(env){
  if(env.MANO_CARE_PUSH_WORKER_ENABLED!=='true'||env.MANO_CARE_PUSH_DELIVERY_ENABLED!=='true'||env.MANO_CARE_PUSH_REGISTRATION_ENABLED!=='true')throw Error('Push worker disabled');
  if(!/^[a-f0-9]{64}$/.test(env.MANO_CARE_PUSH_ENCRYPTION_KEY??''))throw Error('Push encryption key required');
  const url=new URL(env.MANO_CARE_PUSH_DATABASE_URL);
  if(!['postgres:','postgresql:'].includes(url.protocol)||url.username!=='mano_care_push_worker'||url.pathname!=='/mano_care'||!url.password||url.search||url.hash)throw Error('Dedicated push database role required');
  return {url:url.href,key:Buffer.from(env.MANO_CARE_PUSH_ENCRYPTION_KEY,'hex'),caFile:env.MANO_CARE_PUSH_DB_CA_FILE};
}
export async function verifyPushWorker(pool){
  const {rows:[role]}=await pool.query(`SELECT current_user='mano_care_push_worker' AND current_database()='mano_care'
    AND rolcanlogin AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls OR rolreplication)
    AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=pg_roles.oid)
    AND NOT has_database_privilege(current_user,current_database(),'CREATE')
    AND NOT has_schema_privilege(current_user,'mano_care','CREATE')
    AND has_function_privilege(current_user,'mano_care.push_claim()','EXECUTE')
    AND NOT EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='mano_care' AND c.relkind IN ('r','p','v','m','f')
       AND (has_any_column_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')
         OR has_table_privilege(current_user,c.oid,'DELETE,TRUNCATE,TRIGGER')))
    AND NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='mano_care' AND p.oid<>'mano_care.push_claim()'::regprocedure
      AND has_function_privilege(current_user,p.oid,'EXECUTE'))
    AND EXISTS(SELECT 1 FROM pg_stat_ssl WHERE pid=pg_backend_pid() AND ssl)
    AS ok FROM pg_roles WHERE rolname=current_user`);
  if(role?.ok!==true)throw Error('Push worker privileges or TLS unsuitable');
}
// A bounded, serial loop: stop accepting new work at shutdown; never replay a claim.
export async function runPushLoop(pool,send,key,signal,{pause=sleep,dispatch=dispatchOnePush,onError=()=>console.error('CARE_PUSH_WORKER_UNAVAILABLE')}={}){
  while(!signal.aborted){
    let outcome='idle';
    try{outcome=await dispatch(pool,send,key);}catch{onError();}
    if(signal.aborted)break;
    try{await pause(outcome==='accepted'?1000:10000,undefined,{signal});}
    catch(error){if(!signal.aborted)throw error;}
  }
}
export async function startPushWorker(env=process.env){
  const config=pushWorkerConfig(env),send=createPushTransport(env);
  const {connectDatabase}=await import('../care/database.mjs');
  // Deliberately require authenticated TLS, with no plaintext fallback.
  const pool=connectDatabase(config.url,config.caFile,true,{MANO_CARE_OPERATOR_TRANSPORT:'tls'});
  const controller=new AbortController(),stop=()=>controller.abort();
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
  try{
    await verifyPushWorker(pool);
    await runPushLoop(pool,send,config.key,controller.signal);
  }finally{
    process.removeListener('SIGTERM',stop);process.removeListener('SIGINT',stop);
    await pool.end();
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  startPushWorker().catch(()=>{console.error('CARE_PUSH_WORKER_START_FAILED');process.exitCode=1;});
}
