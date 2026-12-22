import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { atlasShelfPackageEntries } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates } from './publicAtlasProduct.ts';
import provenance from '../../docs/review/catalog-photo-discovery/20261222-public-market-photo-provenance.json';

const keys = ['eyesol-baby-wipes-14', 'baby-first-eczema-urea-3-100', 'goldaru-golgripe-120', 'nela-lice-stop-spray', 'dilakast-4-granules-14', 'sam-health-vanilla-30'];
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
test('public market identities remain separate and identification-only', () => {
  for (const slug of keys) {
    const key = 'pack:' + slug;
    const row = atlasShelfPackageEntries.find(item => item.key === key);
    assert.ok(row, key);
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.ok(!findLensLabelCandidates(row.nameEn).candidates.some(p => p.product.key === key));
    assert.equal(atlasProductPhotoState(key).kind, row.photo ? 'available' : 'missing');
  }
});
test('public reference photos preserve original bytes and lossless display geometry', () => {
  assert.equal(provenance.entries.length, 9);
  for (const receipt of provenance.entries) {
    const row = atlasShelfPackageEntries.find(item => item.key === receipt.key);
    assert.ok(row?.photo);
    const original = readFileSync(new URL('../../' + receipt.original, import.meta.url));
    const display = readFileSync(new URL('../../' + receipt.display, import.meta.url));
    assert.equal(hash(original), row.photo.originalSha256);
    assert.equal(hash(display), row.photo.sha256);
    assert.equal(display.subarray(8, 16).toString(), 'WEBPVP8L');
    assert.equal(display.readUInt32LE(21) & 0x3fff, 1599);
    assert.equal((display.readUInt32LE(21) >>> 14) & 0x3fff, 1599);
    assert.equal(receipt.clinicalApproval, false);
    assert.equal(receipt.ownerVisualApproval, true);
  }
});

test('Sam Health vanilla uses its own owner-supplied photograph', () => {
  const key = 'pack:sam-health-vanilla-30';
  const row = atlasShelfPackageEntries.find(item => item.key === key);
  assert.ok(row?.photo);
  assert.equal(row.photo.sourceImageUrl, 'user-upload:IMG_6650.jpeg');
  assert.equal(atlasProductPhotoState(key).kind, 'available');
  assert.equal(provenance.entries.find(item => item.key === key)?.clinicalApproval, false);
});
