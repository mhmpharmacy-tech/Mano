import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ingredientReviewRegistry,ingredientSourceLinks} from './ingredientClinicalReview.ts';
import {unifiedProductReview} from './unifiedProductReview.ts';

test('reference links are independent, deduplicated and HTTPS only',()=>{
 const primary='https://example.org/primary';
 assert.deepEqual(ingredientSourceLinks(primary,'Section; '+primary+'; https://example.org/article?q=a%2Cb#page=2; (https://example.org/other).'),[primary,'https://example.org/article?q=a%2Cb#page=2','https://example.org/other']);
 assert.deepEqual(ingredientSourceLinks('javascript:alert(1)','http://example.org/insecure https://user:secret@example.org/unsafe'),[]);
 for(const p of ingredientReviewRegistry.profiles){
  const links=ingredientSourceLinks(p.source,p.sourceSection);
  assert.ok(links.includes(p.source),p.id);
  assert.equal(links.length,new Set(links).size,p.id);
 }
});

test('publication candidates cannot be mistaken for a clinical release',()=>{
 const review=JSON.parse(readFileSync(new URL('../../docs/review/clinical-publication-authorizations-20261203.json',import.meta.url),'utf8')) as {
  mode:string;
  claims:Array<{id:string;profileId:string|null;status:string;releaseStatus:string;evidence:Array<{publisher:string;url:string;type:string;accessed:string}>}>;
  pendingClaims:Array<{id:string;profileId:string|null;status:string;releaseStatus:string;evidence:Array<{publisher:string;url:string;type:string;accessed:string}>}>;
 };
 assert.equal(review.mode,'claim_level_editorial_authorization_review_only');
 const claims=[...review.claims,...review.pendingClaims];
 const profiles=ingredientReviewRegistry.profiles;
 const ids=new Set(profiles.map(p=>p.id));
 assert.equal(ids.size,profiles.length);
 assert.equal(new Set(claims.map(c=>c.id)).size,claims.length);
 for(const c of claims){
  assert.ok(c.profileId===null||ids.has(c.profileId),c.id);
  assert.equal(c.releaseStatus,'not_authorized_for_release',c.id);
  assert.ok(c.evidence.length>0,c.id);
  for(const e of c.evidence){
   assert.ok(e.publisher&&e.type&&e.accessed,c.id);
   assert.ok(ingredientSourceLinks(e.url,'').includes(e.url),c.id);
  }
 }
 for(const p of profiles){
  assert.equal(p.clinicalApproved,false,p.id);
  assert.equal(p.labelVerified,false,p.id);
  assert.equal(p.dose,null,p.id);
 }
 for(const p of unifiedProductReview.items){
  assert.notEqual(p.clinicalApproved,true,p.key);
  assert.notEqual(p.labelVerified,true,p.key);
 }
});


test('source-verified educational claims have explicit evidence and do not enable clinical release',()=>{
 const review=JSON.parse(readFileSync(new URL('../../docs/review/clinical-publication-authorizations-20261203.json',import.meta.url),'utf8'));
 for(const c of review.claims){
  assert.equal(c.status,'evidence_verified_owner_authorized_education',c.id);
  assert.equal(c.ownerAuthorization,'2026-12-03_up_to_date_or_reliable_reference',c.id);
  const v=c.evidenceVerification;
  assert.equal(v?.status,'supported_by_directly_reviewed_authoritative_source',c.id);
  assert.ok(v.publisher&&v.date&&v.section&&v.support&&v.reviewedBy,c.id);
  assert.ok(c.evidence.some((e:{url:string})=>e.url===v.url),c.id);
  assert.equal(c.releaseStatus,'not_authorized_for_release',c.id);
 }
 for(const c of review.pendingClaims){
  assert.notEqual(c.evidenceVerification?.status,'supported_by_directly_reviewed_authoritative_source',c.id);
  assert.equal(c.releaseStatus,'not_authorized_for_release',c.id);
 }
});


