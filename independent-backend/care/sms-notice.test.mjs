import test from 'node:test';
import assert from 'node:assert/strict';
import {createCipheriv,createHmac} from 'node:crypto';
import {smsRecipientDigest} from './family-sms-protocol.mjs';
import {dispatchOneSmsNotice,prepareSmsNoticeWorker,verifySmsNoticePool} from './sms-notice-worker.mjs';
import {createSmsNoticeConsent} from './sms-notice-consent.mjs';
const key=Buffer.alloc(32,5),phone='+989120000000',family='00000000-0000-4000-8000-000000000001',caseId='00000000-0000-4000-8000-000000000002',id='00000000-0000-4000-8000-000000000003';
const recipient=smsRecipientDigest(phone,key),iv=Buffer.alloc(12,7);
const cipher=createCipheriv('aes-256-gcm',createHmac('sha256',key).update('mano-family-phone-cipher-v1').digest(),iv);
cipher.setAAD(Buffer.from(JSON.stringify([family,recipient])));
const ciphertext=Buffer.concat([cipher.update(phone,'utf8'),cipher.final()]);
const sealed=[iv,cipher.getAuthTag(),ciphertext].map(x=>x.toString('base64url')).join('.');
const job={id,family_id:family,case_id:caseId,kind:'card',phone_cipher:sealed,recipient_digest:recipient};
function workerFixture(jobValue,accepted=true){
 const log=[],calls=[];let destroyed=false;
 const client={async query(sql,args){log.push({sql,args});if(sql.includes('pg_try_advisory_lock'))return {rows:[{acquired:true}]};if(sql.includes('claim()'))return {rows:jobValue?[jobValue]:[]};if(sql.includes('settle('))return {rows:[{ok:true}]};return {rows:[]};},release(force){destroyed=force;}};
 const pool={async connect(){return client;}};
 const provider={async dispatchNotice(notice){calls.push(notice);return {acceptedByProvider:accepted};}};
 return {log,calls,pool,provider,get destroyed(){return destroyed;}};
}
test('default-off worker and exact TLS role preflight',async()=>{
 assert.equal(await prepareSmsNoticeWorker({}),null);
 await assert.rejects(verifySmsNoticePool({query:async()=>({rows:[{tls:false,restricted:true}]})}));
 await assert.rejects(verifySmsNoticePool({query:async()=>({rows:[{tls:true,restricted:false}]})}));
 await verifySmsNoticePool({query:async()=>({rows:[{tls:true,restricted:true}]})});
});
test('one committed bounded generic card notice, no clinical message, provider acceptance not delivery',async()=>{
 const x=workerFixture(job);assert.equal(await dispatchOneSmsNotice(x.pool,x.provider,key),'accepted');
 assert.deepEqual(x.calls,[{kind:'card',to:phone,caseId,consent:true}]);assert.ok(x.log.some(e=>e.sql.includes('recover_uncertain')));
 assert.deepEqual(x.log.at(-1).args,[id,'accepted']);assert.equal(x.destroyed,true);
});
test('reply contains no case target, wrong ciphertext fails closed, rejection uncertain',async()=>{
 const reply=workerFixture({...job,kind:'reply'},false);assert.equal(await dispatchOneSmsNotice(reply.pool,reply.provider,key),'uncertain');
 assert.deepEqual(reply.calls,[{kind:'reply',to:phone,caseId:undefined,consent:true}]);assert.deepEqual(reply.log.at(-1).args,[id,'uncertain']);
 const wrong=workerFixture({...job,family_id:caseId});assert.equal(await dispatchOneSmsNotice(wrong.pool,wrong.provider,key),'uncertain');assert.equal(wrong.calls.length,0);assert.equal(wrong.destroyed,true);
 const idle=workerFixture(null);assert.equal(await dispatchOneSmsNotice(idle.pool,idle.provider,key),'idle');assert.equal(idle.calls.length,0);
});
test('consent is independently scoped and revoke allowed even when delivery off',async()=>{
 const log=[];let enabled=true;const context=id;
 const client={async query(sql,args){log.push(sql);if(sql.includes('mano_care.actor'))return {rows:[{id:family,context,role:'family'}]};if(sql.includes('set_family_sms_notice_preference'))enabled=args[0];if(sql.includes('family_sms_notice_preference()'))return {rows:[{preference:{verified:true,enabled}}]};return {rows:[]};},release(){}};
 const svc=createSmsNoticeConsent({async connect(){return client;}},false),session='x'.repeat(43);
 await assert.rejects(svc.set(session,context,true),e=>e.status===503);
 await assert.rejects(svc.set(session,'wrong',false),e=>e.status===403);
 assert.deepEqual(await svc.set(session,context,false),{verified:true,enabled:false,deliveryAvailable:false});
});
