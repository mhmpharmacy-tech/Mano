import test from 'node:test';
import assert from 'node:assert/strict';
import comparison from '../data/clinical-rules/quantitative-comparison-review.json';
import display from '../data/clinical-rules/quantitative-evidence-display.json';
import {compareUnifiedProducts,unifiedProductReview} from './unifiedProductReview.ts';

const eligible=(r:typeof display.rows[number])=>['source_reported_not_verified','pictured_carton_transcription'].includes(r.scope)&&r.clinicalApproved===false&&r.labelVerified===false&&r.eligibleForDoseCalculation===false&&r.dose===null;
const unit=(s:string)=>s.match(/^\d+(?:\.\d+)? (mg|mcg|IU|mcg RE|mg NE|mg alpha-TE)$/)?.[1];
const match=(a:typeof display.rows[number]['entries'][number],b:typeof display.rows[number]['entries'][number])=>a.component===b.component&&comparison.allowedComponents.includes(a.component)&&a.detail===null&&b.detail===null&&/^\d+(?:\.\d+)? mL$/.test(a.basisText)&&a.basisText===b.basisText&&!!unit(a.valueText)&&unit(a.valueText)===unit(b.valueText);

test('quantitative comparisons use exact recorded names, units, volume basis and eligible source pairs only',()=>{
 assert.equal(comparison.schemaVersion,1);
 assert.equal(comparison.mode,'exact_reported_quantity_comparison_review_only');
 const expected:typeof comparison.pairs=[];
 for(let i=0;i<display.rows.length;i++)for(let j=i+1;j<display.rows.length;j++){
  const a=display.rows[i],b=display.rows[j];
  if(a.productKey===b.productKey||!eligible(a)||!eligible(b)||a.scope!==b.scope)continue;
  const pair=compareUnifiedProducts([a.productKey,b.productKey]);
  if(!pair||!['supplement','cough'].includes(pair[0].group))continue;
  const fa=pair[0].reportedIdentity?.form,fb=pair[1].reportedIdentity?.form;
  if(fa&&fb&&fa!==fb)continue;
  const matches=a.entries.flatMap((e,k)=>b.entries.flatMap((x,l)=>match(e,x)?[{leftEntry:k,rightEntry:l}]:[]));
  if(matches.length)expected.push({leftId:a.id,rightId:b.id,leftKey:a.productKey,rightKey:b.productKey,matches});
 }
 assert.deepEqual(comparison.pairs,expected);
 assert.equal(comparison.pairs.length,5);
 assert.equal(new Set(comparison.pairs.map(p=>[p.leftKey,p.rightKey].sort().join('|'))).size,3);
 assert.equal(comparison.pairs.reduce((n,p)=>n+p.matches.length,0),22);
 for(const p of comparison.pairs){
  assert.ok(compareUnifiedProducts([p.rightKey,p.leftKey]));
  const l=display.rows.find(r=>r.id===p.leftId)!,r=display.rows.find(r=>r.id===p.rightId)!;
  for(const m of p.matches)assert.ok(match(l.entries[m.leftEntry],r.entries[m.rightEntry]));
 }
});

test('unknowns, ranges, CFU, unmatched volume and ambiguous chemical forms never align',()=>{
 const make=(component:string,valueText:string,basisText:string,detail:null|string=null)=>({component,componentFa:component,valueText,basisText,detail});
 const a=make('elemental iron','15 mg','5 mL');
 assert.ok(match(a,make('elemental iron','7 mg','5 mL')));
 for(const b of [
  make('iron','15 mg','5 mL'),make('elemental iron','15 mcg','5 mL'),
  make('elemental iron','15 mg','10 mL'),make('elemental iron','مقدار نامشخص','5 mL'),
  make('elemental iron','7–15 mg','5 mL'),make('elemental iron','15 mg','مبنای مقدار نامشخص'),
  make('elemental iron','15 mg','5 mL','different label form')
 ])assert.equal(match(a,b),false);
 const c=make('organism count','1000000000 CFU','5 mL');
 assert.equal(match(c,c),false);
});


test('excluded conflict comparisons retain original evidence rows and cannot be reopened by reversing keys',()=>{
 const removed=comparison.identityGateReconciliation.excludedPairs;
 assert.equal(removed.length,9);assert.equal(removed.reduce((n,p)=>n+p.matchCount,0),19);
 assert.equal(removed.filter(p=>p.blockedKeys.includes('base:sanostol-plus-iron')).length,2);
 for(const p of removed){
  assert.ok(p.blockedKeys.length);assert.equal(compareUnifiedProducts([p.leftKey,p.rightKey]),null);assert.equal(compareUnifiedProducts([p.rightKey,p.leftKey]),null);
  for(const [id,key] of [[p.leftId,p.leftKey],[p.rightId,p.rightKey]]){assert.ok(display.rows.some(r=>r.id===id&&r.productKey===key));assert.ok(unifiedProductReview.items.some(r=>r.key===key));}
  assert.ok(!comparison.pairs.some(r=>r.leftId===p.leftId&&r.rightId===p.rightId));
 }
 assert.equal(comparison.identityGateReconciliation.retainedPairs,comparison.pairs.length);
});
