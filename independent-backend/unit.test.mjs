import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {bearer,databaseOptions,digest,sameToken,validProfile,validShare} from './policy.mjs';
const token=()=>randomBytes(32).toString('base64url');
test('session token and deployment gate reject malformed or mismatched credentials',()=>{
  const a=token(),b=token();
  assert.equal(bearer('Bearer '+a),a);
  assert.equal(bearer('Bearer '+a+' '),null);
  assert.equal(sameToken(a,a),true);assert.equal(sameToken(a,b),false);
  assert.equal(sameToken(undefined,a),false);assert.equal(digest(a).length,64);
});
test('synthetic profiles forbid arbitrary data, ownership claims and invalid ages',()=>{
  assert.ok(validProfile({alias:'demo-alpha',ageMonths:23}));
  for(const body of [{alias:'demo-alpha',ageMonths:23,ownerId:'x'},{alias:'real name',ageMonths:23},
    {alias:'demo-alpha',ageMonths:-1},{alias:'demo-alpha',ageMonths:216},{alias:'demo-alpha',ageMonths:2.4},
    {alias:'demo-alpha',ageMonths:23,allergies:'x'},null]) assert.ok(!validProfile(body));
});
test('explicit versioned consent only',()=>{
  const pharmacyId='00000000-0000-0000-0000-000000000001';
  assert.ok(validShare({pharmacyId,consent:'synthetic-v1'}));
  assert.ok(!validShare({pharmacyId,consent:true}));
  assert.ok(!validShare({pharmacyId,consent:'synthetic-v1',role:'admin'}));
});
test('runtime rejects admin credentials, wrong databases, and SSL override in URI',()=>{
  const url='postgresql://mano_stage_app:fake@mano-db:5432/mano_stage';
  const e={MANO_STAGE_DATABASE_URL:url,MANO_STAGE_DB_TLS:'private-test'};
  assert.equal(databaseOptions(e).ssl,false);
  assert.deepEqual(databaseOptions({...e,MANO_STAGE_DB_TLS:'verify-full'}).ssl,{rejectUnauthorized:true});
  for(const u of [url.replace('mano_stage_app','root'),url.replace('/mano_stage','/postgres'),url+'?sslmode=disable',url.replace('mano-db','example.com')])
    assert.throws(()=>databaseOptions({...e,MANO_STAGE_DATABASE_URL:u}));
  assert.throws(()=>databaseOptions({MANO_STAGE_DATABASE_URL:url}));
});

import {freezeCounselingEvidence,assessCounselingReview} from './care/clinical-evidence-review.mjs';
test('clinical review packet is content-bound, independently reviewed and never grants release',()=>{
 const ids=['administration','food','missed','interactions','adverse','urgent','storage','followup'];
 const input={revision:'synthetic-v1',product:'synthetic package',identity:'synthetic identity',label:'synthetic label',sections:Object.fromEntries(ids.map(id=>[id,{status:'documented',note:'synthetic note',source:'synthetic source'}]))};
 const snapshot=freezeCounselingEvidence(input);assert.ok(snapshot);assert.equal(snapshot.sha256.length,64);
 assert.equal(freezeCounselingEvidence({...input,sections:Object.fromEntries(Object.entries(input.sections).reverse())}).sha256,snapshot.sha256);
 assert.notEqual(freezeCounselingEvidence({...input,label:'changed'}).sha256,snapshot.sha256);
 assert.equal(freezeCounselingEvidence({...input,approved:true}),null);
 assert.equal(freezeCounselingEvidence({...input,sections:{...input.sections,food:{status:'not_applicable',note:'synthetic reason',source:''}}}),null);
 const actor=n=>({accountId:'00000000-0000-0000-0000-00000000000'+n,role:'pharmacist',verified:true,active:true});
 const nowMs=2000;
 const review=n=>({actor:actor(n),sha256:snapshot.sha256,decision:'accept_for_further_review',reviewedAtMs:1000,reviewDueMs:3000,rationale:'synthetic independent review'});
 const base={snapshot,author:actor(1),first:review(2),second:review(3),nowMs};
 const cases=[
 [base,'PACKET_COMPLETE_NOT_AUTHORIZED'],
 [{...base,second:null},'PENDING_INDEPENDENT_REVIEW'],
 [{...base,second:review(2)},'REVIEWER_NOT_INDEPENDENT'],
 [{...base,first:review(1)},'REVIEWER_NOT_INDEPENDENT'],
 [{...base,second:{...review(3),actor:{...actor(3),active:false}}},'INVALID_REVIEW'],
 [{...base,second:{...review(3),sha256:'0'.repeat(64)}},'INVALID_REVIEW'],
 [{...base,second:{...review(3),reviewedAtMs:3000,reviewDueMs:4000}},'INVALID_REVIEW'],
 [{...base,second:{...review(3),decision:'reject'}},'REJECTED'],
 [{...base,nowMs:3000},'REVIEW_EXPIRED'],
 [{...base,snapshot:{...snapshot,evidence:{...snapshot.evidence,label:'changed'}}},'INVALID_EVIDENCE'],
 [{...base,snapshot:freezeCounselingEvidence({...input,sections:{...input.sections,food:{status:'unknown',note:'',source:''}}})},'INCOMPLETE_EVIDENCE']
 ];
 for(const [packet,status] of cases)assert.deepEqual(assessCounselingReview(packet),{status,publicationAllowed:false,careCardTransferAllowed:false});
});


