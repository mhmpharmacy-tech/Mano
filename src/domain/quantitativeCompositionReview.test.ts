import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {unifiedProductReview} from './unifiedProductReview.ts';

type Amount={component:string;unit:string;value:number|null;sourceField:string;labelForm?:unknown};
type Panel={productKey:string;sourcePath:string;jsonPointer:string;sourceUrl:string|null;basis:{value:number;unit:string}|null;amounts:Amount[];scope:string;notes:string[];labelVerified:boolean;clinicalApproved:boolean;eligibleForDoseCalculation:boolean;dose:unknown};
const registry=JSON.parse(readFileSync(new URL('../../docs/review/quantitative-composition-review-20261204.json',import.meta.url),'utf8')) as {schemaVersion:number;mode:string;counts:{products:number;panels:number;amounts:number;unknownBasis:number;unknownAmounts:number;cartonPanels:number};panels:Panel[]};
const queuePath='docs/review/clinical-coverage-reconciliation-20261203.json';
const cartonPaths=['multi-sanostol','sanostol-plus-iron','sanostol-plus-zinc','intrapharm-fefol-kids'].map(id=>'docs/review/iran-cartons-20261203/'+id+'.json');
const units:Record<string,string>={Mg:'mg',Mcg:'mcg',IU:'IU',McgRE:'mcg RE',MgNE:'mg NE',MgAlphaTE:'mg alpha-TE',Ml:'mL'};

test('quantitative review panels preserve source amounts, units and presentation boundaries without dose approval',()=>{
 assert.equal(registry.schemaVersion,1);
 assert.equal(registry.mode,'quantitative_composition_review_only');
 const keys=new Set(unifiedProductReview.items.map(p=>p.key));
 const seen=new Set<string>();
 const sourceCache=new Map<string,ReturnType<typeof JSON.parse>>();
 for(const p of registry.panels){
  assert.ok(keys.has(p.productKey),p.productKey);
  assert.ok([queuePath,...cartonPaths].includes(p.sourcePath));
  assert.ok(p.jsonPointer.startsWith('/'));
  const unique=p.sourcePath+'#'+p.jsonPointer;
  assert.ok(!seen.has(unique),unique);seen.add(unique);
  assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);
  assert.equal(p.eligibleForDoseCalculation,false);assert.equal(p.dose,null);
  assert.ok(p.amounts.length>0);
  assert.ok(p.notes.length>0);
  if(p.basis!==null){assert.ok(Number.isFinite(p.basis.value)&&p.basis.value>0);assert.equal(p.basis.unit,'mL');}
  for(const a of p.amounts){assert.ok(a.component.trim());assert.ok(a.value===null||Number.isFinite(a.value)&&a.value>=0);}
  if(!sourceCache.has(p.sourcePath))sourceCache.set(p.sourcePath,JSON.parse(readFileSync(new URL('../../'+p.sourcePath,import.meta.url),'utf8')));
  const root=sourceCache.get(p.sourcePath);
  const segments=p.jsonPointer.slice(1).split('/');
  const source=segments.reduce((obj,key)=>obj[key],root);
  if(p.sourcePath===queuePath){
   assert.equal(root[segments[0]][Number(segments[1])].productKey,p.productKey);
   assert.equal(source.url,p.sourceUrl);
   assert.equal(p.scope,'source_reported_not_verified');
   const basis=segments[0]==='linkedFormulationFollowups'?source.reportedPerMl:source.basisMl;
   assert.deepEqual(p.basis,typeof basis==='number'?{value:basis,unit:'mL'}:null);
   assert.deepEqual(p.amounts.map(a=>a.sourceField),Object.keys(source.reportedAmounts));
   for(const a of p.amounts){
    const suffix=Object.keys(units).sort((a,b)=>b.length-a.length).find(x=>a.sourceField.endsWith(x));
    assert.ok(suffix);
    assert.equal(a.component,a.sourceField.slice(0,-suffix.length));
    assert.equal(a.unit,units[suffix]);
    assert.equal(a.value,source.reportedAmounts[a.sourceField]);
   }
  }else{
   assert.equal(root.productKey,p.productKey);
   assert.equal(p.scope,'pictured_carton_transcription');
   if(p.jsonPointer==='/composition'){
    assert.deepEqual(p.basis,root.compositionBasis);
    assert.equal(p.amounts.length,source.length);
    for(const a of p.amounts){const row=source[Number(a.sourceField)];assert.equal(a.component,row.nutrient);assert.equal(a.unit,row.unit);assert.equal(a.value,row.amount);assert.deepEqual(a.labelForm,row.labelForm);}
   }else{
    assert.equal(p.jsonPointer,'/picturedPanel');
    assert.deepEqual(p.basis,source.compositionBasis);
    assert.equal(p.amounts.length,1);assert.equal(p.amounts[0].value,source.amount);assert.equal(p.amounts[0].unit,source.unit);assert.equal(p.amounts[0].component,source.nutrient);
   }
  }
 }
 assert.deepEqual(registry.counts,{products:new Set(registry.panels.map(p=>p.productKey)).size,panels:registry.panels.length,amounts:registry.panels.reduce((n,p)=>n+p.amounts.length,0),unknownBasis:registry.panels.filter(p=>p.basis===null).length,unknownAmounts:registry.panels.flatMap(p=>p.amounts).filter(a=>a.value===null).length,cartonPanels:registry.panels.filter(p=>p.scope==='pictured_carton_transcription').length});
 const fefol=registry.panels.filter(p=>p.productKey==='base:intrapharm-fefol-kids');
 assert.equal(fefol.length,1);assert.equal(fefol[0].amounts[0].value,7);assert.deepEqual(fefol[0].basis,{value:1,unit:'mL'});
 assert.equal(unifiedProductReview.items.find(p=>p.key==='base:intrapharm-fefol-kids')?.reportedIdentity?.strength,null);
});
