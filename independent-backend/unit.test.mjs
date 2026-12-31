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


import {validateMultiMedicineDraft,prepareMultiMedicineCard} from './care/multi-medicine-draft.mjs';
test('multi-medicine draft requires every attestation and never authorizes issuance',()=>{
  const review={mode:'other',source:'Synthetic reference v1',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null};
  const item={medicine:'داروی ساختگی ۱',strength:'10 mg',instructions:'Synthetic instructions',followUp:'Synthetic follow-up',attested:true,review};
  const draft={items:[item,{...item,medicine:'داروی ساختگی ۲'}],combinedReviewed:true,combinedNote:'Synthetic overlap review'};
  assert.deepEqual(validateMultiMedicineDraft(draft),{status:'recordable-draft',count:2,issuable:false});
  assert.equal(validateMultiMedicineDraft({...draft,combinedReviewed:false}).status,'incomplete');
  assert.equal(validateMultiMedicineDraft({...draft,items:[item]}).status,'incomplete');
  assert.equal(validateMultiMedicineDraft({...draft,items:Array(9).fill(item)}).status,'incomplete');
  assert.deepEqual(validateMultiMedicineDraft({...draft,items:[item,{...item,medicine:'داروی ساختگی 1'}]}),{status:'duplicate-item',index:1});
  assert.deepEqual(validateMultiMedicineDraft({...draft,items:[item,{...draft.items[1],attested:false}]}),{status:'incomplete-item',index:1});
  assert.deepEqual(validateMultiMedicineDraft({...draft,items:[item,{...draft.items[1],photo:{key:'unverified'}}]}),{status:'photo-mismatch',index:1});
  assert.equal(validateMultiMedicineDraft({...draft,items:[item,{...draft.items[1],review:{...review,riskReviewed:false}}]}).status,'incomplete');
  const liquid={...review,mode:'liquid',liquid:{weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'25'}};
  assert.deepEqual(validateMultiMedicineDraft({...draft,items:[item,{...draft.items[1],review:liquid}]}),{status:'liquid-mismatch',index:1});
  assert.equal(validateMultiMedicineDraft({...draft,items:draft.items.map(i=>({...i,instructions:'a'.repeat(1000)}))}).status,'legacy-limit');
  assert.equal(validateMultiMedicineDraft(null).status,'incomplete');
});

test('multi-card preparation retains all directions and private review, never truncates',()=>{
  const review={mode:'other',source:'Synthetic reference v1',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null};
  const liquid={...review,mode:'liquid',liquid:{weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'2.5'}};
  const item={medicine:'Synthetic A',strength:'12 mg/5 mL',instructions:'مقدار هر نوبت: ۲٫۵ میلی‌لیتر (معادل ۶ میلی‌گرم)\nSynthetic direction A',followUp:'Synthetic follow-up A',attested:true,review:liquid};
  const second={...item,medicine:'Synthetic B',strength:'Synthetic strength B',instructions:'Synthetic direction B',followUp:'Synthetic follow-up B',review};
  const draft={items:[item,second],combinedReviewed:true,combinedNote:'Private synthetic review'};
  const prepared=prepareMultiMedicineCard(draft);
  assert.equal(prepared.status,'recordable-card');
  assert.equal(prepared.count,2);
  assert.ok(prepared.card.instructions.includes(item.instructions));
  assert.ok(prepared.card.instructions.includes(second.instructions));
  assert.ok(prepared.card.instructions.includes(second.followUp));
  assert.ok(!prepared.card.instructions.includes(draft.combinedNote));
  assert.equal(prepared.card.review.multiMedicine.combinedNote,draft.combinedNote);
  assert.equal(prepared.card.review.multiMedicine.items[0].review.liquid.enteredMl,'2.5');
  assert.deepEqual(validateMultiMedicineDraft(draft,true),{status:'recordable-draft',count:2,issuable:true});
  assert.equal(validateMultiMedicineDraft(draft,'true').issuable,false);
  assert.deepEqual(prepareMultiMedicineCard({...draft,items:[{...item,instructions:'مقدار هر نوبت: ۲۵ میلی‌لیتر (معادل ۶ میلی‌گرم)\nSynthetic directions'},second]}),{status:'instruction-mismatch',index:0});
});