test('clinical evidence ledger and pending identity queue reconcile against live catalog',()=>{
 const ledger=JSON.parse(readFileSync(new URL('../../docs/review/profile-evidence-acceptance-20261203.json',import.meta.url),'utf8'));
 const queue=JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json',import.meta.url),'utf8'));
 const profiles=ingredientReviewRegistry.profiles;
 const items=unifiedProductReview.items;
 const byKey=new Map(items.map(p=>[p.key,p]));
 const byId=new Map(profiles.map(p=>[p.id,p]));
 const links=new Set<string>();
 const evidenceIds=new Set<string>();
 assert.equal(byKey.size,items.length);
 assert.equal(byId.size,profiles.length);
 assert.equal(ledger.mode,'reference_supported_core_safety_review_only');
 for(const p of profiles){
  for(const key of p.productKeys){
   assert.ok(!links.has(key),'Duplicate clinical mapping: '+key);
   links.add(key);
   const item=byKey.get(key);
   assert.ok(item,'Missing catalog product: '+key);
   assert.ok(['medicine','cough','supplement'].includes(item.group),key);
   assert.equal(item.reportedIdentity?.active,p.active,key);
   assert.ok(p.forms.some(form=>form===item.reportedIdentity?.form),key);
   assert.equal(item.clinicalApproved,false,key);
   assert.equal(item.labelVerified,false,key);
  }
 }
 for(const entry of ledger.entries){
  const p=byId.get(entry.profileId);
  assert.ok(p,entry.profileId);
  assert.ok(!evidenceIds.has(entry.profileId),entry.profileId);
  evidenceIds.add(entry.profileId);
  assert.equal(entry.active,p.active,entry.profileId);
  assert.deepEqual([...entry.productKeys].sort(),[...p.productKeys].sort(),entry.profileId);
  assert.equal(entry.status,'CORE_SAFETY_EVIDENCE_ACCEPTED',entry.profileId);
  assert.equal(entry.clinicalApproved,false,entry.profileId);
  assert.equal(entry.labelVerified,false,entry.profileId);
  assert.equal(entry.independentClinicalReview,false,entry.profileId);
  assert.equal(entry.dose,null,entry.profileId);
  assert.ok(entry.verifiedScope.length>0&&entry.remaining.length>0,entry.profileId);
  assert.ok(entry.references.length>0,entry.profileId);
  for(const ref of entry.references){
   assert.ok(ref.publisher&&ref.section&&ref.access,entry.profileId);
   assert.ok(ingredientSourceLinks(ref.url,'').includes(ref.url),entry.profileId);
  }
 }
 assert.equal(ledger.totalProfiles,profiles.length);
 assert.equal(ledger.coreSafetyReviewed,evidenceIds.size);
 assert.equal(ledger.coreSafetyPending,profiles.length-evidenceIds.size);
 assert.equal(ledger.linkedProductsInReviewedProfiles,new Set(ledger.entries.flatMap((e:{productKeys:string[]})=>e.productKeys)).size);
 const pending=items.filter(p=>['medicine','cough','supplement'].includes(p.group)&&!links.has(p.key)).map(p=>p.key).sort();
 const queued=queue.items.map((p:{productKey:string})=>p.productKey).sort();
 assert.deepEqual(queued,pending);
 for(const p of queue.items){
  assert.equal(p.clinicalApproved,false,p.productKey);
  assert.equal(p.labelVerified,false,p.productKey);
  assert.equal(p.dose,null,p.productKey);
 }
 assert.equal(queue.counts.catalog,items.length);
 assert.equal(queue.counts.profiles,profiles.length);
 assert.equal(queue.counts.linked,links.size);
 assert.equal(queue.counts.pending,pending.length);
});

