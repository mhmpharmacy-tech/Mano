import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import manifest from '../data/catalog-review/20261222-owner-eye-supplement-packs.json';
import { findActiveAtlasProduct, findPublicAtlasProduct } from './publicAtlasProduct.ts';

const digest = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
test('owner eye and supplement photographs remain identity-only and match their sources', () => {
  assert.equal(new Set(manifest.entries.map(row => row.key)).size, 6);
  for (const row of manifest.entries) {
    assert.equal(digest(row.sourceOriginal), row.sourceSha256);
    assert.equal(digest('public' + row.path), row.sha256);
    assert.equal(readFileSync('public' + row.path).toString('ascii', 12, 16), 'VP8L');
    assert.equal(findActiveAtlasProduct(row.key)?.packageIdentificationOnly, true);
    assert.equal(findPublicAtlasProduct(row.key)?.visual.path, row.path);
    assert.equal(findPublicAtlasProduct(row.key)?.visual.clinicalApprovalGranted, false);
    assert.equal(findPublicAtlasProduct(row.key)?.visual.labelTextVerified, false);
  }
});
