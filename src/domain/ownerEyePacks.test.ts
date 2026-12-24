import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import manifest from '../data/catalog-review/20261222-owner-eye-packs.json';
import { findPublicAtlasProduct, findActiveAtlasProduct } from './publicAtlasProduct.ts';

test('owner eye packs remain distinct visual references with preserved originals', () => {
  assert.equal(manifest.entries.length, 4);
  assert.equal(new Set(manifest.entries.map(row => row.key)).size, 4);
  for (const row of manifest.entries) {
    const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
    assert.equal(digest(readFileSync(row.sourceOriginal)), row.sourceSha256);
    const image = readFileSync('public' + row.path);
    assert.equal(digest(image), row.sha256);
    assert.equal(image.toString('ascii', 12, 16), 'VP8L');
    const product = findActiveAtlasProduct(row.key);
    const entry = findPublicAtlasProduct(row.key);
    assert.equal(product?.packageIdentificationOnly, true);
    assert.equal(product?.reportedIdentity?.strength, row.identity.strength);
    assert.equal(entry?.visual.path, row.path);
    assert.equal(entry?.visual.clinicalApprovalGranted, false);
    assert.equal(entry?.visual.labelTextVerified, false);
    assert.equal(entry?.representative, false);
  }
});
