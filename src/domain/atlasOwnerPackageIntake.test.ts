import makerPacks from '../data/catalog-review/20261231-manufacturer-packshots.json';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { atlasOwnerPackageEntries, atlasShelfPackageEntries, isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates, searchPublicAtlasProducts } from './publicAtlasProduct.ts';
import ledger from '../../docs/review/catalog-photo-discovery/20261220-owner-intake-batch-ledger.json';
import intake from '../data/catalog-review/owner-intake-package-references.json';
import marketIdentities from '../data/catalog-review/20261221-pediatric-market-identities.json';
import marketVisuals from '../data/catalog-review/20261221-pediatric-market-visual-provenance.json';
import ownerOriginals from '../../docs/review/catalog-photo-discovery/20261220-owner-original-provenance.json';
import ownerDerivatives from '../../docs/review/catalog-photo-discovery/20261220-normalized-owner-assets.json';

const ownerRows = new Map(ownerDerivatives.entries.map(x => ['pack:' + x.name, x]));
const ownerSources = new Map(ownerOriginals.originals.map(x => [x.filename, x]));


test('approved identity-only rows are unique, traceable and available in exactly their Atlas category', () => {
  assert.equal(ledger.entries.length, 170);
  assert.equal(ledger.clinicalApprovalGranted, false);
  assert.equal(intake.labelTextVerified, false);
  assert.equal(atlasOwnerPackageEntries.length, intake.items.length + marketIdentities.items.length);
  const originalKeys = ledger.entries.flatMap(x => x.catalogKey ? [x.catalogKey] : []);
  assert.equal(new Set(originalKeys).size, originalKeys.length);
  const manufacturerTextOnlyKey = 'pack:irox-milk-tooth-gel-vanilla-80g-0508003';
  const rowsWithoutPhotoReceipt = new Set([
    'pack:iramox-kosar-125',
    'pack:iramox-bd-kosar-200',
    'pack:iramox-bd-kosar-400',
    manufacturerTextOnlyKey,
  ]);
  assert.equal(new Set([...originalKeys, ...ownerRows.keys()]).size + rowsWithoutPhotoReceipt.size, intake.items.length);
  assert.deepEqual(new Set(originalKeys), new Set(intake.items.filter(row => !rowsWithoutPhotoReceipt.has(row.key)).map(row => row.key)));
  for (const row of intake.items) {
    assert.ok(isAtlasOwnerPackageEntry(row));
    assert.equal(findActiveAtlasProduct(row.key)?.packageIdentificationOnly, true);
    assert.equal(findActiveAtlasProduct(row.key)?.reportedIdentity?.strength, null);
    assert.ok(searchPublicAtlasProducts(row.nameEn, row.group).some(p => p.key === row.key), row.key);
    assert.ok(!findLensLabelCandidates(row.nameEn).candidates.some(p => p.product.key === row.key), row.key);
    if (row.key === manufacturerTextOnlyKey) {
      assert.equal(row.evidenceType, 'manufacturer');
      assert.equal(new URL(row.sourceUrl).hostname, 'iranavandfar.com');
      assert.equal(row.photo, null);
    }
    if (rowsWithoutPhotoReceipt.has(row.key)) continue;
    const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
    assert.equal(receipt.evidenceUrl, row.sourceUrl);
    const review = ownerRows.get(row.key);
    if (row.evidenceType === 'owner_supplied' && review) {
      assert.equal(review.clinicalApproved, false);
      assert.equal(review.publication, 'review_only');
      assert.ok(row.sourceUrl.endsWith('/docs/review/care-packshot-originals/' + review.filename));
      assert.equal(receipt.imageReceiptSha256, ownerSources.get(review.filename)?.sha256);
      assert.equal(receipt.imageDerivativeSha256, review.sha256);
    } else if (row.evidenceType === 'owner_supplied') {
      assert.ok(row.photo);
      assert.equal(receipt.imageReceiptSha256, row.photo.originalSha256);
      assert.equal(receipt.imageDerivativeSha256, row.photo.sha256);
      if (row.key === 'pack:arti-cold-kids-artiman-60') {
        assert.equal(receipt.imageRightsStatus, 'owner_supplied');
        assert.equal(receipt.publicationScope, 'visual_identification_only');
        assert.equal(receipt.ownerSubmissionPath, 'docs/review/care-packshot-originals/20261220-6487/IMG_6487.jpeg');
        assert.equal(row.photo.originalSha256, 'aabc091151bf452f00b569a68e785e99c3d85c954dcb41e3cb5919fdc087b53e');
      } else if ([
        'pack:eurhovital-kids-fizz-cola-20', 'pack:firooz-baby-powder-120',
        'pack:firooz-baby-powder-200', 'pack:misswake-kids-snowman-50',
        'pack:holland-barrett-healthy-kids-vitamin-d3-30', 'pack:pedia-d3-30',
        'pack:bioprosyn-liposomal-iron-30',
        'pack:bioformula-ad3-strawberry-15',
        'pack:bioformula-lipokid-15',
        'pack:ams-pediawell-d800-30',
        'pack:hihealth-camvit-fort-30',
        'pack:optimum-vitamin-d3-30',
        'pack:vitabiotics-ultra-vitamin-d-30',
        'pack:eurhovital-ad3k2-30',
      ].includes(row.key)) {
        assert.equal(receipt.imageRightsStatus, 'owner_supplied');
        assert.equal(receipt.publicationScope, 'visual_identification_only');
        assert.equal(receipt.clinicalApprovalGranted, false);
        assert.equal(row.photo.rights, undefined);
      } else if (row.photo.rights == null) {
        assert.ok([
          'pack:daymond-pediamond-dha-vitamin-d-30',
          'pack:bioformula-vitamin-d3-babies-15',
          'pack:darou-afshan-pedia-ad-plus-k',
        ].includes(row.key));
        assert.equal(receipt.publicationScope, 'owner_approved_visual_only');
      } else if (['pack:norm-life-mct-oil-250', 'pack:simorgh-mct-oil-120', 'pack:bildex-raha-250', 'pack:children-advalgin-abidi-120', 'pack:pepsomid-omid-50', 'pack:hydroxyzine-alborz-120', 'pack:kidizol-ddp-90'].includes(row.key)) {
        assert.equal(row.photo.rights, 'owner_supplied');
        assert.equal(receipt.imageRightsStatus, 'owner_supplied');
        assert.equal(receipt.publicationScope, 'visual_identification_only');
        assert.equal(receipt.clinicalApprovalGranted, false);
        assert.equal(receipt.imageReceiptSha256, row.photo.originalSha256);
      } else if (row.key === 'pack:vitarol-kharazmi-d3-30' && row.photo.rights === 'owner_supplied') {
        // Preserve the newer, already-on-main Vitarol receipt without reclassifying the rights.
        assert.equal(receipt.imageRightsStatus, 'owner_supplied');
        assert.equal(receipt.sourceFile, 'IMG_6454.webp');
        assert.equal(row.photo.originalSha256, '29db5d404278347d0e7fb6d9bc5fe73b4235725fb9ca75a3fd23d8d9068728c2');
        assert.equal(row.photo.sha256, '6079a11297c79d40b5452094c1906fec69b5f00aaf42b575f9c60597d2ab898d');
      } else {
        assert.equal(row.photo.rights, 'owner_attested_exact_file');
      }
    }
  }
  assert.ok(searchPublicAtlasProducts('IroVit Lipo Forte').some(p => p.key === 'pack:vitane-irovit-lipo-forte-30' && p.packageIdentificationOnly));
  assert.ok(!searchPublicAtlasProducts('Wellkid Multi-Vitamin Liquid', 'colic_support').some(p => p.packageIdentificationOnly));
  assert.ok(!searchPublicAtlasProducts('Wellbaby Multi-Vitamin Liquid').some(p => p.key.includes('wellkid-')));
});

