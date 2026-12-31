import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, chmodSync, rmSync, unlinkSync, symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {prepareGuestRuntime, readGuestRuntimeKeys} from './guest-runtime.mjs';
const env={MANO_CARE_GUEST_PREVIEW_ENABLED:'true',MANO_CARE_EDGE_CONFIRMED:'true',MANO_CARE_SMS_PROVIDER_ENABLED:'true',MANO_CARE_SMS_PROVIDER_CONFIRMED:'true',MANO_CARE_SMS_LINKS_APPROVED:'true'};
const db={databaseTls:true};
function files(){
 const directory=mkdtempSync(join(tmpdir(),'mano-guest-runtime-'));
 writeFileSync(join(directory,'guest-runtime-keys.json'),JSON.stringify({smsKey:'ab'.repeat(32),guestKey:'cd'.repeat(32)}),{mode:0o600});
 writeFileSync(join(directory,'sms-provider.json'),JSON.stringify({username:'synthetic',password:'synthetic',token:'synthetic',from:'123456'}),{mode:0o600});
 return directory;
}
test('guest runtime defaults off and no provider call or DB query is made on disable',async()=>{
 let called=0;const pool={query:async()=>{called++;throw Error();}};
 assert.equal(await prepareGuestRuntime(pool,db,{},{}),null);
 assert.equal(called,0);
});
test('all required flags, exact private permissions and distinct keys are fail-closed',async()=>{
 const directory=files();
 try{
  const pool={query:async()=>({rows:[{ok:true}]})};
  for(const key of Object.keys(env).filter(k=>k!=='MANO_CARE_GUEST_PREVIEW_ENABLED'))
   await assert.rejects(prepareGuestRuntime(pool,db,{...env,[key]:'false'},{directory}),/CARE_GUEST_RUNTIME_UNAVAILABLE/);
  await assert.rejects(prepareGuestRuntime(pool,{databaseTls:false},env,{directory}),/CARE_GUEST_RUNTIME_UNAVAILABLE/);
  const p=join(directory,'guest-runtime-keys.json');chmodSync(p,0o644);
  assert.throws(()=>readGuestRuntimeKeys(directory),/CARE_GUEST_RUNTIME_UNAVAILABLE/);
  unlinkSync(p);symlinkSync('/dev/null',p);
  assert.throws(()=>readGuestRuntimeKeys(directory),/CARE_GUEST_RUNTIME_UNAVAILABLE/);
  unlinkSync(p);writeFileSync(p,JSON.stringify({smsKey:'ab'.repeat(32),guestKey:'ab'.repeat(32)}),{mode:0o600});
  assert.throws(()=>readGuestRuntimeKeys(directory),/CARE_GUEST_RUNTIME_UNAVAILABLE/);
 }finally{rmSync(directory,{recursive:true,force:true});}
});
test('preflight denies unsuitable grants, probes no provider, and retains issue hold',async()=>{
 const directory=files();let sent=0,queries=[];
 const pool={query:async q=>{queries.push(q);return {rows:[{ok:true}]};}};
 const fetchImpl=async()=>{sent++;throw Error('network must not be used by startup');};
 try{
  await assert.rejects(prepareGuestRuntime({query:async()=>({rows:[{ok:false}]})},db,env,{directory,fetchImpl}),/CARE_GUEST_RUNTIME_UNAVAILABLE/);
  const config=await prepareGuestRuntime(pool,db,env,{directory,fetchImpl});
  assert.equal(config.issueEnabled,false);
  assert.equal((await prepareGuestRuntime(pool,db,{...env,MANO_CARE_GUEST_ISSUE_ENABLED:'true'},{directory,fetchImpl})).issueEnabled,true);
  assert.equal(typeof config.dispatchOtp,'function');
  assert.equal(typeof config.store.read,'function');
  assert.match(queries[0],/expected_functions/);
  await config.prune();
  assert.match(queries[2],/purge_guest_handoffs/);
  assert.match(queries[3],/purge_expired_family_sms/);
  assert.equal(sent,0);
 }finally{rmSync(directory,{recursive:true,force:true});}
});
