import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasResidualReference } from './atlasResidualReference.ts';
import { atlasProductPhotoState } from './publicAtlasProduct.ts';

test('other strengths remain detail-only unless a separately verified same-strength family image exists',()=>{
  const amorax='family:amorax-dana';
  assert.equal(atlasResidualReference(amorax), undefined);
  const photo=atlasProductPhotoState(amorax);
  assert.ok(photo.kind==='available' && photo.entry.representative && photo.entry.familyIdentityReference);
  assert.equal(photo.entry.visual.sourceProductKey,'family:amoxicillin-kowsar');
  assert.equal(photo.entry.product.reportedIdentity?.strength,'250 mg/5 mL');
  for(const key of ['family:cephalexin-jaber-125','family:cephalexin-loghman-125','family:cephalexin-kowsar-125']){
    const state=atlasProductPhotoState(key);
    assert.ok(state.kind==='available' && state.entry.familyIdentityReference && state.entry.representative,key);
    assert.equal(state.entry.product.reportedIdentity?.strength,'125 mg/5 mL');
    assert.match(state.entry.visual.sourceName??'',/۱۲۵/);
    assert.equal(atlasResidualReference(key),undefined);
  }
  assert.equal(atlasResidualReference('family:cephalexin-jaber-250'),undefined);
});
