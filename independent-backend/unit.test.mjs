import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createAuthLimiter} from './care/auth-limiter.mjs';
import {checkLiquidConsistency} from './care/liquid-consistency.mjs';
import {validateCardReview} from './care/card-review.mjs';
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

test('private care authentication limits each peer and resets at the window boundary',()=>{
  let now=0;
  const allow=createAuthLimiter({perPeer:2,total:8,windowMs:100,clock:()=>now});
  assert.equal(allow('a'),true);assert.equal(allow('a'),true);
  assert.equal(allow('a'),false);assert.equal(allow('b'),true);
  now=99;assert.equal(allow('a'),false);
  now=100;assert.equal(allow('a'),true);
});
test('private care authentication bounds aggregate attempts and peer memory',()=>{
  let now=0;
  const allow=createAuthLimiter({perPeer:2,total:3,capacity:2,windowMs:100,clock:()=>now});
  assert.equal(allow('a'),true);assert.equal(allow('b'),true);
  assert.equal(allow('c'),false);assert.equal(allow('a'),true);
  assert.equal(allow('b'),false);
  now=100;assert.equal(allow('c'),true);assert.equal(allow('b'),true);
});

test('liquid arithmetic guard uses exact ratios and supports Persian decimal input',()=>{
  const a={weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'2.5'};
  assert.deepEqual(checkLiquidConsistency(a),{status:'consistent'});
  assert.deepEqual(checkLiquidConsistency({...a,enteredMl:'25'}),{status:'mismatch'});
  assert.deepEqual(checkLiquidConsistency({...a,enteredMl:'۲٫۵'}),{status:'consistent'});
  assert.deepEqual(checkLiquidConsistency({weightKg:'۱',labelMg:'0.3',labelMl:'0.1',enteredMg:'0.9',enteredMl:'0.3'}),{status:'consistent'});
});
test('liquid guard rejects ambiguity, nonpositive values, hidden units, excess precision and missing fields',()=>{
  const a={weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'2.5'};
  for(const x of ['','0','-1','+1','1e2','1,5','1/5','2.5 mL',' 2.5','2.5001','0002','Infinity','NaN',2.5,null,'1000000']){
    assert.deepEqual(checkLiquidConsistency({...a,enteredMl:x}),{status:'invalid',invalidFields:['enteredMl']});
  }
  assert.equal(checkLiquidConsistency({...a,weightKg:'0'}).status,'invalid');
  assert.equal(checkLiquidConsistency({...a,role:'pharmacist'}).status,'invalid');
  assert.equal(checkLiquidConsistency(null).status,'invalid');
});

test('card issuance requires explicit review and exact liquid agreement, not a claimed pass',()=>{
  const base={mode:'liquid',source:'Synthetic reference fixture',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,
    liquid:{weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'2.5'}};
  assert.equal(validateCardReview(base).status,'recordable');
  assert.equal(validateCardReview({...base,liquid:{...base.liquid,enteredMl:'25'}}).status,'liquid-mismatch');
  assert.equal(validateCardReview({...base,riskReviewed:false}).status,'incomplete');
  assert.equal(validateCardReview({...base,source:'  '}).status,'incomplete');
  assert.equal(validateCardReview({...base,pass:true}).status,'incomplete');
  assert.equal(validateCardReview({...base,mode:'other'}).status,'incomplete');
  assert.equal(validateCardReview({...base,mode:'other',liquid:null}).status,'recordable');
  assert.equal(validateCardReview({...base,liquid:null}).status,'liquid-mismatch');
  assert.equal(validateCardReview(null).status,'incomplete');
});

import {loadIntake,validateIntake,resolveClinicalProduct} from './clinical-catalog/intake.mjs';
test('catalog separates legacy education, ingredients and foreign labels; clinical use stays blocked',()=>{
  const d=loadIntake();
  assert.equal(d.topics.length,10);
  assert.equal(d.ingredients.length,10);
  assert.equal(d.labelExamples.length,10);
  for(const id of ['acetaminophen','us-acetaminophen-160-5','unknown',null]){
    assert.deepEqual(resolveClinicalProduct(d,id),{status:'blocked',reason:'NO_REVIEWED_IRAN_PRODUCT_OR_CLINICAL_RULE'});
  }
});
test('intake rejects promotion, duplicate records, malformed references and fabricated local products',()=>{
  const d=loadIntake();
  for(const modify of [
    x=>x.release='clinical',
    x=>x.clinicalRules.push({enabled:true}),
    x=>x.iranProducts.push({irc:'fake'}),
    x=>x.ingredients.push(x.ingredients[0]),
    x=>x.topics[2].ingredientIds.push('acetaminophen'),
    x=>x.labelExamples[0].market='IR',
    x=>x.labelExamples[0].strength.per=0,
    x=>x.labelExamples[0].evidence.url='https://example.com',
    x=>x.labelExamples[0].evidence.checkedOn='2026-02-31',
    x=>x.labelExamples[0].status='approved'
  ]){const bad=structuredClone(d);modify(bad);assert.throws(()=>validateIntake(bad));}
});

