import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasResidualReference } from './atlasResidualReference.ts';
import { atlasProductPhotoState } from './publicAtlasProduct.ts';

test('other strengths are detail-only and explicitly labeled',()=>{
  for(const key of ['family:amorax-dana','family:cephalexin-jaber-125','family:cephalexin-loghman-125','family:cephalexin-kowsar-125']){
    const ref=atlasResidualReference(key);
    assert.equal(ref?.kind,'related_strength',key);
    assert.match(ref?.warning??'',/غلظت متفاوت/);
    assert.notEqual(atlasProductPhotoState(key).kind,'available',key);
  }
  assert.equal(atlasResidualReference('family:cephalexin-jaber-250'),undefined);
});
