import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {evaluateCareFollowUp, CARE_FOLLOWUP_ADVERSE_FLAGS, ADHERENCE_OPTIONS, SYMPTOM_TREND_OPTIONS} from './upstream/careFollowUp.ts';
import core from './core.cjs';
const source=readFileSync(new URL('./upstream/careFollowUp.ts',import.meta.url));
assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),"2e9b8fc3494bc55c2ea7bd4d646c078bf3a7c7b7");
assert.deepEqual(CARE_FOLLOWUP_ADVERSE_FLAGS.filter(x=>x.isRedFlag).map(x=>x.id),core.red);
assert.deepEqual(ADHERENCE_OPTIONS.map(x=>x.id),Object.keys(core.adherence));
assert.deepEqual(SYMPTOM_TREND_OPTIONS.map(x=>x.id),Object.keys(core.trends));
let count=0;
for(const f of core.fixtures){
 const r=core.route(f.reason,f.context,f.reported);
 if(r.status==='review'){
  const evaluation=evaluateCareFollowUp(r.followup);
  assert.notEqual(evaluation.actionLevel,'URGENT_ESCALATION');
  // Case 06 shows why the shortcut is a request for review, not an automatic disposition:
  // existing evaluator may return monitoring for explicitly reported adherence.
  if(f.id==='06')assert.equal(evaluation.actionLevel,'CONTINUE_HOME_MONITORING');
  else assert.equal(evaluation.actionLevel,'PHARMACIST_REVIEW');
  count++;
 }else if(r.status==='urgent'){
  const evaluation=evaluateCareFollowUp({symptomTrend:f.reported.trend,adherence:f.reported.adherence,adverseFlagIds:f.reported.flags});
  assert.equal(evaluation.actionLevel,'URGENT_ESCALATION');count++;
 }else assert.equal(r.followup,null);
}
console.log(JSON.stringify({upstreamCases:count,upstreamBlob:"2e9b8fc3494bc55c2ea7bd4d646c078bf3a7c7b7",humanObservations:0}));
