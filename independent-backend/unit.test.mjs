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
