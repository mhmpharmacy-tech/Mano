import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../data/clinical-rules/cough-review.json';
import {coughReviewData,findCoughReviewIngredient} from './coughReview.ts';
test('cough review is evidence-linked and never authorizes an age or a dose',()=>{
  assert.equal(coughReviewData()?.entries.length,11);
  assert.match(findCoughReviewIngredient('codeine')?.ageEvidenceFa??'',/۱۸ سال/);
  assert.match(findCoughReviewIngredient('عصاره برگ عشقه')?.ageEvidenceFa??'',/زیر ۲ سال/);
  assert.match(findCoughReviewIngredient('honey')?.ageEvidenceFa??'',/زیر ۱۲ ماه/);
  assert.equal(findCoughReviewIngredient('guaifenesin')?.group,'CHEMICAL');
  for(const q of ['','DM','codeine + other','ivy syrup','unknown','دکسترومتور'])assert.equal(findCoughReviewIngredient(q),null);
  for(const raw of [null,{...manifest,mode:'ACTIVE'},{...manifest,reviewers:['x']},{...manifest,entries:[]},{...manifest,entries:manifest.entries.map(e=>({...e,status:'APPROVED'}))}])assert.equal(coughReviewData(raw),null);
});