test('photo files are key-bound lossless WebP references, and held rows have no public asset', () => {
  const sums = new Set<string>();
  for (const row of intake.items) {
    const state = atlasProductPhotoState(row.key);
    if (!row.photo) {
      const maker = makerPacks.entries.find(asset => asset.key === row.key);
      if (!maker) { assert.equal(state.kind, 'missing'); continue; }
      assert.ok(state.kind === 'available' && !state.entry.representative);
      assert.equal(state.entry.visual.imageOrigin, 'manufacturer_pack_render');
      assert.equal(state.entry.visual.path, maker.path);
      assert.equal(state.entry.visual.clinicalApprovalGranted, false);
      assert.equal(state.entry.visual.labelTextVerified, false);
      const file = readFileSync(new URL('../../public' + maker.path, import.meta.url));
      assert.equal(file.subarray(8,16).toString(), 'WEBPVP8L');
      assert.equal(createHash('sha256').update(file).digest('hex'), maker.sha256);
      assert.equal(file.readUInt32LE(21) & 0x3fff, 1599);
      assert.equal((file.readUInt32LE(21) >>> 14) & 0x3fff, 1599);
      assert.ok(!sums.has(maker.sha256)); sums.add(maker.sha256);
      continue;
    }
    assert.equal(state.kind, 'available');
    const bytes = readFileSync(new URL('../..' + '/public' + row.photo.path, import.meta.url));
    assert.equal(bytes.subarray(8, 16).toString(), 'WEBPVP8L');
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.photo.sha256);
    assert.equal(bytes.readUInt32LE(21) & 0x3fff, 1599);
    assert.equal((bytes.readUInt32LE(21) >>> 14) & 0x3fff, 1599);
    assert.ok(!sums.has(row.photo.sha256)); sums.add(row.photo.sha256);
    if (row.key === 'pack:iramox-kosar-125') {
      const original = readFileSync(new URL('../../docs/review/source-originals/20261222-amoxicillin/IMG_6711.webp', import.meta.url));
      assert.equal(createHash('sha256').update(original).digest('hex'), row.photo.originalSha256);
      continue;
    }
    const review = ownerRows.get(row.key);
    const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
    assert.equal(receipt.imageReceiptSha256, row.photo.originalSha256);
    if (row.evidenceType === 'owner_supplied' && review) {
      const original = ownerSources.get(review.filename)!;
      assert.equal(row.photo.rights, 'owner_attested_exact_file');
      assert.equal(review.sha256, row.photo.sha256);
      assert.equal(original.sha256, row.photo.originalSha256);
      const originalBytes = readFileSync(new URL('../../docs/review/care-packshot-originals/' + review.filename, import.meta.url));
      assert.equal(createHash('sha256').update(originalBytes).digest('hex'), original.sha256);
    } else if ('ownerSubmissionPath' in receipt && typeof receipt.ownerSubmissionPath === 'string') {
      const originalBytes = readFileSync(new URL('../../' + receipt.ownerSubmissionPath, import.meta.url));
      if ('imageOrigin' in receipt && receipt.imageOrigin === 'approved_reference_background_normalization') {
        assert.ok('ownerSubmissionReceiptSha256' in receipt && typeof receipt.ownerSubmissionReceiptSha256 === 'string');
        const references = {
          'pack:hakim-multikim-120': 'multikim-darunet.jpg',
          'pack:vivatune-osticap-liquid-200': 'osticap-full.jpg',
          'pack:alhavi-trid3-120-white-cap': 'trid3-asam.jpg',
        } as const;
        const reference = references[row.key as keyof typeof references];
        assert.ok(reference, row.key);
        assert.equal(createHash('sha256').update(originalBytes).digest('hex'), receipt.ownerSubmissionReceiptSha256);
        const referenceBytes = readFileSync(new URL('../../docs/review/care-packshot-originals/20261220-approved-references/' + reference, import.meta.url));
        assert.equal(createHash('sha256').update(referenceBytes).digest('hex'), row.photo.originalSha256);
      } else {
        assert.equal(createHash('sha256').update(originalBytes).digest('hex'), row.photo.originalSha256);
      }
    }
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

test('round three authorized local photos remain on their exact identity keys', () => {
  const keys = [
    'arian-dr-kids-orange-300', 'pediamond-lactoferrin-orange-30', 'alltone-and-infants-30',
    'vana-bd-vitamin-e-30', 'intrapharm-folico-15', 'minoo-gripe-mixture-120',
    'simorgh-simovit-multivitamin-30', 'behestan-l-arginine-strawberry-200', 'gmp-prokid-capsules-10',
  ];
  for (const slug of keys) {
    const key = 'pack:' + slug;
    const product = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(product.evidenceType, 'market_and_reviewed_pack');
    assert.equal(product.photo?.rights, 'owner_attested_exact_retail_file');
    assert.equal(product.photo?.sourceImageUrl, receipt.imageSourceUrl);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  }
});

test('three approved replacement packshots preserve earlier manufacturer and identity references', () => {
  const keys = ['barij-baby-colic-120', 'dineh-gripe-water-120', 'karen-enterameal-pediatrics-vanilla-400'];
  const groups = ['colic_support', 'colic_support', 'special_nutrition'];
  for (const [i, slug] of keys.entries()) {
    const key = 'pack:' + slug;
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const record = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.group, groups[i]);
    assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
    assert.equal(row.photo?.sourceImageUrl, record.imageSourceUrl);
    assert.ok(record.priorIdentityEvidenceUrl);
    assert.notEqual(record.priorIdentityEvidenceUrl, record.evidenceUrl);
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  }
});

test('Bio-Basics added by #830 keeps its exact original and derivative', () => {
  const key = 'pack:bio-basics-children-30';
  const record = ledger.entries.find(entry => entry.catalogKey === key)!;
  const product = atlasOwnerPackageEntries.find(item => item.key === key)!;
  assert.equal(record.mainIntegrationCommit, '78070d732d4a29614e187e30c45da5efd2e13ba4');
  assert.equal(product.sourceUrl, 'https://www.naturesonly.ir/bio-basics-children');
  assert.equal(product.photo?.sha256, record.imageDerivativeSha256);
  const bytes = readFileSync(new URL('../../' + record.sourceOriginalPath!, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), product.photo?.originalSha256);
});

test('four approved exact retail alternates stay in the identity-only atlas', () => {
  const keys = ['ams-pedia-well-multi-30', 'biocol-kids-ctr-orange-150', 'smarty-max-attention-focus-150', 'ahura-nini-syrup-120'];
  for (const slug of keys) {
    const key = 'pack:' + slug;
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const record = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
    assert.equal(row.photo?.sourceImageUrl, record.imageSourceUrl);
    assert.ok(record.priorIdentityEvidenceUrl);
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  }
});

test('round six source receipts bind the three owner-authorized photos to exact package keys', () => {
  const sources = [
    ['barij-appetizer-elephant-120', '۱۲۰ میلی‌لیتر', 'appetite_growth', 'darumika.com'],
    ['hihealth-app-fizz-kids-20', '۲۰ عدد', 'appetite_growth', 'asamdaroo.com'],
    ['artiman-sega-nose-syrup-200', '۲۰۰ میلی‌لیتر', 'colic_support', 'darukala.ir'],
  ] as const;
  for (const [slug, pack, group, host] of sources) {
    const key = 'pack:' + slug;
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.pack, pack);
    assert.equal(row.group, group);
    assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
    assert.equal(row.photo?.originalSha256, receipt.imageReceiptSha256);
    assert.equal(row.photo?.sha256, receipt.imageDerivativeSha256);
    assert.equal(row.photo?.sourceImageUrl, receipt.imageSourceUrl);
    assert.equal(new URL(row.photo!.sourceImageUrl!).hostname, host);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  }
});