test('Fefol Kids ingredient link does not resolve or infer strength from flavor',()=>{
 const queue=JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json',import.meta.url),'utf8'));
 const key='base:intrapharm-fefol-kids';
 const item=unifiedProductReview.items.find(p=>p.key===key);
 assert.ok(item);
 assert.equal(item.reportedIdentity?.strength,null);
 assert.equal(item.clinicalApproved,false);
 assert.equal(item.labelVerified,false);
 const followup=queue.linkedFormulationFollowups.find((p:{productKey:string})=>p.productKey===key);
 assert.ok(followup);
 assert.equal(followup.status,'LINKED_INGREDIENT_ONLY_FORMULATION_UNRESOLVED');
 assert.equal(followup.dose,null);
 assert.equal(followup.labelVerified,false);
 assert.equal(followup.clinicalApproved,false);
 const variants=followup.additionalEvidence.variants;
 assert.deepEqual(variants.map((v:{nominalMg:number})=>v.nominalMg),[7,14]);
 assert.equal(variants[1].reportedMgPerMl,null);
 assert.ok(variants[0].flavors.includes('orange')&&variants[1].flavors.includes('orange'));
 const profile=ingredientReviewRegistry.profiles.find(p=>p.productKeys.includes(key));
 assert.ok(profile);
 assert.equal(profile.dose,null);
 assert.equal(profile.clinicalApproved,false);
});

test('conflicting FerroKids concentrations remain unverified and duplicate candidates are not merged by name',()=>{
 const q=JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json',import.meta.url),'utf8'));
 const ferro=unifiedProductReview.items.find(p=>p.key==='base:eurhovital-ferrokids');
 assert.ok(ferro);
 assert.equal(ferro.sourceStatus,'conflict');
 assert.equal(ferro.reportedIdentity,null);
 assert.equal(ferro.clinicalApproved,false);
 const pending=q.items.find((p:{productKey:string})=>p.productKey===ferro.key);
 assert.ok(pending);
 assert.equal(pending.status,'SOURCE_CONFLICT');
 assert.equal(pending.identityEvidenceReview.bilingualSupplierReview.verifiedStrength,null);
 assert.equal(pending.dose,null);
 assert.ok(!ingredientReviewRegistry.profiles.some(p=>p.productKeys.includes(ferro.key)));
 const reviewed=new Set<string>();
 for(const g of q.duplicateCandidateReview.groups){
  assert.equal(g.mergeAuthorized,false);
  for(const key of g.keys as string[]){
   assert.ok(!reviewed.has(key),key);
   reviewed.add(key);
   const item=unifiedProductReview.items.find(p=>p.key===key);
   assert.ok(item,key);
   assert.ok(item.duplicateCandidates.length>0,key);
  }
 }
 assert.equal(reviewed.size,q.duplicateCandidateReview.reviewedCandidates);
 assert.deepEqual([...reviewed].sort(),unifiedProductReview.items.filter(p=>p.duplicateCandidates.length>0).map(p=>p.key).sort());
});


test('linked formulation followups are explicitly non-executable and separate from unlinked queue',()=>{
 const queue=JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json',import.meta.url),'utf8'));
 const pending=new Set<string>(queue.items.map((p:{productKey:string})=>p.productKey));
 const followups=new Set<string>();
 for(const followup of queue.linkedFormulationFollowups??[]){
  const key=followup.productKey;
  assert.ok(!pending.has(key),key);
  assert.ok(!followups.has(key),key);
  followups.add(key);
  assert.equal(followup.status,'LINKED_INGREDIENT_ONLY_FORMULATION_UNRESOLVED',key);
  assert.equal(followup.clinicalApproved,false,key);
  assert.equal(followup.labelVerified,false,key);
  assert.equal(followup.dose,null,key);
  const product=unifiedProductReview.items.find(p=>p.key===key);
  assert.ok(product,key);
  assert.equal(product.reportedIdentity?.strength,null,key);
  assert.equal(product.labelVerified,false,key);
  assert.equal(product.clinicalApproved,false,key);
  const profile=ingredientReviewRegistry.profiles.filter(p=>p.productKeys.includes(key));
  assert.equal(profile.length,1,key);
  assert.equal(profile[0].dose,null,key);
  assert.equal(profile[0].clinicalApproved,false,key);
 }
});
