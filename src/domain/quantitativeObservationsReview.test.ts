import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {unifiedProductReview} from './unifiedProductReview.ts';

const queue=JSON.parse(readFileSync(new URL('../../docs/review/clinical-coverage-reconciliation-20261203.json',import.meta.url),'utf8'));
type Observation={sourceField:string;component:string;unit:string;basis:{value:number;unit:string}|null;representation:string;value:number|number[]|string|null;operator:string|null;raw:unknown};
type SourceRecord={productKey:string;sourcePath:string;jsonPointer:string;sourceUrl:string;scope:string;observations:Observation[];clinicalApproved:boolean;labelVerified:boolean;eligibleForDoseCalculation:boolean;dose:unknown};
const registry=JSON.parse(readFileSync(new URL('../../docs/review/quantitative-observations-review-20261204.json',import.meta.url),'utf8')) as {schemaVersion:number;mode:string;counts:Record<string,number>;records:SourceRecord[]};

test('individual quantitative observations remain source-specific and non-executable',()=>{
 assert.equal(registry.schemaVersion,1);
 assert.equal(registry.mode,'quantitative_observations_review_only');
 const keys=new Set(unifiedProductReview.items.map(p=>p.key));
 const seen=new Set<string>();
 for(const record of registry.records){
  assert.ok(keys.has(record.productKey));
  assert.equal(record.sourcePath,'docs/review/clinical-coverage-reconciliation-20261203.json');
  assert.ok(!seen.has(record.jsonPointer));seen.add(record.jsonPointer);
  const segments=record.jsonPointer.slice(1).split('/');
  assert.equal(segments[0],'items');assert.equal(queue.items[Number(segments[1])].productKey,record.productKey);
  const source=segments.reduce((obj,key)=>obj[key],queue);
  assert.equal(record.sourceUrl,source.url);
  assert.equal(record.scope,segments[3]==='historicalStudyReview'||typeof source.studyYear==='number'?'historical_study_not_current_label':source.market?'foreign_market_not_local_label':'source_reported_not_verified');
  assert.equal(record.clinicalApproved,false);assert.equal(record.labelVerified,false);
  assert.equal(record.eligibleForDoseCalculation,false);assert.equal(record.dose,null);
  assert.ok(record.observations.length);
  assert.equal(new Set(record.observations.map(o=>o.sourceField)).size,record.observations.length);
  for(const o of record.observations){
   const raw=o.sourceField.split('/').reduce((obj,key)=>obj[key],source);
   assert.deepEqual(o.raw,raw);
   assert.ok(o.component.trim()&&o.unit.trim());
   if(o.basis){assert.ok(Number.isFinite(o.basis.value)&&o.basis.value>0);assert.ok(['mL','g','drops','bottle','sachet','capsule'].includes(o.basis.unit));}
   if(o.sourceField==='reportedCFU'&&raw!==null&&typeof raw==='object'){
    assert.equal(o.representation,'threshold');assert.equal(o.value,raw.value);assert.equal(o.operator,raw.operator);assert.deepEqual(o.basis,raw.basis);
   }else{
    assert.deepEqual(o.value,raw);
    if(o.sourceField==='reportedMinimumCFUPerCapsuleAtBatchRelease'){assert.equal(o.operator,'>=');assert.equal(o.representation,'threshold');}
    else assert.equal(o.operator,null);
   }
   if(o.representation==='range'||o.representation==='alternatives'){assert.ok(Array.isArray(o.value)&&o.value.every(v=>Number.isFinite(v)&&v>=0));}
   else if(o.representation==='text'){assert.equal(typeof o.value,'string');assert.equal(o.basis,null);}
   else if(o.value!==null){assert.ok(typeof o.value==='number'&&Number.isFinite(o.value)&&o.value>=0);}
  }
 }
 const all=registry.records.flatMap(r=>r.observations);
 assert.deepEqual(registry.counts,{products:new Set(registry.records.map(r=>r.productKey)).size,sourceRecords:registry.records.length,observations:all.length,cfu:all.filter(o=>o.unit==='CFU').length,unknownBasis:all.filter(o=>o.basis===null).length,unknownValue:all.filter(o=>o.value===null).length,historicalSources:registry.records.filter(r=>r.scope==='historical_study_not_current_label').length,foreignSources:registry.records.filter(r=>r.scope==='foreign_market_not_local_label').length});
});

test('ambiguous CFU, alternative strengths, salt basis and extract markers cannot be silently converted',()=>{
 const observations=(key:string)=>registry.records.filter(r=>r.productKey===key).flatMap(r=>r.observations);
 const drops=observations('base:gmp-prokid-drops');
 assert.equal(drops.length,2);
 for(const o of drops){assert.equal(o.operator,'>');assert.equal(o.value,1000000000);assert.deepEqual(o.basis,{value:5,unit:'drops'});}
 const protect=observations('base:gmp-protect-pouya').find(o=>o.sourceField==='reportedCFUText');
 assert.equal(protect?.representation,'text');assert.equal(protect?.basis,null);
 const zinc=observations('base:razak-zinc-sulfate-10').filter(o=>o.sourceField==='reportedElementalZincMg');
 assert.ok(zinc.length>0&&zinc.every(o=>o.value===null));
 const alternative=observations('base:eurhovital-ad-drops').find(o=>o.representation==='alternatives');
 assert.deepEqual(alternative?.value,[400,600]);
 const rub=observations('family:bb-cold-goldaru');
 assert.equal(rub.length,3);assert.ok(rub.every(o=>o.representation==='range'&&o.basis?.unit==='g'&&o.basis.value===1));
 const pelargin=observations('family:pelargin-drops');
 assert.ok(pelargin.some(o=>o.basis===null));assert.ok(pelargin.some(o=>o.basis?.unit==='bottle'));
 const percent=observations('family:dineh-avipact-120').find(o=>o.unit==='%');
 assert.equal(percent?.basis,null);
 const foreign=registry.records.find(r=>r.productKey==='base:yomogi-capsule'&&r.scope==='foreign_market_not_local_label');
 assert.ok(foreign?.observations.some(o=>o.unit==='CFU'&&o.operator==='>='));
});