test('Dana 60-count A+C+D+E uses only its own authorized carton', () => {
  const key = 'pack:dana-omega3-plus-acde-60';
  const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
  const receipt = ledger.entries.find(item => item.catalogKey === key)!;
  assert.equal(row.pack, '۶۰ عدد');
  assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
  assert.equal(row.photo?.originalSha256, 'bf4dbadbe6b6f75f8310065b3a6c77a0708af44fd7c2f496123a01011a27c8c4');
  assert.equal(row.photo?.originalSha256, receipt.imageReceiptSha256);
  assert.equal(row.photo?.sha256, receipt.imageDerivativeSha256);
  assert.equal(row.photo?.sourceImageUrl, receipt.imageSourceUrl);
  const hundred = atlasProductPhotoState('family:dana-omega3-plus-kids-100');
  if (hundred.kind === 'available') {
    assert.notEqual(hundred.entry.visual.productKey, key);
    assert.notEqual(hundred.entry.visual.sourceProductKey, key);
  }
  assert.equal(atlasProductPhotoState(key).kind, 'available');
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
});

test('Bebewink drops and Defense syrup retain separate exact photos and Abidi references', () => {
  const keys = ['pack:bebewink-ad-dha-30', 'pack:bebewink-defense-strawberry-150'];
  const packs = ['۳۰ میلی‌لیتر', '۱۵۰ میلی‌لیتر'];
  const hashes = new Set<string>();
  for (const [i, key] of keys.entries()) {
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.pack, packs[i]);
    assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
    assert.equal(row.photo?.sourceImageUrl, receipt.imageSourceUrl);
    assert.equal(row.photo?.originalSha256, receipt.imageReceiptSha256);
    assert.equal(row.photo?.sha256, receipt.imageDerivativeSha256);
    assert.equal(new URL(receipt.priorIdentityEvidenceUrl!).hostname, 'abidipharma.com');
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    hashes.add(row.photo!.sha256);
  }
  assert.equal(hashes.size, 2);
});

test('Zincomax and Gummy Galaxy attach only their authorized pack and retain source provenance', () => {
  const keys = ['pack:magnum-zincomax-200', 'pack:gummy-galaxy-multi-60'];
  const packs = ['۲۰۰ میلی‌لیتر', '۶۰ عدد'];
  for (const [i, key] of keys.entries()) {
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.pack, packs[i]);
    assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
    assert.equal(row.photo?.sourceImageUrl, receipt.imageSourceUrl);
    assert.equal(row.photo?.originalSha256, receipt.imageReceiptSha256);
    assert.equal(row.photo?.sha256, receipt.imageDerivativeSha256);
    assert.ok(receipt.priorIdentityEvidenceUrl);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  }
});

test('Mirabel is a local topical pack and Sananitos retains the foreign manufacturer classification', () => {
  const cases = [
    ['pack:avival-mirabel-roll-on-40', 'iran-pack', '۴۰ میلی‌لیتر', 'owner_attested_exact_retail_file', 'skin_care'],
    ['pack:drasanvi-sananitos-appetite-150', 'foreign', '۱۵۰ میلی‌لیتر', 'owner_attested_exact_manufacturer_file', 'appetite_growth'],
  ] as const;
  for (const [key, market, pack, rights, group] of cases) {
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.market, market);
    assert.equal(row.pack, pack);
    assert.equal(row.group, group);
    assert.equal(row.photo?.rights, rights);
    assert.equal(row.photo?.sourceImageUrl, receipt.imageSourceUrl);
    assert.equal(row.photo?.originalSha256, receipt.imageReceiptSha256);
    assert.equal(row.photo?.sha256, receipt.imageDerivativeSha256);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  }
});

test('Kolitic 30 mL uses the authorized exact carton without reusing it for Colicaid', () => {
  const key = 'pack:giah-essence-kolitic-30';
  const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
  const receipt = ledger.entries.find(item => item.catalogKey === key)!;
  assert.equal(row.group, 'colic_support');
  assert.equal(row.pack, '۳۰ میلی‌لیتر');
  assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
  assert.equal(row.photo?.originalSha256, 'b3481b3a749bf670012731d18dfec6fbedbf00fbb740056178854a6c99cad8ae');
  assert.equal(row.photo?.sourceImageUrl, receipt.imageSourceUrl);
  assert.equal(row.photo?.sha256, receipt.imageDerivativeSha256);
  assert.equal(atlasProductPhotoState(key).kind, 'available');
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  assert.notEqual(atlasOwnerPackageEntries.find(item => item.key === 'pack:meyer-colicaid-30')?.photo?.sha256, row.photo!.sha256);
});

