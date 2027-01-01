import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasProductPhotoState } from './publicAtlasProduct.ts';

test('Thymex cough guide resolves the approved family reference only', () => {
  const state = atlasProductPhotoState('family:thymex-irandarouk');
  assert.equal(state.kind, 'available');
  if (state.kind !== 'available') return;
  assert.equal(state.entry.visual.productKey, 'family:thymex-irandarouk');
  assert.equal(state.entry.visual.sourceProductKey, 'family:thymex-irandarouk');
  assert.equal(state.entry.visual.ownerVisualApproved, true);
  assert.equal(state.entry.visual.sha256, '7adb895772969b8c7143136f83f90fcc7dfd63c06cd3c7d306c83018e0d63b5c');
  assert.equal(state.entry.visual.clinicalApprovalGranted, false);
  assert.equal(state.entry.visual.labelTextVerified, false);
  assert.equal(Boolean(state.entry.visual.identityConflictReferenceOnly), false);
});

test('Thymex Plus cannot use the standard Thymex guide reference', () => {
  const state = atlasProductPhotoState('family:thymex-plus-irandarouk-140');
  assert.equal(state.kind, 'available');
  if (state.kind === 'available') {
    assert.equal(state.entry.visual.productKey, 'family:thymex-plus-irandarouk-140');
    assert.notEqual(state.entry.visual.sha256, '7adb895772969b8c7143136f83f90fcc7dfd63c06cd3c7d306c83018e0d63b5c');
  }
});
