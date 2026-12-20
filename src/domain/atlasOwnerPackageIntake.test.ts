import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { atlasOwnerPackageEntries, isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates, searchPublicAtlasProducts } from './publicAtlasProduct.ts';
import ledger from '../../docs/review/catalog-photo-discovery/20261220-owner-intake-batch-ledger.json';
import intake from '../data/catalog-review/owner-intake-package-references.json';

test('approved identity-only rows are unique, traceable and available in exactly their Atlas category', () => {
  assert.equal(ledger.entries.length, 133);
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

test('four approved manufacturer packshots preserve foreign versus Iran identity', () => {
  const sources = [
    ['apovital-immu-aktiv-family-200', 'foreign', 'www.apovital.de'],
    ['neo-peques-probiotic-eight-vials', 'foreign', 'www.neovitalhealth.com'],
    ['bioformula-zincokid-chocolate-200', 'iran-pack', 'ofoghdarou.com'],
    ['vitane-liquid-orange-200', 'foreign', 'www.vitanepharma.com'],
  ] as const;
  const receipts = new Map(ledger.entries.map(entry => [entry.catalogKey, entry]));
  for (const [slug, market, host] of sources) {
    const key = 'pack:' + slug;
    const product = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = receipts.get(key)!;
    assert.equal(product.market, market);
    assert.equal(new URL(receipt.imageSourceUrl!).hostname, host);
    assert.equal(receipt.imageRightsStatus, 'owner_attested_exact_manufacturer_file');
    assert.equal(receipt.imageDerivativeSha256, product.photo!.sha256);
  }
  for (const slug of ['avival-mirabel-roll-on-40', 'magnum-zincomax-200', 'barij-baby-colic-120', 'barij-appetizer-elephant-120'])
    assert.equal(atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)?.photo, null);
});

test('retail evidence does not qualify without a reviewed exact image and scoped rights', () => {
  const keys = [
    'vivakids-kidybiome-inulin-baby-15', 'pediabest-multi-iron-zinc-30',
    'hihealth-orix-ors-orange-12', 'vanda-hemosom-plus-150',
    'sanostol-immuno-orange-155', 'shayegan-quatrekids-multivitamins-30',
  ];
  const by = new Map(ledger.entries.map(entry => [entry.catalogKey, entry]));
  for (const slug of keys) {
    const key = 'pack:' + slug;
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = by.get(key)!;
    assert.equal(row.evidenceType, 'market_and_reviewed_pack');
    assert.equal(row.photo?.sourceImageUrl, receipt.imageSourceUrl);
    assert.equal(receipt.imageRightsStatus, 'owner_attested_exact_retail_file');
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    const photo = row.photo!;
    assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: null }), false);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { path: photo.path, sha256: photo.sha256, originalSha256: photo.originalSha256 } }), false);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...photo, rights: 'owner_attested_exact_retail_file', sourceImageUrl: 'https://other.invalid/photo.webp' } }), false);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, market: 'foreign' }), false);
  }
  assert.equal(atlasOwnerPackageEntries.find(item => item.key === 'pack:hihealth-orix-ors-orange-12')?.group, 'oral_rehydration');
});


test('new owner submissions retain original receipts and only clean matching photos', () => {
  const keys = ['pack:simosed-sleep-120', 'pack:nutri-fizz-calcium-forte-500', 'pack:calciren-kharazmi-200'];
  for (const key of keys) {
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.evidenceType, 'owner_supplied');
    assert.equal(receipt.imageReceiptSha256, row.photo!.originalSha256);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
  }
});

test('clean replacements retain separate original receipts and exact approved retail sources', () => {
  const cases = [
    ['vitokid-alhavi-multivitamin-30', 'asamdaroo.com', 'a096205a8f3defc64cf8bcc81e4547fe51c505f7b02a890002eec1043be3bd0e'],
    ['supplex-calcium-300', 'witalife.com', '18d504995e9a5769bb20e27eac401b53dd5db7fd5f9e8ef7f4bd5223615ff2f5'],
  ];
  for (const [slug, host, previous] of cases) {
    const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)!;
    assert.equal(row.evidenceType, 'market_and_reviewed_pack');
    assert.equal(new URL(row.photo!.sourceImageUrl!).hostname, host);
    assert.notEqual(row.photo!.originalSha256, previous);
    const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
    assert.equal(receipt.imageRightsStatus, 'owner_attested_exact_retail_file');
    assert.equal(receipt.imageDerivativeSha256, row.photo!.sha256);
  }
});


