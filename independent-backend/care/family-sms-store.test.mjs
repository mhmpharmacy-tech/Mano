import test from 'node:test';
import assert from 'node:assert/strict';
import {createDurableFamilySmsStore} from './family-sms-store.mjs';
import {deriveSmsVerification,newSmsFlow} from './family-sms-protocol.mjs';
test('persistent adapter uses only limited atomic functions and passes no plain phone/code to database',async()=>{
 const calls=[],pool={async query(sql,params){calls.push([sql,params]);return {rows:[{ok:true}]};}};
 const key=Buffer.alloc(32,7),store=createDurableFamilySmsStore(pool,key),phone='+989121234567',flow=newSmsFlow();
 const issued=await store.issue({purpose:'guest-preview',role:'guest',phone,flow,consent:true});
 const code=issued.delivery.text.match(/\b\d{8}\b/)[0];assert.equal(issued.delivery.to,phone);
 assert.match(calls[0][0],/issue_family_sms_challenge/);
 assert.equal(calls[0][1].includes(phone),false);assert.equal(calls[0][1].includes(code),false);
 const proof=deriveSmsVerification({id:issued.id,purpose:'guest-preview',phone,flow,code,key});
 assert.deepEqual(calls[0][1],[issued.id,'guest-preview',proof.recipientDigest,proof.flowDigest,proof.codeDigest]);
 assert.equal(await store.settle(issued.id,true),true);
 assert.equal(await store.verify({id:issued.id,purpose:'guest-preview',phone,flow,code}),true);
 assert.deepEqual(calls[2][1],calls[0][1]);
 await store.verify({id:issued.id,purpose:'guest-preview',phone,flow,code:'bad'});
 assert.deepEqual(calls[3][1],[issued.id,'guest-preview',null,null,null]);
});
