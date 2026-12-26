import test from 'node:test';
import assert from 'node:assert/strict';
import { getCatalogReferenceProfile } from './catalogReferenceProfiles.ts';

test('conflicting iron and vitamin D quantities remain held in web profiles', () => {
  for (const key of ['base:eurhovital-ferrokids', 'base:eurhovital-osteo-juice']) {
    const profile = getCatalogReferenceProfile(key);
    assert.ok(profile, key);
    assert.equal(profile.reportedStrengthFa, null);
    assert.ok(profile.compositionItems.every(item => !/\\d+\\s*(mg|IU|mcg)/i.test(item)));
    assert.ok(profile.nutrientFacts.every(item => item.servingUnit === null && item.status === 'needs_label_check'));
  }
});