test('Pedi Cold and Osteo Healthimin retain owner photo identity without clinical approval', () => {
  for (const key of ['pack:pedicold-alborz-60', 'pack:osteo-healthimin-200']) {
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.evidenceType, 'owner_supplied');
    assert.equal(row.photo!.originalSha256, receipt.imageReceiptSha256);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
  }
});

test('owner batch 6455–6459 binds four identities and preserves the alternate tube receipt', () => {
  const cases = [
    ['artiman-zingaman-120', 'IMG_6455.jpeg'],
    ['bsk-clever-kids-200-30', 'IMG_6456.jpeg'],
    ['hihealth-app-fizz-kids-20', 'IMG_6457.jpeg'],
    ['hihealth-app-fizz-20', 'IMG_6459.jpeg'],
  ];
  for (const [slug, filename] of cases) {
    const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)!;
    const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
    assert.equal(row.evidenceType, 'owner_supplied');
    assert.equal(receipt.imageReceiptSha256, row.photo!.originalSha256);
    assert.equal(receipt.imageDerivativeSha256, row.photo!.sha256);
    const original = readFileSync(new URL('../../docs/review/care-packshot-originals/20261220-6455-6459/' + filename, import.meta.url));
    assert.equal(createHash('sha256').update(original).digest('hex'), row.photo!.originalSha256);
    assert.equal(atlasProductPhotoState(row.key).kind, 'available');
  }
  const alternate = readFileSync(new URL('../../docs/review/care-packshot-originals/20261220-6455-6459/IMG_6458.jpg', import.meta.url));
  assert.equal(createHash('sha256').update(alternate).digest('hex'), '2d6f8c877e86f61a7105661dc1254430a467ff16de44525ead74f265bcde224d');
});

test('three owner-approved reference files retain provenance and distinct pack variants', () => {
  for (const slug of ['hakim-multikim-120', 'vivatune-osticap-liquid-200', 'alhavi-trid3-120-white-cap']) {
    const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)!;
    const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
    assert.equal(row.photo!.sourceImageUrl, receipt.imageSourceUrl);
    assert.equal(row.photo!.originalSha256, receipt.imageReceiptSha256);
    assert.equal(row.photo!.sha256, receipt.imageDerivativeSha256);
    assert.equal(row.photo!.rights, receipt.imageRightsStatus);
    assert.notEqual(receipt.ownerSubmissionReceiptSha256, receipt.imageReceiptSha256);
    assert.equal(receipt.clinicalApprovalGranted, false);
    assert.equal(atlasProductPhotoState(row.key).kind, 'available');
  }
});

test('Arti Cold Kids owner image replaces the watermarked hold', () => {
  const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:arti-cold-kids-artiman-60')!;
  const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
  const original = readFileSync(new URL('../../docs/review/care-packshot-originals/20261220-6487/IMG_6487.jpeg', import.meta.url));
  assert.equal(createHash('sha256').update(original).digest('hex'), row.photo!.originalSha256);
  assert.equal(receipt.imageDerivativeSha256, row.photo!.sha256);
  assert.equal(receipt.evidenceUrl, row.sourceUrl);
  assert.equal(atlasProductPhotoState(row.key).kind, 'available');
});


test('new owner scene crops retain originals and distinct visual identities', () => {
  const cases = [
    ['eurhovital-kids-fizz-cola-20', 6478], ['firooz-baby-powder-120', 6497],
    ['firooz-baby-powder-200', 6497], ['misswake-kids-snowman-50', 6503],
  ] as const;
  for (const [slug, n] of cases) {
    const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)!;
    const bytes = readFileSync(new URL('../../docs/review/care-packshot-originals/20261220-6478-6497-6503/IMG_' + n + '-owner.webp', import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.photo!.originalSha256);
    assert.equal(atlasProductPhotoState(row.key).kind, 'available');
  }
});