test('family care notice text is fixed and contains no caller-provided clinical data',async()=>{
  const {buildCareNotice}=await import('./care/care-notice-template.mjs');
  const kinds=['card','replacement','recall','message'];
  assert.equal(new Set(kinds.map(kind=>buildCareNotice(kind).subject)).size,4);
  for(const kind of kinds){
    const notice=buildCareNotice(kind);
    assert.deepEqual(Object.keys(notice).sort(),['subject','text']);
    assert.match(notice.text,/وارد حساب خانواده شوید/);
    assert.doesNotMatch(notice.text,/https?:\/\//);
    assert.deepEqual(buildCareNotice(kind,{patient:'synthetic private details'}),notice);
  }
  assert.match(buildCareNotice('recall').text,/تماس بگیرید/);
  for(const value of ['__proto__','constructor','other',null,{},'card\nBcc:'])assert.throws(()=>buildCareNotice(value));
  const {createCareNoticeMailer}=await import('./care/care-notice-mailer.mjs');
  assert.throws(()=>createCareNoticeMailer({}),/disabled/);
  const env={MANO_CARE_NOTICE_EMAIL_ENABLED:'true',MANO_CARE_NOTICE_MAIL_FROM:'notices@manokid.ir',MANO_CARE_NOTICE_SMTP_USER:'synthetic',MANO_CARE_NOTICE_SMTP_PASSWORD:'synthetic-test-secret'};
  let config;
  const send=createCareNoticeMailer(env,options=>{config=options;return {sendMail:async()=>{throw Error('must not send');}};});
  assert.equal(config.secure,true);assert.equal(config.port,465);assert.equal(config.tls.rejectUnauthorized,true);
  assert.equal(config.disableUrlAccess,true);assert.equal(config.disableFileAccess,true);
  await assert.rejects(send('notices@manokid.ir','card'),/recipient invalid/);
  await assert.rejects(send('synthetic@example.invalid','not-a-notice'),/Unknown care notice/);
});

test('care-card product discovery normalizes Persian queries without changing identity bindings',async()=>{
  const {filterCarePhotoOptions,findCarePhoto}=await import('../src/domain/careCardPhotoOptions.ts');
  const a={key:'a',name:'نمونه کید',sha256:'a'.repeat(64),path:'/a',kind:'package_reference',identity:{active:'Test compound',manufacturer:'شرکت نمونه',form:'شربت',strength:'2.5 mg/mL',pack:'60 mL'}};
  const b={...a,key:'b',sha256:'b'.repeat(64),identity:{...a.identity,strength:'5 mg/mL'}};
  const options=[a,b];
  assert.deepEqual(filterCarePhotoOptions(options,'كيد ۲٫۵'),[a]);
  assert.deepEqual(filterCarePhotoOptions(options,'TEST شربت'),options);
  assert.deepEqual(filterCarePhotoOptions(options,'نام ناموجود'),[]);
  assert.deepEqual(filterCarePhotoOptions(options,''),options);
  assert.equal(findCarePhoto(options,{key:a.key,sha256:a.sha256},a.name,b.identity.strength),undefined);
});

test('care-card photo selection is exact, optional, current and independently attested',async()=>{
  const {readFileSync}=await import('node:fs');
  const {buildCarePhotoOptions,findCarePhoto}=await import('../src/domain/careCardPhotoOptions.ts');
  const {bindCareCardPhoto}=await import('./care/card-photo.mjs');
  const read=p=>JSON.parse(readFileSync(new URL('../src/data/'+p,import.meta.url),'utf8'));
  const published=read('catalog-review/published-product-photos.json');
  const catalog=read('clinical-rules/unified-product-review.json');
  const scope=read('clinical-rules/owner-catalog-scope-v71.json');
  const review=read('clinical-rules/catalog-storage-brand-review.json');
  const options=buildCarePhotoOptions(published,catalog,scope,review);
  assert.ok(options.length>0);
  const option=options.find(x=>x.key==='family:ciplex-sina-10');
  assert.ok(option);
  const binding={key:option.key,sha256:option.sha256,confirmed:true};
  const valid={key:option.key,sha256:option.sha256};
  assert.deepEqual(bindCareCardPhoto(binding,option.name,option.identity.strength),valid);
  for(const candidate of [null,{...binding,confirmed:false},{...binding,sha256:'0'.repeat(64)},{...binding,url:'https://example.invalid'},{...binding,key:'wrong'}])
    assert.equal(bindCareCardPhoto(candidate,option.name,option.identity.strength),null);
  assert.equal(bindCareCardPhoto(binding,option.name,'wrong strength'),null);
  assert.equal(bindCareCardPhoto(binding,'wrong medicine',option.identity.strength),null);
  assert.equal(findCarePhoto(buildCarePhotoOptions(published,catalog,{...scope,excludedKeys:[...scope.excludedKeys,option.key]},review),binding,option.name,option.identity.strength),undefined);
  assert.equal(findCarePhoto(buildCarePhotoOptions(published,catalog,scope,{...review,identityConflicts:[...review.identityConflicts,{key:option.key,status:'unresolved'}]}),binding,option.name,option.identity.strength),undefined);
  assert.ok(options.every(x=>['photographic_reference','manufacturer_visual','package_reference'].includes(x.kind)));
  const attestedReview={mode:'other',source:'Synthetic reference v1',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null};
  const base={medicine:'Synthetic medication',strength:'Synthetic strength',instructions:'Synthetic instruction',followUp:'Synthetic follow-up',attested:true,review:attestedReview};
  const withPhoto={...base,medicine:option.name,strength:option.identity.strength,photo:binding};
  const draft={items:[withPhoto,base],combinedReviewed:true,combinedNote:'Synthetic combined review'};
  const prepared=prepareMultiMedicineCard(draft);
  assert.equal(prepared.status,'recordable-card');
  assert.deepEqual(prepared.card.review.multiMedicine.items[0].photo,valid);
  assert.ok(!Object.hasOwn(prepared.card.review.multiMedicine.items[1],'photo'));
  assert.deepEqual(prepareMultiMedicineCard({...draft,items:[{...withPhoto,photo:{...binding,confirmed:false}},base]}),{status:'photo-mismatch',index:0});
});


test('daily care reminder is explicit, bounded, and never inferred from clinical text',async()=>{
  const {bindCareReminder}=await import('./care/care-reminder-plan.mjs');
  const {currentCareReminderCount}=await import('./care/current-care-reminders.mjs');
  const input={zone:'Asia/Tehran',startDate:'2026-12-16',endDate:'2026-12-20',times:['20:00','08:00'],confirmed:true};
  const directions='دفعات مصرف: روزی دو بار\nSynthetic instructions';
  const bound=bindCareReminder(input,directions);
  assert.deepEqual(bound.plan,{version:'daily-check-v1',zone:'Asia/Tehran',startDate:'2026-12-16',endDate:'2026-12-20',times:['08:00','20:00']});
  assert.match(bound.text,/نوبت گذشته را خودسرانه جبران نکنید/);
  for(const candidate of [{...input,confirmed:false},{...input,zone:'UTC'},{...input,times:['08:00','08:00']},{...input,times:['25:00','08:00']},{...input,endDate:'2027-02-01'},{...input,startDate:'2026-02-30'}])assert.equal(bindCareReminder(candidate,directions),null);
  for(const text of ['Synthetic instructions','دفعات مصرف: روزی سه بار',directions+'\nدر صورت نیاز',directions+'\nPRN',directions+'\nدفعات مصرف: روزی دو بار'])assert.equal(bindCareReminder(input,text),null);
  const card={issuedAt:'2026-12-16T04:00:00Z',reminder:bound.plan};
  const now=new Date('2026-12-16T04:35:00Z');
  assert.equal(currentCareReminderCount([{card}],now),1);
  assert.equal(currentCareReminderCount([{card,withdrawn:true},{card,recall:{reason:'synthetic'}}],now),0);
  assert.equal(currentCareReminderCount([{card:{...card,issuedAt:'2026-12-16T04:34:00Z'}}],now),0);
  assert.equal(currentCareReminderCount([{card}],new Date('2026-12-16T04:40:00Z')),0);
  assert.equal(currentCareReminderCount([{card}],new Date('2026-12-21T04:35:00Z')),0);
  assert.equal(currentCareReminderCount([{card:{issuedAt:card.issuedAt,items:[{reminder:bound.plan},{reminder:bound.plan}]}}],now),2);
  const review={mode:'other',source:'Synthetic reference v1',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null};
  const item={medicine:'Synthetic A',strength:'Synthetic strength',instructions:directions,followUp:'Synthetic follow-up',attested:true,review,reminder:input};
  const draft={items:[item,{...item,medicine:'Synthetic B'}],combinedReviewed:true,combinedNote:'Synthetic note'};
  const prepared=prepareMultiMedicineCard(draft);
  assert.equal(prepared.status,'recordable-card');
  assert.deepEqual(prepared.card.review.multiMedicine.items[0].reminder,bound.plan);
  assert.ok(prepared.card.instructions.includes(bound.text));
  assert.deepEqual(prepareMultiMedicineCard({...draft,items:[{...item,reminder:{...input,confirmed:false}},draft.items[1]]}),{status:'reminder-mismatch',index:0});
});


test('private push registration validates provider, EC keys, consent and session binding',async()=>{
  const {createECDH}=await import('node:crypto');
  const {validatePushSubscription,sealPushSubscription,openPushSubscription,pushRuntimeOptions,PRIVATE_CARE_PUSH_PAYLOAD}=await import('./care/push-subscription.mjs');
  const ec=createECDH('prime256v1');ec.generateKeys();
  const publicKey=ec.getPublicKey().toString('base64url');
  const input={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic-test',keys:{p256dh:publicKey,auth:Buffer.alloc(16,7).toString('base64url')},consent:true};
  const key=Buffer.alloc(32,3),session='a'.repeat(64);
  const validated=validatePushSubscription(input);
  assert.ok(validated);
  for(const endpoint of ['http://fcm.googleapis.com/fcm/send/a','https://example.invalid/a','https://fcm.googleapis.com/fcm/send/a?secret=1','https://fcm.googleapis.com/fcm/send/%2f','https://fcm.googleapis.com@evil.invalid/fcm/send/a'])assert.equal(validatePushSubscription({...input,endpoint}),null);
  assert.equal(validatePushSubscription({...input,consent:false}),null);
  assert.equal(validatePushSubscription({...input,keys:{...input.keys,p256dh:Buffer.alloc(65).toString('base64url')}}),null);
  const sealed=sealPushSubscription(input,session,key);
  assert.deepEqual(openPushSubscription(sealed.subscriptionCipher,session,key),validated);
  assert.throws(()=>openPushSubscription(sealed.subscriptionCipher,'b'.repeat(64),key));
  assert.throws(()=>openPushSubscription(sealed.subscriptionCipher,session,Buffer.alloc(32,4)));
  assert.equal(sealed.subscriptionCipher.includes(input.endpoint),false);
  assert.deepEqual(pushRuntimeOptions({}),{});
  assert.throws(()=>pushRuntimeOptions({MANO_CARE_PUSH_REGISTRATION_ENABLED:'true'}));
  assert.equal(pushRuntimeOptions({MANO_CARE_PUSH_REGISTRATION_ENABLED:'true',MANO_CARE_PUSH_ENCRYPTION_KEY:key.toString('hex'),MANO_CARE_PUSH_PUBLIC_KEY:publicKey}).pushRegistrationEnabled,true);
  assert.deepEqual(PRIVATE_CARE_PUSH_PAYLOAD,{version:1,type:'care-check'});
});


test('case follow-up scheduling is explicit and bounded',async()=>{
  const {bindFollowupSchedule}=await import('./care/followup-schedule.mjs');
  assert.deepEqual(bindFollowupSchedule({days:2,confirmed:true}),{version:'followup-v1',days:2});
  for(const input of [null,{}, {days:0,confirmed:true},{days:31,confirmed:true},{days:'2',confirmed:true},{days:1.5,confirmed:true},{days:2,confirmed:false},{days:2,confirmed:true,extra:true}])assert.equal(bindFollowupSchedule(input),null);
  const review={mode:'other',source:'Synthetic reference v1',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null};
  const item={medicine:'Synthetic A',strength:'Synthetic strength',instructions:'Synthetic direction',followUp:'Synthetic follow-up',attested:true,review};
  const draft={items:[item,{...item,medicine:'Synthetic B'}],combinedReviewed:true,combinedNote:'Synthetic note'};
  assert.equal(prepareMultiMedicineCard(draft).status,'recordable-card');
  assert.deepEqual(prepareMultiMedicineCard({...draft,followupSchedule:{days:2,confirmed:true}}).card.review.followupSchedule,{version:'followup-v1',days:2});
  assert.equal(prepareMultiMedicineCard({...draft,followupSchedule:{days:2,confirmed:false}}).status,'followup-schedule-invalid');
});


test('structured care instructions preserve explicit choices and never infer a dose',async()=>{
  const {structuredCareDirections,clearStructuredCareFields}=await import('../src/domain/structuredCareDirections.ts');
  const {composeCareInstructions}=await import('../src/domain/careHandover.ts');
  const base={instructions:'Synthetic pharmacist directions',structuredCareEnabled:'on',structuredCare_form:'شربت',structuredCare_route:'خوراکی',structuredCare_frequency:'روزی دو بار',structuredCare_food:'همراه غذا',structuredCare_storage:'Synthetic storage'};
  assert.equal(structuredCareDirections({instructions:'Original free text'}),'Original free text');
  const result=structuredCareDirections(base);
  assert.match(result,/دفعات مصرف: روزی دو بار/);
  assert.match(result,/شرایط نگهداری و اعتبار پس از باز کردن یا تهیه: Synthetic storage/);
  assert.ok(result.endsWith(base.instructions));
  assert.doesNotMatch(result,/مقدار هر نوبت/);
  assert.equal(structuredCareDirections({...base,structuredCare_frequency:''}),null);
  assert.equal(structuredCareDirections({...base,structuredCare_storage:'a\nb'}),null);
  assert.equal(structuredCareDirections({...base,instructions:'دفعات مصرف: روزی سه بار\nSynthetic directions'}),null);
  assert.equal(structuredCareDirections({...base,instructions:'a'.repeat(1500)}),null);
  const liquid=composeCareInstructions('liquid',result,'6','2.5');
  assert.match(liquid,/مقدار هر نوبت: ۲٫۵ میلی‌لیتر/);
  const copy={...base};clearStructuredCareFields(copy);assert.deepEqual(copy,{instructions:base.instructions});
});


test('single and multi-card liquid handover uses the exact reviewed amount',async()=>{
  const {reviewedInstructionsMatch}=await import('./care/card-review.mjs');
  const {composeCareInstructions}=await import('../src/domain/careHandover.ts');
  const review={mode:'liquid',liquid:{enteredMg:'۶',enteredMl:'۲٫۵'}};
  const correct=composeCareInstructions('liquid','Synthetic directions','۶','۲٫۵');
  assert.equal(reviewedInstructionsMatch(review,correct),true);
  assert.equal(reviewedInstructionsMatch(review,'Synthetic directions'),false);
  assert.equal(reviewedInstructionsMatch(review,correct.replace('۲٫۵','۲۵')),false);
  assert.equal(reviewedInstructionsMatch(review,correct.replace('۶ میلی‌گرم','۶۰ میلی‌گرم')),false);
  assert.equal(reviewedInstructionsMatch(review,correct.split('\n')[0]),false);
  assert.equal(reviewedInstructionsMatch(review,correct+'\nمقدار هر نوبت: ۲۵ میلی‌لیتر'),false);
  const heading=correct.split('\n')[0];
  for(const directions of ['هر نوبت ۲۵ میلی‌لیتر','حجم هر دفعه: ۲۵ mL','۲۵ میلی لیتر در هر نوبت']){
    assert.equal(reviewedInstructionsMatch(review,heading+'\n'+directions),false);
  }
  const prep='برای آماده‌سازی هر نوبت ۲۵ میلی‌لیتر آب اضافه شود.';
  assert.equal(composeCareInstructions('liquid',prep,'۶','۲٫۵'),heading+'\n'+prep);
  assert.equal(reviewedInstructionsMatch(review,heading+'\n'+prep),true);
  assert.equal(reviewedInstructionsMatch({mode:'other'},'Synthetic directions'),true);
});

test('isolated push dispatch consumes one claim, verifies binding and never sends clinical data',async()=>{
  const {createECDH}=await import('node:crypto');
  const {sealPushSubscription}=await import('./care/push-subscription.mjs');
  const {dispatchOnePush}=await import('./care/push-dispatch.mjs');
  const ec=createECDH('prime256v1');ec.generateKeys();
  const key=Buffer.alloc(32,8),session='a'.repeat(64);
  const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic-test',keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:Buffer.alloc(16,9).toString('base64url')}};
  const sealed=sealPushSubscription({...subscription,consent:true},session,key);
  const now=Date.parse('2026-12-16T05:00:00Z');
  const job={session_digest:session,subscription_cipher:sealed.subscriptionCipher,endpoint_digest:sealed.endpointDigest,valid_until:new Date(now+9000).toISOString()};
  function fixture(rows){
    let released=0,queries=0;
    return {pool:{connect:async()=>({query:async sql=>{assert.equal(sql,'SELECT * FROM mano_care.push_claim()');queries++;return {rows};},release:destroy=>{assert.equal(destroy,true);released++;}})},check:()=>{assert.equal(released,1);assert.equal(queries,1);}};
  }
  let sends=0;
  const valid=fixture([job]);
  assert.equal(await dispatchOnePush(valid.pool,async(sub,payload,options)=>{
    sends++;
    assert.deepEqual(sub,subscription);
    assert.deepEqual(payload,{version:1,type:'care-check'});
    assert.deepEqual(options,{timeoutMs:5000,ttlSeconds:4,redirect:'error'});
    return {acceptedByProvider:true};
  },key,()=>now),'accepted');
  valid.check();
  for(const [rows,expected] of [[[],'idle'],[[{...job,endpoint_digest:'0'.repeat(64)}],'invalid'],[[{...job,valid_until:new Date(now+1000).toISOString()}],'expired'],[[{...job,session_digest:'b'.repeat(64)}],'uncertain']]){
    const f=fixture(rows);
    assert.equal(await dispatchOnePush(f.pool,async()=>{sends++;},key,()=>now),expected);f.check();
  }
  const ambiguous=fixture([job]);
  assert.equal(await dispatchOnePush(ambiguous.pool,async()=>{sends++;throw Error('Synthetic transport failure');},key,()=>now),'uncertain');
  ambiguous.check();assert.equal(sends,2);
});


test('pharmacist queue groups operational states without dropping or reclassifying cases',async()=>{
  const {groupPharmacistQueue}=await import('../src/domain/pharmacistCareQueue.ts');
  const rows=[
    {id:'issued',withdrawn:false,recall:null,card:{}},
    {id:'pending-1',withdrawn:false,recall:null,card:null},
    {id:'acknowledged',withdrawn:false,recall:{acknowledgedAt:'2026-12-16'},card:{}},
    {id:'recall',withdrawn:false,recall:{acknowledgedAt:null},card:{}},
    {id:'withdrawn',withdrawn:true,recall:null,card:null},
    {id:'pending-2',withdrawn:false,recall:null,card:null},
    {id:'withdrawn-recall',withdrawn:true,recall:{acknowledgedAt:null},card:{}}
  ];
  const groups=groupPharmacistQueue(rows);
  assert.deepEqual(groups['recall-unacknowledged'].map(x=>x.id),['recall']);
  assert.deepEqual(groups['awaiting-card'].map(x=>x.id),['pending-1','pending-2']);
  assert.deepEqual(groups.issued.map(x=>x.id),['issued']);
  assert.deepEqual(groups.history.map(x=>x.id),['acknowledged','withdrawn','withdrawn-recall']);
  assert.equal(Object.values(groups).flat().length,rows.length);
  assert.deepEqual(Object.values(groupPharmacistQueue([])).flat(),[]);
});
