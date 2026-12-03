import test from 'node:test';
import assert from 'node:assert/strict';
import registry from '../data/clinical-rules/ingredient-overlap-review.json';
import display from '../data/clinical-rules/quantitative-evidence-display.json';
import {unifiedProductReview} from './unifiedProductReview.ts';
import {ingredientReviewFor} from './ingredientClinicalReview.ts';

test('overlap marker provenance is bounded to exact ingredient identities and pictured cartons',()=>{
 assert.equal(registry.schemaVersion,1);
 assert.equal(registry.mode,'selected_product_overlap_review_only');
 assert.equal(new Set(registry.rows.map(r=>r.productKey)).size,registry.rows.length);
 const profiles:Record<string,string[]>=registry.profileMarkers;
 const components:Record<string,string>=registry.cartonComponentMarkers;
 for(const r of registry.rows){
  const p=unifiedProductReview.items.find(p=>p.key===r.productKey);
  assert.ok(p,r.productKey);
  assert.ok(['medicine','supplement','cough'].includes(p.group));
  assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);
  assert.equal(r.clinicalApproved,false);assert.equal(r.labelVerified,false);assert.equal(r.dose,null);
  const expected=new Set<string>();
  for(const e of r.identityEvidence){
   const profile=ingredientReviewFor(p);
   assert.ok(profile);assert.equal(profile.id,e.profileId);assert.equal(profile.active,e.reportedActive);
   assert.deepEqual(e.markers,profiles[e.profileId]);
   assert.equal(profile.dose,null);assert.equal(profile.clinicalApproved,false);
   e.markers.forEach(m=>expected.add(m));
  }
  for(const e of r.cartonEvidence){
   const source=display.rows.find(x=>x.id===e.sourceId&&x.productKey===r.productKey);
   assert.ok(source);assert.equal(source.scope,'pictured_carton_transcription');
   assert.equal(source.eligibleForDoseCalculation,false);assert.equal(source.dose,null);
   for(const c of e.components){
    assert.equal(c.marker,components[c.component]);
    assert.ok(source.entries.some(x=>x.component===c.component&&/^[1-9]\d*(?:\.\d+)? (?:mg|mcg|IU)$/.test(x.valueText)));
    expected.add(c.marker);
   }
  }
  assert.deepEqual(r.markers,[...expected].sort());
  assert.ok(r.markers.every(m=>Object.hasOwn(registry.labels,m)));
 }
 assert.deepEqual(registry.counts,{products:registry.rows.length,markers:Object.keys(registry.labels).length,links:registry.rows.reduce((n,r)=>n+r.markers.length,0)});
});

test('selected marker intersections detect cross-category overlap but do not infer missing ingredients',()=>{
 const markers=(key:string)=>registry.rows.find(r=>r.productKey===key)?.markers??[];
 const shared=(a:string,b:string)=>markers(a).filter(m=>markers(b).includes(m));
 assert.deepEqual(shared('family:tylofen-exir','family:stadin-dc-raha-200'),['acetaminophen']);
 assert.deepEqual(shared('family:stadin-g-raha-200','family:stadin-dc-raha-200'),['acetaminophen','phenylephrine']);
 assert.deepEqual(shared('family:dextromethorphan-exir-60','family:stadin-dc-raha-200'),['dextromethorphan']);
 assert.deepEqual(shared('base:multi-sanostol','family:bsk-kid3-15'),['vitamin_d']);
 assert.deepEqual(shared('family:bsk-adzofer-30','base:intrapharm-fefol-kids'),['iron']);
 assert.deepEqual(markers('family:zinc-irandarou-oint-30'),[]);
 assert.deepEqual(markers('family:pediabest-multivitamin'),[]);
 assert.deepEqual(markers('base:razak-zinc-sulfate-10'),[]);
});
