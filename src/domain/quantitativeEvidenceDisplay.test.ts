import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import display from '../data/clinical-rules/quantitative-evidence-display.json';
import {unifiedProductReview} from './unifiedProductReview.ts';

const load=(name:string)=>JSON.parse(readFileSync(new URL('../../docs/review/'+name,import.meta.url),'utf8'));
const panels=load('quantitative-composition-review-20261204.json').panels;
const observations=load('quantitative-observations-review-20261204.json').records;
type Basis={value:number;unit:string}|null;
const basis=(b:Basis)=>b===null?'مبنای مقدار نامشخص':`${b.value} ${b.unit}`;
const amount=(value:number|null,unit:string)=>value===null?'مقدار نامشخص':`${value} ${unit}`;
type Observation={value:number|number[]|string|null;unit:string;basis:Basis;representation:string;operator:string|null;component:string};
function observationText(o:Observation):string{
 if(o.value===null)return 'مقدار نامشخص';
 if(o.representation==='range'||o.representation==='alternatives'){
  assert.ok(Array.isArray(o.value));
  return o.representation==='range'?`${o.value.join('–')} ${o.unit}`:`${o.value.join(' / ')} ${o.unit} (مقادیر متعارض)`;
 }
 if(o.representation==='text')return `${o.value} (متن مبهم منبع)`;
 if(o.representation==='threshold')return `${o.operator} ${o.value} ${o.unit}`;
 assert.equal(typeof o.value,'number');
 return amount(o.value as number,o.unit);
}

test('shared quantitative display preserves every source entry, unit, basis and review-only boundary',()=>{
 assert.equal(display.schemaVersion,1);
 assert.equal(display.mode,'quantitative_evidence_display_review_only');
 assert.equal(display.rows.length,panels.length+observations.length);
 assert.equal(new Set(display.rows.map(r=>r.id)).size,display.rows.length);
 const products=new Set(unifiedProductReview.items.map(p=>p.key));
 const names=new Map<string,string>();
 for(const [kind,sourceRows] of [['panel',panels],['observation',observations]] as const){
  for(const [i,source] of sourceRows.entries()){
   const row=display.rows.find(r=>r.id===kind+':'+i);
   assert.ok(row);
   assert.ok(products.has(row.productKey));
   assert.equal(row.productKey,source.productKey);
   assert.equal(row.sourcePath,source.sourcePath);
   assert.equal(row.jsonPointer,source.jsonPointer);
   assert.deepEqual(row.notes,source.notes);
   const expectedUrl=source.sourceUrl??`https://github.com/mhmpharmacy-tech/Mano/blob/${display.generatedFromCommit}/${source.sourcePath}`;
   assert.equal(row.sourceUrl,expectedUrl);
   const url=new URL(row.sourceUrl);
   assert.equal(url.protocol,'https:');assert.equal(url.username,'');assert.equal(url.password,'');
   const expectedScope=source.scope==='source_reported_not_verified'&&url.hostname==='www.eurho-vital.com'?'foreign_market_not_local_label':source.scope;
   assert.equal(row.scope,expectedScope);
   assert.equal(row.clinicalApproved,false);assert.equal(row.labelVerified,false);
   assert.equal(row.eligibleForDoseCalculation,false);assert.equal(row.dose,null);
   const entries=kind==='panel'?source.amounts:source.observations;
   assert.equal(row.entries.length,entries.length);
   for(const [j,e] of row.entries.entries()){
    const raw=entries[j];
    assert.equal(e.component,raw.component);
    assert.ok(e.componentFa.trim());
    if(names.has(e.component))assert.equal(e.componentFa,names.get(e.component));
    else names.set(e.component,e.componentFa);
    assert.equal(e.basisText,basis(kind==='panel'?source.basis:raw.basis));
    assert.equal(e.valueText,kind==='panel'?amount(raw.value,raw.unit):observationText(raw));
    assert.equal(e.detail,kind==='panel'&&raw.labelForm?JSON.stringify(raw.labelForm):null);
   }
  }
 }
 assert.notEqual(names.get('elemental iron'),names.get('iron, elemental basis unspecified'));
 assert.notEqual(names.get('zincGluconate'),names.get('elemental zinc'));
 assert.notEqual(names.get('vitamin D, competing values'),names.get('vitamin D'));
 assert.equal(new Set(display.rows.map(r=>r.productKey)).size,46);
 assert.equal(display.rows.flatMap(r=>r.entries).length,348);
});

test('both review interfaces render the same localized shared fields without a dosing connection',()=>{
 const web=readFileSync(new URL('../components/UnifiedProductReviewDesk.tsx',import.meta.url),'utf8');
 const android=readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/UnifiedProductReviewDeskNative.kt',import.meta.url),'utf8');
 assert.ok(web.includes('quantitative-evidence-display.json')&&web.includes('e.componentFa')&&web.includes('e.component'));
 assert.ok(android.includes('quantitative-evidence-display.json')&&android.includes('getString("componentFa")')&&android.includes('getString("component")'));
 assert.ok(web.includes('r.eligibleForDoseCalculation===false')&&android.includes('row.opt("eligibleForDoseCalculation")!=false'));
});