import {createAuthLimiter} from './care/auth-limiter.mjs';
import {careRequestAllowed,exactBodyFields} from './care/request-policy.mjs';
test('care request boundary denies cross-origin, cross-site, missing marker and unsupported methods',()=>{
 const origin='https://care.example.invalid', headers={'x-mano-care':'1'};
 assert.equal(careRequestAllowed('GET',headers,origin,false),true);
 assert.equal(careRequestAllowed('POST',{...headers,origin,'sec-fetch-site':'same-origin'},origin,true),true);
 for(const [method,h,json] of [
  ['GET',{},false],['GET',{...headers,origin:'https://foreign.invalid'},false],
  ['GET',{...headers,'sec-fetch-site':'cross-site'},false],
  ['GET',{...headers,'sec-fetch-site':'same-site'},false],
  ['POST',headers,true],['POST',{...headers,origin},false],
  ['POST',{...headers,origin,'sec-fetch-site':'cross-site'},true],
  ['HEAD',headers,false],['OPTIONS',headers,false],['DELETE',{...headers,origin},true]
 ]) assert.equal(careRequestAllowed(method,h,origin,json),false,method);
});
test('authentication and logout bodies reject extra or inherited fields',()=>{
 assert.equal(exactBodyFields({},[]),true);
 assert.equal(exactBodyFields({invitation:'fixture'},['invitation']),true);
 for(const body of [null,[],{invitation:'fixture',role:'pharmacist'},Object.create({invitation:'fixture'})])
   assert.equal(exactBodyFields(body,['invitation']),false);
 assert.equal(exactBodyFields({role:'family'},[]),false);
});
test('bounded local limiter enforces peer/global quotas, capacity and expiry',()=>{
 let now=0;
 const allow=createAuthLimiter({perPeer:2,total:3,capacity:2,windowMs:100,clock:()=>now});
 assert.equal(allow('a'),true);assert.equal(allow('a'),true);assert.equal(allow('a'),false);
 assert.equal(allow('b'),true);assert.equal(allow('c'),false);
 now=101;assert.equal(allow('c'),true);assert.equal(allow('d'),true);assert.equal(allow('e'),false);
 now=202;assert.equal(allow('e'),true);
});

import {checkEmailDelivery,sendCareInvitation,issueReviewEmailAccount} from './care/email-invitations.mjs';
const mailEnv={MANO_CARE_EMAIL_REVIEW_ENABLED:'true',MANO_CARE_MAIL_SERVER_ID:'a'.repeat(24),
  MANO_CARE_MAIL_API_TOKEN:'test-token-not-real-123456789',MANO_CARE_MAIL_FROM:'auth@manokid.com'};
