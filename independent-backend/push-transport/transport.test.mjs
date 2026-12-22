import test from 'node:test';
import assert from 'node:assert/strict';
import {createECDH,randomBytes} from 'node:crypto';
import {createPushTransport} from './transport.mjs';
const keys=()=>{const ec=createECDH('prime256v1');ec.generateKeys();return {publicKey:ec.getPublicKey().toString('base64url'),privateKey:Buffer.concat([Buffer.alloc(32-ec.getPrivateKey().length),ec.getPrivateKey()]).toString('base64url')};};
const k=keys();
const env={MANO_CARE_PUSH_DELIVERY_ENABLED:'true',MANO_CARE_PUSH_PUBLIC_KEY:k.publicKey,MANO_CARE_PUSH_PRIVATE_KEY:k.privateKey,MANO_CARE_PUSH_SUBJECT:'mailto:synthetic@manokid.ir'};
const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic-not-a-real-device',keys:{p256dh:keys().publicKey,auth:randomBytes(16).toString('base64url')}};
const payload={version:1,type:'care-check'},options={redirect:'error',timeoutMs:5000,ttlSeconds:4};
test('encrypts a fixed generic payload with the real library and rejects redirects',async()=>{
 let calls=0;
 const send=createPushTransport(env,async(url,init)=>{
  calls++;
  assert.equal(url,subscription.endpoint);assert.equal(init.method,'POST');assert.equal(init.redirect,'error');
  assert.equal(init.credentials,'omit');assert.ok(init.signal instanceof AbortSignal);
  const headers=Object.fromEntries(Object.entries(init.headers).map(([k,v])=>[k.toLowerCase(),v]));
  assert.equal(headers['content-encoding'],'aes128gcm');assert.equal(Number(headers.ttl),4);
  assert.match(headers.authorization,/^vapid /i);
  assert.ok(Buffer.isBuffer(init.body));assert.ok(init.body.length>86);
  assert.ok(!init.body.includes(Buffer.from('care-check')));
  return new Response(null,{status:201});
 });
 assert.deepEqual(await send(subscription,payload,options),{acceptedByProvider:true});
 await assert.rejects(send({...subscription,endpoint:'https://evil.invalid/push'},payload,options));
 await assert.rejects(send(subscription,{...payload,medicine:'synthetic'},options));
 await assert.rejects(send(subscription,payload,{...options,redirect:'follow'}));
 assert.equal(calls,1);
});
test('fails closed on missing flags, mismatched keys and ambiguous transport',async()=>{
 assert.throws(()=>createPushTransport({...env,MANO_CARE_PUSH_DELIVERY_ENABLED:'false'}));
 assert.throws(()=>createPushTransport({...env,MANO_CARE_PUSH_PRIVATE_KEY:keys().privateKey}));
 assert.throws(()=>createPushTransport({...env,MANO_CARE_PUSH_SUBJECT:'mailto:x@elsewhere.invalid'}));
 for(const status of [301,400,404,410,429,500]){
  const send=createPushTransport(env,async()=>new Response(null,{status}));
  assert.deepEqual(await send(subscription,payload,options),{acceptedByProvider:false});
 }
 let attempts=0;
 const send=createPushTransport(env,async()=>{attempts++;throw Error('Synthetic failure');});
 await assert.rejects(send(subscription,payload,options),{message:'Push provider result unavailable'});
 assert.equal(attempts,1);
});
