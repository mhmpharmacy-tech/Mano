import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import manifest from '../data/catalog-review/20261222-owner-eternivit-zito-vitapedia.json';
import {findActiveAtlasProduct, findPublicAtlasProduct} from './publicAtlasProduct.ts';
const hash = (b:Buffer) => createHash('sha256').update(b).digest('hex');
test('owner package references retain originals and display only their own photographs', () => {
  assert.equal(manifest.entries.length, 8);
  assert.equal(new Set(manifest.entries.map(row => row.productKey)).size, 8);
  for (const row of manifest.entries) {
    assert.equal(hash(readFileSync(row.sourceOriginal)), row.sourceSha256);
    const bytes = readFileSync('public' + row.path);
    assert.equal(hash(bytes), row.sha256);
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8L');
    assert.equal(findActiveAtlasProduct(row.productKey)?.reportedIdentity?.pack, row.pack);
    assert.equal(findPublicAtlasProduct(row.productKey)?.visual.path, row.path);
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
  }
  assert.ok(findActiveAtlasProduct('base:eternivit-omega3'));
  assert.ok(findActiveAtlasProduct('family:alhavi-zitokid-15'));
});
