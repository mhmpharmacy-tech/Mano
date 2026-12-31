import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { atlasProductPhotoState, findActiveAtlasProduct } from './publicAtlasProduct.ts';

test('owner-retired packages remain absent from the public atlas', () => {
  for (const key of ['family:acetaminophen-daroupakhsh-rectal-325', 'family:salbutamol-daroupakhsh-120']) {
    assert.equal(findActiveAtlasProduct(key), undefined);
    assert.equal(atlasProductPhotoState(key).kind, 'missing');
  }
});
test('amoxicillin package references retain distinct strengths and review status', () => {
  for (const key of ['pack:iramox-kosar-125', 'family:amoxicillin-kowsar']) {
    const state = atlasProductPhotoState(key);
    assert.equal(state.kind, 'available');
    if (state.kind === 'available') {
      assert.equal(state.entry.visual.clinicalApprovalGranted, false);
      assert.equal(state.entry.visual.labelTextVerified, false);
    }
  }
  for (const key of ['pack:iramox-bd-kosar-200', 'pack:iramox-bd-kosar-400']) {
    assert.ok(findActiveAtlasProduct(key));
    const state = atlasProductPhotoState(key);
    assert.ok(state.kind === 'available' && !state.entry.representative);
    assert.equal(state.entry.visual.imageOrigin, 'manufacturer_pack_render');
    assert.equal(state.entry.visual.sha256, key.endsWith('200') ? '83cd5ca3f8042a3ae6eceb716fcf26f45a3b09d93d6b33b7a70a839bb81cf866' : '248291f46264f3dcaaaf9268aecfcb2be7e74d76a4177907742777836e89c814');
  }
});
test('owner amoxicillin source and derivative hashes remain intact', () => {
  const receipt = JSON.parse(readFileSync('docs/review/catalog-photo-discovery/20261222-owner-amoxicillin-250-photo.json','utf8'));
  for (const e of receipt.entries) {
    for (const [file, digest] of [[e.sourceOriginal,e.sourceSha256],[e.display,e.displaySha256]]) {
      assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), digest);
    }
  }
  assert.equal(receipt.clinicalApprovalGranted, false);
  assert.equal(receipt.labelTextVerified, false);
});
