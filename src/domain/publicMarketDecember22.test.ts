import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { atlasShelfPackageEntries } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates, findPublicAtlasProduct, searchPublicAtlasProducts } from './publicAtlasProduct.ts';
import provenance from '../../docs/review/catalog-photo-discovery/20261222-public-market-photo-provenance.json';

const keys = ['lafarrerr-kids-spf30plus-40g', 'rassan-girls-spf30-40ml', 'eyesol-baby-wipes-14', 'baby-first-eczema-urea-3-100', 'goldaru-golgripe-120', 'nela-lice-stop-spray', 'dilakast-4-granules-14', 'sam-health-vanilla-30'];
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
  assert.equal(provenance.entries.length, 33);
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

test('two sunscreen packages are public, searchable visual references without clinical promotion', () => {
  for (const [slug, pack, search] of [
    ['lafarrerr-kids-spf30plus-40g', '۴۰ گرم', 'لافارر'],
    ['rassan-girls-spf30-40ml', '۴۰ میلی‌لیتر', 'راسن'],
  ]) {
    const key = 'pack:' + slug;
    const product = findActiveAtlasProduct(key);
    assert.equal(product?.group, 'sun_care');
    assert.equal(product?.reportedIdentity?.pack, pack);
    assert.equal(product?.reportedIdentity?.strength, null);
    assert.equal(product?.reportedIdentity?.active, null);
    assert.equal(product?.packageIdentificationOnly, true);
    assert.ok(searchPublicAtlasProducts(search, 'sun_care').some(result => result.key === key));
    const entry = findPublicAtlasProduct(key);
    assert.ok(entry?.visual.path.endsWith(slug + '.webp'));
    assert.equal(entry?.visual.labelTextVerified, false);
    assert.equal(entry?.visual.clinicalApprovalGranted, false);
  }
});
