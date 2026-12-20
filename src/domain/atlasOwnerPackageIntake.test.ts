import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { atlasOwnerPackageEntries, isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates, searchPublicAtlasProducts } from './publicAtlasProduct.ts';
import ledger from '../../docs/review/catalog-photo-discovery/20261220-owner-intake-batch-ledger.json';
import intake from '../data/catalog-review/owner-intake-package-references.json';

test('approved identity-only rows are unique, traceable and available in exactly their Atlas category', () => {
  assert.equal(ledger.entries.length, 77);
  assert.equal(ledger.clinicalApprovalGranted, false);
  assert.equal(intake.labelTextVerified, false);
  assert.equal(atlasOwnerPackageEntries.length, intake.items.length);
  assert.equal(new Set(ledger.entries.filter(x => x.catalogKey).map(x => x.catalogKey)).size, atlasOwnerPackageEntries.length);
  for (const row of atlasOwnerPackageEntries) {
    assert.ok(isAtlasOwnerPackageEntry(row));
    assert.equal(findActiveAtlasProduct(row.key)?.packageIdentificationOnly, true);
    assert.equal(findActiveAtlasProduct(row.key)?.reportedIdentity?.strength, null);
    assert.ok(searchPublicAtlasProducts(row.nameEn, row.group).some(p => p.key === row.key), row.key);
    assert.ok(!findLensLabelCandidates(row.nameEn).candidates.some(p => p.product.key === row.key), row.key);
    assert.equal(ledger.entries.find(item => item.catalogKey === row.key)?.evidenceUrl, row.sourceUrl);
  }
  assert.ok(!searchPublicAtlasProducts('IroVit Lipo Forte').some(p => p.packageIdentificationOnly));
  assert.ok(!searchPublicAtlasProducts('Wellkid Multi-Vitamin Liquid', 'colic_support').some(p => p.packageIdentificationOnly));
  assert.ok(!searchPublicAtlasProducts('Wellbaby Multi-Vitamin Liquid').some(p => p.key.includes('wellkid-')));
});

test('photo files are key-bound lossless WebP references, and held rows have no public asset', () => {
  const sums = new Set<string>();
  for (const row of atlasOwnerPackageEntries) {
    const state = atlasProductPhotoState(row.key);
    if (!row.photo) { assert.equal(state.kind, 'missing'); continue; }
    assert.equal(state.kind, 'available');
    const bytes = readFileSync(new URL('../..' + '/public' + row.photo.path, import.meta.url));
    assert.equal(bytes.subarray(8, 16).toString(), 'WEBPVP8L');
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.photo.sha256);
    assert.equal(bytes.readUInt32LE(21) & 0x3fff, 1599);
    assert.equal((bytes.readUInt32LE(21) >>> 14) & 0x3fff, 1599);
    assert.ok(!sums.has(row.photo.sha256)); sums.add(row.photo.sha256);
    assert.equal(ledger.entries.find(item => item.catalogKey === row.key)?.imageReceiptSha256, row.photo.originalSha256);
    assert.ok(!isAtlasOwnerPackageEntry({ ...row, evidenceType: 'market_reference' }));
  }
});

test('the three owner-authorized Liqo photos each keep a distinct identity and source receipt', () => {
  const keys = ['abian-liqo-mune-250', 'abian-liqo-multi-strawberry-250', 'abian-liqo-royal-jelly-250'];
  const manifest = new Map(ledger.entries.map(entry => [entry.catalogKey, entry]));
  const hashes = new Set<string>();
  for (const slug of keys) {
    const key = 'pack:' + slug;
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = manifest.get(key)!;
    assert.equal(row.market, 'iran-pack');
    assert.equal(row.pack, '۲۵۰ میلی‌لیتر');
    assert.equal(row.photo?.path, '/assets/images/products/mano-intake-' + slug + '.webp');
    assert.equal(receipt.imageRightsStatus, 'owner_attested_exact_manufacturer_file');
    assert.match(receipt.imageSourceUrl!, /^https:\/\/liqofamily\.com\//);
    assert.notEqual(receipt.ownerSubmissionReceiptSha256, receipt.imageReceiptSha256);
    hashes.add(row.photo!.originalSha256);
  }
  assert.equal(hashes.size, keys.length);
});