const invitationCode='b'.repeat(32);
test('Liara email delivery is explicit, fixed HTTPS, single recipient, never returns code',async()=>{
  assert.throws(()=>checkEmailDelivery('a@example.com',{}));
  assert.throws(()=>checkEmailDelivery('a@example.com,b@example.com',mailEnv));
  assert.throws(()=>checkEmailDelivery('a@example.com\r\nBcc: b@example.com',mailEnv));
  assert.throws(()=>checkEmailDelivery('auth@manokid.com',mailEnv));
  const sent=await sendCareInvitation('a@example.com',invitationCode,mailEnv,async(url,options)=>{
    assert.equal(url,'https://mail-service.liara.ir/api/v1/mails/'+'a'.repeat(24)+'/messages');
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.Authorization,'Bearer '+mailEnv.MANO_CARE_MAIL_API_TOKEN);
    const body=JSON.parse(options.body);
    assert.equal(body.to,'a@example.com');assert.equal(body.from,'auth@manokid.com');
    assert.ok(body.text.includes(invitationCode));assert.ok(!body.text.includes(mailEnv.MANO_CARE_MAIL_API_TOKEN));
    return {status:201};
  });
  assert.deepEqual(sent,{acceptedByProvider:true});
  await assert.rejects(sendCareInvitation('a@example.com',invitationCode,mailEnv,async()=>{throw Error('secret '+invitationCode)}),
    {message:'Care email provider acceptance not confirmed'});
  await assert.rejects(sendCareInvitation('a@example.com',invitationCode,mailEnv,async()=>({status:429})));
});
test('review invitation failure disables the issued account; invalid input never provisions',async()=>{
  const calls=[];
  const operate=async(kind,data)=>{calls.push({kind,data});return {accountId:'demo-id',invitation:invitationCode,expiresAt:'test'};};
  const common={kind:'family',env:mailEnv,operate};
  await assert.rejects(issueReviewEmailAccount({...common,data:{label:'real label',email:'a@example.com'}}));
  assert.equal(calls.length,0);
  await assert.rejects(issueReviewEmailAccount({...common,data:{label:'demo-family',email:'a@example.com'},send:async()=>({status:500})}));
  assert.deepEqual(calls,[{kind:'family',data:{label:'demo-family'}},{kind:'disable',data:{accountId:'demo-id'}}]);
  calls.length=0;
  const accepted=await issueReviewEmailAccount({...common,data:{label:'demo-family',email:'a@example.com'},send:async()=>({status:201})});
  assert.deepEqual(accepted,{accountId:'demo-id',acceptedByProvider:true,expiresAt:'test'});
  assert.equal(calls.length,1);
  await assert.rejects(issueReviewEmailAccount({kind:'pharmacist',env:mailEnv,operate,
    data:{label:'demo-pharmacist',email:'a@example.com',pharmacyId:'id',verificationRef:'unverified'}}));
  assert.equal(calls.length,1);
});


test('care notice email templates are fixed and fail closed for unknown kinds',async()=>{
  const {buildCareNotice}=await import('./care/care-notice-template.mjs');
  const kinds=['card','replacement','recall','message'];
  assert.equal(new Set(kinds.map(k=>buildCareNotice(k).subject)).size,4);
  for(const kind of kinds){
    const notice=buildCareNotice(kind);
    assert.deepEqual(Object.keys(notice).sort(),['subject','text']);
    assert.match(notice.text,/وارد حساب خانواده شوید/);
    assert.equal(notice.text.includes('https://'),false);
    assert.deepEqual(buildCareNotice(kind,{patient:'synthetic private details'}),notice);
  }
  for(const invalid of ['__proto__','constructor','other',null,{},'card\nBcc:'])assert.throws(()=>buildCareNotice(invalid));
});


test('care card photo requires exact allowlisted identity and pharmacist confirmation',async()=>{
  const {bindCareCardPhoto}=await import('./care/card-photo.mjs');
  const {readFileSync}=await import('node:fs');
  const registry=JSON.parse(readFileSync(new URL('../src/data/catalog-review/care-card-photo-options.json',import.meta.url),'utf8'));
  assert.ok(registry.entries.length>0);
  for(const entry of registry.entries){
    const selection={key:entry.key,confirmed:true};
    assert.deepEqual(bindCareCardPhoto(selection,entry.name,entry.identity.strength),{key:entry.key,sha256:entry.sha256});
    assert.equal(bindCareCardPhoto(selection,entry.name,'wrong strength'),null);
    assert.equal(bindCareCardPhoto(selection,'wrong product',entry.identity.strength),null);
    assert.equal(bindCareCardPhoto({...selection,confirmed:false},entry.name,entry.identity.strength),null);
    assert.equal(bindCareCardPhoto({...selection,url:'https://example.invalid/photo'},entry.name,entry.identity.strength),null);
  }
  assert.equal(bindCareCardPhoto({key:'unknown',confirmed:true},'unknown','unknown'),null);
});