test('Nature’s Plenty Teens 30 capsules does not replace the Kids effervescent pack', () => {
  const teenKey = 'pack:natures-plenty-teens-multi-30';
  const kidsKey = 'pack:natures-plenty-kids-multi-effervescent-strawberry-20';
  const teen = atlasOwnerPackageEntries.find(item => item.key === teenKey)!;
  const kids = atlasOwnerPackageEntries.find(item => item.key === kidsKey)!;
  const receipt = ledger.entries.find(item => item.catalogKey === teenKey)!;
  assert.equal(teen.pack, '۳۰ عدد');
  assert.equal(teen.photo?.rights, 'owner_attested_exact_retail_file');
  assert.equal(teen.photo?.originalSha256, 'a120ef82c79694e22b8c069c850bc259980bf25cfc3a2bf4142102da1fc25874');
  assert.equal(teen.photo?.sourceImageUrl, receipt.imageSourceUrl);
  assert.equal(teen.photo?.sha256, receipt.imageDerivativeSha256);
  assert.ok(kids.photo);
  assert.notEqual(teen.photo?.sha256, kids.photo.sha256);
  assert.equal(atlasProductPhotoState(teenKey).kind, 'available');
  assert.equal(findActiveAtlasProduct(teenKey)?.packageIdentificationOnly, true);
});

