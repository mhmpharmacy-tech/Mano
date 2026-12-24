import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { atlasShelfPackageEntries, isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates } from './publicAtlasProduct.ts';
import provenance from '../../docs/review/catalog-photo-discovery/20261221-pediatric-shelf-photo-provenance.json';

const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
test('shelf identities are searchable identification-only records', () => {
  assert.equal(atlasShelfPackageEntries.length, 68);
  for (const row of atlasShelfPackageEntries) {
    assert.ok(isAtlasOwnerPackageEntry(row), row.key);
    assert.equal(findActiveAtlasProduct(row.key)?.packageIdentificationOnly, true);
    assert.ok(!findLensLabelCandidates(row.nameEn).candidates.some(p => p.product.key === row.key));
    assert.equal(atlasProductPhotoState(row.key).kind, row.photo ? 'available' : 'missing');
  }
});
test('shelf photographs retain original bytes, normalized geometry and provenance', () => {
  assert.equal(provenance.entries.length, 28);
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

test('Ribosan registers the blue Kids box only, without clinical or green Adult claims', () => {
  const d = atlasShelfPackageEntries.filter(x => /ribosan/i.test(x.key));
  assert.equal(d.length, 1);
  const x = d[0];
  assert.equal(x.key, 'pack:ribosan-kids-avival-120ml');
  assert.equal(x.group, 'cough');
  assert.equal(x.pack, '۱۲۰ میلی‌لیتر');
  assert.equal(x.ingredients, null);
  assert.equal(x.photo?.sha256, '336f5391a16d77a8ad55d61340f025ba262865ca4ee51906895ec76e1389311b');
});

test('remaining owner shelf batch adds oral Zynacort but no adult Atlas variants', () => {
  const x = atlasShelfPackageEntries.find(x => x.key === 'pack:zynacort-15mg5ml-120ml');
  assert.ok(x);
  assert.equal(x.form, 'محلول خوراکی');
  assert.match(x.ingredients ?? '', /۱۵ میلی‌گرم در ۵ میلی‌لیتر/);
  assert.equal(x.photo?.sha256, '2083eda2afda7360670372e44a38ed81407c204dfc39af015215c21574c8ceab');
  assert.ok(!atlasShelfPackageEntries.some(x => /ribosan-adult|barij-appetizer-pomegranate/.test(x.key)));
  assert.equal(atlasShelfPackageEntries.filter(x => x.key === 'pack:recolic-knowtechphar-120').length,1);
});

test('acetylcysteine boxes retain distinct strengths, formula and ten-sachet packaging', () => {
  const keys = ["pack:zymucil-zisttakhmir-100mg-10","pack:zymucil-zisttakhmir-200mg-10","pack:actoverco-acetylcysteine-600mg-10","pack:actoverco-acetylcysteine-600mg-vitc-75mg-10"];
  const rows = keys.map(key => atlasShelfPackageEntries.find(item => item.key === key));
  assert.ok(rows.every(x => x && x.group === 'medicine' && x.pack === '۱۰ ساشه'));
  assert.ok(rows.every(x => x?.photo));
  assert.match(rows[0]?.ingredients ?? '', /۱۰۰/);
  assert.match(rows[1]?.ingredients ?? '', /۲۰۰/);
  assert.doesNotMatch(rows[2]?.ingredients ?? '', /ویتامین/);
  assert.match(rows[3]?.ingredients ?? '', /ویتامین C، ۷۵/);
});

test('Ipranasal owner photos remain separate by strength and pack volume', () => {
  for (const [slug, strength, pack] of [
    ['ipranasal-21mcg-25ml', /۲۱ میکروگرم در هر پاف/, '۲۵ میلی‌لیتر'],
    ['ipranasal-42mcg-15ml', /۴۲ میکروگرم در هر پاف/, '۱۵ میلی‌لیتر'],
  ] as const) {
    const key = 'pack:' + slug;
    const row = atlasShelfPackageEntries.find(item => item.key === key);
    assert.ok(row?.photo);
    assert.equal(row.group, 'medicine');
    assert.equal(row.form, 'اسپری بینی دوزسنج');
    assert.equal(row.pack, pack);
    assert.match(row.ingredients ?? '', strength);
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
  }
});

test('Phitokid carton photos match shampoo, rinse-off cleanser and nappy cream separately', () => {
  for (const [slug, group, pack] of [
    ['phitokid-baby-shampoo-200ml', 'baby_cleanser', '۲۰۰ میلی‌لیتر'],
    ['phitokid-creamy-cleanser-200ml', 'baby_cleanser', '۲۰۰ میلی‌لیتر'],
    ['phitokid-baby-nappy-cream-50ml', 'diaper_care', '۵۰ میلی‌لیتر'],
  ] as const) {
    const key = 'pack:' + slug;
    const row = atlasShelfPackageEntries.find(item => item.key === key);
    assert.ok(row?.photo);
    assert.equal(row.group, group);
    assert.equal(row.pack, pack);
    assert.equal(row.ingredients, null);
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
  }
});

test('Bite Pro formats and Smarty Max Appetite remain exact package-only entries', () => {
  for (const [slug, group, pack, form] of [
    ['seagull-bite-pro-repellent-100ml', 'skin_care', '۱۰۰ میلی‌لیتر', /اسپری/],
    ['seagull-after-bite-30ml', 'skin_care', '۳۰ میلی‌لیتر', /لوسیون/],
    ['smarty-max-appetite-150ml', 'appetite_growth', '۱۵۰ میلی‌لیتر', /شربت/],
  ] as const) {
    const key = 'pack:' + slug;
    const row = atlasShelfPackageEntries.find(item => item.key === key);
    assert.ok(row?.photo);
    assert.equal(row.group, group);
    assert.equal(row.pack, pack);
    assert.match(row.form, form);
    assert.equal(row.ingredients, null);
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
  }
});

test('Sandrous pineapple D3 syrup keeps numeric strength unpublished', () => {
  const key = 'pack:sandrous-vitamin-d3-pineapple-200ml';
  const row = atlasShelfPackageEntries.find(item => item.key === key);
  assert.ok(row?.photo);
  assert.equal(row.group, 'supplement');
  assert.equal(row.pack, '۲۰۰ میلی‌لیتر');
  assert.doesNotMatch(row.ingredients ?? '', /[۰-۹]+\s*(واحد|میکروگرم)/);
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
});