import {loadIranCandidates,validateIranCandidates,findResearchCandidate} from './clinical-catalog/iran-candidates.mjs';
test('Iranian secondary-source candidates remain outside the clinical registry',()=>{
  const d=loadIranCandidates();
  assert.equal(d.candidates.length,8);
  assert.equal(d.candidates.filter(x=>x.ingredientId==='acetaminophen').length,3);
  assert.equal(d.candidates.filter(x=>x.ingredientId==='ibuprofen').length,5);
  for(const x of d.candidates){
    assert.equal(x.irc,null);assert.equal(x.officialLabelUrl,null);
    assert.equal(findResearchCandidate(d,x.id).clinicalUse,'blocked');
    assert.equal(resolveClinicalProduct(loadIntake(),x.id).status,'blocked');
  }
  assert.equal(findResearchCandidate(d,'ایبوپین'),null);
  assert.equal(findResearchCandidate(d,'unknown'),null);
});
test('candidate importer rejects promotion, invented IRC, missing evidence and duplicate identities',()=>{
  const d=loadIranCandidates();
  for(const mutate of [
    x=>x.release='clinical',x=>x.candidates[0].status='approved',
    x=>x.candidates[0].irc='1234567890123456',x=>x.candidates[0].officialLabelUrl='https://nfi.ttac.ir/',
    x=>x.candidates[0].source.url='https://pillix.ir.evil.example/medicine',
    x=>x.candidates[0].source.retrievedOn='2026-02-30',
    x=>x.candidates[0].ingredientId='unknown',x=>x.candidates[0].strength.per=0,
    x=>x.candidates.push({...x.candidates[0],id:'candidate-duplicate'})
  ]){const bad=structuredClone(d);mutate(bad);assert.throws(()=>validateIranCandidates(bad));}
});

import {loadEvidence,validateEvidence,researchCoverage} from './clinical-catalog/evidence.mjs';
test('evidence is versioned, scoped, and never promoted to a treatment rule',()=>{
 const d=loadEvidence();assert.equal(d.sources.length,12);assert.equal(d.entries.length,64);
 for(const id of ['acetaminophen','ibuprofen','cetirizine-hydrochloride','loratadine','dicyclomine-hydrochloride','promethazine-hydrochloride']){
   const r=researchCoverage(id,d);assert.equal(r.clinicalUse,'blocked');assert.equal(r.sections.length,15);
   assert.equal(r.sections.find(x=>x.section==='pediatric-dosing').status,'not-extracted');
   assert.equal(resolveClinicalProduct(loadIntake(),id).status,'blocked');
 }
 assert.equal(researchCoverage('unknown',d),null);
});
test('reject invented reviews, cross-ingredient citations, altered label URLs and invalid dates',()=>{
 const d=loadEvidence();
 for(const mutate of [
  x=>x.release='clinical',x=>x.entries[0].review={approved:true},x=>x.entries[0].status='approved',
  x=>x.entries[0].ingredientId='ibuprofen',x=>x.entries[0].sourceId='aap-ibu',
  x=>x.sources[0].updatedOn='2027-01-01',x=>x.sources[0].url='https://example.com',
  x=>x.sources[0].labelId='us-ibuprofen-100-5',
  x=>x.entries.push(x.entries[0]),x=>x.entries[0].category='pediatric-dosing',
  x=>x.sources[2].url='https://www.healthychildren.org.evil.example/'
 ]){const copy=structuredClone(d);mutate(copy);assert.throws(()=>validateEvidence(copy));}
});