test('multi-medicine draft validates every item and requires explicit combined review without activating issuance',async()=>{
  const {validateMultiMedicineDraft}=await import('./care/multi-medicine-draft.mjs');
  const item={medicine:'Synthetic A',strength:'10 mg',instructions:'Synthetic directions',followUp:'Synthetic follow-up',attested:true,
    review:{mode:'other',source:'Synthetic source',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null}};
  const other={...item,medicine:'Synthetic B'};
  const draft={items:[item,other],combinedReviewed:true,combinedNote:'Synthetic combined regimen review'};
  const valid=validateMultiMedicineDraft(draft);
  assert.equal(valid.status,'recordable-draft');
  assert.equal(valid.draft.items.length,2);
  assert.equal(validateMultiMedicineDraft({...draft,combinedReviewed:false}).status,'incomplete');
  assert.equal(validateMultiMedicineDraft({...draft,combinedNote:''}).status,'incomplete');
  assert.equal(validateMultiMedicineDraft({...draft,items:[item,{...other,attested:false}]}).status,'incomplete-item');
  assert.equal(validateMultiMedicineDraft({...draft,items:[item,{...other,review:{...other.review,riskReviewed:false}}]}).status,'incomplete');
  assert.equal(validateMultiMedicineDraft({...draft,items:[item,{...item,medicine:'synthetic A',strength:'۱۰ mg'}]}).status,'duplicate-item');
  assert.equal(validateMultiMedicineDraft({...draft,items:[item,{...other,photo:{key:'unknown',confirmed:true}}]}).status,'photo-mismatch');
  assert.equal(validateMultiMedicineDraft({...draft,items:Array(9).fill(item)}).status,'incomplete');
});

test('multi-medicine persistence preserves every instruction for older readers or rejects without truncation',async()=>{
  const {prepareMultiMedicineCard}=await import('./care/multi-medicine-draft.mjs');
  const first={medicine:'Synthetic A',strength:'10 mg',instructions:'First complete instruction',followUp:'First follow-up',attested:true,
    review:{mode:'other',source:'Synthetic private source A',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null}};
  const second={...first,medicine:'Synthetic B',instructions:'Second complete instruction',followUp:'Second follow-up'};
  const body={items:[first,second],combinedReviewed:true,combinedNote:'Private combined review'};
  const result=prepareMultiMedicineCard(body);
  assert.equal(result.status,'recordable-card');
  assert.equal(result.card.publicItems.length,2);
  for(const item of body.items)for(const field of ['medicine','strength','instructions','followUp'])assert.ok(result.card.instructions.includes(item[field]));
  assert.ok(!result.card.instructions.includes(body.combinedNote));
  assert.equal(result.card.review.multiMedicine.items.length,2);
  assert.equal(result.card.review.multiMedicine.combinedNote,body.combinedNote);
  assert.ok(result.card.publicItems.every(item=>!('review' in item)));
  assert.equal(prepareMultiMedicineCard({...body,items:[{...first,instructions:'a'.repeat(1000)},{...second,instructions:'b'.repeat(1000)}]}).status,'legacy-limit');
});


test('care reminders require explicit daily frequency, bounded dates, unique times and confirmation',async()=>{
  const {bindCareReminder}=await import('./care/care-reminder-plan.mjs');
  const input={zone:'Asia/Tehran',startDate:'2026-12-13',endDate:'2026-12-19',times:['20:00','08:00'],confirmed:true};
  const instructions='دفعات مصرف: روزی دو بار';
  const bound=bindCareReminder(input,instructions);
  assert.deepEqual(bound.plan.times,['08:00','20:00']);
  assert.match(bound.text,/2026-12-19/);
  for(const invalid of [{...input,confirmed:false},{...input,zone:'UTC'},{...input,times:['08:00','08:00']},{...input,times:['08:00']},{...input,times:['25:00','08:00']},{...input,endDate:'2027-02-01'},{...input,endDate:'2026-12-12'},{...input,startDate:'2026-02-30'}])
    assert.equal(bindCareReminder(invalid,instructions),null);
  for(const invalid of ['دفعات مصرف: در صورت نیاز','دفعات مصرف: هر ۱۲ ساعت','دفعات مصرف: روزی یک بار',instructions+'\nدفعات مصرف: روزی دو بار',instructions+'\nدر صورت نیاز'])
    assert.equal(bindCareReminder(input,invalid),null);
  const {prepareMultiMedicineCard}=await import('./care/multi-medicine-draft.mjs');
  const item={medicine:'Synthetic A',strength:'10 mg',instructions,followUp:'Synthetic follow-up',attested:true,
    review:{mode:'other',source:'Synthetic reference',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null},reminder:input};
  const draft={items:[item,{...item,medicine:'Synthetic B',reminder:{...input,times:['09:00','21:00']}}],combinedReviewed:true,combinedNote:'Synthetic combined review'};
  const card=prepareMultiMedicineCard(draft);
  assert.equal(card.status,'recordable-card');
  assert.deepEqual(card.card.publicItems[1].reminder.times,['09:00','21:00']);
  assert.match(card.card.instructions,/21:00/);
  assert.equal(prepareMultiMedicineCard({...draft,items:[item,{...draft.items[1],reminder:{...input,confirmed:false}}]}).status,'reminder-invalid');
});


