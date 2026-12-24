import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import manifest from '../data/catalog-review/20261222-owner-eye-packages.json';
import {findActiveAtlasProduct, atlasProductPhotoState} from './publicAtlasProduct.ts';
const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('owner eye references retain originals and remain visual only',()=>{
  assert.equal(manifest.entries.length,9);
  assert.equal(new Set(manifest.entries.map(r=>r.key )).size,9);
  for (const row of manifest.entries) {
    assert.equal(hash(readFileSync(row.sourceOriginal)),row.sourceSha256);
    const image=readFileSync('public'+row.path);
    assert.equal(hash(image),row.sha256);
    assert.equal(image.toString('ascii',12,16),'VP8L');
    assert.equal(findActiveAtlasProduct(row.key)?.reportedIdentity?.form,row.identity.form);
    const state=atlasProductPhotoState(row.key);
    assert.ok(state.kind==='available' && state.entry.visual.path===row.path);
    assert.equal(row.clinicalApprovalGranted,false);
    assert.equal(row.labelTextVerified,false);
  }
});
