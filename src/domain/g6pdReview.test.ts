import test from 'node:test';
import assert from 'node:assert/strict';
import manifest from '../data/clinical-rules/g6pd-review.json';
import {findG6pdReviewIngredient,g6pdReviewData} from './g6pdReview.ts';
test('CPIC draft distinguishes risk and recommendation strength, never authorizes use',()=>{
  assert.equal(g6pdReviewData()?.entries.length,12);
  assert.equal(findG6pdReviewIngredient('dapsone')?.risk,'HIGH');
  assert.equal(findG6pdReviewIngredient('نیتروفورانتوئین')?.risk,'MEDIUM');
  assert.equal(findG6pdReviewIngredient('sulfamethoxazole')?.risk,'LOW_TO_NO');
  assert.equal(findG6pdReviewIngredient('sulfamethoxazole')?.strength,'OPTIONAL');
  assert.ok(g6pdReviewData()?.entries.every(e=>e.status==='NEEDS_CLINICAL_REVIEW'));
  for(const unknown of ['', 'primaquine','aspirin','acetaminophen','co-trimoxazole','dapsone + other','داپ','unknown']) assert.equal(findG6pdReviewIngredient(unknown),null);
});
test('invalid, duplicate or promoted draft is rejected',()=>{
  for(const raw of [null,{...manifest,mode:'ACTIVE'},{...manifest,reviewers:['x']},{...manifest,entries:[...manifest.entries,manifest.entries[0]]},{...manifest,entries:manifest.entries.map(e=>({...e,status:'APPROVED'}))}]) assert.equal(g6pdReviewData(raw),null);
});