test('foreground reminder count uses Tehran server time and excludes expired, future and recalled cards',async()=>{
  const {currentCareReminderCount}=await import('./care/current-care-reminders.mjs');
  const reminder={version:'daily-check-v1',zone:'Asia/Tehran',startDate:'2026-12-13',endDate:'2026-12-14',times:['08:00','20:00']};
  const card={issuedAt:'2026-12-12T00:00:00Z',reminder};
  const at=new Date('2026-12-13T04:35:00Z');
  assert.equal(currentCareReminderCount([{card}],at),1);
  assert.equal(currentCareReminderCount([{card}],new Date('2026-12-13T04:40:00Z')),0);
  assert.equal(currentCareReminderCount([{card}],new Date('2026-12-15T04:35:00Z')),0);
  assert.equal(currentCareReminderCount([{card}],new Date('2026-12-12T04:35:00Z')),0);
  assert.equal(currentCareReminderCount([{card,withdrawn:true},{card,recall:{reason:'Synthetic recall'}},{card:null}],at),0);
  assert.equal(currentCareReminderCount([{card:{...card,issuedAt:'2026-12-13T05:00:00Z'}}],at),0);
  assert.equal(currentCareReminderCount([{card:{...card,items:[{reminder},{reminder:{...reminder,times:['09:00']}}]}}],at),1);
  assert.equal(currentCareReminderCount([{card:{...card,reminder:{...reminder,times:['08:00','08:00']}}}],at),0);
});


test('push subscription validation, authenticated encryption and generic payload reject unsafe destinations and cross-session use',async()=>{
  const {validatePushSubscription,sealPushSubscription,openPushSubscription,PRIVATE_CARE_PUSH_PAYLOAD}=await import('./care/push-subscription.mjs');
  const {createECDH}=await import('node:crypto');
  const ec=createECDH('prime256v1');ec.generateKeys();
  const valid={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic-test',keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')},consent:true};
  const normalized=validatePushSubscription(valid);
  assert.ok(normalized);
  for(const endpoint of ['http://fcm.googleapis.com/fcm/send/x','https://fcm.googleapis.com.evil.invalid/fcm/send/x','https://127.0.0.1/x','https://fcm.googleapis.com/fcm/send/x?redirect=1','https://fcm.googleapis.com:444/fcm/send/x','https://fcm.googleapis.com/fcm/send/%2f','https://user@fcm.googleapis.com/fcm/send/x'])
    assert.equal(validatePushSubscription({...valid,endpoint}),null);
  assert.equal(validatePushSubscription({...valid,consent:false}),null);
  assert.equal(validatePushSubscription({...valid,keys:{...valid.keys,p256dh:Buffer.alloc(65,4).toString('base64url')}}),null);
  assert.equal(validatePushSubscription({...valid,keys:{...valid.keys,auth:'bad'}}),null);
  const key=randomBytes(32),session='a'.repeat(64),other='b'.repeat(64);
  const sealed=sealPushSubscription(valid,session,key);
  assert.deepEqual(openPushSubscription(sealed.subscriptionCipher,session,key),normalized);
  assert.equal(sealed.endpointDigest,sealPushSubscription(valid,session,key).endpointDigest);
  assert.notEqual(sealed.subscriptionCipher,sealPushSubscription(valid,session,key).subscriptionCipher);
  assert.throws(()=>openPushSubscription(sealed.subscriptionCipher,other,key));
  assert.throws(()=>openPushSubscription(sealed.subscriptionCipher,session,randomBytes(32)));
  const altered=Buffer.from(sealed.subscriptionCipher,'base64url');altered[15]^=1;
  assert.throws(()=>openPushSubscription(altered.toString('base64url'),session,key));
  assert.deepEqual(PRIVATE_CARE_PUSH_PAYLOAD,{version:1,type:'care-check'});
});
