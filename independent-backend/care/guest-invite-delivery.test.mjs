import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {guestDigest,sealGuestHandoff} from './guest-card-envelope.mjs';
import {smsRecipientDigest} from './family-sms-protocol.mjs';
import {dispatchOneGuestInvite,prepareGuestInviteQueue,verifyGuestInvitePool} from './guest-invite-delivery.mjs';
import {issueConfirmedGuestCard,guestInviteAvailable} from './guest-issue-route.mjs';
import {composeCareInstructions} from '../../src/domain/careHandover.ts';
const issuer='20000000-0000-4000-8000-000000000001',pharmacy='10000000-0000-4000-8000-000000000001',requestId='30000000-0000-4000-8000-000000000001';
const smsKey=Buffer.alloc(32,4),guestKey=Buffer.alloc(32,5),phone='+989120000000';
const review={mode:'liquid',source:'Synthetic test only',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:{weightKg:'10',labelMg:'10',labelMl:'1',enteredMg:'5',enteredMl:'0.5'},patientSnapshot:{ageMonths:36,weightGrams:10000,weightDate:'2026-01-01',ageDate:'2026-01-01'}};
const card={medicine:'Synthetic medication fixture',strength:'Synthetic strength',instructions:composeCareInstructions('liquid','Synthetic fixture directions only','5','0.5'),followUp:'Synthetic test only',attested:true,review};
const locator=createHmac('sha256',guestKey).update(JSON.stringify(['guest-invite-v1',issuer,pharmacy,requestId])).digest('base64url'),digest=guestDigest(locator);
const sealed=sealGuestHandoff({phone,card,role:'pharmacist',consent:'guest-sms-v1',key:guestKey,issuerLabel:'Synthetic issuer',context:{locatorDigest:digest,issuerId:issuer,pharmacyId:pharmacy}});
const row={locator_digest:digest,request_id:requestId,issuer_id:issuer,pharmacy_id:pharmacy,recipient_digest:smsRecipientDigest(phone,smsKey),phone_cipher:sealed.phoneCipher};
test('worker derives exact opaque locator, verifies encrypted phone, sends only fixed invite',async()=>{
 const log=[],calls=[];let destroyed=false;
 function fixture(job,accepted){
  const c={async query(sql,args){log.push({sql,args});if(sql.includes('pg_try_advisory_lock'))return {rows:[{acquired:true}]};if(sql.includes('claim()'))return {rows:job?[job]:[]};if(sql.includes('settle('))return {rows:[{ok:true}]};return {rows:[]};},release(force){destroyed=force;}};
  return {pool:{connect:async()=>c},provider:{dispatchGuestInvite:async data=>{calls.push(data);return {acceptedByProvider:accepted};}}};
 }
 let x=fixture(row,true);assert.equal(await dispatchOneGuestInvite(x.pool,x.provider,smsKey,guestKey),'accepted');
 assert.deepEqual(calls,[{to:phone,locator,consent:true}]);assert.deepEqual(log.at(-1).args,[digest,'accepted']);assert.equal(destroyed,true);
 assert.ok(!JSON.stringify(log).includes(locator)&&!JSON.stringify(log).includes(phone)&&!JSON.stringify(log).includes(card.medicine));
 x=fixture({...row,request_id:'30000000-0000-4000-8000-000000000002'},true);
 assert.equal(await dispatchOneGuestInvite(x.pool,x.provider,smsKey,guestKey),'uncertain');assert.equal(calls.length,1);
 x=fixture({...row,recipient_digest:'a'.repeat(64)},true);
 assert.equal(await dispatchOneGuestInvite(x.pool,x.provider,smsKey,guestKey),'uncertain');assert.equal(calls.length,1);
 x=fixture(row,false);assert.equal(await dispatchOneGuestInvite(x.pool,x.provider,smsKey,guestKey),'uncertain');assert.deepEqual(log.at(-1).args,[digest,'uncertain']);
 x=fixture(null,true);assert.equal(await dispatchOneGuestInvite(x.pool,x.provider,smsKey,guestKey),'idle');assert.equal(calls.length,2);
});
test('explicit automatic mode only queues in issue transaction; no raw link returned on auto, no fallback on uncertainty',async()=>{
 const calls=[],config={issueEnabled:true,dispatchOtp:async()=>{throw Error('must not send');},store:{begin:async()=>null,settle:async()=>false,redeem:async()=>null,read:async()=>null,issue:async()=>({locator,recipient:phone})}};
 const actor={role:'pharmacist',pharmacy_id:pharmacy},body={phone,card,consent:'guest-sms-v1',requestId,delivery:'sms'};
 assert.equal(guestInviteAvailable(config),false);await assert.rejects(issueConfirmedGuestCard({},actor,body,config));
 const queue={...config,queueInvite:async(client,value,id)=>{calls.push([client,value,id]);return 'uncertain';}},client={synthetic:true};
 assert.equal(guestInviteAvailable(queue),true);
 await assert.rejects(issueConfirmedGuestCard(client,{role:'family'},body,queue));
 await assert.rejects(issueConfirmedGuestCard(client,actor,{...body,consent:'missing'},queue));
 assert.deepEqual(await issueConfirmedGuestCard(client,actor,body,queue),{delivery:'uncertain'});assert.deepEqual(calls,[[client,locator,requestId]]);
 await assert.rejects(issueConfirmedGuestCard(client,actor,body,{...queue,queueInvite:async()=>null}));
 assert.equal(await prepareGuestInviteQueue({},false),null);
 assert.equal(await prepareGuestInviteQueue({query:async()=>({rows:[{ok:false}]})},true),null);
 assert.equal(await verifyGuestInvitePool({query:async()=>({rows:[{ok:false}]})}),false);
});
