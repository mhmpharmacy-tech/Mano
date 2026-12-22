import test from 'node:test';
import assert from 'node:assert/strict';
import {createECDH} from 'node:crypto';
import {pushWorkerConfig,verifyPushWorker,runPushLoop} from './worker.mjs';
import {createPushTransport} from './transport.mjs';
import {sealPushSubscription} from '../care/push-subscription.mjs';

const ec=createECDH('prime256v1');ec.generateKeys();
const key=Buffer.alloc(32,9);
const env={MANO_CARE_PUSH_WORKER_ENABLED:'true',MANO_CARE_PUSH_DELIVERY_ENABLED:'true',MANO_CARE_PUSH_REGISTRATION_ENABLED:'true',MANO_CARE_PUSH_ENCRYPTION_KEY:key.toString('hex'),MANO_CARE_PUSH_DATABASE_URL:'postgresql://mano_care_push_worker:synthetic@localhost/mano_care',MANO_CARE_PUSH_PUBLIC_KEY:ec.getPublicKey().toString('base64url'),MANO_CARE_PUSH_PRIVATE_KEY:Buffer.concat([Buffer.alloc(32-ec.getPrivateKey().length),ec.getPrivateKey()]).toString('base64url'),MANO_CARE_PUSH_SUBJECT:'mailto:synthetic@manokid.ir'};
test('worker is default off and requires its own database role and key',()=>{
 assert.throws(()=>pushWorkerConfig({}));
 for(const flag of ['MANO_CARE_PUSH_WORKER_ENABLED','MANO_CARE_PUSH_DELIVERY_ENABLED','MANO_CARE_PUSH_REGISTRATION_ENABLED'])assert.throws(()=>pushWorkerConfig({...env,[flag]:'false'}));
 assert.throws(()=>pushWorkerConfig({...env,MANO_CARE_PUSH_DATABASE_URL:env.MANO_CARE_PUSH_DATABASE_URL.replace('mano_care_push_worker','mano_care_app')}));
 assert.throws(()=>pushWorkerConfig({...env,MANO_CARE_PUSH_ENCRYPTION_KEY:'bad'}));
 assert.deepEqual(pushWorkerConfig(env).key,key);
});
test('startup checks reject unsuitable database and permissions',async()=>{
 await verifyPushWorker({query:async sql=>{assert.match(sql,/pg_stat_ssl/);assert.match(sql,/has_any_column_privilege/);assert.match(sql,/has_function_privilege/);return {rows:[{ok:true}]};}});
 for(const rows of [[],[{ok:false}],[{ok:null}]])await assert.rejects(verifyPushWorker({query:async()=>({rows})}));
});
test('worker connects claim, verified subscription and encrypted transport without live network',async()=>{
 const device=createECDH('prime256v1');device.generateKeys();
 const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic-worker',keys:{p256dh:device.getPublicKey().toString('base64url'),auth:Buffer.alloc(16,1).toString('base64url')}};
 const session='a'.repeat(64);
 const sealed=sealPushSubscription({...subscription,consent:true},session,key);
 const job={session_digest:session,subscription_cipher:sealed.subscriptionCipher,endpoint_digest:sealed.endpointDigest,valid_until:new Date(Date.now()+60000).toISOString()};
 let queries=0,releases=0,sends=0,pauses=0;
 const controller=new AbortController();
 const pool={connect:async()=>({query:async sql=>{assert.equal(sql,'SELECT * FROM mano_care.push_claim()');return {rows:++queries===1?[job]:[]};},release:destroy=>{assert.equal(destroy,true);releases++;}})};
 const send=createPushTransport(env,async(url,init)=>{sends++;assert.equal(url,subscription.endpoint);assert.equal(init.redirect,'error');assert.ok(Buffer.isBuffer(init.body));assert.ok(!init.body.includes(Buffer.from('care-check')));return new Response(null,{status:201});});
 await runPushLoop(pool,send,key,controller.signal,{pause:async ms=>{pauses++;if(pauses===1)assert.equal(ms,1000);else{assert.equal(ms,10000);controller.abort();}},onError:()=>assert.fail('Unexpected worker error')});
 assert.deepEqual([queries,releases,sends,pauses],[2,2,1,2]);
});
test('shutdown prevents more claims and worker does not retry a failed attempt immediately',async()=>{
 const controller=new AbortController();let claims=0,errors=0;
 await runPushLoop({},()=>{},key,controller.signal,{dispatch:async()=>{claims++;throw Error('Synthetic failure');},pause:async ms=>{assert.equal(ms,10000);controller.abort();},onError:()=>errors++});
 assert.deepEqual([claims,errors],[1,1]);
});
