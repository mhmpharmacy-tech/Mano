import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { once } from 'node:events';
import https from 'node:https';
import { careApp } from './host.mjs';
import { operate } from './operator.mjs';

// Only invoked by the disposable passkey pilot, on an isolated loopback listener.
export async function testMultiCardIssuance(admin,pool,defaultSite,env){
  assert.equal(env.MANO_CARE_TEST_DISPOSABLE,'true');
  const pharmacy=await operate(admin,'pharmacy',{name:'Synthetic multi-card pharmacy'});
  const foreign=await operate(admin,'pharmacy',{name:'Synthetic foreign pharmacy'});
  const family=await operate(admin,'family',{label:'Synthetic multi-card family'});
  const staff=await operate(admin,'pharmacist',{label:'Synthetic multi-card pharmacist',pharmacyId:pharmacy.id,verificationRef:'TEST-ONLY'});
  const other=await operate(admin,'pharmacist',{label:'Synthetic other pharmacist',pharmacyId:foreign.id,verificationRef:'TEST-ONLY'});
  async function session(account){
    const token=randomBytes(32).toString('base64url');
    const {rows:[row]}=await admin.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2) RETURNING context',[createHash('sha256').update(token).digest('hex'),account.accountId]);
    return {token,context:row.context};
  }
  const f=await session(family),s=await session(staff),o=await session(other);
  const ca=readFileSync(env.MANO_CARE_DB_CA_FILE);
  const server=https.createServer({cert:readFileSync(env.MANO_CARE_TLS_CERT_FILE),key:readFileSync(env.MANO_CARE_TLS_KEY_FILE)});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const site=new URL('https://localhost:'+server.address().port);
  server.on('request',careApp(pool,site,new URL('../../dist',import.meta.url).pathname,null,null,null,{multiCardIssuanceEnabled:true,followupReceiptsEnabled:true}));
  function request(origin,actor,path,body){
    return new Promise((resolve,reject)=>{
      const data=body===undefined?undefined:JSON.stringify(body);
      const req=https.request(new URL('/api/care/'+path,origin),{
        family:4,ca,agent:false,method:data===undefined?'GET':'POST',
        headers:{'x-mano-care':'1','x-mano-context':actor.context,cookie:'__Host-mano-care='+actor.token,
          ...(data===undefined?{}:{origin:origin.origin,'content-type':'application/json','content-length':Buffer.byteLength(data)})}
      },res=>{
        const chunks=[];res.on('data',c=>chunks.push(c));res.on('error',reject);
        res.on('end',()=>{try{resolve({status:res.statusCode,data:JSON.parse(Buffer.concat(chunks).toString('utf8'))});}catch(e){reject(e);}});
      });
      req.setTimeout(15000,()=>req.destroy(Error('Synthetic care request timed out')));
      req.on('error',reject);req.end(data);
    });
  }
  try{
    const childId=randomUUID(),caseId=randomUUID(),path='cases/'+caseId+'/';
    assert.equal((await request(site,f,'children',{id:childId,alias:'Synthetic child',ageMonths:18})).status,200);
    assert.equal((await request(site,f,'cases',{id:caseId,childId,pharmacyId:pharmacy.id,question:'Synthetic multi-card test',consent:'care-v1'})).status,200);
    const review={mode:'other',source:'Synthetic reference v1',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null};
    const read=p=>JSON.parse(readFileSync(new URL('../../src/data/'+p,import.meta.url),'utf8'));
    const {buildCarePhotoOptions}=await import('../../src/domain/careCardPhotoOptions.ts');
    const option=buildCarePhotoOptions(read('catalog-review/published-product-photos.json'),read('clinical-rules/unified-product-review.json'),read('clinical-rules/owner-catalog-scope-v71.json'),read('clinical-rules/catalog-storage-brand-review.json')).find(x=>x.key==='family:ciplex-sina-10');
    assert.ok(option);
    const photo={key:option.key,sha256:option.sha256,confirmed:true};
    const item={medicine:'Synthetic A',strength:'Synthetic strength A',instructions:'Synthetic direction A',followUp:'Synthetic follow-up A',attested:true,review};
    const reminder={zone:'Asia/Tehran',startDate:'2099-12-16',endDate:'2099-12-20',times:['08:00','20:00'],confirmed:true};
    const directions='دفعات مصرف: روزی دو بار\nSynthetic direction B';
    const {bindCareReminder}=await import('./care-reminder-plan.mjs');
    const bound=bindCareReminder(reminder,directions);
    assert.ok(bound);
    const draft={items:[{...item,medicine:option.name,strength:option.identity.strength,photo},{...item,medicine:'Synthetic B',strength:'Synthetic strength B',instructions:directions,followUp:'Synthetic follow-up B',reminder}],combinedReviewed:true,combinedNote:'Private synthetic combined note',followupSchedule:{days:2,confirmed:true}};
    const liquidReview={...review,mode:'liquid',liquid:{weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'2.5'}};
    const syringe={capacityUl:5000,stepUl:500,confirmed:true};
    const {composeCareInstructions}=await import('../../src/domain/careHandover.ts');
    draft.items[1].review={...liquidReview,oralSyringe:syringe};
    draft.items[1].instructions=composeCareInstructions('liquid',directions,'6','2.5');
    assert.ok(draft.items[1].instructions);
    const invalidSingle={...item,review:liquidReview,instructions:'مقدار هر نوبت: ۲۵ میلی‌لیتر (معادل ۶ میلی‌گرم)\nSynthetic directions'};
    const mismatch=await request(site,s,path+'card',invalidSingle);
    assert.equal(mismatch.status,400);
    assert.equal(mismatch.data.code,'INSTRUCTION_MISMATCH');
    assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.cards WHERE case_id=$1',[caseId])).rows[0].n,0);
    const body={draft,confirmed:true};
    assert.deepEqual((await request(defaultSite,s,path+'multi-medicine-draft',draft)).data,{status:'recordable-draft',count:2,issuable:false});
    assert.equal((await request(defaultSite,s,path+'multi-card',body)).status,404);
    assert.deepEqual((await request(site,s,path+'multi-medicine-draft',draft)).data,{status:'recordable-draft',count:2,issuable:true});
    assert.equal((await request(site,f,path+'multi-card',body)).status,403);
    assert.equal((await request(site,o,path+'multi-card',body)).status,404);
    assert.equal((await request(site,{...s,context:randomUUID()},path+'multi-card',body)).status,409);
    assert.equal((await request(site,s,path+'multi-card',{draft,confirmed:false})).status,400);
    const wrongPhoto={...draft,items:[{...draft.items[0],photo:{...photo,sha256:'0'.repeat(64)}},draft.items[1]]};
    assert.equal((await request(site,s,path+'multi-card',{draft:wrongPhoto,confirmed:true})).status,400);
    const wrongSyringe={...draft,items:[draft.items[0],{...draft.items[1],review:{...draft.items[1].review,oralSyringe:{...syringe,stepUl:1000}}}]};
    assert.equal((await request(site,s,path+'multi-card',{draft:wrongSyringe,confirmed:true})).status,400);
    const wrongReminder={...draft,items:[draft.items[0],{...draft.items[1],reminder:{...reminder,times:['08:00']}}]};
    assert.equal((await request(site,s,path+'multi-card',{draft:wrongReminder,confirmed:true})).status,400);
    assert.equal((await request(site,s,path+'multi-card',{draft:{...draft,followupSchedule:{days:0,confirmed:true}},confirmed:true})).status,400);
    assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.cards WHERE case_id=$1',[caseId])).rows[0].n,0);
    assert.equal((await request(site,s,path+'multi-card',body)).status,200);
    assert.equal((await request(site,s,path+'multi-card',body)).status,200);
    assert.equal((await request(site,s,path+'multi-card',{...body,draft:{...draft,combinedNote:'Changed private note'}})).status,409);
    assert.equal((await request(site,s,path+'multi-medicine-draft',draft)).status,409);
    const rows=(await admin.query('SELECT instructions,review FROM mano_care.cards WHERE case_id=$1',[caseId])).rows;
    assert.equal(rows.length,1);assert.equal(rows[0].review.multiMedicine.items.length,2);
    assert.equal(rows[0].review.multiMedicine.combinedNote,draft.combinedNote);
    const familyView=(await request(site,f,'workspace')).data.cases.find(c=>c.id===caseId);
    assert.deepEqual(rows[0].review.issuer,{version:'issuer-v1',label:'Synthetic multi-card pharmacist'});
    assert.equal(familyView.card.issuerLabel,'Synthetic multi-card pharmacist');
    assert.equal(JSON.stringify(familyView.card).includes('TEST-ONLY'),false);
    assert.ok(familyView.card.instructions.includes('Synthetic direction A'));
    assert.ok(familyView.card.instructions.includes('Synthetic direction B'));
    assert.ok(familyView.card.instructions.includes('Synthetic follow-up B'));
    assert.deepEqual(familyView.card.items,draft.items.map(({medicine,strength,instructions,followUp,photo,reminder},index)=>({medicine,strength,instructions:reminder?instructions+'\n'+bound.text:instructions,followUp,...(photo?{photo:{key:photo.key,sha256:photo.sha256}}:{}),...(reminder?{reminder:bound.plan}:{}),...(index===1?{liquidDose:{ml:'2.5',mg:'6'},oralSyringe:syringe}:{})})));
    const {issuedLiquidDoseDisplay}=await import('../../src/domain/issuedLiquidDose.ts');
    assert.deepEqual(issuedLiquidDoseDisplay(familyView.card.items[1].liquidDose,familyView.card.items[1].instructions),{ml:'۲٫۵',mg:'۶'});
    assert.deepEqual((await request(site,f,'current-reminders')).data,{count:0,scope:'current-workspace'});
    assert.equal((await request(site,s,'current-reminders')).status,403);
    const expected=(await admin.query("SELECT ((issued_at AT TIME ZONE 'Asia/Tehran')::date+2)::text AS due FROM mano_care.cards WHERE case_id=$1",[caseId])).rows[0].due;
    assert.deepEqual(familyView.card.followupSchedule,{dueDate:expected,status:'upcoming'});
    const early={id:randomUUID(),childId,caseId,symptomTrend:'improving',adherence:'as_directed',actionLevel:'continue_home_monitoring',noteText:'Synthetic early report',shareConsent:'followup-share-v1'};
    assert.equal((await request(site,f,'followups',early)).status,200);
    const consentRow=(await admin.query('SELECT share_consent_version,created_at FROM mano_care.followup_records WHERE id=$1',[early.id])).rows[0];
    assert.equal(consentRow.share_consent_version,'followup-share-v1');
    assert.ok(consentRow.created_at);
    assert.equal((await request(site,f,'followups',early)).status,200);
    assert.equal((await admin.query('SELECT id FROM mano_care.followup_records WHERE id=$1',[early.id])).rowCount,1);
    const privateReport={...early,id:randomUUID(),caseId:null};
    delete privateReport.shareConsent;
    assert.equal((await request(site,f,'followups',privateReport)).status,200);
    assert.equal((await admin.query('SELECT share_consent_version FROM mano_care.followup_records WHERE id=$1',[privateReport.id])).rows[0].share_consent_version,null);
    assert.equal((await request(site,s,'workspace')).data.followups.some(r=>r.id===privateReport.id),false);
    const receipt={followupId:early.id,confirmed:true};
    assert.equal((await request(site,f,'followup-receipt',receipt)).status,403);
    assert.equal((await request(site,o,'followup-receipt',receipt)).status,409);
    assert.equal((await request(site,s,'followup-receipt',{...receipt,confirmed:false})).status,400);
    const reply={id:randomUUID(),followupId:early.id,text:'Synthetic linked pharmacist reply',confirmed:true};
    assert.equal((await request(site,s,path+'followup-reply',reply)).status,409);
    assert.equal((await request(site,s,'followup-receipt',receipt)).status,200);
    assert.equal((await request(site,s,'followup-receipt',receipt)).status,200);
    assert.equal((await request(site,f,path+'followup-reply',reply)).status,403);
    assert.notEqual((await request(site,o,path+'followup-reply',reply)).status,200);
    assert.equal((await request(site,s,path+'followup-reply',{...reply,followupId:randomUUID()})).status,409);
    assert.equal((await request(site,s,path+'followup-reply',{...reply,confirmed:false})).status,400);
    assert.equal((await request(site,s,path+'followup-reply',reply)).status,200);
    assert.equal((await request(site,s,path+'followup-reply',reply)).status,200);
    assert.equal((await request(site,s,path+'followup-reply',{...reply,id:randomUUID()})).status,409);
    assert.equal((await request(site,s,path+'followup-reply',{...reply,text:'changed'})).status,409);
    assert.equal((await admin.query('SELECT id FROM mano_care.messages WHERE followup_id=$1',[early.id])).rowCount,1);
    const receiptRows=(await admin.query('SELECT reviewer_id FROM mano_care.followup_review_receipts WHERE followup_id=$1',[early.id])).rows;
    assert.deepEqual(receiptRows,[{reviewer_id:staff.accountId}]);
    const afterReceipt=(await request(site,f,'workspace')).data;
    assert.equal(afterReceipt.followupReceiptsAvailable,true);
    assert.equal(afterReceipt.followupRepliesAvailable,true);
    assert.equal(afterReceipt.followups.find(r=>r.id===early.id)?.reply?.messageId,reply.id);
    assert.equal(afterReceipt.followups.find(r=>r.id===early.id)?.reply?.text,reply.text);
    assert.ok(afterReceipt.followups.find(r=>r.id===early.id)?.acknowledgedAt);
    assert.equal(afterReceipt.followups.find(r=>r.id===early.id)?.shareConsentVersion,'followup-share-v1');
    assert.equal(Object.hasOwn(afterReceipt.followups.find(r=>r.id===early.id),'reviewer_id'),false);
    assert.equal((await request(site,o,'workspace')).data.followups.some(r=>r.id===early.id),false);
    assert.equal((await request(site,f,'workspace')).data.cases.find(c=>c.id===caseId).card.followupSchedule.status,'upcoming');
    assert.deepEqual((await request(site,s,'workspace')).data.cases.find(c=>c.id===caseId).card.followupSchedule,{dueDate:expected,status:'upcoming'});
    assert.ok(!JSON.stringify(familyView).includes(draft.combinedNote));
    assert.ok(!JSON.stringify(familyView.card).includes('Synthetic reference v1'));
    assert.equal((await request(site,o,'workspace')).data.cases.length,0);
    assert.equal((await request(site,s,path+'recall',{reason:'Synthetic safety recall',confirmed:true})).status,200);
    assert.equal((await request(site,s,path+'multi-card',body)).status,409);
    assert.equal((await request(site,s,path+'followup-reply',reply)).status,409);
    const recalled=(await request(site,f,'workspace')).data.cases.find(c=>c.id===caseId);
    assert.equal(recalled.card,null);assert.equal(recalled.recall.reason,'Synthetic safety recall');
    assert.deepEqual(rows[0].review.multiMedicine.items[0].photo,{key:photo.key,sha256:photo.sha256});
    console.log('PASS: default-off multi-card gate, authorized atomic issuance, complete family instructions, exact retry, private notes and recall');
  }finally{await new Promise(resolve=>server.close(resolve));}
}
