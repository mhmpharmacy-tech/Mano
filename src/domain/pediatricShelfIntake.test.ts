import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { atlasShelfPackageEntries, isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates } from './publicAtlasProduct.ts';
import provenance from '../../docs/review/catalog-photo-discovery/20261221-pediatric-shelf-photo-provenance.json';

const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
test('shelf identities are searchable identification-only records', () => {
  assert.equal(atlasShelfPackageEntries.length, 31);
  for (const row of atlasShelfPackageEntries) {
    assert.ok(isAtlasOwnerPackageEntry(row), row.key);
    assert.equal(findActiveAtlasProduct(row.key)?.packageIdentificationOnly, true);
    assert.ok(!findLensLabelCandidates(row.nameEn).candidates.some(p => p.product.key === row.key));
    assert.equal(atlasProductPhotoState(row.key).kind, row.photo ? 'available' : 'missing');
  }
});
test('shelf photographs retain original bytes, normalized geometry and provenance', () => {
  assert.equal(provenance.entries.length, 23);
  for (const receipt of provenance.entries) {
    const row = atlasShelfPackageEntries.find(p => p.key === receipt.key);
    assert.ok(row?.photo);
    const original = readFileSync(new URL('../../' + receipt.original, import.meta.url));
    const display = readFileSync(new URL('../../' + receipt.display, import.meta.url));
    assert.equal(hash(original), receipt.originalSha256);
    assert.equal(hash(display), receipt.displaySha256);
    assert.equal(row.photo.originalSha256, receipt.originalSha256);
    assert.equal(row.photo.sha256, receipt.displaySha256);
    assert.equal(display.subarray(8, 16).toString(), 'WEBPVP8L');
    assert.equal(display.readUInt32LE(21) & 0x3fff, 1599);
    assert.equal((display.readUInt32LE(21) >>> 14) & 0x3fff, 1599);
    assert.equal(receipt.clinicalApproval, false);
  }
});
test('owner photograph is pinned to the matching package and original bytes', () => {
  const row = atlasShelfPackageEntries.find(p => p.key === 'pack:ibugun-rougin-120');
  assert.ok(row?.photo);
  assert.ok(isAtlasOwnerPackageEntry(row));
  assert.equal(isAtlasOwnerPackageEntry({ ...row, key: 'pack:other-product' }), false);
  assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...row.photo, originalSha256: '0'.repeat(64) } }), false);
});

test('three owner-supplied package renders are pinned and remain nonclinical', () => {
  for (const key of ['pack:behsa-acetaminophen-15', 'pack:tylanol-kimidarou-15', 'pack:velotyl-kharazmi-15']) {
    const row = atlasShelfPackageEntries.find(p => p.key === key);
    assert.ok(row?.photo);
    assert.ok(isAtlasOwnerPackageEntry(row));
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...row.photo, sha256: '0'.repeat(64) } }), false);
    assert.equal(provenance.entries.find(p => p.key === key)?.origin, 'published_pack_render_normalized');
  }
});

test('acetaminophen reconstructions are visible as unverified illustrations', () => {
  for (const key of ['pack:amiphen-amin-15', 'pack:acetaminophen-daroupakhsh-drops-15']) {
    const row = atlasShelfPackageEntries.find(p => p.key === key);
    assert.ok(row?.photo);
    assert.ok(isAtlasOwnerPackageEntry(row));
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(provenance.entries.find(p => p.key === key)?.origin, 'owner_authorized_reference_reconstruction');
    assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...row.photo, rights: 'owner_supplied_original' } }), false);
  }
});

test('December shelf crops retain their own pinned visual identities', () => {
  for (const key of ['pack:baby-first-daily-wash-300', 'pack:nini-love-kidsy-sunblock-35-50', 'pack:ardene-kids-sunscreen-spf30-75']) {
    const row = atlasShelfPackageEntries.find(p => p.key === key);
    assert.ok(row?.photo);
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(provenance.entries.find(p => p.key === key)?.origin, 'owner_supplied_photograph_crop');
    assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...row.photo, sha256: '0'.repeat(64) } }), false);
  }
});

test('EuRho Vital MultiVit Eisen Zink is a distinct visual-only package', () => {
  const key = 'pack:eurhovital-multivit-eisen-zink-30';
  const row = atlasShelfPackageEntries.find(p => p.key === key);
  assert.ok(row?.photo);
  assert.equal(row.evidenceType, 'retailer_and_reviewed_pack');
  assert.equal(atlasProductPhotoState(key).kind, 'available');
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  assert.equal(provenance.entries.find(p => p.key === key)?.clinicalApproval, false);
});

test('Capitano strawberry manufacturer visual remains a foreign package reference', () => {
  const key = 'pack:capitano-baby-strawberry-75';
  const row = atlasShelfPackageEntries.find(p => p.key === key);
  assert.ok(row?.photo);
  assert.equal(row.market, 'foreign');
  assert.equal(row.photo.rights, 'manufacturer_published_source');
  assert.equal(atlasProductPhotoState(key).kind, 'available');
  assert.equal(provenance.entries.find(p => p.key === key)?.clinicalApproval, false);
});

test('Capitano Junior mint manufacturer visual remains a foreign package reference', () => {
  const key = 'pack:capitano-junior-soft-mint-75';
  const row = atlasShelfPackageEntries.find(p => p.key === key);
  assert.ok(row?.photo);
  assert.equal(row.market, 'foreign');
  assert.equal(row.photo.rights, 'manufacturer_published_source');
  assert.equal(atlasProductPhotoState(key).kind, 'available');
  assert.equal(provenance.entries.find(p => p.key === key)?.clinicalApproval, false);
});

test('Bilasta oral solution has its own manufacturer visual and no clinical approval', () => {
  const key = 'pack:bilasta-syrup-120';
  const row = atlasShelfPackageEntries.find(p => p.key === key);
  assert.ok(row?.photo);
  assert.equal(row.pack, '۱۲۰ میلی‌لیتر');
  assert.equal(atlasProductPhotoState(key).kind, 'available');
  assert.equal(provenance.entries.find(p => p.key === key)?.clinicalApproval, false);
});

test('Culic Pediatric retains a distinct visual-only package', () => {
  const key = 'pack:culic-pediatric-120';
  const row = atlasShelfPackageEntries.find(p => p.key === key);
  assert.ok(row?.photo);
  assert.equal(row.pack, '۱۲۰ میلی‌لیتر');
  assert.equal(atlasProductPhotoState(key).kind, 'available');
  assert.equal(provenance.entries.find(p => p.key === key)?.clinicalApproval, false);
});

test('Sam Health vanilla is a pinned nonclinical reconstruction', () => {
  const key = 'pack:sam-health-vanilla-30';
  const row = atlasShelfPackageEntries.find(p => p.key === key);
  assert.ok(row?.photo);
  assert.ok(isAtlasOwnerPackageEntry(row));
  assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...row.photo, sha256: '0'.repeat(64) } }), false);
  assert.equal(provenance.entries.find(p => p.key === key)?.origin, 'owner_authorized_reference_reconstruction');
  assert.equal(atlasProductPhotoState(key).kind, 'available');
});
