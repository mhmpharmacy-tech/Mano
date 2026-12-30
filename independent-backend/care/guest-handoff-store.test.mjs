import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuestHandoffStore} from './guest-handoff-store.mjs';
import {newSmsFlow} from './family-sms-protocol.mjs';
import {composeCareInstructions} from '../../src/domain/careHandover.ts';
test('guest adapter sends encrypted data through bounded DB functions and returns no account',async()=>{
 const staff={id:'20000000-0000-0000-0000-000000000001',label:'Synthetic pharmacist',role:'pharmacist',pharmacy_id:'10000000-0000-0000-0000-000000000001'};
 const key=Buffer.alloc(32,4),guestKey=Buffer.alloc(32,5),phone='+989121234567',flow=newSmsFlow();
 const review={mode:'liquid',source:'Synthetic test only',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:{weightKg:'10',labelMg:'10',labelMl:'1',enteredMg:'5',enteredMl:'0.5'},patientSnapshot:{ageMonths:36,weightGrams:10000,weightDate:'2026-01-01',ageDate:'2026-01-01'}};
 const card={medicine:'Synthetic medication fixture',strength:'Synthetic strength',instructions:composeCareInstructions('liquid','Synthetic fixture directions only','5','0.5'),followUp:'Synthetic test only',attested:true,review};
 let envelope,challenge,sessionDigest;
 const calls=[];
 const pool={async query(sql,params=[]){
  calls.push([sql,params]);
  if(sql.includes('mano_care.actor()'))return {rows:[staff]};
  if(sql.includes('issue_guest_handoff_retry')){if(!envelope)envelope=params;return {rows:[{ok:envelope[0]===params[0]&&envelope[5]===params[5]}]};}
  if(sql.includes('guest_handoff_destination'))return {rows:params[0]===envelope[0]?[{recipient_digest:envelope[1],phone_cipher:envelope[2],issuer_id:staff.id,pharmacy_id:staff.pharmacy_id}]:[]};
  if(sql.includes('issue_family_sms_challenge')){challenge=params;return {rows:[{ok:true}]};}
  if(sql.includes('bind_guest_sms_challenge')||sql.includes('settle_family_sms_challenge'))return {rows:[{ok:true}]};
  if(sql.includes('redeem_guest_sms')){const valid=params[0]===envelope[0]&&params[1]===challenge[0]&&params[2]===challenge[2]&&params[3]===challenge[3]&&params[4]===challenge[4]&&!sessionDigest;if(valid)sessionDigest=params[5];return {rows:[{ok:valid}]};}
  if(sql.includes('read_guest_handoff'))return {rows:params[0]===envelope[0]&&params[1]===sessionDigest?[{card_cipher:envelope[3],issuer_id:staff.id,pharmacy_id:staff.pharmacy_id,issued_at:'synthetic'}]:[]};
  throw Error('Unexpected query');
 }};
 const store=createGuestHandoffStore(pool,key,guestKey);
 const requestId='30000000-0000-0000-0000-000000000001';
 const issued=await store.issue(pool,{phone,card,consent:'guest-sms-v1',requestId});
 const retry=await store.issue(pool,{phone,card,consent:'guest-sms-v1',requestId});assert.equal(retry.locator,issued.locator);
 await assert.rejects(store.issue(pool,{phone,card:{...card,followUp:'Changed synthetic follow-up'},consent:'guest-sms-v1',requestId}));
 const pending=await store.begin({locator:issued.locator,flow});
 const code=pending.delivery.text.match(/\b\d{8}\b/)[0];
 await store.settle(pending.id,true);
 assert.equal(await store.redeem({locator:issued.locator,id:pending.id,flow,code:code==='00000000'?'11111111':'00000000'}),null);
 const view=await store.redeem({locator:issued.locator,id:pending.id,flow,code});assert.ok(view.session);
 assert.equal(await store.redeem({locator:issued.locator,id:pending.id,flow,code}),null);
 assert.equal(await store.read({locator:issued.locator,session:newSmsFlow()}),null);
 assert.equal((await store.read({locator:issued.locator,session:view.session})).card.instructions,card.instructions);
 const saved=JSON.stringify(calls);
 assert.ok(!saved.includes(phone)&&!saved.includes('Synthetic medication fixture')&&!saved.includes(issued.locator)&&!saved.includes(view.session));
});