test('Meyer 30 mL foreign retail photo requires its own permission and cannot be relabeled as Iran packaging', () => {
  const key = 'pack:meyer-colicaid-30';
  const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
  const receipt = ledger.entries.find(item => item.catalogKey === key)!;
  const photo = row.photo!;
  assert.equal(row.market, 'foreign');
  assert.equal(row.pack, '۳۰ میلی‌لیتر');
  assert.equal(photo.rights, 'owner_attested_exact_foreign_retail_file');
  assert.equal(photo.originalSha256, receipt.imageReceiptSha256);
  assert.equal(photo.sha256, receipt.imageDerivativeSha256);
  assert.equal(receipt.priorIdentityEvidenceUrl, 'https://meyer.co.in/site3/colicaid-drops/');
  assert.equal(isAtlasOwnerPackageEntry({...row, photo:null}), false);
  assert.equal(isAtlasOwnerPackageEntry({...row, market:'iran-pack'}), false);
  assert.equal(isAtlasOwnerPackageEntry({...row, evidenceType:'maker_and_pack'}), false);
  assert.equal(isAtlasOwnerPackageEntry({...row, photo:{...photo, rights:'owner_attested_exact_retail_file'}}), false);
  assert.equal(isAtlasOwnerPackageEntry({...row, photo:{...photo, sourceImageUrl:'https://example.invalid/colicaid.webp'}}), false);
  const state = atlasProductPhotoState(key);
  assert.equal(state.kind, 'available');
  assert.match(state.entry.visual.limitation!, /بسته‌بندی خارجی/);
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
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


test('three exact owner-submitted packshots remain scoped to identity-only pages', () => {
  const cases = [
    ['artiman-zingaman-120', '۱۲۰ میلی‌لیتر', 'appetite_growth', 'IMG_6455.jpeg'],
    ['bsk-clever-kids-200-30', '۳۰ میلی‌لیتر', 'supplement', 'IMG_6456.jpeg'],
    ['hihealth-app-fizz-20', '۲۰ عدد', 'appetite_growth', 'IMG_6459.jpeg'],
  ] as const;
  for (const [slug, size, group, file] of cases) {
    const key = 'pack:' + slug;
    const product = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(product.pack, size);
    assert.equal(product.group, group);
    assert.equal(product.market, 'iran-pack');
    assert.equal(product.evidenceType, 'owner_supplied');
    assert.equal(product.photo?.rights, 'owner_attested_exact_file');
    assert.equal(product.photo?.sha256, receipt.imageDerivativeSha256);
    assert.equal(product.photo?.originalSha256, receipt.imageReceiptSha256);
    assert.equal(receipt.ownerSubmissionPath, 'docs/review/care-packshot-originals/20261220-6455-6459/' + file);
    assert.equal(receipt.clinicalApprovalGranted, false);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  }
  const orange = atlasOwnerPackageEntries.find(item => item.key === 'pack:hihealth-app-fizz-20')!;
  const kids = atlasOwnerPackageEntries.find(item => item.key === 'pack:hihealth-app-fizz-kids-20')!;
  assert.ok(kids.photo && orange.photo);
  assert.notEqual(orange.photo.sha256, kids.photo.sha256);
  assert.notEqual(orange.photo.originalSha256, kids.photo.originalSha256);
});


test('the final two exact photos are tied to their specific cross-host source receipts', () => {
  const cases = [
    ['pack:behestan-zinc-gluconate-orange-120', '۱۲۰ میلی‌لیتر', 'www.marketban.com', 'static.marketban.com'],
    ['pack:kharazmi-l-arginine-peach-200', '۲۰۰ میلی‌لیتر', 'nariix.com', 'dkstatics-public.digikala.com'],
  ] as const;
  for (const [key, pack, listingHost, photoHost] of cases) {
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    const photo = row.photo!;
    assert.equal(row.market, 'iran-pack');
    assert.equal(row.pack, pack);
    assert.equal(row.evidenceType, 'market_and_reviewed_pinned_cdn_pack');
    assert.equal(photo.rights, 'owner_attested_exact_pinned_cdn_file');
    assert.equal(new URL(row.sourceUrl).hostname, listingHost);
    assert.equal(new URL(photo.sourceImageUrl!).hostname, photoHost);
    assert.equal(photo.sourceImageUrl, receipt.imageSourceUrl);
    assert.equal(photo.sha256, receipt.imageDerivativeSha256);
    assert.equal(photo.originalSha256, receipt.imageReceiptSha256);
    assert.equal(receipt.clinicalApprovalGranted, false);
    assert.match(receipt.sourceOriginalPath!, /20261220-final-sourced-packshots/);
    const original = readFileSync(new URL('../../' + receipt.sourceOriginalPath!, import.meta.url));
    assert.equal(createHash('sha256').update(original).digest('hex'), photo.originalSha256);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, market: 'foreign' }), false);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, key: 'pack:another-pack', photo: { ...photo, path: '/assets/images/products/mano-intake-another-pack.webp' } }), false);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, sourceUrl: row.sourceUrl + '?alternate=1' }), false);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...photo, originalSha256: '0'.repeat(64) } }), false);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...photo, sourceImageUrl: 'https://' + photoHost + '/other.jpg' } }), false);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...photo, rights: 'owner_attested_exact_retail_file' } }), false);
    assert.equal(isAtlasOwnerPackageEntry({ ...row, evidenceType: 'maker_and_pack' }), false);
  }
  assert.equal(intake.items.length, 166);
  assert.equal(intake.items.filter(item => item.photo).length, 162);
  for (const entry of intake.items) {
    assert.equal(atlasProductPhotoState(entry.key).kind, entry.photo || makerPacks.entries.some(asset => asset.key === entry.key) ? 'available' : 'missing', entry.key);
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

test('alternate owner files remain archived without replacing the authorized packshots', () => {
  const cases = [
    ['IMG_6457.jpeg', 'hihealth-app-fizz-kids-20', 'de593218f80a4fc7ba81da2b30431115a6a41fd007a69b49071d06b1d5ab7bf5'],
    ['IMG_6458.jpg', 'hihealth-app-fizz-20', '2d6f8c877e86f61a7105661dc1254430a467ff16de44525ead74f265bcde224d'],
  ] as const;
  for (const [filename, slug, sha] of cases) {
    const original = readFileSync(new URL('../../docs/review/care-packshot-originals/20261220-6455-6459/' + filename, import.meta.url));
    assert.equal(createHash('sha256').update(original).digest('hex'), sha);
    const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)!;
    assert.notEqual(row.photo!.originalSha256, sha);
    assert.equal(atlasProductPhotoState(row.key).kind, 'available');
  }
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


test('recovered hygiene manufacturer photos retain their originals and source receipts', () => {
  const sources = [
    ['irox-baby-shampoo', 'iroxcare.com'],
    ['irox-baby-moisturizer-50', 'iroxcare.com'],
    ['cinere-baby-moisturizer-75', 'cinere.ir'],
  ] as const;
  for (const [slug, host] of sources) {
    const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)!;
    const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
    assert.equal(row.evidenceType, 'manufacturer');
    assert.equal(new URL(row.sourceUrl).hostname, host);
    assert.equal(new URL(receipt.imageSourceUrl!).hostname, host);
    assert.equal(receipt.imageRightsStatus, 'manufacturer_published_source');
    assert.equal(receipt.imageDerivativeSha256, row.photo!.sha256);
    assert.equal(receipt.clinicalApprovalGranted, false);
    const bytes = readFileSync(new URL('../../' + receipt.sourceOriginalPath!, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.photo!.originalSha256);
  }
});




test('additional retail images retain original sources and identity scope', () => {
  for (const slug of ['babyland-cleansing-water-200']) {
    const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)!;
    const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
    assert.equal(row.evidenceType, 'retailer_and_reviewed_pack');
    assert.equal(row.photo!.sourceImageUrl, receipt.imageSourceUrl);
    assert.equal(row.photo!.sha256, receipt.imageDerivativeSha256);
    assert.equal(receipt.clinicalApprovalGranted, false);
    const original = readFileSync(new URL('../../' + receipt.sourceOriginalPath!, import.meta.url));
    assert.equal(createHash('sha256').update(original).digest('hex'), row.photo!.originalSha256);
  }
});




test('last held hygiene and device photos retain their exact sources', () => {
  const nasal = atlasOwnerPackageEntries.find(item => item.key === 'pack:fteco-nasal-aspirator')!;
  assert.equal(nasal.photo, null);
  assert.equal(nasal.market, 'unspecified');
  assert.equal(atlasProductPhotoState(nasal.key).kind, 'missing');
});



test('hygiene approved photos keep variant identity, file receipts and clinical boundaries', () => {
  const cases = [
  [
    "irox-kids-anti-dandruff-200",
    "03f9338a8d0801bc889f4ee8bed939f48f6e12c6e29450be8356c55d7eecec1c",
    "https://iranavandfar.com/wp-content/uploads/2020/11/Irox-Body-Anti-Dandruff-Shampoo.png",
    "docs/review/care-packshot-originals/20261221-hygiene-owner-approved/irox-kids-anti-dandruff-200.png",
    "owner_attested_exact_manufacturer_file"
  ],
  [
    "irox-creamy-baby-body-wash",
    "604e776039a4c1e32c9f47757c5bada22aaaf9141d9097d4fb4ae67dab07da0c",
    "https://ninisalam.com/wp-content/uploads/2020/09/شامپو-بدن-بچه-کرمی-ایروکس.jpg",
    "docs/review/care-packshot-originals/20261221-hygiene-owner-approved/irox-creamy-baby-body-wash.jpg",
    "owner_attested_exact_retail_file"
  ],
  [
    "cerita-kids-fortifying-200",
    "51d7ec3b88d68a1939d1ad0789c2bc59dbfaf9d394c2ff21401441f57ce5f9a4",
    "https://hivaj.com/wp-content/uploads/2025/04/13365609-9d24-45be-a673-88b9dd21dbb6.webp?mano=1",
    "docs/review/care-packshot-originals/20261221-hygiene-owner-approved/cerita-kids-fortifying-200.webp",
    "owner_attested_exact_retail_file"
  ],
  [
    "cerita-kids-anti-dandruff-200",
    "bb0f22255679edc63f6b1715d41430740d850f96349763b4773bbd60d2289954",
    "https://asamdaroo.com/wp-content/uploads/2024/07/Cerita-Anti-Dandruff-For-Kids-Shampoo-200-ml-600x600.jpg",
    "docs/review/care-packshot-originals/20261221-hygiene-owner-approved/cerita-kids-anti-dandruff-200.jpg",
    "owner_attested_exact_retail_file"
  ],
  [
    "babyland-aloe-shampoo-200",
    "311f2383c65e8be64ceab5d9587f2e69b923738cb217238cfb5fa91da07d9daf",
    "https://shekofa.com/productGuide/EN/Babyland.pdf#page=3",
    "docs/review/care-packshot-originals/20261221-hygiene-owner-approved/babyland-aloe-shampoo-200.jpg",
    "owner_attested_exact_manufacturer_file"
  ],
  [
    "babyland-lavender-shampoo-200",
    "0fb0552ade286ade1a4378ef6c2a08ff04a89d702ce4a4a1d52e880e7518b0ef",
    "https://mosbatesabz.com/wp-content/uploads/2021/06/Babyland-Hypoallergenic-Lavender-Extract-Shampoo-200-Ml.jpg.webp",
    "docs/review/care-packshot-originals/20261220-retail-recovery/babyland-lavender-shampoo-200.webp",
    "owner_attested_exact_retail_file"
  ],
  [
    "babyland-detangling-200",
    "dc8f9fad14b3f1d757a7ce14a8585b35b75963616c69d46aa960ddd16b538e05",
    "https://shekofa.com/productGuide/EN/Babyland.pdf#page=6",
    "docs/review/care-packshot-originals/20261221-hygiene-owner-approved/babyland-detangling-200.jpg",
    "owner_attested_exact_manufacturer_file"
  ],
  [
    "nini-love-kids-body-lotion-200",
    "6cea8d01ed967de77a55a4bcb1fb574fdd8fae305cb4cd45c1cc6213922972e9",
    "https://shirazbaby.ir/wp-content/uploads/2026/07/nini-love-loction.webp",
    "docs/review/care-packshot-originals/20261221-hygiene-owner-approved/nini-love-kids-body-lotion-200.webp",
    "owner_attested_exact_retail_file"
  ],
  [
    "nini-love-hair-body-foam-150",
    "f28ca0eaedfe7de4c27bfab4c7967c06e61311b82b1c4a29f2dd7c677cee0a5d",
    "https://shirazbaby.ir/wp-content/uploads/2026/07/nini-love-2in-1.webp",
    "docs/review/care-packshot-originals/20261221-hygiene-owner-approved/nini-love-hair-body-foam-150.webp",
    "owner_attested_exact_retail_file"
  ],
  [
    "hydroderm-cradle-cap-30",
    "f88a82a5891ec3a1ad3843ae24629b90b41c1e98877a4ccd03e02040b2fa83c9",
    "https://mosbatesabz.com/wp-content/uploads/2022/06/hydroderm-cradle-cap-cream-1.jpg",
    "docs/review/care-packshot-originals/20261221-hygiene-owner-approved/hydroderm-cradle-cap-30.jpg",
    "owner_attested_exact_retail_file"
  ]
] as const;
  for (const [slug, hash, sourceUrl, archive, rights] of cases) {
    const key = 'pack:' + slug;
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.photo?.originalSha256, hash);
    assert.equal(row.photo?.sourceImageUrl, sourceUrl);
    assert.equal(row.photo?.rights, rights);
    assert.equal(receipt.imageDerivativeSha256, row.photo?.sha256);
    assert.equal(receipt.clinicalApprovalGranted, false);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    const bytes = readFileSync(new URL('../../' + archive, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  }
  assert.equal(atlasOwnerPackageEntries.find(item => item.key === 'pack:babyland-aloe-shampoo-200')?.pack, '۲۰۰ میلی‌لیتر');
  assert.notEqual(atlasOwnerPackageEntries.find(item => item.key === 'pack:babyland-aloe-shampoo-200')?.photo?.originalSha256, 'a5eb780617d83b8cfb8f425607fc4dd09056df05b982b49bfe7cd7eae6c87ff1');
});


test('residual photo batch retains originals and separates unresolved identity', () => {
  const keys = [
    'vivakids-lacinfant-baby-15', 'vitabiotics-immunace-liquid-200',
    'baby-and-dad-royal-sleep-30', 'vitane-irovit-lipo-forte-30',
    'alltone-allbone-liquid-200', 'simorgh-attentalin-120',
  ];
  for (const slug of keys) {
    const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)!;
    const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
    assert.ok(row.photo && receipt.sourceOriginalPath);
    assert.equal(receipt.evidenceUrl, row.sourceUrl);
    assert.equal(receipt.imageDerivativeSha256, row.photo.sha256);
    assert.equal(receipt.clinicalApprovalGranted, false);
    const original = readFileSync(new URL('../../' + receipt.sourceOriginalPath, import.meta.url));
    assert.equal(createHash('sha256').update(original).digest('hex'), row.photo.originalSha256);
    assert.equal(findActiveAtlasProduct(row.key)?.packageIdentificationOnly, true);
  }
  for (const key of ['pack:biofant-baby-15', 'pack:vita-khosh-arginine-200']) {
    assert.ok(atlasOwnerPackageEntries.some(item => item.key === key));
  }
  assert.equal(ledger.entries.find(item => item.candidate.startsWith('L-Arginine chocolate'))?.decision, 'hold');
});

test('both approved Iranian priority syrups bind to exact retail originals and identity only', () => {
  const cases = [
  [
    "healthimin-zinc-gluconate-120",
    "https://asamdaroo.com/wp-content/uploads/2024/06/Healthimin-Zinc-Gluconate-Syrup.jpg",
    "261acd8eb675530fd1a469f60328bbef3df979447ff8624ef0f76bc1b412959a"
  ],
  [
    "pelaroka-kids-120",
    "https://asamdaroo.com/wp-content/uploads/2024/06/Pharan-Shimi-Pelaroka-Kids-Syrup-l.jpg",
    "874715a268c173f025282bd10e1640379a28ed51eaedcd9ba2e8c8051ae8da3d"
  ]
] as const;
  for (const [slug, url, hash] of cases) {
    const key = 'pack:' + slug;
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.pack, '۱۲۰ میلی‌لیتر');
    assert.equal(row.photo?.sourceImageUrl, url);
    assert.equal(row.photo?.originalSha256, hash);
    assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
    assert.equal(receipt.clinicalApprovalGranted, false);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    const bytes = readFileSync(new URL('../../docs/review/care-packshot-originals/20261221-priority-syrups/' + slug + '.jpg', import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  }
});

test('approved device and oral-care files remain bound to their exact separate identities', () => {
  const cases = [
  [
    "fteco-pediatric-spacer",
    "webp",
    "https://mosbatesabz.com/wp-content/uploads/2019/08/F.T.E-co.Pediatric-Damyar-With-Pediatric-Mask.jpg-600x600.webp",
    "4e2e79e7bc2cb1badb57eff837d5e315a0162fbb1662701d14793609b1c17725"
  ],
  [
    "babyland-kids-toothbrush-379",
    "webp",
    "https://mosbatesabz.com/wp-content/uploads/2020/11/Kids-Toothbrush-Baby-Land....jpg.webp",
    "079eb3e5b6e2f7fd3ec063ee178cdf2a1fb2de622a5e04a5856f9bfe40e45146"
  ],
  [
    "prodentine-kids-icecream-70",
    "png",
    "https://www.technolife.com/image/color_image_TLP-167691_0a60c257_1e14f4a5-80da-4c1d-8b0b-7a4a9fe69b4e.png",
    "8dce45faedebb21e54a2730be9d921d25654a8928f68b43f676540757188bfb5"
  ]
] as const;
  for (const [slug, ext, url, hash] of cases) {
    const key = 'pack:' + slug;
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.photo?.sourceImageUrl, url);
    assert.equal(row.photo?.originalSha256, hash);
    assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
    assert.equal(receipt.clinicalApprovalGranted, false);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    const bytes = readFileSync(new URL('../../docs/review/care-packshot-originals/20261221-priority-device-oral/' + slug + '.' + ext, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  }
});

test('three Ramin24 images preserve exact colors and do not infer the Frice pack size', () => {
  const cases = [
  [
    "misswake-labubu-mouthwash-blue",
    "webp",
    "https://www.ramin24.com/storage/media/2026/11/7e45a46b-911d-4dcd-870e-e8acbd9af36d.webp",
    "fabb4f6a04176cdf425dac68e25f955561cd674559b142c3d78551ea865729de"
  ],
  [
    "misswake-labubu-mouthwash-pink",
    "webp",
    "https://www.ramin24.com/storage/media/2026/11/88f8190d-3c6b-46e8-893b-a8027cebcffa.webp",
    "2e00b7879f8712f22e0413f2ca28e206f921826169e7681d32715f90d22b9960"
  ],
  [
    "frice-kids-gel",
    "webp",
    "https://www.ramin24.com/storage/media/transfer-rosheh/6c8e8330-363a-416f-8215-cb37eba3eb47.webp",
    "df5d43139bff5ad2fb4cd447ed78f76d72cb10b1beb7015a226363fcb3b9e9b5"
  ]
] as const;
  for (const [slug, ext, url, hash] of cases) {
    const key = 'pack:' + slug;
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.photo?.sourceImageUrl, url);
    assert.equal(row.photo?.originalSha256, hash);
    assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
    assert.equal(receipt.clinicalApprovalGranted, false);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    if (slug === 'frice-kids-gel') assert.equal(row.pack, 'نامشخص');
    const bytes = readFileSync(new URL('../../docs/review/care-packshot-originals/20261221-priority-ramin-oral/' + slug + '.' + ext, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  }
});

test('Rejoy R202S visual reference binds to the clean approved blister file', () => {
  const key = 'pack:rejoy-reborn-toothbrush-202';
  const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
  const receipt = ledger.entries.find(item => item.catalogKey === key)!;
  assert.equal(row.photo?.sourceImageUrl, 'https://bazaarshiraz.ir/wp-content/uploads/2026/10/e443efddb5f2273f50b6603767ebb9d7a550c7e0_1734951263-1.jpg');
  assert.equal(row.photo?.originalSha256, '41b5d64b56d9c3e0ce23aac776f91277b5fe2c3367e0eb0eee0d0b999553c458');
  assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
  assert.equal(receipt.clinicalApprovalGranted, false);
  assert.equal(atlasProductPhotoState(key).kind, 'available');
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  const bytes = readFileSync(new URL('../../docs/review/care-packshot-originals/20261221-priority-rejoy/rejoy-reborn-toothbrush-202.jpg', import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), row.photo?.originalSha256);
});

test('nine priority derivatives retain their registered hashes and 1600 square lossless WebP canvas', () => {
  const keys = ["pack:healthimin-zinc-gluconate-120","pack:pelaroka-kids-120","pack:fteco-pediatric-spacer","pack:babyland-kids-toothbrush-379","pack:rejoy-reborn-toothbrush-202","pack:misswake-labubu-mouthwash-blue","pack:misswake-labubu-mouthwash-pink","pack:prodentine-kids-icecream-70","pack:frice-kids-gel"];
  for (const key of keys) {
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    assert.ok(row.photo, key);
    const bytes = readFileSync(new URL('../../public' + row.photo.path, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.photo.sha256, key);
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8L', key);
    assert.equal(bytes[20], 0x2f, key);
    const bits = bytes.readUInt32LE(21);
    assert.equal((bits & 0x3fff) + 1, 1600, key);
    assert.equal(((bits >>> 14) & 0x3fff) + 1, 1600, key);
  }
});

test('shelf additions retain distinct original files and identity-only photos', () => {
  for (const slug of [
    'colda-maris-pro-20', 'sivand-calendula-vitamin-e-baby-soap',
    'saponine-sapo-zinc-200', 'facedoux-keratosome-urea-5-75',
    'facedoux-keratosome-urea-10-75', 'facedoux-keratosome-urea-15-75',
    'eviderm-evikids-head-body-200',
  ]) {
    const row = atlasOwnerPackageEntries.find(item => item.key === 'pack:' + slug)!;
    const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
    assert.equal(row.evidenceType, 'retailer_and_reviewed_pack');
    assert.equal(row.photo!.sourceImageUrl, receipt.imageSourceUrl);
    const original = readFileSync(new URL('../../' + receipt.sourceOriginalPath!, import.meta.url));
    assert.equal(createHash('sha256').update(original).digest('hex'), row.photo!.originalSha256);
    assert.equal(receipt.clinicalApprovalGranted, false);
    assert.equal(atlasProductPhotoState(row.key).kind, 'available');
  }
});

test('pediatric market identities retain pinned public visuals without clinical approval', () => {
  assert.equal(marketIdentities.clinicalApprovalGranted, false);
  assert.equal(marketIdentities.labelTextVerified, false);
  assert.equal(new Set(marketIdentities.items.map(row => row.key)).size, marketIdentities.items.length);
  assert.equal(new Set(marketVisuals.entries.map(entry => entry.productKey)).size, marketVisuals.entries.length);
  assert.deepEqual(marketVisuals.entries.map(entry => entry.productKey).sort(), marketIdentities.items.filter(row => row.photo).map(row => row.key).sort());
  for (const key of ["pack:salbutamol-exir-120","pack:salbutamol-alborz-120","pack:salbutamol-raha-120","pack:lorextadin-kharazmi-120","pack:firooz-glycerin-soap-100","pack:wee-care-honey-argan-200","pack:babyland-vitamin-e-200","pack:babyland-wheat-germ-200","pack:firooz-oil-vitamin-e-200","pack:firooz-oil-aloe-200","pack:firooz-oil-lavender-200","pack:baby-first-detangling-150"]) assert.ok(marketIdentities.items.some(row => row.key === key), key);
  for (const key of ["pack:dilice-4-lotion-60","pack:nixetrin-1-shampoo-60","pack:laminin-baby-cleanser-200"]) {
    const row = marketIdentities.items.find(item => item.key === key);
    assert.ok(row?.photo, key);
    assert.equal(row.evidenceType, 'market_and_reviewed_pack');
    assert.equal(row.photo.rights, 'owner_attested_exact_retail_file');
    assert.equal(marketVisuals.entries.find(entry => entry.productKey === key)?.rightsStatus, 'owner_attested_reuse; independent_rights_not_verified');
  }
  for (const row of marketIdentities.items) {
    assert.ok(isAtlasOwnerPackageEntry(row), row.key);
    const product = findActiveAtlasProduct(row.key);
    assert.equal(product?.packageIdentificationOnly, true);
    assert.equal(product?.reportedIdentity?.strength, null);
    assert.ok(searchPublicAtlasProducts(row.nameEn, row.group).some(p => p.key === row.key));
    assert.equal(atlasProductPhotoState(row.key).kind, 'available');
    assert.ok(!findLensLabelCandidates(row.nameEn).candidates.some(p => p.product.key === row.key));
    if (!row.photo) { assert.equal(row.key, 'pack:salbutamol-alborz-120'); continue; }
    const visual = marketVisuals.entries.find(entry => entry.productKey === row.key)!;
    assert.equal(visual.clinicalApprovalGranted, false);
    assert.equal(visual.labelTextVerified, false);
    const original = readFileSync(new URL('../../' + visual.originalPath, import.meta.url));
    const display = readFileSync(new URL('../../public' + row.photo.path, import.meta.url));
    assert.equal(createHash('sha256').update(original).digest('hex'), visual.originalSha256);
    assert.equal(createHash('sha256').update(display).digest('hex'), visual.displaySha256);
    assert.equal(display.subarray(8, 16).toString(), 'WEBPVP8L');
    assert.equal(display.readUInt32LE(21) & 0x3fff, 1599);
    assert.equal((display.readUInt32LE(21) >>> 14) & 0x3fff, 1599);
  }
  assert.equal(atlasProductPhotoState('pack:bildex-raha-250').kind, 'available');
});

test('recovered shelf photos bind four distinct retailer originals', () => {
  const keys = [
    'pack:ardene-baby-moisturizing-75', 'pack:firooz-baby-body-lavender-300',
    'pack:gmp-prodigest-30', 'pack:ardene-healing-soothing-50',
  ];
  for (const key of keys) {
    const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
    const receipt = ledger.entries.find(item => item.catalogKey === key)!;
    assert.equal(row.evidenceType, 'retailer_and_reviewed_pack');
    assert.equal(receipt.clinicalApprovalGranted, false);
    assert.equal(receipt.imageSourceUrl, row.photo?.sourceImageUrl);
    assert.ok(receipt.sourceOriginalPath);
    const original = readFileSync(new URL('../../' + receipt.sourceOriginalPath, import.meta.url));
    assert.equal(createHash('sha256').update(original).digest('hex'), row.photo?.originalSha256);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
  }

});


test('ProFlor uses the manufacturer package render without clinical or label approval', () => {
  const key = 'pack:gmp-proflor-pouya-10';
  const row = atlasOwnerPackageEntries.find(item => item.key === key)!;
  const receipt = ledger.entries.find(item => item.catalogKey === key)!;
  const state = atlasProductPhotoState(key);
  assert.equal(row.evidenceType, 'manufacturer');
  assert.equal(receipt.imageOrigin, 'manufacturer_pack_render');
  assert.equal(receipt.clinicalApprovalGranted, false);
  assert.equal(receipt.labelTextVerified, false);
  assert.equal(state.kind, 'available');
  if (state.kind !== 'available') return;
  assert.equal(state.entry.visual.imageOrigin, 'manufacturer_pack_render');
  assert.ok(receipt.sourceOriginalPath);
  const original = readFileSync(new URL('../../' + receipt.sourceOriginalPath, import.meta.url));
  assert.equal(createHash('sha256').update(original).digest('hex'), row.photo?.originalSha256);
});

test('owner-supplied Alborz salbutamol retains its original and visual-only provenance', () => {
  const row = marketIdentities.items.find(item => item.key === 'pack:salbutamol-alborz-120');
  const visual = marketVisuals.entries.find(item => item.productKey === row?.key);
  assert.ok(row?.photo && visual);
  assert.equal(row.evidenceType, 'owner_supplied');
  assert.equal(visual.imageOrigin, 'owner_supplied_photograph');
  assert.equal(visual.originalSha256, '3611c30b2183cf39e454d70c0d9dca6dfce5908bc19a406d20d1e0b7c492f5f8');
  assert.equal(visual.clinicalApprovalGranted, false);
});

test('Frice watermelon is a distinct identification-only package with a pinned original', () => {
  const row = atlasShelfPackageEntries.find(item => item.key === 'pack:frice-watermelon-100');
  assert.ok(row?.photo);
  assert.equal(row.group, 'oral_care');
  assert.match(row.nameFa, /هندوانه/);
  assert.notEqual(row.photo.sha256, atlasOwnerPackageEntries.find(item => item.key === 'pack:frice-kids-gel')?.photo?.sha256);
  const original = readFileSync(new URL('../../docs/review/packshots/20261222-frice-watermelon-original/source.webp', import.meta.url));
  const display = readFileSync(new URL('../../public' + row.photo.path, import.meta.url));
  assert.equal(createHash('sha256').update(original).digest('hex'), row.photo.originalSha256);
  assert.equal(createHash('sha256').update(display).digest('hex'), row.photo.sha256);
  assert.equal(display.toString('ascii', 12, 16), 'VP8L');
  assert.equal(findActiveAtlasProduct(row.key)?.packageIdentificationOnly, true);
  assert.equal(atlasProductPhotoState(row.key).kind, 'available');
});

test('direct shelf crops are pinned to their three exact packages', () => {
  const keys = ["pack:vitaland-vitamin-c-syrup-200","pack:simorgh-calmerz-orange-syrup-200","pack:arvand-premilatic-20-tablets-60"];
  for (const key of keys) {
    const row = marketIdentities.items.find(item => item.key === key);
    const receipt = marketVisuals.entries.find(item => item.productKey === key);
    assert.ok(row?.photo && receipt, key);
    assert.equal(receipt.imageOrigin, 'owner_shelf_photo_crop');
    assert.equal(receipt.displayPath, row.photo.path);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.equal(findActiveAtlasProduct(key)?.reportedIdentity?.strength, null);
  }
  assert.equal(findActiveAtlasProduct('pack:eadeh-sunactin-standard-drops-30'), undefined);
  assert.equal(findActiveAtlasProduct('pack:afa-afaclav-500-125-tablets-20'), undefined);
  assert.ok(findActiveAtlasProduct('family:eadeh-sunactin-forte-30'));
});

test('Colda Maris throat crop remains identification-only and separate from nasal models', () => {
  const key = 'pack:colda-maris-throat-carragelose-20';
  const state = atlasProductPhotoState(key);
  assert.equal(state.kind, 'available');
  if (state.kind !== 'available') return;
  assert.equal(state.entry.visual.path, '/assets/images/products/mano-intake-colda-maris-throat-carragelose-20.webp');
  assert.ok(state.entry.visual.limitation?.includes('نوشته‌های ریز خوانا نیست'));
  assert.equal(state.entry.visual.clinicalApprovalGranted, false);
  assert.equal(state.entry.visual.labelTextVerified, false);
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  assert.equal(findActiveAtlasProduct(key)?.reportedIdentity?.strength, null);
  assert.notEqual(atlasProductPhotoState('pack:colda-maris-pro-20').kind, 'different-strength');
});

test('Irox Vanilla 0508003 is a distinct manufacturer reference without a substitute photo', () => {
  const key = 'pack:irox-milk-tooth-gel-vanilla-80g-0508003';
  const entry = atlasOwnerPackageEntries.find(row => row.key === key)!;
  assert.equal(entry.evidenceType, 'manufacturer');
  assert.equal(entry.group, 'oral_care');
  assert.equal(entry.pack, '۸۰ گرم');
  assert.equal(entry.photo, null);
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  assert.equal(atlasProductPhotoState(key).kind, 'available');
});


test('approved Vitarol carton retains its captured source and visual-only scope', () => {
  const row = intake.items.find(item => item.key === 'pack:vitarol-kharazmi-d3-30')!;
  const receipt = ledger.entries.find(item => item.catalogKey === row.key)!;
  assert.equal(row.evidenceType, 'market_and_reviewed_pack');
  assert.equal(row.photo?.rights, 'owner_attested_exact_retail_file');
  assert.equal(receipt.clinicalApprovalGranted, false);
  assert.equal(receipt.sourceCapturePath, 'docs/review/vitarol-20261231/source-web-capture.png');
  const bytes = readFileSync(new URL('../../docs/review/vitarol-20261231/source-web-capture.png', import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '0caec6494c2e8b42eb437f1255915960128a4299c5f7663cb0c82c97964b4408');
  assert.ok(!isAtlasOwnerPackageEntry({ ...row, photo: { ...row.photo!, sha256: '0'.repeat(64) } }));
});
