import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import manifest from '../data/catalog-review/20261222-owner-eye-supplement-packs.json';
import { findActiveAtlasProduct, findPublicAtlasProduct } from './publicAtlasProduct.ts';

const digest = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
function webpImageChunks(bytes: Buffer): string[] {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  const chunks: string[] = [];
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const size = bytes.readUInt32LE(offset + 4);
    assert.ok(offset + 8 + size <= bytes.length);
    chunks.push(bytes.toString('ascii', offset, offset + 4));
    offset += 8 + size + (size % 2);
  }
  return chunks;
}
test('owner eye and supplement photographs remain identity-only and match their sources', () => {
  assert.equal(new Set(manifest.entries.map(row => row.key)).size, 6);
  for (const row of manifest.entries) {
    assert.equal(digest(row.sourceOriginal), row.sourceSha256);
    assert.equal(digest('public' + row.path), row.sha256);
    assert.ok(webpImageChunks(readFileSync('public' + row.path)).includes('VP8L'));
    assert.equal(findActiveAtlasProduct(row.key)?.packageIdentificationOnly, true);
    assert.equal(findPublicAtlasProduct(row.key)?.visual.path, row.path);
    assert.equal(findPublicAtlasProduct(row.key)?.visual.clinicalApprovalGranted, false);
    assert.equal(findPublicAtlasProduct(row.key)?.visual.labelTextVerified, false);
  }
});
