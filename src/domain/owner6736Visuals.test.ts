import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import manifest from '../data/catalog-review/20261223-owner-6736-6745.json';
import { findActiveAtlasProduct, atlasProductPhotoState } from './publicAtlasProduct.ts';

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
test('owner 6736–6745 photos have distinct identities and intact lossless assets', () => {
  assert.equal(manifest.entries.length, 10);
  assert.equal(new Set(manifest.entries.map(row => row.key)).size, 10);
  for (const row of manifest.entries) {
    assert.equal(sha(readFileSync(row.sourceOriginal)), row.sourceSha256);
    const bytes = readFileSync('public' + row.path);
    assert.equal(sha(bytes), row.sha256);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 16), 'WEBPVP8L');
    const dimensions = bytes.readUInt32LE(21);
    assert.equal((dimensions & 0x3fff) + 1, 1600);
    assert.equal(((dimensions >>> 14) & 0x3fff) + 1, 1600);
    assert.ok(findActiveAtlasProduct(row.key), row.key);
    assert.equal(atlasProductPhotoState(row.key).kind, 'available', row.key);
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
  }
});
