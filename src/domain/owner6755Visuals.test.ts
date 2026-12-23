import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import manifest from '../data/catalog-review/20261223-owner-6755-6763.json';
import { findActiveAtlasProduct, atlasProductPhotoState } from './publicAtlasProduct.ts';

const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
test('owner 6755–6763 package visuals retain originals and render independently', () => {
  assert.equal(manifest.entries.length, 8);
  assert.equal(new Set(manifest.entries.map(r => r.catalogKey ?? r.key)).size, 8);
  for (const row of manifest.entries) {
    assert.equal(sha(readFileSync(row.sourceOriginal)), row.sourceSha256);
    const bytes = readFileSync('public' + row.path);
    assert.equal(sha(bytes), row.sha256);
    assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8L');
    const dimensions = bytes.readUInt32LE(21);
    assert.equal((dimensions & 0x3fff) + 1, 1600);
    assert.equal(((dimensions >>> 14) & 0x3fff) + 1, 1600);
    const key = row.catalogKey ?? row.key;
    assert.ok(findActiveAtlasProduct(key), key);
    assert.equal(atlasProductPhotoState(key).kind, 'available', key);
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
  }
});