test('same numerical concentration does not imply same ingredient or interchangeable product',()=>{
 const d=loadIntake(),e=loadEvidence();
 const a=d.labelExamples.find(x=>x.id==='us-cetirizine-hcl-1-1');
 const b=d.labelExamples.find(x=>x.id==='us-loratadine-5-5');
 assert.equal(a.strength.amount*b.strength.per,b.strength.amount*a.strength.per);
 assert.notEqual(a.ingredientId,b.ingredientId);
 for(const id of [a.id,b.id,a.ingredientId,b.ingredientId])assert.equal(resolveClinicalProduct(d,id).status,'blocked');
 for(const id of [a.ingredientId,b.ingredientId]){
   const r=researchCoverage(id,e,d);
   assert.equal(r.sections.find(x=>x.section==='renal-hepatic').status,'partial-research');
   assert.equal(r.sections.find(x=>x.section==='pediatric-dosing').status,'not-extracted');
 }
 const bad=structuredClone(e);
 bad.sources.find(x=>x.id==='label-cetirizine-hcl-us').labelId=b.id;
 assert.throws(()=>validateEvidence(bad,d));
});

import {loadRestrictions,validateRestrictions,inspectResearchRestriction} from './clinical-catalog/pediatric-restrictions.mjs';
test('decimal label concentration stays exact and invalid strength forms are rejected',()=>{
 const d=loadIntake(),p=d.labelExamples.find(x=>x.id==='us-promethazine-hcl-625-5');
 assert.equal(p.strength.amount,6.25);assert.equal(p.strength.per,5);
 for(const value of [0,-6.25,6.2501,'6.25',Infinity,NaN,1000000]){
  const x=structuredClone(d);x.labelExamples.find(y=>y.id===p.id).strength.amount=value;
  assert.throws(()=>validateIntake(x));
 }
});
test('research age boundaries never grant clinical clearance',()=>{
 const d=loadRestrictions();assert.equal(d.restrictions.length,2);
 for(const [label,edge] of [['us-dicyclomine-hcl-10-5',6],['us-promethazine-hcl-625-5',24]]){
  assert.deepEqual(inspectResearchRestriction(label,edge-1,d),{clinicalUse:'blocked',finding:'within-label-restriction'});
  assert.deepEqual(inspectResearchRestriction(label,edge,d),{clinicalUse:'blocked',finding:'outside-recorded-age-restriction-not-clearance'});
  assert.equal(inspectResearchRestriction(label,edge+1,d).clinicalUse,'blocked');
  for(const age of [null,-1,'6',6.5,216])assert.equal(inspectResearchRestriction(label,age,d).finding,'invalid-input');
 }
 assert.equal(inspectResearchRestriction('unknown',12,d).finding,'no-research-record');
 for(const change of [x=>x.release='clinical',x=>x.restrictions[0].exclusiveUpperAge=5,x=>x.restrictions[0].status='approved',x=>x.restrictions[0].evidenceId=x.restrictions[1].evidenceId,x=>x.restrictions.pop()]){
  const bad=structuredClone(d);change(bad);assert.throws(()=>validateRestrictions(bad));
 }
});

test('GI evidence remains scoped to product and exact strength basis',()=>{
 const d=loadIntake(),e=loadEvidence();
 for(const id of ['ondansetron','famotidine','metoclopramide','loperamide-hydrochloride']){
  assert.equal(researchCoverage(id,e,d).clinicalUse,'blocked');
  assert.equal(resolveClinicalProduct(d,id).status,'blocked');
 }
 const l=d.labelExamples.find(x=>x.ingredientId==='loperamide-hydrochloride');
 assert.equal(l.strength.per,7.5);
 assert.equal(d.labelExamples.find(x=>x.ingredientId==='famotidine').form,'powder-for-suspension');
 for(const invalid of [0,-7.5,7.5001,'7.5',Infinity]){
  const copy=structuredClone(d);copy.labelExamples.find(x=>x.id===l.id).strength.per=invalid;
  assert.throws(()=>validateIntake(copy));
 }
});

import {normalizeFamilyPhone,validFamilyPassword} from './care/family-password.mjs';
test('family password identity and password bounds',()=>{
  assert.equal(normalizeFamilyPhone('۰۹۱۰۰۰۰۰۰۰۱'),'09100000001');
  assert.equal(normalizeFamilyPhone('٠٩١٠٠٠٠٠٠٠١'),'09100000001');
  for(const phone of [null,123,'+989100000001','091-00000001','0910000000','091000000012'])assert.equal(normalizeFamilyPhone(phone),null);
  assert.equal(validFamilyPassword('family phrase for testing'),true);
  assert.equal(validFamilyPassword('عبارت عبور طولانی خانواده'),true);
  for(const pass of [null,123,'short',' '.repeat(20),'a'.repeat(129),'long family pass\u0000word'])assert.equal(validFamilyPassword(pass),false);
});
