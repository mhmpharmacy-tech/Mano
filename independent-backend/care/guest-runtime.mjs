// Optional real-runtime adapter, never a provider send on startup.
// Guest issue requires a separate explicit switch after directory/revocation preflight.
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createGuestHandoffStore } from './guest-handoff-store.mjs';
import { readHostIranSmsConfig, createHostIranSms } from './hostiran-sms.mjs';
const root='/run/mano-client-secrets/app', invalid=()=>new Error('CARE_GUEST_RUNTIME_UNAVAILABLE');
const permissionSql=readFileSync(new URL('./guest-runtime-preflight.sql',import.meta.url),'utf8');

export function readGuestRuntimeKeys(directory=root){
 let fd;
 try{
  const dir=lstatSync(directory),uid=process.getuid();
  if(!dir.isDirectory()||dir.uid!==uid||(dir.mode&0o777)!==0o700)throw invalid();
  fd=openSync(join(directory,'guest-runtime-keys.json'),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  const stat=fstatSync(fd);
  if(!stat.isFile()||stat.uid!==uid||stat.nlink!==1||(stat.mode&0o777)!==0o600||stat.size<2||stat.size>512)throw invalid();
  const x=JSON.parse(readFileSync(fd,'utf8'));
  if(!x||Object.keys(x).length!==2||!['smsKey','guestKey'].every(k=>typeof x[k]==='string'&&/^[a-f0-9]{64}$/.test(x[k]))||x.smsKey===x.guestKey)throw invalid();
  return {smsKey:Buffer.from(x.smsKey,'hex'),guestKey:Buffer.from(x.guestKey,'hex')};
 }catch{throw invalid();}finally{if(fd!==undefined)closeSync(fd);}
}

export async function prepareGuestRuntime(pool,status,env=process.env,{directory=root,fetchImpl=globalThis.fetch}={}){
 if(env.MANO_CARE_GUEST_PREVIEW_ENABLED!=='true')return null;
 // Independent explicit live flags, authenticated DB TLS, same provider account.
 if(status?.databaseTls!==true||env.MANO_CARE_EDGE_CONFIRMED!=='true'||
    env.MANO_CARE_SMS_PROVIDER_ENABLED!=='true'||env.MANO_CARE_SMS_PROVIDER_CONFIRMED!=='true'||
    env.MANO_CARE_SMS_LINKS_APPROVED!=='true')throw invalid();
 try{
  const keys=readGuestRuntimeKeys(directory);
  const providerConfig=readHostIranSmsConfig(env,directory);
  if(!providerConfig)throw invalid();
  const {rows}=await pool.query(permissionSql);
  if(rows.length!==1||rows[0]?.ok!==true)throw invalid();
  const provider=createHostIranSms(providerConfig,{fetchImpl,linksApproved:true});
  const store=createGuestHandoffStore(pool,keys.smsKey,keys.guestKey);
  return {store,dispatchOtp:provider.dispatchOtp,issueEnabled:env.MANO_CARE_GUEST_ISSUE_ENABLED==='true',
   async prune(){await pool.query('SELECT mano_care.purge_guest_handoffs()');await pool.query('SELECT mano_care.purge_expired_family_sms()');}};
 }catch{throw invalid();}
}
