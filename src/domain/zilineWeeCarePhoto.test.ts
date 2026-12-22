import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import rowFile from '../data/catalog-review/20261222-ziline-wee-care-n508.json';
import review from '../../docs/review/catalog-photo-discovery/20261222-wee-care-n508-photo-review.json';
import { isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates } from './publicAtlasProduct.ts';

test('Wee Care N508 is a visual reference with preserved source bytes', () => {
  const row = rowFile.items[0], receipt = review.items[0];
  assert.ok(isAtlasOwnerPackageEntry(row));
  assert.equal(new URL(row.sourceUrl).origin, new URL(row.photo.sourceImageUrl).origin);
  assert.equal('public' + row.photo.path, receipt.display);
  assert.equal(review.clinicalApprovalGranted, false);
  assert.equal(findActiveAtlasProduct(row.key)?.packageIdentificationOnly, true);
  assert.equal(atlasProductPhotoState(row.key).kind, 'available');
  assert.ok(!findLensLabelCandidates(row.nameEn).candidates.some(p => p.product.key === row.key));
  const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
  const original = readFileSync(new URL('../../' + receipt.original, import.meta.url));
  const display = readFileSync(new URL('../../' + receipt.display, import.meta.url));
  assert.equal(hash(original), row.photo.originalSha256);
  assert.equal(hash(display), row.photo.sha256);
  assert.equal(display.subarray(8, 16).toString(), 'WEBPVP8L');
  assert.equal(display.readUInt32LE(21) & 0x3fff, 1599);
  assert.equal((display.readUInt32LE(21) >>> 14) & 0x3fff, 1599);
});
