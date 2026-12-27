import { readFileSync, readdirSync , existsSync} from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
const ownerAmoxicillin = read('docs/review/catalog-photo-discovery/20261222-owner-amoxicillin-250-photo.json');
assert.equal(ownerAmoxicillin.entries.length, 5);
for (const e of ownerAmoxicillin.entries) {
  for (const [file, digest] of [[e.sourceOriginal,e.sourceSha256],[e.display,e.displaySha256]])
    assert.equal(createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex'), digest);
}
const registry = read('src/data/catalog-review/published-product-photos.json');
const bulkRaw = readFileSync(resolve(root, 'src/data/catalog-review/published-v16-source.json'));
assert.equal(createHash('sha256').update(bulkRaw).digest('hex'), 'b1d85f3648e446e3ec65d5668871b9030eb96b333551a642094d88cfeeb92af1', 'Historical selection changed');
const bulk = JSON.parse(bulkRaw.toString('utf8'));
assert.equal(bulk.entries.length, 278);
assert.equal(new Set(bulk.entries.map(e => e.productKey)).size, 278);
const v112 = read('src/data/catalog-review/v112-owner-approved-reconstructions.json');
const v112Review = read('docs/review/catalog-photo-discovery/20261214-v112-private-reconciliation.json');
const v112Expected = new Map([["base:bebelac-lf","a0dd9786c63dcb57bf9bacb2ab3dd84ef7b216148ae050e105906cd2a57c11ee"],["base:nan-ha-1","84a5a489225bfa4dcf478b948e0036acdb370e4c75142dcace02d329e204bc4e"],["family:aptamil-ha2-400","db0b5dda69ad2152a5d64dd37c1a037869fc1a06c8068ab5baf480f979e47874"],["family:bebjunior-400","3d022dd287e7816983dc90fdf253c40099146ebbd7ae4bf1f12fad48dcb120fd"],["family:biomil-lf-400","2595ac8cb16c7ad743b08c11312f5b4a431601943fb2fe55b5b54067a4992fe9"],["family:nan-expertpro-lf","9d74080eccf53ca83fd9c3c89cd733e91bc3d59de2fde42921bb0d914ed6b7d6"],["family:sma-pro-1-400","cf73a56b7c8ab5e0ae36e211808d0ba4a87354bc82acf9cc1d79e330be9c61be"]]);
assert.equal(v112.schemaVersion, 1);
assert.equal(v112.clinicalApprovalGranted, false);
assert.equal(v112.publicationAuthorizedOn, '2026-12-14');
assert.equal(v112.entries.length, v112Expected.size);
assert.equal(new Set(v112.entries.map(e=>e.productKey)).size, v112Expected.size);
for (const e of v112.entries) {
  assert.equal(v112Expected.get(e.productKey), e.sha256);
  assert.equal(e.visualKind, 'reference_reconstruction');
  assert.equal(e.file, e.sha256 + '.png');
  const r = v112Review.rows.find(r=>r.key===e.productKey);
  assert.equal(r?.privateDisposition, 'prior_owner_visual_approval_preserved');
  assert.equal(r.privateAssetSha256, e.sha256);
  assert.equal(r.identityConflict, false);
  assert.equal(r.recallHold, false);
  assert.equal(r.ownerRejectedSourceHold, false);
}
const v127 = read('src/data/catalog-review/v127-owner-approved-reconstructions.json');
const v127Expected = new Map([["base:aptamil-1","1fd986814fd5cbe72c43520a0a7929d345cd77df06b48063cbb24c322f2ce30e"],["family:aptamil-ha1-400","7b7d9a1eb4e007bcdb8506279ae83159987aed29c10b44bd916bb46ce8930a4b"]]);
assert.equal(v127.schemaVersion, 1);
assert.equal(v127.sourceArchiveSha256, '6884d158a4a8ae40406bc52118991bf90dd3336eefc083689c1b82c8f167aca0');
assert.equal(v127.publicationAuthorizedOn, '2026-12-14');
assert.equal(v127.publicationAuthorizedBy, 'owner');
assert.equal(v127.thirdPartyPhotographImported, false);
assert.equal(v127.clinicalApprovalGranted, false);
assert.equal(v127.entries.length, v127Expected.size);
assert.equal(new Set(v127.entries.map(e => e.productKey)).size, v127Expected.size);
for (const e of v127.entries) {
  assert.equal(v127Expected.get(e.productKey), e.sha256);
  assert.equal(e.file, e.sha256 + '.png');
  assert.equal(e.visualKind, 'reference_reconstruction');
  assert.equal(e.ownerVisualApproved, true);
  assert.equal(e.labelTextVerified, false);
  assert.equal(e.clinicalApprovalGranted, false);
  assert(e.limitation && e.sourceReferenceHashes.length);
}
const v128 = read('src/data/catalog-review/v128-owner-approved-reconstructions.json');
const v128Expected = new Map([['family:cloviraz-razan-120','3f72e2b27f4d1baef154e4a25d8b950e68870886a8a4823e63975bab7ba363a5']]);
assert.equal(v128.schemaVersion, 1);
assert.equal(v128.sourceArchiveSha256, '6884d158a4a8ae40406bc52118991bf90dd3336eefc083689c1b82c8f167aca0');
assert.equal(v128.publicationAuthorizedOn, '2026-12-14');
assert.equal(v128.publicationAuthorizedBy, 'owner');
assert.equal(v128.thirdPartyPhotographImported, false);
assert.equal(v128.clinicalApprovalGranted, false);
assert.equal(v128.entries.length, v128Expected.size);
for (const e of v128.entries) {
  assert.equal(v128Expected.get(e.productKey), e.sha256);
  assert.equal(e.file, e.sha256 + '.png');
  assert.equal(e.visualKind, 'reference_reconstruction');
  assert.equal(e.ownerVisualApproved, true);
  assert.equal(e.labelTextVerified, false);
  assert.equal(e.clinicalApprovalGranted, false);
  assert(e.limitation && e.sourceReferenceHashes.length);
}
const ownerThree = read('src/data/catalog-review/20261215-owner-approved-three-reconstructions.json');
const ownerThreeExpected = new Map([["base:aptamil-pepti-2","7017fd4d8f22d21aa0180779984bf1d2e36110d69603ea04ec2a39fa8215816c"],["family:pre-aptamil-400","62380a2bdaae2e17082efae9a4ef5b2aeeaeebf1499e746a518ffc7a8c4d8080"],["base:biogaia-drops","2eff22dcbb85e8240611593074273add8c680d874d64cd4c1c0990f40d70496e"]]);
assert.equal(ownerThree.schemaVersion, 1);
assert.equal(ownerThree.publicationAuthorizedBy, 'owner');
assert.equal(ownerThree.publicationAuthorizedOn, '2026-12-15');
assert.equal(ownerThree.clinicalApprovalGranted, false);
assert.equal(ownerThree.thirdPartyPhotographImported, false);
assert.equal(ownerThree.entries.length, ownerThreeExpected.size);
assert.equal(new Set(ownerThree.entries.map(e => e.productKey)).size, ownerThreeExpected.size);
for (const e of ownerThree.entries) {
  assert.equal(ownerThreeExpected.get(e.productKey), e.sha256);
  assert.equal(e.file, e.sha256 + '.png');
  assert.equal(e.visualKind, 'reference_reconstruction');
  assert.equal(e.ownerVisualApproved, true);
  assert.equal(e.labelTextVerified, false);
  assert.equal(e.clinicalApprovalGranted, false);
  assert(e.limitation);
}
const nutri = read('src/data/catalog-review/20261215-owner-approved-nutribiscuit-reconstruction.json');
assert.equal(nutri.schemaVersion, 1);
assert.equal(nutri.publicationAuthorizedBy, 'owner');
assert.equal(nutri.publicationAuthorizedOn, '2026-12-15');
assert.equal(nutri.clinicalApprovalGranted, false);
assert.equal(nutri.thirdPartyPhotographImported, false);
assert.equal(nutri.entries.length, 1);
const nutriEntry = nutri.entries[0];
assert.equal(nutriEntry.productKey, 'family:cerelac-nutribiscuit');
assert.equal(nutriEntry.sha256, '46fd9ca9a1a17a2eb055303ab918070e11387d982699b5e4ff80d7c0aba411c3');
assert.equal(nutriEntry.file, nutriEntry.sha256 + '.webp');
assert.equal(nutriEntry.visualKind, 'reference_reconstruction');
assert.equal(nutriEntry.ownerVisualApproved, true);
assert.equal(nutriEntry.labelTextVerified, false);
assert.equal(nutriEntry.clinicalApprovalGranted, false);
assert(nutriEntry.limitation);
const irofix = read('src/data/catalog-review/20261215-owner-approved-irofix-reconstruction.json');
assert.equal(irofix.schemaVersion, 1);
assert.equal(irofix.publicationAuthorizedBy, 'owner');
assert.equal(irofix.publicationAuthorizedOn, '2026-12-15');
assert.equal(irofix.clinicalApprovalGranted, false);
assert.equal(irofix.thirdPartyPhotographImported, false);
assert.equal(irofix.entries.length, 1);
const irofixEntry = irofix.entries[0];
assert.equal(irofixEntry.productKey, 'family:dayonix-irofix-drops-30');
assert.equal(irofixEntry.sha256, '0c553d12c06b03ce5d0e63121b54bfebd6597e6ad393948843f0b8202ff4bda2');
assert.equal(irofixEntry.file, irofixEntry.sha256 + '.webp');
assert.equal(irofixEntry.visualKind, 'reference_reconstruction');
assert.equal(irofixEntry.ownerVisualApproved, true);
assert.equal(irofixEntry.labelTextVerified, false);
assert.equal(irofixEntry.clinicalApprovalGranted, false);
assert(irofixEntry.limitation);
const catalog = read('src/data/clinical-rules/unified-product-review.json');
const decisions = read('src/data/catalog-review/iran-visual-decisions.json');
const central = read('src/data/catalog-review/central-asset-registry.json');
const scope = read('src/data/clinical-rules/owner-catalog-scope-v71.json');
const exclusions = read('src/data/catalog-review/photo-exclusions.json');
const conflicts = read('src/data/clinical-rules/catalog-storage-brand-review.json');
assert(Array.isArray(conflicts.identityConflicts) && conflicts.identityConflicts.length);
const conflictKeys = new Set(conflicts.identityConflicts.map(c => c.key));
// Narrow photo-only exceptions: the clinical conflict must remain unresolved, with no change to source records.
const marketReferencePins = new Map([["base:osteo-quinone-syrup","95d46fc004f948c75e0fb0aec7258dcd567c56d35174322dc9c2ed40c29c0660"],["base:sanostol-omega3","da63a21e4722038e360116088de6d4d5461a1d1fded0550286a212c7ae665812"],["base:eurhovital-omega3-zinc-kids","53484a787a598c365d0f377bf6f26729bd875226e740e4395566dda37f1d65ac"]]);
assert.equal(registry.schemaVersion, 1);
assert.equal(registry.publicationScope, 'package_visual_only');
const emadManifest = '20261219-owner-authorized-emad-120-photo.json';
const emad = read('src/data/catalog-review/' + emadManifest);
const dexManifest = '20261219-owner-authorized-alhavi-dex-dibet-120-photo.json';
const dex = read('src/data/catalog-review/' + dexManifest);
const daanaManifest = '20261218-owner-authorized-daana-two-photos.json';
const daana = read('src/data/catalog-review/' + daanaManifest);
const daanaPins = {
  "family:amorax-dana-125": [
    "5cd2ea5051f0acbd8ac8b752fda0839a90ebe245d8403bd01713dfd2509728a0",
    "60210694fe401eccd7b62ee5da268348e4f704dfd925a7f4f5e31e7adc707e5c",
    "https://www.daanapharma.com/ProductsDetails.php?id=403",
    "125 mg/5 mL"
  ],
  "family:cephalexin-dana-250": [
    "dfb4f802fc92f87792da1acb1b28991ec51da0473b089f413b43d328d9193906",
    "88805a72257c58f74c27cb9bb28a2c7c697ee3686c1e210f589c58b098967d02",
    "https://www.daanapharma.com/ProductsDetails.php?id=407",
    "250 mg/5 mL"
  ]
};
const displayRegistry = read('src/data/catalog-review/normalized-display-photos.json');
assert.equal(daana.schemaVersion, 1);
assert.equal(daana.publicationAuthorizedBy, 'owner');
assert.equal(daana.publicationAuthorizedOn, '2026-12-18');
assert.equal(daana.thirdPartyPhotographImported, true);
assert.equal(daana.independentThirdPartyRightsVerified, false);
assert.equal(daana.clinicalApprovalGranted, false);
assert.deepEqual(daana.entries.map(e => e.productKey).sort(), Object.keys(daanaPins).sort());
const recoveredV16Sources = read('src/data/catalog-review/20261220-recovered-v16-source-provenance.json');
assert.equal(recoveredV16Sources.schemaVersion, 1);
assert.equal(recoveredV16Sources.scope, 'existing_v16_published_package_reference_provenance_only');
for (const field of ['independentThirdPartyRightsVerified','labelTextVerified','clinicalApprovalGranted']) assert.equal(recoveredV16Sources[field], false);
assert.equal(recoveredV16Sources.entries.length, 190);
const recoveredV16ByKey = new Map(recoveredV16Sources.entries.map(e => [e.productKey, e]));
assert.equal(recoveredV16ByKey.size, recoveredV16Sources.entries.length);
for (const e of recoveredV16ByKey.values()) {
  const historical = bulk.entries.find(p => p.productKey === e.productKey);
  const published = registry.entries.find(p => p.productKey === e.productKey);
  const replacement = published?.sourceManifest === '20261226-issue-698-source-review.json'
    ? read('src/data/catalog-review/20261226-issue-698-source-review.json').records.find(r=>r.key===e.productKey) : undefined;
  if (replacement) {
    assert(historical && published);
    assert.equal(historical.sha256, e.sha256);
    assert.equal(replacement.previousSourceSha256, e.sha256);
    assert.equal(replacement.previousPublishedPath, e.publishedPath);
    assert.equal(replacement.previousSourcePage, e.sourcePage);
    assert.equal(replacement.previousSourceManifest, 'published-v16-source.json');
    assert.equal(published.sha256, replacement.sourceSha256);
    continue;
  }
  assert(historical && published && published.sourceManifest === 'published-v16-source.json');
  assert.equal(published.visualKind, 'package_reference');
  assert.equal(historical.sha256, e.sha256);
  assert.equal(published.sha256, e.sha256);
  assert.equal(published.path, e.publishedPath);
  assert.equal(published.sourcePage, e.sourcePage);
  assert.equal(new URL(e.sourcePage).protocol, 'https:');
  assert(recoveredV16Sources.archives.some(a => e.archive === a.name || e.archive.startsWith(a.name + '/')));
  assert(e.manifest && e.file && ['archived_source_candidate','processed_source_candidate'].includes(e.origin));
}
const triamKey = 'family:triamcinolone-irandarou-oint-15';
const triamSource = 'https://daroosanj.com/drug/triamcinolone/triamcinolone-iran-darou';
const triamOriginal = 'docs/review/source-originals/20261220-triamcinolone-irandarou/135b47b81326434ef0cd83efc0ce6925b86243019785ea60520fdea56175390d.webp';
const triamOriginalHash = '135b47b81326434ef0cd83efc0ce6925b86243019785ea60520fdea56175390d';
const triamDisplayHash = '6926d9313a857e71fdffd4ecf3cbe15ef2a315cc83d2c14272866a381358f174';
const triamDisplayPath = '/assets/images/published-products/' + triamDisplayHash + '.webp';
const triamReceipt = read('docs/review/catalog-photo-discovery/20261220-triamcinolone-irandarou-photo.json');
assert.equal(triamReceipt.schemaVersion, 1);
assert.equal(triamReceipt.productKey, triamKey);
assert.equal(triamReceipt.sourcePage, triamSource);
assert.equal(triamReceipt.sourceImageUrl, 'https://daroosanj.com/uploads/drugs/1609593721020969/1-039b2f69-8635-4990-b0c2-15d522d30563.webp');
assert.equal(triamReceipt.sourceOriginalPath, triamOriginal);
assert.equal(triamReceipt.sourceSha256, triamOriginalHash);
assert.equal(triamReceipt.displayPath, triamDisplayPath);
assert.equal(triamReceipt.displaySha256, triamDisplayHash);
for (const field of ['clinicalApprovalGranted', 'labelTextVerified', 'independentThirdPartyRightsVerified']) assert.equal(triamReceipt[field], false);
assert.equal(createHash('sha256').update(readFileSync(resolve(root, triamOriginal))).digest('hex'), triamOriginalHash);
const keys = new Set(), hashes = new Set();
for (const p of registry.entries) {
  assert(!keys.has(p.productKey) && !hashes.has(p.sha256), 'Duplicate published photo');
  keys.add(p.productKey); hashes.add(p.sha256);
  assert.equal(p.clinicalApprovalGranted, false);
  assert.equal(p.publicationAuthorizedOn, (p.sourceManifest === '20261226-issue-698-source-review.json') ? '2026-12-26' : (p.sourceManifest === '20261222-owner-actolukast-4-granules.json' || p.sourceManifest === '20261222-owner-mucolin-8-photo.json' || p.sourceManifest === '20261222-owner-amoxicillin-250-photo.json') ? '2026-12-22' : (p.sourceManifest === '20261221-flubaan-30-photo.json') ? '2026-12-21' : (p.productKey === triamKey || p.sourceManifest === '20261220-pharmachemi-325-owner-approved-reconstruction.json' || p.sourceManifest === '20261220-jaber-250-owner-approved-reconstruction.json' || p.sourceManifest === '20261220-owner-four-packshots.json') ? '2026-12-20' : (p.sourceManifest === emadManifest || p.sourceManifest === dexManifest) ? '2026-12-19' : p.sourceManifest === daanaManifest ? '2026-12-18' : ['20261215-owner-approved-three-reconstructions.json','20261215-owner-approved-nutribiscuit-reconstruction.json','owner-approved-biomil-2-20261215.json','20261215-owner-approved-irofix-reconstruction.json','20261215-owner-approved-pepti-prenan-reconstructions.json','20261215-owner-approved-bebelac-cerelac-reconstructions.json','20261215-owner-approved-irox-original.json','20261215-owner-approved-salbutrex-reference.json','20261215-owner-nine-original-references.json','20261215-owner-cetadin-eight-references.json','20261215-owner-approved-two-market-reference-photos.json'].includes(p.sourceManifest) ? '2026-12-15' : ['v112-owner-approved-reconstructions.json', 'v127-owner-approved-reconstructions.json', 'v128-owner-approved-reconstructions.json', 'v130-owner-approved-package-reference.json'].includes(p.sourceManifest) ? '2026-12-14' : '2026-12-13');
  assert(!scope.excludedKeys.includes(p.productKey));
  if (p.sourceManifest === '20261215-owner-approved-two-market-reference-photos.json') {
    assert(conflictKeys.has(p.productKey), 'Keep underlying identity conflict active');
    assert.equal(marketReferencePins.get(p.productKey), p.sha256);
    assert.equal(p.identityConflictReferenceOnly, true);
    assert.equal(p.labelTextVerified, false);
  } else {
    assert(!conflictKeys.has(p.productKey), 'Unresolved identity conflict');
    assert.notEqual(p.identityConflictReferenceOnly, true);
  }
  assert(!exclusions.blocked.some(e => e.sha256 === p.sha256));
  assert(/^\/assets\/images\/(published-products\/[a-f0-9]{64}\.(webp|jpg|png)|products\/[a-z0-9-]+\.webp)$/.test(p.path));
  const bytes = readFileSync(resolve(root, 'public' + p.path));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), p.sha256, 'Published bytes changed');
  if (p.sourceManifest === '20261226-issue-698-source-review.json') {
    const m=read('src/data/catalog-review/' + p.sourceManifest);
    const e=m.records.find(r=>r.key===p.productKey);
    const c=catalog.items.find(c=>c.key===p.productKey);
    assert(e && c && e.clinicalApprovalGranted === false && e.sourceURL.startsWith('https://'));
    assert.equal(p.sha256,e.sourceSha256);
    assert.equal(p.path,'/assets/images/published-products/'+e.sourceSha256+'.'+e.extension);
    assert.equal(p.sourcePage,e.productPage);
    assert.equal(p.visualKind,'package_reference');
    assert.equal(p.category,c.group);
    assert.equal(p.name,c.name);
  } else if (p.productKey.startsWith('variant:')) {
    const e = central.assets.find(e => 'variant:' + e.productId === p.productKey);
    assert(e?.displayAllowed && e.imageOrigin === 'original_packaging' && e.confidenceTier === 'approved_original');
    assert.equal(e.webPath, p.path); assert.equal(e.sha256, p.sha256);
    assert.equal(e.displayNameFa, p.name);
    assert.equal(p.visualKind, 'photographic_reference');
  } else if (p.sourceManifest === '20261222-owner-amoxicillin-250-photo.json') {
    const m = read('docs/review/catalog-photo-discovery/' + p.sourceManifest);
    const c = catalog.items.find(c => c.key === p.productKey);
    const e = m.entries.find(e => e.productKey === p.productKey);
    assert.equal(p.productKey, 'family:amoxicillin-kowsar');
    assert(c && e && c.sourceStatus !== 'conflict' && !conflictKeys.has(c.key));
    assert.equal(c.reportedIdentity.strength, '250 mg/5 mL');
    assert.equal(c.reportedIdentity.manufacturer, 'داروسازی کوثر');
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
    assert.equal(p.visualKind, 'photographic_reference'); assert.equal(p.sourcePage, null);
    assert.equal(m.sourceOrigin, 'owner_supplied_photographs'); assert.equal(m.ownerReuseAttested, true);
    for (const k of ['clinicalApprovalGranted','labelTextVerified','independentThirdPartyRightsVerified']) assert.equal(m[k], false);
    assert.equal(e.displaySha256, p.sha256); assert.equal('public' + p.path, e.display);
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8L');
    const dimensions=bytes.readUInt32LE(21);
    assert.deepEqual([1+(dimensions&0x3fff),1+((dimensions>>>14)&0x3fff)],[1600,1600]);
  } else if (p.sourceManifest === '20261222-owner-mucolin-8-photo.json') {
    const m = read('docs/review/catalog-photo-discovery/' + p.sourceManifest);
    const c = read('src/data/catalog-review/20261221-shelf-followup.json').items.find(c => c.key === p.productKey);
    assert.equal(p.productKey, 'pack:shelf-mucolin-toliddaru-8-tablet');
    assert(c && c.brand === 'تولید دارو' && c.strengthReferenceFa === '۸ میلی‌گرم' && c.form === 'قرص خوراکی');
    assert.equal(p.name, c.nameFa + ' (' + c.nameEn + ') — ' + c.form + '، ' + c.pack);
    assert.equal(p.category, c.group); assert.equal(p.visualKind, 'photographic_reference');
    assert.equal(p.sourcePage, null); assert.equal(m.productKey, p.productKey);
    assert.equal(m.sourceOrigin, 'owner_supplied_photograph'); assert.equal(m.ownerReuseAttested, true);
    for (const k of ['clinicalApprovalGranted','labelTextVerified','independentThirdPartyRightsVerified']) assert.equal(m[k], false);
    assert.equal(createHash('sha256').update(readFileSync(resolve(root,m.sourceOriginal))).digest('hex'),m.sourceSha256);
    assert.equal(m.displaySha256,p.sha256); assert.equal(m.displayPath,p.path);
    assert.equal(bytes.toString('ascii',12,16),'VP8L');
    const dimensions=bytes.readUInt32LE(21);
    assert.deepEqual([1+(dimensions&0x3fff),1+((dimensions>>>14)&0x3fff)],[1600,1600]);
  } else if (p.sourceManifest === '20261222-owner-actolukast-4-granules.json') {
    const m = read('docs/review/catalog-photo-discovery/' + p.sourceManifest);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert.equal(p.productKey, 'family:actolukast-4-gran');
    assert(c && c.sourceStatus !== 'conflict' && !conflictKeys.has(c.key));
    assert.equal(c.reportedIdentity.strength, '4 mg');
    assert.equal(c.reportedIdentity.form, 'گرانول خوراکی');
    assert.equal(c.reportedIdentity.manufacturer, 'اکتوورکو');
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
    assert.equal(p.visualKind, 'reference_reconstruction');
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.sourcePage, null);
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.sourceOrigin, 'owner_supplied_package_render');
    for (const k of ['clinicalApprovalGranted','labelTextVerified','independentThirdPartyRightsVerified']) assert.equal(m[k], false);
    assert.equal(createHash('sha256').update(readFileSync(resolve(root,m.sourceOriginal))).digest('hex'),m.sourceSha256);
    assert.equal(m.displaySha256,p.sha256); assert.equal(m.displayPath,p.path);
    assert.equal(bytes.length,m.displayBytes);
    assert.equal(bytes.toString('ascii',12,16),'VP8L');
    const dimensions=bytes.readUInt32LE(21);
    assert.deepEqual([1+(dimensions&0x3fff),1+((dimensions>>>14)&0x3fff)],[1600,1600]);
  } else if (p.sourceManifest === '20261221-flubaan-30-photo.json') {
    const m = read('docs/review/catalog-photo-discovery/20261221-flubaan-30-photo.json');
    const c = catalog.items.find(c => c.key === p.productKey);
    assert.equal(p.productKey, 'family:flubaan-tehrandaru-30');
    assert(c && c.sourceStatus !== 'conflict');
    assert.equal(c.reportedIdentity.strength, '30 mg');
    assert.equal(c.reportedIdentity.form, 'کپسول خوراکی');
    assert.equal(c.reportedIdentity.manufacturer, 'داروسازی تهران دارو');
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
    assert.equal(p.visualKind, 'photographic_reference');
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.sourcePage, m.sourcePage);
    assert.equal(m.sourceSha256, '1c1031b93cb416133c14aca1aadc93c1277851c3da37db1542a7f42ab096b888');
    assert.equal(createHash('sha256').update(readFileSync(resolve(root,m.sourceOriginal))).digest('hex'),m.sourceSha256);
    assert.equal(m.displaySha256,p.sha256); assert.equal(m.displayPath,p.path);
    for(const k of ['clinicalApprovalGranted','labelTextVerified','independentThirdPartyRightsVerified','iranianRetailPackVerified']) assert.equal(m[k],false);
    assert.equal(bytes.toString('ascii',12,16),'VP8L');
    const dimensions=bytes.readUInt32LE(21);
    assert.deepEqual([1+(dimensions&0x3fff),1+((dimensions>>>14)&0x3fff)],[1600,1600]);
  } else if (p.sourceManifest === '20261220-owner-four-packshots.json') {
    const m = read('docs/review/catalog-photo-discovery/20261220-owner-four-packshots.json');
    const e = m.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && c.sourceStatus !== 'conflict');
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.reconstructionDisclosed, true);
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.labelTextVerified, false);
    assert.equal(p.visualKind, 'reference_reconstruction');
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.sourcePage, null);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
    assert.equal(p.path, e.publishedPath); assert.equal(p.sha256, e.normalizedSha256);
    for (const [file,digest] of [[e.sourceOriginal,e.sourceSha256],[e.generatedOriginal,e.generatedSha256],[e.normalized,e.normalizedSha256]])
      assert.equal(createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex'), digest);
    assert.equal(m.foreignReference.publishedForIranianPack, false);
  } else if (p.sourceManifest === '20261220-jaber-250-owner-approved-reconstruction.json') {
    const m = read('docs/review/catalog-photo-discovery/20261220-jaber-250-owner-approved-reconstruction.json');
    const c = catalog.items.find(c => c.key === p.productKey);
    const provenance = read('docs/review/assets/kephalex-jaber-250-reconstruction/provenance.json');
    assert.equal(m.productKey, 'family:cephalexin-jaber-250');
    assert.equal(m.productKey, p.productKey);
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.reconstructionDisclosed, true);
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.labelTextVerified, false);
    assert(c && c.sourceStatus !== 'conflict');
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
    assert.equal(p.visualKind, 'reference_reconstruction');
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.sourcePage, null);
    assert.match(p.limitation, /بازسازی.*واترمارک.*تأیید نشده/);
    for (const [file,digest] of [[m.original,m.originalSha256],[m.generatedOriginal,m.generatedOriginalSha256],[m.normalized,m.normalizedSha256]])
      assert.equal(createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex'), digest);
    assert.equal(provenance.originalSha256, m.originalSha256);
    assert.equal(provenance.generatedOriginalSha256, m.generatedOriginalSha256);
    assert.equal(provenance.normalizedSha256, p.sha256);
    assert.equal(m.normalizedSha256, p.sha256);
  } else if (p.sourceManifest === 'v112-owner-approved-reconstructions.json') {
    const e = v112.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && c.sourceStatus !== 'conflict');
    assert.equal(p.sha256, e.sha256);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.visualKind, 'reference_reconstruction');
    assert.equal(p.sourcePage, null);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
  } else if (p.sourceManifest === 'v127-owner-approved-reconstructions.json') {
    const e = v127.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && c.sourceStatus !== 'conflict');
    assert.equal(p.sha256, e.sha256);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.visualKind, 'reference_reconstruction');
    assert.equal(p.sourcePage, null);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
  } else if (p.sourceManifest === 'v128-owner-approved-reconstructions.json') {
    const e = v128.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && c.sourceStatus !== 'conflict');
    assert.equal(p.sha256, e.sha256);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.visualKind, 'reference_reconstruction');
    assert.equal(p.sourcePage, null);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
  } else if (p.sourceManifest === 'v130-owner-approved-package-reference.json') {
    const m = read('src/data/catalog-review/v130-owner-approved-package-reference.json');
    assert.equal(m.schemaVersion, 1);
    assert.equal(m.sourceArchiveSha256, '3561e97d17c8fa0b44731b2eec1d73806f870cafa629551459d8205f89ef12e8');
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.publicationAuthorizedOn, '2026-12-14');
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.entries.length, 1);
    const e = m.entries[0];
    assert.equal(e.productKey, 'family:aptakid-pronutra-3plus-400');
    assert.equal(e.sha256, '248947797300713fcc2113bde3d2d6e28ced4820a0502d5da3de23642fa045d6');
    assert.equal(e.priorPrivateStatus, 'V127_approved_private_only');
    assert.equal(e.labelTextVerified, false);
    assert.equal(e.clinicalApprovalGranted, false);
    assert.equal(e.visualKind, 'package_reference');
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(c && c.sourceStatus !== 'conflict');
    assert.equal(p.productKey, e.productKey);
    assert.equal(p.sha256, e.sha256);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.visualKind, e.visualKind);
    assert.equal(p.sourcePage, null);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.name, c.name);
    assert.equal(p.category, c.group);
  } else if (p.sourceManifest === '20261215-owner-approved-three-reconstructions.json') {
    const e = ownerThree.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && c.sourceStatus !== 'conflict');
    assert.equal(p.sha256, e.sha256);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.visualKind, 'reference_reconstruction');
    assert.equal(p.sourcePage, null);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
  } else if (p.sourceManifest === '20261215-owner-approved-nutribiscuit-reconstruction.json') {
    const e = nutriEntry;
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(c && c.sourceStatus !== 'conflict');
    assert.equal(p.productKey, e.productKey);
    assert.equal(p.sha256, e.sha256);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.visualKind, 'reference_reconstruction');
    assert.equal(p.sourcePage, null);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
  } else if (p.sourceManifest === 'owner-approved-biomil-2-20261215.json') {
    const m = read('src/data/catalog-review/owner-approved-biomil-2-20261215.json');
    assert.equal(m.schemaVersion, 1);
    assert.equal(m.publicationAuthorizedOn, '2026-12-15');
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.thirdPartyPhotographImported, false);
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.entries.length, 1);
    const e = m.entries[0];
    assert.equal(e.productKey, 'base:biomil-2');
    assert.equal(e.sha256, '38062eeff1e5d595904feea3c8976fec9e3f23956e3ba1459acec3ce4b58957c');
    assert.equal(e.gitBlob, '00d36717020c18fb1f1b3c3cabf4a0512eeb6b5d');
    assert.equal(e.file, e.sha256 + '.webp');
    assert.equal(e.visualKind, 'reference_reconstruction');
    assert.equal(e.ownerVisualApproved, true);
    assert.equal(e.labelTextVerified, false);
    assert.equal(e.clinicalApprovalGranted, false);
    assert.equal(e.generatedOriginalSha256, '6cfc6f4accf0f28928fac39e81cbe1b28a152f8d1f97499bedcbbf2bc8886510');
    assert.deepEqual(e.sourceReferenceHashes, ["dfe3664fa8041ba1603e3e30c03c1d41f0df610cbd0c800fb9070654a952be54"]);
    assert.equal(bytes.length, 42424);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(c && c.sourceStatus !== 'conflict' && c.labelVerified === false && c.clinicalApproved === false);
    assert.equal(p.productKey, e.productKey);
    assert.equal(p.sha256, e.sha256);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.visualKind, e.visualKind);
    assert.equal(p.sourcePage, null);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.name, c.name);
    assert.equal(p.category, c.group);
  } else if (p.sourceManifest === '20261215-owner-approved-irofix-reconstruction.json') {
    const e = irofixEntry;
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(c && c.sourceStatus !== 'conflict');
    assert.equal(p.productKey, e.productKey);
    assert.equal(p.sha256, e.sha256);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.visualKind, 'reference_reconstruction');
    assert.equal(p.sourcePage, null);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
  } else if (p.sourceManifest === '20261215-owner-approved-pepti-prenan-reconstructions.json') {
    const m = read('src/data/catalog-review/20261215-owner-approved-pepti-prenan-reconstructions.json');
    const expected = new Map([["base:aptamil-pepti-1","f31c9de0d066c24e357521987f362f6545a7129b34fc7d559bf16722dbad6a91"],["family:pre-nan-400","74307eded6edff2459c1dfae0af56be3bae037b31d8e076ef2484f5031e72b36"]]);
    assert.equal(m.schemaVersion, 1);
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.publicationAuthorizedOn, '2026-12-15');
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.thirdPartyPhotographImported, false);
    assert.equal(m.entries.length, expected.size);
    const e = m.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && c.sourceStatus !== 'conflict');
    assert.equal(expected.get(e.productKey), e.sha256);
    assert.equal(e.ownerVisualApproved, true);
    assert.equal(e.labelTextVerified, false);
    assert.equal(e.clinicalApprovalGranted, false);
    assert.equal(e.visualKind, 'reference_reconstruction');
    assert(e.limitation && e.sourcePage);
    assert.equal(p.sha256, e.sha256);
    assert.equal(bytes.length, e.bytes);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.visualKind, e.visualKind);
    assert.equal(p.sourcePage, null);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.name, c.name);
    assert.equal(p.category, c.group);
  } else if (p.sourceManifest === '20261215-owner-approved-bebelac-cerelac-reconstructions.json') {
    const m = read('src/data/catalog-review/20261215-owner-approved-bebelac-cerelac-reconstructions.json');
    const expected = new Map([["base:bebelac-ar","a98642bbf82fb582aedc2761b3238cbfd44e0a5b094f4006ac906d9fc3563407"],["family:cerelac-wheat-fruit-milk","771155bd269a96ea44469e02105c378c249327df626ddc7fc54208de932c2383"]]);
    assert.equal(m.schemaVersion, 1);
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.publicationAuthorizedOn, '2026-12-15');
    assert.equal(m.thirdPartyPhotographImported, false);
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.entries.length, expected.size);
    assert.equal(new Set(m.entries.map(e=>e.productKey)).size, expected.size);
    const e = m.entries.find(e=>e.productKey===p.productKey);
    const c = catalog.items.find(c=>c.key===p.productKey);
    assert(e && c && c.sourceStatus !== 'conflict' && c.clinicalApproved === false && c.labelVerified === false);
    assert.equal(e.sha256, expected.get(p.productKey));
    assert.equal(e.sha256, p.sha256);
    assert.equal(e.file, e.sha256 + '.webp');
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(e.visualKind, 'reference_reconstruction');
    assert.equal(p.visualKind, e.visualKind);
    assert.equal(e.ownerVisualApproved, true);
    assert.equal(e.labelTextVerified, false);
    assert.equal(p.labelTextVerified, false);
    assert.equal(e.clinicalApprovalGranted, false);
    assert.equal(e.bytes, bytes.length);
    assert.equal(e.width, 600); assert.equal(e.height, 600);
    assert.match(e.sourceReferenceSha256, /^[a-f0-9]{64}$/);
    assert(e.limitation);
    assert.equal(p.sourcePage, null);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
  } else if (p.sourceManifest === '20261215-owner-approved-irox-original.json') {
    const m = read('src/data/catalog-review/20261215-owner-approved-irox-original.json');
    assert.equal(m.schemaVersion, 1);
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.publicationAuthorizedOn, '2026-12-15');
    assert.equal(m.thirdPartyPhotographImported, true);
    assert.equal(m.independentThirdPartyRightsVerified, false);
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.entries.length, 1);
    const e = m.entries[0];
    const c = catalog.items.find(c => c.key === p.productKey);
    // This exact owner-approved photo identifies hair shampoo only; the 200 g/mL source conflict remains active.
    assert(c && c.sourceStatus === 'conflict' && c.pack === null && c.reportedIdentity === null && c.labelVerified === false && c.clinicalApproved === false && c.photoApproved === false);
    assert.equal(e.productKey, 'base:irox-sweet-sleep-shampoo');
    assert.equal(e.sha256, '472c0103bd03ce1e72160ffc2eac6938d232e4bd3731fcdc4ed22ed8e6275d69');
    assert.equal(e.sha256, p.sha256);
    assert.equal(e.file, e.sha256 + '.jpg');
    assert.equal(e.bytes, bytes.length);
    assert.equal(e.ownerVisualApproved, true);
    assert.equal(e.labelTextVerified, false);
    assert.equal(e.clinicalApprovalGranted, false);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.visualKind, 'photographic_reference');
    assert.equal(e.visualKind, p.visualKind);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.sourcePage, e.sourcePage);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
    assert(e.limitation);
  } else if (p.sourceManifest === '20261215-owner-approved-two-market-reference-photos.json') {
    const m = read('src/data/catalog-review/20261215-owner-approved-two-market-reference-photos.json');
    assert.equal(m.schemaVersion, 1);
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.publicationAuthorizedOn, '2026-12-15');
    assert.equal(m.thirdPartyPhotographImported, true);
    assert.equal(m.independentThirdPartyRightsVerified, false);
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.entries.length, marketReferencePins.size);
    assert.equal(new Set(m.entries.map(e => e.productKey)).size, marketReferencePins.size);
    const e = m.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && c.sourceStatus === 'retail_reference' && c.pack === e.pack && c.labelVerified === false && c.clinicalApproved === false && c.photoApproved === false);
    assert.equal(e.sha256, p.sha256);
    assert.equal(e.sha256, marketReferencePins.get(p.productKey));
    assert.equal(e.file, e.sha256 + '.' + e.extension);
    assert.equal(e.bytes, bytes.length);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(e.visualKind, 'photographic_reference');
    assert.equal(p.visualKind, e.visualKind);
    assert.equal(e.identityConflictReferenceOnly, true);
    assert.equal(e.labelTextVerified, false);
    assert.equal(e.clinicalApprovalGranted, false);
    assert.equal(e.ownerVisualApproved, true);
    assert.equal(p.sourcePage, e.sourcePage);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
    assert(e.limitation && e.corroboration && e.priorEvidence);
  } else if (p.sourceManifest === '20261215-owner-approved-salbutrex-reference.json') {
    const m = read('src/data/catalog-review/20261215-owner-approved-salbutrex-reference.json');
    const archive = read('docs/review/packshots/20261215-owner-selected-ten/manifest.json');
    assert.equal(m.schemaVersion, 1);
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.publicationAuthorizedOn, '2026-12-15');
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.entries.length, 1);
    const e = m.entries[0];
    const c = catalog.items.find(c => c.key === p.productKey);
    assert.equal(p.productKey, 'family:salbutamol-jaber-mdi-200');
    assert.equal(p.sha256, 'e04ef904a17a461b2e036979fde28005f22688ba17027e27f2cb448cdb9702d4');
    assert.equal(e.productKey, p.productKey);
    assert.equal(e.sha256, p.sha256);
    assert.equal(e.bytes, bytes.length);
    assert.equal(e.ownerVisualApproved, true);
    assert.equal(e.labelTextVerified, false);
    assert.equal(e.clinicalApprovalGranted, false);
    assert.equal(p.labelTextVerified, false);
    assert.equal(p.visualKind, 'package_reference');
    assert.equal(e.visualKind, p.visualKind);
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(p.sourcePage, e.sourcePage);
    assert(c && c.sourceStatus !== 'conflict');
    assert.equal(c.reportedIdentity.strength, '100 µg/dose');
    assert.equal(c.reportedIdentity.pack, '200 دوز');
    assert.equal(p.name, c.name);
    assert.equal(p.category, c.group);
    assert(e.limitation && e.corroboration.length);
    assert.equal(archive.entries.length, 9);
    assert.equal(archive.publishedSelections.length, 1);
    assert.equal(archive.publishedSelections[0].productKey, p.productKey);
    assert(archive.entries.every(a => a.runtimeImported === false && a.productionDisplayAllowed === false));
    assert.equal(archive.publishedSelections[0].runtimeImported, true);
    const allSelections = [...archive.entries, ...archive.publishedSelections];
    assert.equal(allSelections.length, 10);
    assert.equal(new Set(allSelections.map(a=>a.productKey)).size, 10);
    for (const a of allSelections) {
      assert.equal(a.ownerVisualApproved, true);
      assert.equal(a.clinicalApproved, false);
      assert.equal(a.labelVerified, false);
      assert.equal(a.photoApproved, false);
      assert.equal(a.productionDisplayAllowed, a.productKey === 'family:salbutamol-jaber-mdi-200');
      const original = readFileSync(resolve(root, 'docs/review/packshots/20261215-owner-selected-ten/' + a.file));
      assert.equal(original.length, a.bytes);
      assert.equal(createHash('sha256').update(original).digest('hex'), a.sha256);
    }
    assert.equal(archive.publishedSelections[0].sha256, p.sha256);
  } else if (p.sourceManifest === '20261215-owner-nine-original-references.json') {
    const m = read('src/data/catalog-review/20261215-owner-nine-original-references.json');
    const a = read('docs/review/packshots/20261215-owner-nine-originals/manifest.json');
    const expected = {"family:sinatears-sina-10":"2486e14743afafb419e64fc020ef1ceab9ffe79eac06f9dfd1050bf531e2c93e","family:ciprosonate-sina-otic":"2b22f5d05d26661e41a65ac30624497c893c6feeb01f43fe4b6885607547e9a5","base:bebelac-comfort":"2e6f23eae482f5c25f8bfd773565a68bf79ed06273f4ead5ca0c6f66f3c0c764","family:tylofen-exir":"d4c4edc65e8757ca5c78d1b1fd6d8cc436f5e213b3680d42cedb09a9b3b95ffd","family:faramox-bd-200":"4a464c61453db34c1131a6cd1b8b31a546d348ae26013b6962c3e8947f5d77d9"};
    assert.equal(m.schemaVersion,1);
    assert.equal(m.publicationAuthorizedBy,'owner');
    assert.equal(m.clinicalApprovalGranted,false);
    assert.equal(m.entries.length,5);
    assert.equal(a.entries.length,9);
    const e = m.entries.find(e=>e.productKey===p.productKey);
    const c = catalog.items.find(c=>c.key===p.productKey);
    assert(e && c && c.sourceStatus!=='conflict');
    assert.equal(e.sha256,expected[p.productKey]);
    assert.equal(p.sha256,e.sha256);
    assert.equal(e.bytes,bytes.length);
    assert.equal(p.path,'/assets/images/published-products/'+e.file);
    assert.equal(p.visualKind,'package_reference');
    assert.equal(e.visualKind,p.visualKind);
    assert.equal(e.ownerVisualApproved,true);
    assert.equal(e.labelTextVerified,false);
    assert.equal(e.clinicalApprovalGranted,false);
    assert.equal(p.labelTextVerified,false);
    assert.equal(p.name,c.name);
    assert.equal(p.category,c.group);
    assert.equal(p.sourcePage,e.sourcePage);
    assert(a.entries.some(x=>x.productKey===p.productKey&&x.file===e.originalFile&&x.sha256===e.originalSha256));
    for(const x of a.entries){
      assert.equal(x.productionDisplayAllowed,false);
      assert.equal(x.clinicalApproved,false);
      assert.equal(x.labelVerified,false);
      const original=readFileSync(resolve(root,'docs/review/packshots/20261215-owner-nine-originals/'+x.file));
      assert.equal(original.length,x.bytes);
      assert.equal(createHash('sha256').update(original).digest('hex'),x.sha256);
    }
  } else if (p.sourceManifest === '20261215-owner-cetadin-eight-references.json') {
    const m = read('src/data/catalog-review/20261215-owner-cetadin-eight-references.json');
    const a = read('docs/review/packshots/20261215-owner-cetadin-eight-originals/manifest.json');
    const expected = {"family:plamid-gut-kharazmi-15":"a4d726da2492e8a0d63b055b9b0ed7a548c54157dfb533075399b0af22345efa","family:bromhexine-kharazmi-60":"071f4cea575c20114f65f5124326b5bce7044a84264b0384a87ce70873fcc3a8","family:ketoftalmic-sina-5":"7ffdf88ff1542c0abfda60f493449a3a40b24edb964bcb5e65163a910b2bc1ac","family:guaiaphax-kharazmi-60":"171d6cf8e025afcd7fdd904b56fd5477d872847518edbba3223f26e27869479a","family:stadin-g-raha-200":"3913b859a995a5fabb0d8028d5b0598fd77fadee8729b96b657f2e3d116a40cd"};
    assert.equal(m.schemaVersion, 1);
    assert.equal(m.publicationAuthorizedBy, 'owner');
    assert.equal(m.publicationAuthorizedOn, '2026-12-15');
    assert.equal(m.clinicalApprovalGranted, false);
    assert.equal(m.entries.length, 5);
    assert.equal(a.entries.length, 9);
    const e = m.entries.find(e=>e.productKey===p.productKey);
    const c = catalog.items.find(c=>c.key===p.productKey);
    assert(e && c && c.sourceStatus!=='conflict');
    assert.equal(e.sha256, expected[p.productKey]);
    assert.equal(p.sha256, e.sha256);
    assert.equal(e.file, p.sha256+'.webp');
    assert.equal(e.bytes, bytes.length);
    assert.equal(p.path, '/assets/images/published-products/'+e.file);
    assert.equal(p.visualKind, 'package_reference');
    assert.equal(e.visualKind, p.visualKind);
    assert.equal(e.ownerVisualApproved, true);
    assert.equal(e.labelTextVerified, false);
    assert.equal(p.labelTextVerified, false);
    assert.equal(e.clinicalApprovalGranted, false);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
    assert.equal(p.sourcePage, null);
    assert(a.entries.some(x=>x.productKey===p.productKey && x.file===e.originalFile && x.sha256===e.sha256));
    for (const x of a.entries) {
      assert.equal(x.productionDisplayAllowed, false);
      assert.equal(x.clinicalApproved, false);
      assert.equal(x.labelVerified, false);
      const original=readFileSync(resolve(root,'docs/review/packshots/20261215-owner-cetadin-eight-originals/'+x.file));
      assert.equal(original.length,x.bytes);
      assert.equal(createHash('sha256').update(original).digest('hex'),x.sha256);
    }
  } else if (p.sourceManifest === daanaManifest) {
    const e = daana.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && Object.hasOwn(daanaPins, p.productKey));
    const [sourceHash, displayHash, page, strength] = daanaPins[p.productKey];
    assert.equal(c.sourceStatus, 'market_reference');
    assert.equal(c.clinicalApproved, false);
    assert.equal(c.labelVerified, false);
    assert.equal(c.photoApproved, false);
    assert.equal(c.reportedIdentity.strength, strength);
    assert.equal(c.reportedIdentity.form, 'پودر تهیه سوسپانسیون خوراکی');
    assert.equal(c.reportedIdentity.pack, '100 میلی‌لیتر');
    assert.equal(c.name, p.name);
    assert.equal(c.group, p.category);
    assert.equal(p.visualKind, 'manufacturer_visual');
    assert.equal(p.labelTextVerified, false);
    assert.equal(e.labelTextVerified, false);
    assert.equal(e.clinicalApprovalGranted, false);
    assert.equal(p.sourcePage, page);
    assert.equal(e.sourcePage, page);
    assert.equal(new URL(e.sourceImageURL).hostname, 'www.daanapharma.com');
    assert.equal(p.sha256, sourceHash);
    assert.equal(e.sourceSha256, sourceHash);
    assert.equal(p.path, '/assets/images/published-products/' + sourceHash + '.webp');
    assert.equal(e.sourcePath, p.path);
    assert.equal(e.sourceBytes, bytes.length);
    assert.equal(e.displaySha256, displayHash);
    assert.equal(e.displayPath, '/assets/images/normalized-display/' + sourceHash + '.webp');
    const exact = displayRegistry.entries.filter(r => r.sourcePath === p.path);
    assert.equal(exact.length, 1);
    const [d] = exact;
    assert.deepEqual(d.productKeys, [p.productKey]);
    assert.equal(d.sourceSha256, sourceHash);
    assert.equal(d.displaySha256, displayHash);
    assert.equal(d.displayPath, e.displayPath);
    assert.deepEqual([d.width,d.height,d.longSide], [1600,1600,1312]);
    assert.equal(d.backgroundMethod, 'source_pinned_mask');
    assert.equal(d.displayAllowed, true);
    assert.equal(d.clinicalApprovalGranted, false);
    const display = readFileSync(resolve(root, 'public' + d.displayPath));
    assert.equal(e.displayBytes, display.length);
    assert.equal(createHash('sha256').update(display).digest('hex'), displayHash);
  } else if (p.sourceManifest === dexManifest) {
    const key = 'family:dex-debet-alhavi-120';
    const sourceHash = '98d950db4769fd376f44a3ab576c9910003b3196edfd5528c87e58e8dff25d67';
    const displayHash = '9400e2c95b284e75f03f9f2e11f7fa73a27734de7e8f18d3f180cf653bf0b3a7';
    const c = catalog.items.find(c => c.key === key);
    assert.equal(p.productKey, key);
    assert.equal(p.sha256, sourceHash);
    assert.equal(p.path, '/assets/images/published-products/' + sourceHash + '.jpg');
    assert.equal(p.sourcePage, dex.sourcePage);
    assert.equal(p.name, c.name);
    assert.equal(p.category, c.group);
    assert.equal(p.visualKind, 'manufacturer_visual');
    assert.equal(p.labelTextVerified, false);
    assert.equal(dex.sourcePackMl, 120);
    assert.equal(dex.sourceStrength, '15 mg/5 mL');
    assert.equal(c.reportedIdentity.pack, '120 میلی‌لیتر');
    assert.equal(c.reportedIdentity.strength, dex.sourceStrength);
    assert.equal(dex.clinicalApprovalGranted, false);
    assert.equal(dex.labelTextVerified, false);
    assert.equal(dex.sourceSha256, sourceHash);
    assert.equal(dex.displaySha256, displayHash);
    const original = readFileSync(resolve(root, dex.sourceOriginalPath));
    assert.equal(createHash('sha256').update(original).digest('hex'), sourceHash);
    assert.equal(original.length, dex.sourceBytes);
    const exact = displayRegistry.entries.filter(d => d.sourcePath === p.path);
    assert.equal(exact.length, 1);
    const [d] = exact;
    assert.deepEqual(d.productKeys, [key]);
    assert.equal(d.displaySha256, displayHash);
    assert.deepEqual([d.width, d.height, d.longSide], [1600, 1600, 1312]);
    assert.equal(d.displayAllowed, true);
    assert.equal(d.clinicalApprovalGranted, false);
    const display = readFileSync(resolve(root, 'public' + d.displayPath));
    assert.equal(createHash('sha256').update(display).digest('hex'), displayHash);
    assert.equal(display.length, dex.displayBytes);
  } else if (p.sourceManifest === emadManifest) {
    const key = 'family:salbutamol-emad-120';
    const sourceHash = 'eda07babaa0bde94cfd08c3980bef7762a8e2daffe36465400d2fb3daf4b9b8a';
    const displayHash = 'c1811985692ad4b7f6a610a9eae9863e75366da500419323afc453af1bf90a7d';
    const c = catalog.items.find(c => c.key === key);
    assert.equal(p.productKey, key);
    assert.equal(p.sha256, sourceHash);
    assert.equal(p.path, '/assets/images/published-products/' + sourceHash + '.jpg');
    assert.equal(p.sourcePage, emad.sourcePage);
    assert.equal(p.name, c.name);
    assert.equal(p.category, c.group);
    assert.equal(p.visualKind, 'manufacturer_visual');
    assert.equal(p.labelTextVerified, false);
    assert.equal(emad.printedIrc, '1228152306');
    assert.equal(emad.sourceSha256, sourceHash);
    assert.equal(emad.displaySha256, displayHash);
    const original = readFileSync(resolve(root, emad.sourceOriginalPath));
    assert.equal(createHash('sha256').update(original).digest('hex'), sourceHash);
    assert.equal(original.length, emad.sourceBytes);
    const exact = displayRegistry.entries.filter(d => d.sourcePath === p.path);
    assert.equal(exact.length, 1);
    const [d] = exact;
    assert.deepEqual(d.productKeys, [key]);
    assert.equal(d.displaySha256, displayHash);
    assert.deepEqual([d.width, d.height, d.longSide], [1600, 1600, 1312]);
    assert.equal(d.displayAllowed, true);
    assert.equal(d.clinicalApprovalGranted, false);
    const display = readFileSync(resolve(root, 'public' + d.displayPath));
    assert.equal(createHash('sha256').update(display).digest('hex'), displayHash);
    assert.equal(display.length, emad.displayBytes);
  } else if (p.productKey === 'family:seagull-babyfirst-moisture-100') {
    const c = catalog.items.find(c => c.key === p.productKey);
    const sourceHash = '95e31b88c667b808b7ca79a5e089dadbe84d7da8eaf84a4ad1e75380627cfe73';
    const displayHash = '717bcdce57be6145f0d267810e769efe68b4f103eb9aa02bc5affc24f062ba9f';
    const page = 'https://www.akhavilab.com/fa/product/549.html';
    assert(c && c.sourceStatus !== 'conflict');
    assert.equal(p.sourceManifest, '20261218-babyfirst-official-source-rights-hold.json');
    assert.equal(p.sha256, sourceHash);
    assert.equal(p.path, '/assets/images/published-products/' + sourceHash + '.jpg');
    assert.equal(p.sourcePage, page);
    assert.equal(p.visualKind, 'package_reference');
    assert.equal(p.name, c.name);
    assert.equal(p.category, c.group);
    assert.equal(p.clinicalApprovalGranted, false);
    const exact = displayRegistry.entries.filter(d => d.sourcePath === p.path);
    assert.equal(exact.length, 1);
    const [d] = exact;
    assert.deepEqual(d.productKeys, [p.productKey]);
    assert.equal(d.sourceSha256, sourceHash);
    assert.equal(d.displaySha256, displayHash);
    assert.equal(d.displayPath, '/assets/images/normalized-display/' + sourceHash + '.webp');
    assert.deepEqual([d.width, d.height, d.longSide], [1600, 1600, 1312]);
    assert.equal(d.displayAllowed, true);
    assert.equal(d.clinicalApprovalGranted, false);
    const display = readFileSync(resolve(root, 'public' + d.displayPath));
    assert.equal(createHash('sha256').update(display).digest('hex'), displayHash);
  } else if (p.productKey === triamKey) {
    const c = catalog.items.find(c => c.key === triamKey);
    assert(c && c.sourceStatus === 'market_reference');
    assert.equal(c.identityStatus, 'needs_exact_irc_match');
    assert.equal(c.company, 'ایران دارو');
    assert.equal(c.reportedIdentity.form, 'پماد موضعی');
    assert.equal(c.reportedIdentity.strength, '0.1%');
    assert.equal(c.reportedIdentity.pack, '15 گرم');
    for (const field of ['clinicalApproved', 'labelVerified', 'photoApproved']) assert.equal(c[field], false);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
    assert.equal(p.sourceManifest, undefined);
    assert.equal(p.sourcePage, triamSource);
    assert.equal(p.path, triamDisplayPath);
    assert.equal(p.sha256, triamDisplayHash);
    assert.equal(p.visualKind, 'photographic_reference');
    assert.equal(p.labelTextVerified, false);
  } else if (p.sourceManifest === 'published-v16-source.json') {
    const e = bulk.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && c.sourceStatus !== 'conflict');
    assert(['v16_selected_private_reference', 'v16_owner_approved_illustration'].includes(e.origin));
    assert(['photoApproved', 'labelVerified', 'clinicalApproved', 'runtimeImported', 'productionDisplayAllowed'].every(k => e[k] === false));
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(e.sha256, p.sha256);
    assert.equal(p.visualKind, e.origin === 'v16_owner_approved_illustration' ? 'reference_reconstruction' : 'package_reference');
    assert.equal(p.sourcePage, recoveredV16ByKey.get(p.productKey)?.sourcePage ?? null);
    assert.equal(p.name, c.name); assert.equal(p.category, c.group);
  } else {
    const e = decisions.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e?.visualMatchApproved && c && c.sourceStatus !== 'conflict');
    assert.equal(e.sha256, p.sha256); assert.equal(e.visualKind, p.visualKind);
    assert.equal(e.sourcePage, p.sourcePage); assert.equal(c.name, p.name);
    assert.equal(c.group, p.category);
  }
}
for (const [k,h] of v112Expected) assert(registry.entries.some(p=>p.productKey===k && p.sha256===h && p.sourceManifest==='v112-owner-approved-reconstructions.json'), 'Missing authorized V112 asset');
for (const [k,h] of v127Expected) assert(registry.entries.some(p=>p.productKey===k && p.sha256===h && p.sourceManifest==='v127-owner-approved-reconstructions.json'), 'Missing authorized V127 asset');
for (const [k,h] of v128Expected) assert(registry.entries.some(p=>p.productKey===k && p.sha256===h && p.sourceManifest==='v128-owner-approved-reconstructions.json'), 'Missing authorized V128 asset');
assert(registry.entries.some(p => p.productKey === 'family:aptakid-pronutra-3plus-400' && p.sha256 === '248947797300713fcc2113bde3d2d6e28ced4820a0502d5da3de23642fa045d6' && p.sourceManifest === 'v130-owner-approved-package-reference.json'), 'Missing authorized V130 asset');
for (const [k,h] of ownerThreeExpected) assert(registry.entries.some(p => p.productKey === k && p.sha256 === h && p.sourceManifest === '20261215-owner-approved-three-reconstructions.json'), 'Missing authorized owner-three asset');
assert(!registry.entries.some(p => p.productKey === 'base:vitabiotics-osteocare'), 'Unresolved Osteocare identity must remain held');
assert(registry.entries.some(p => p.productKey === nutriEntry.productKey && p.sha256 === nutriEntry.sha256 && p.sourceManifest === '20261215-owner-approved-nutribiscuit-reconstruction.json'), 'Missing authorized NutriBiscuit asset');
assert(registry.entries.some(p => p.productKey === 'base:biomil-2' && p.sha256 === '38062eeff1e5d595904feea3c8976fec9e3f23956e3ba1459acec3ce4b58957c' && p.sourceManifest === 'owner-approved-biomil-2-20261215.json'), 'Missing approved Biomil 2 image');
assert(registry.entries.some(p => p.productKey === irofixEntry.productKey && p.sha256 === irofixEntry.sha256 && p.sourceManifest === '20261215-owner-approved-irofix-reconstruction.json'), 'Missing authorized regular Irofix asset');
for (const [k,h] of [["base:aptamil-pepti-1","f31c9de0d066c24e357521987f362f6545a7129b34fc7d559bf16722dbad6a91"],["family:pre-nan-400","74307eded6edff2459c1dfae0af56be3bae037b31d8e076ef2484f5031e72b36"]]) assert(registry.entries.some(p=>p.productKey===k && p.sha256===h && p.sourceManifest==='20261215-owner-approved-pepti-prenan-reconstructions.json'), 'Missing approved recognition visual');
for (const [k,h] of [["base:bebelac-ar","a98642bbf82fb582aedc2761b3238cbfd44e0a5b094f4006ac906d9fc3563407"],["family:cerelac-wheat-fruit-milk","771155bd269a96ea44469e02105c378c249327df626ddc7fc54208de932c2383"]]) assert(registry.entries.some(p=>p.productKey===k && p.sha256===h && p.sourceManifest==='20261215-owner-approved-bebelac-cerelac-reconstructions.json'), 'Missing approved Bebelac/Cerelac recognition visual');
assert(registry.entries.some(p => p.productKey === 'base:irox-sweet-sleep-shampoo' && p.sha256 === '472c0103bd03ce1e72160ffc2eac6938d232e4bd3731fcdc4ed22ed8e6275d69' && p.sourceManifest === '20261215-owner-approved-irox-original.json'), 'Missing owner-authorized Irox original');
for (const [k,h] of marketReferencePins) assert(registry.entries.some(p=>p.productKey===k && p.sha256===h && p.sourceManifest==='20261215-owner-approved-two-market-reference-photos.json'), 'Missing authorized market reference');
for (const k of ["base:eurhovital-ferrokids","base:eurhovital-kinder-multivitamin","base:intrapharm-fefol-kids","base:sanostol-plus-iron"]) assert(!registry.entries.some(p=>p.productKey===k), 'Unresolved variant must stay held');
assert(registry.entries.some(p=>p.productKey==='family:salbutamol-jaber-mdi-200' && p.sha256==='e04ef904a17a461b2e036979fde28005f22688ba17027e27f2cb448cdb9702d4' && p.sourceManifest==='20261215-owner-approved-salbutrex-reference.json'), 'Missing authorized Salbutrex visual');
for(const [k,h] of Object.entries({"family:sinatears-sina-10":"2486e14743afafb419e64fc020ef1ceab9ffe79eac06f9dfd1050bf531e2c93e","family:ciprosonate-sina-otic":"2b22f5d05d26661e41a65ac30624497c893c6feeb01f43fe4b6885607547e9a5","base:bebelac-comfort":"2e6f23eae482f5c25f8bfd773565a68bf79ed06273f4ead5ca0c6f66f3c0c764","family:tylofen-exir":"d4c4edc65e8757ca5c78d1b1fd6d8cc436f5e213b3680d42cedb09a9b3b95ffd","family:faramox-bd-200":"4a464c61453db34c1131a6cd1b8b31a546d348ae26013b6962c3e8947f5d77d9"})) assert(registry.entries.some(p=>p.productKey===k&&p.sha256===h&&p.sourceManifest==='20261215-owner-nine-original-references.json'),'Missing owner-supplied visual');
for (const [k,h] of Object.entries({"family:plamid-gut-kharazmi-15":"a4d726da2492e8a0d63b055b9b0ed7a548c54157dfb533075399b0af22345efa","family:bromhexine-kharazmi-60":"071f4cea575c20114f65f5124326b5bce7044a84264b0384a87ce70873fcc3a8","family:ketoftalmic-sina-5":"7ffdf88ff1542c0abfda60f493449a3a40b24edb964bcb5e65163a910b2bc1ac","family:guaiaphax-kharazmi-60":"171d6cf8e025afcd7fdd904b56fd5477d872847518edbba3223f26e27869479a","family:stadin-g-raha-200":"3913b859a995a5fabb0d8028d5b0598fd77fadee8729b96b657f2e3d116a40cd"})) assert(registry.entries.some(p=>p.productKey===k && p.sha256===h && p.sourceManifest==='20261215-owner-cetadin-eight-references.json'), 'Missing owner-approved source visual');
for (const [key,[hash]] of Object.entries(daanaPins)) assert(registry.entries.some(p => p.productKey === key && p.sha256 === hash && p.sourceManifest === daanaManifest), 'Missing authorized Daana photo: ' + key);
assert(registry.entries.some(p => p.productKey === 'family:dex-debet-alhavi-120' && p.sourceManifest === dexManifest), 'Missing exact Dex DiBet 120 mL visual');
assert(registry.entries.some(p => p.productKey === 'family:salbutamol-emad-120' && p.sourceManifest === emadManifest && p.visualKind === 'manufacturer_visual'), 'Missing manufacturer image for the Emad package');
// Only independently sourced, checksum-bound correction images may be listed here.
const corrections = read('src/data/catalog-review/20261222-image-corrections.json');
assert.equal(corrections.scope, 'corrected_package_visual_only');
assert.deepEqual(corrections.entries.map(p=>p.productKey).sort(), ['base:alhavi-vitokid','family:nystatin-emad','pack:picodrop-nona-30','pack:velotyl-kharazmi-15']);
for (const p of corrections.entries) {
  assert.equal(p.clinicalApprovalGranted, false);
  assert.equal(p.labelTextVerified, false);
  assert.equal(p.visualReviewed, true);
  assert.equal(new URL(p.sourcePage).protocol, 'https:');
  assert.equal(new URL(p.sourceImageUrl).protocol, 'https:');
  assert.equal(createHash('sha256').update(readFileSync(resolve(root, p.originalPath))).digest('hex'), p.originalSha256);
  if (p.productKey === 'pack:picodrop-nona-30') {
    assert.equal(p.sha256, '923c698df48ea8eab8f9fed73e46ef02923ce920e37393abe818567fd95b2804');
    assert.equal(p.path, '/assets/images/family-representatives/' + p.sha256 + '.webp');
  } else assert.equal(p.path, '/assets/images/published-products/' + p.sha256 + '.webp');
  const bytes = readFileSync(resolve(root, 'public' + p.path));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), p.sha256);
  assert.equal(bytes.toString('ascii', 12, 16), 'VP8L');
  const dimensions = bytes.readUInt32LE(21);
  assert.deepEqual([1 + (dimensions & 0x3fff), 1 + ((dimensions >>> 14) & 0x3fff)], [1600,1600]);
}
const sourceReview698 = read('src/data/catalog-review/20261226-issue-698-source-review.json');
const reviewedPaths698 = [];
for (const e of sourceReview698.records) {
  const path = '/assets/images/published-products/' + e.sourceSha256 + '.' + e.extension;
  assert.equal(createHash('sha256').update(readFileSync(resolve(root, 'public' + path))).digest('hex'), e.sourceSha256);
  reviewedPaths698.push(path);
  if (e.previousPublishedPath) {
    assert.equal(createHash('sha256').update(readFileSync(resolve(root, 'public' + e.previousPublishedPath))).digest('hex'), e.previousSourceSha256);
    reviewedPaths698.push(e.previousPublishedPath);
  }
}
const publishedPaths = new Set([...registry.entries.map(p => p.path), ...corrections.entries.map(p => p.path), ...reviewedPaths698]);
for (const name of readdirSync(resolve(root, 'public/assets/images/published-products'))) {
  assert(publishedPaths.has('/assets/images/published-products/' + name), 'Unlisted public image');
}
console.log(`Verified ${keys.size} published product photos and unchanged clinical scope.`);


// Family representatives are a separate gallery-only publication relation, never
// a substitute for exact-product lookup or clinical validation.
const familyVisuals = read('src/data/catalog-review/family-representative-visuals.json');
const residualReplacement=read('docs/review/packshots/20261220-owner-authorized-residual-photos/manifest.json');
assert.equal(residualReplacement.entries.length,3);
const replacementPins=new Map([["family:alltone-folimax-30","afb399c407735b6bc5016305953691a0276c7dc4d93bdaacb39c67ef702748fc"],["family:vitabiotics-feroglobin-plus-liquid-200","51cfc87aa08415b74c6c82e6faef035b7d75f9ae07e4b8c0cd54ea8c975ea8ba"],["family:triamcinolone-irandarou-oint-15","007ca249f76315547d4d3e9e3a51e73928106838bbcb7b1dea0861ee40948f86"]]);
for(const e of residualReplacement.entries){
  assert.equal(replacementPins.get(e.productKey),e.sha256);
  assert.equal(e.ownerReuseAttested,true); assert.equal(e.aiVisualReviewed,true);
  for(const key of ['ownerVisualApproved','clinicalApproved','labelVerified','exactPhotoApproved','photoApproved','runtimeImported','recognitionGroundTruth']) assert.equal(e[key],false);
  assert.equal(e.origin,'real_photograph_mechanically_normalized');
  assert.equal(createHash('sha256').update(readFileSync(resolve(root,'docs/review/packshots/20261220-owner-authorized-residual-photos/'+e.originalFile))).digest('hex'),e.originalSha256);
  const image=readFileSync(resolve(root,'docs/review/packshots/20261220-owner-authorized-residual-photos/'+e.file));
  assert.equal(createHash('sha256').update(image).digest('hex'),e.sha256);
  assert.equal(createHash('sha256').update(readFileSync(resolve(root,'public'+e.displayPath))).digest('hex'),e.sha256);
  const derivativePins=new Map([["family:alltone-folimax-30","4f12b8ffb679320bfa2a129c59a9375d0ea988df4e57b3511bb6d6fd3a989133"],["family:vitabiotics-feroglobin-plus-liquid-200","821bb6b59d8df6bf503412b68e48c22b24cc0b4323cb7b449a872481a36aab60"],["family:triamcinolone-irandarou-oint-15","007ca249f76315547d4d3e9e3a51e73928106838bbcb7b1dea0861ee40948f86"]]);
  assert.equal(e.normalizedDisplaySha256,derivativePins.get(e.productKey));
  assert.equal(e.normalizedDisplayPath,'/assets/images/normalized-display/'+e.sha256+'.webp');
  assert.equal(createHash('sha256').update(readFileSync(resolve(root,'public'+e.normalizedDisplayPath))).digest('hex'),e.normalizedDisplaySha256);
  assert(displayRegistry.entries.some(d=>d.sourcePath===e.displayPath&&d.sourceSha256===e.sha256&&d.displayPath===e.normalizedDisplayPath&&d.displaySha256===e.normalizedDisplaySha256));
  assert.equal(image.toString('ascii',12,16),'VP8L'); assert.equal(image[20],0x2f);
  const bits=image.readUInt32LE(21); assert.equal(1+(bits&0x3fff),1600); assert.equal(1+((bits>>>14)&0x3fff),1600);
  assert(!registry.entries.some(p => p.sha256 === e.sha256), 'Scoped visual must not become exact registry photo');
  if (e.productKey === triamKey) {
    const direct = registry.entries.find(p => p.productKey === triamKey);
    assert.equal(direct?.sha256, triamDisplayHash);
    assert.equal(direct?.path, triamDisplayPath);
    assert.notEqual(direct.sha256, e.sha256);
  } else {
    assert(!registry.entries.some(p => p.productKey === e.productKey), 'Scoped product must not have an exact registry photo');
  }
}

assert.equal(residualReplacement.retiredPublicAssets.length,4);
for(const r of residualReplacement.retiredPublicAssets){
  for(const [path,digest] of [[r.archiveSource,r.sourceSha256],[r.archiveDisplay,r.displaySha256]]) assert.equal(createHash('sha256').update(readFileSync(resolve(root,path))).digest('hex'),digest);
  assert(!existsSync(resolve(root,'public'+r.sourcePath)) && !existsSync(resolve(root,'public'+r.displayPath)),'Retired photos must be outside public');
  assert(!displayRegistry.entries.some(e=>e.sourcePath===r.sourcePath));
}

const familyExpected = new Map([["family:similac-neosure-400","family:similac-neosure-400","94a5f76a3a5eeba79e8fe61b65d3b0ad607273aff00763ed81b287ff201b19d1"],["family:similac-total-comfort-1-400","family:similac-total-comfort-1-400","88803e9448d9546723602731f3a6a3d5162da915d155e1fadc1508d6c47d81a7"],["family:similac-total-comfort-2-400","family:similac-total-comfort-2-400","44f7e23e6023c846044863a8d5f8fe70f557c81edc57663fee054d39fdd2286e"],["family:mahbaflu-30","family:mahbaflu-75","3623ccea679b2ee2a2eb52773ff19d1d6dae46c325c3b231d459a8fd06365f93"],["family:bromhexine-kharazmi-120","family:bromhexine-kharazmi-60","071f4cea575c20114f65f5124326b5bce7044a84264b0384a87ce70873fcc3a8"],["family:dayonix-irofix-forte-drops-30","family:dayonix-irofix-forte-drops-30","ad97b6076eb822bf1801c0b18d002220c440049dd723695f2e2ee695672b31ac"],["family:peliom-plus-behshad-120","family:peliom-plus-behshad-120","0b6282cc5cf767ca625bdc3dedf8bc90fcf4e230abb79fc760412a4e7a8b3ad4"],["family:pediabest-iron","family:pediabest-iron","7618a40751c8bb7c173ccf6865363a7337bab6ffc60e1bc75fec3cd7d0c974a4"],["base:eurhovital-ferrokids","base:eurhovital-ferrokids","bbd56b9a7713b91c84c5e21390b133a5a40b3f2af32387a88b8a703daac6f920"],["base:eurhovital-kinder-multivitamin","base:eurhovital-kinder-multivitamin","4b96aaa1f00d15dab22e86d49aa9cbe2421a820be040128e291fcee832dd886e"],["base:intrapharm-fefol-kids","base:intrapharm-fefol-kids","006ecce719f83a84b5678409d0c12dd031e1ee9ffab2bef4f18742ffde759bf4"],["base:sanostol-plus-iron","base:sanostol-plus-iron","a54fcb8616a3b3268541b5d02d72b23eb749f63e8c203b59f376fdbe9dcea748"],["base:vitabiotics-osteocare","base:vitabiotics-osteocare","461fcca9e51ce1ce3fa1d3544dedf86708664f558629f29db62c57f753c2dfcc"],["family:fefol-kids-immunity-120","variant:var_multi_fefol_kids_immunity","a6b41bdb9f5e2c53913c4c670573616ab617e114ddc30bb929f738c016f8218c"],["family:flutizox-jaber-mdi-50","unassigned:flutizox-250","77814c3e976ae8a8b5c754f8b660fde6c4a9ece65bd2775ce1d5690da75518af"],["family:bsk-kid3-fort-15","family:bsk-kid3-fort-15","b69e44266227da0dbc6971494ae8b74b8f867c094c458375ee91d5bf99453d6d"],["family:thymex-irandarouk","family:thymex-irandarouk","7adb895772969b8c7143136f83f90fcc7dfd63c06cd3c7d306c83018e0d63b5c"],["family:alltone-folimax-30","family:alltone-folimax-30","afb399c407735b6bc5016305953691a0276c7dc4d93bdaacb39c67ef702748fc"],["family:vitabiotics-feroglobin-plus-liquid-200","family:vitabiotics-feroglobin-plus-liquid-200","51cfc87aa08415b74c6c82e6faef035b7d75f9ae07e4b8c0cd54ea8c975ea8ba"],["family:loratadine-tehranchemie-60","unassigned:loratadine-daroupakhsh-60","056de1536c659270e7d69962a204d8aadec4d2a73915f21d04e49f6c26f1e3a8"],["family:salbutamol-daroupakhsh-120","unassigned:salbutamol-alborz-120","3611c30b2183cf39e454d70c0d9dca6dfce5908bc19a406d20d1e0b7c492f5f8"],["family:carbomer-sina-gel-10","unassigned:liposic-gel","dddaa7ac9ff3570a1edfaa5ba46d0132ec51fecf382f58a59fd617d17f8cf628"],["family:picolaxin-behsa-15","unassigned:picovi-alhavi","45d11edc3e0fc01f0014e81e427e3ef822c01738250a957a7835db22f24c2acc"],["family:arta-baby-synbiotic-30","family:arta-baby-synbiotic-30","07332d4fef84baf468aef3ecf57c3f02a98bb5ec12272e27ba11ea248afe24a4"],["family:thymex-plus-irandarouk-140","family:thymex-plus-irandarouk-140","902a18e46c22e76ab75469521040eec03280f20ffa46eac3f8fcc4267c9cc310"],["family:dextromethorphan-exir-60","unassigned:dextromethorphan-120","4968e33511e4d30b4814066e252f1cbb3dfa5f6d45c368d59061e3b1ca761ec3"],["family:minophen-minoo","family:tylofen-exir","d4c4edc65e8757ca5c78d1b1fd6d8cc436f5e213b3680d42cedb09a9b3b95ffd"],["family:fluticomax-nasal-200","family:fluticomax-nasal-200","0c769e0744ee62fee1ddaa9c34701fef17591220a1c186218406c3bc7a31a8c3"],["family:clobiotic-sina-10","family:clobiotic-sina-10","c40370bf7c5f736cb5d5773e96f0111b94ed054ebd9339cf9fd8e4b2b4a76b2f"],["family:stadin-d-raha-200","family:stadin-d-raha-200","0e1adb64fa1bba858b46ef3ef6922921d709233ecf5e24551ad03cbb981ca988"],["family:pulmicort-cobel-neb-05","family:pulmicort-cobel-neb-05","12bc9b336b117f96ed403def21c2ea8727cf856ababa7863cc0e9430689b2e31"],["family:ondansetron-exir","family:ondansetron-exir","a3250b9f01af20e6d80bd7ccd90297e6e93d2189ee929373dd0aed83b9096967"],["family:exidel-aburaihan-cream-30","family:exidel-aburaihan-cream-30","105435b82b1527ac663765316249884bad693e12edbac92d467ce5060ac44573"],["family:catosin-plus-sina-mdi-25-125","family:catosin-plus-sina-mdi-25-125","c3a888f48865ee03fb985bba245d991265d8cbe7bf2286327fd18ebc9cb8b0c5"],["family:zimexir-exir","family:zimexir-exir","54af25092f445e0fed14dcb70807a94cfe2139d4db5dcb920a03a75d8a126211"],["family:acetagrophen-drops-100","family:acetagrophen-drops-100","6594ea042f7c69c9b034a884587d03d572e2254fecf581c7914e4d87fcf5dc9c"],["family:zoviramin-amin-120","family:zoviramin-amin-120","a5f86c1a599ea514644d89ee3172f9aea0a9f1237394fe28a5aeb7952674fc9a"],["family:domperidone-sinapishgam-120","family:domperidone-sinapishgam-120","877c54462e3645122ca62736067bc922c8efa19a158be5fd510f71a6618d0328"],["family:cefixime-tehranchemie","family:cefixime-tehranchemie","59a234c91a21bdcb16537d9098c05c5fa6a4156ab34e68aabe9c6f5bff8c47dc"],["family:mebendazole-nikan-100","family:mebendazole-nikan-100","8c8e51af79d6e84df59b987bb85779f2bd5be69e2edc8f44a9e7fdeff28a4506"],["family:salbutamol-ghazi-neb-2p5","family:salbutamol-ghazi-neb-2p5","c881c67632101bb03ae592fdaa7e06827479d2c90e80cfd5304538911e484660"],["family:betamethasone-aburaihan-cream-15","family:betamethasone-aburaihan-cream-15","35a1b6adc974ca3e9113f0fde5b447caaff66935deef8cdc4edaa9f95bc24cfd"],["family:clotrimazole-betamethasone-caspian-15","family:clotrimazole-betamethasone-caspian-15","ccbbe245f75b62627998478015213029ed9734562571a504bd47c7c11954aceb"],["family:clotrimazole-pakdaru-sol-20","family:clotrimazole-pakdaru-sol-20","ac6630cac75ba6fe470df10c173220b0f0a904a531e215c7cbfb9f661778f6b3"],["family:cephalexin-dana-125","family:cephalexin-dana-125","ec65c1320d3a88bc20e880275e00fa212a29008ee733400b3f4edff05680d011"],["family:acetaminophen-pharmachemi-rectal-125","family:acetaminophen-pharmachemi-rectal-125","e444bfc17f6c6ec5f87aedf12f79bed62ddb07fa7360ec97e7485fd44b7b6ae2"],["family:simethicone-amin","family:simethicone-amin","aa8eefba375113ebc19e1ab3b1ee349b20c8f148aa2f94f1b932817722737812"],["family:bebelac-ha-400","family:bebelac-ha-400","302baa26ac7cbdd26ca650b0d2c6f05afe324336d60fc4ed9d1a498e9e1cd4bb"],["family:truvital-ar","family:truvital-ar","613b3a2c61313a77c0beef88a9a517f700d3087e733e52c5458f3e0d043941e4"],["family:aptamil-fms","family:aptamil-fms","9b3939d64abb174616f5c07901f6d4cede18f3a59a1cc14a69f61f5072a7d7f6"],["family:mometasone-irandarou-cream-15","family:mometasone-irandarou-cream-15","16e7a5a0984bd43a23cdb2bbfe5a9394ac9e245c6318d66ff55e962109c91a55"],["family:phenolglycerin-hannan-10","family:phenolglycerin-hannan-10","c65950b7b5ce4ca3ba1e71255f51deef1477e5905d801170c5495c4b25ba728b"],["family:bb-cold-goldaru","family:bb-cold-goldaru","ae6fc68a7cc0fc0b6a2351dea99408f63ca16ce2fa1ff3604c595462dc227826"],["family:clotrimazole-hydrocortisone-tolid-15","family:clotrimazole-hydrocortisone-tolid-15","77f2469a211009d4967d05ca9d93263d5a3813ec96ec654f5c5594d491d326ef"],["family:clotrimazole-tehranchemie-cream-15","family:clotrimazole-tehranchemie-cream-15","bbc17d5e36e274ee829e5fea6ec7f5c852b6c8c753ebf368708803b36e6694d8"],["family:hydrocortisone-irandarou-cream-15","family:hydrocortisone-irandarou-cream-15","fe090b3a0a1d164b337c0c788238c1e972e9cd4d317d49ad49ba1b6189c206e6"],["family:betazone-caspian-oint-15","family:betazone-caspian-oint-15","ef0794e0bcd73299d08545cd88b1b6daa467dfb15d1b8be286e9eed6e4ec6a6f"],["family:alenda-sina-400","family:alenda-sina-400","44a19be678271af849b1695e13d351cfa652f16cc04fdf0d01ce1cf0bf6a7035"],["family:combiprasal-pars-neb-2p5","family:combiprasal-pars-neb-2p5","2419e840ef617161999541343d3bbc6d658bd21680dccfdbcbbf4451d882fd4c"],["family:ketoconazole-daroupakhsh-lotion-20","family:ketoconazole-daroupakhsh-lotion-20","e8149833cabdbc52a35e82aa0fd1a902d6bbe54cfb7ec04debe5b4f47a49a672"]].map(([target,source,hash])=>[target,{source,hash}]));
const familyBrandAliasPins = new Map([["family:loratadine-tehranchemie-60",["family:loratadine-nixada-60"]],["family:salbutamol-daroupakhsh-120",["family:salbutamol-kharazmi-120"]],["family:pulmicort-cobel-neb-05",["family:pulmicort-cobel-neb-025"]],["family:ondansetron-exir",["family:ondansetron-asa","family:ondansetron-daroupakhsh"]],["family:catosin-plus-sina-mdi-25-125",["family:seroflo-koushan-mdi-25-125"]],["family:zimexir-exir",["family:azithromycin-toliddaru","family:azithromycin-farabi"]],["family:domperidone-sinapishgam-120",["family:domperidone-nona-100","family:domperidone-ofogh-200"]],["family:mebendazole-nikan-100",["family:mebendazole-mehr-100","family:mebendazole-rouz-100","family:mebendazole-modava-100"]],["family:cephalexin-dana-125",["family:cephalexin-jaber-125","family:cephalexin-loghman-125","family:cephalexin-kowsar-125"]],["family:acetaminophen-pharmachemi-rectal-125",["family:acetaminophen-daroupakhsh-rectal-325"]],["family:simethicone-amin",["family:dimetin-toliddaru","family:dimetimax-shahrdaru","family:dicolic-kharazmi","family:dicolic-gut-kharazmi","family:salinal-sehat"]],["family:phenolglycerin-hannan-10",["family:phenolglycerin-kimiagar-10"]],["family:clotrimazole-tehranchemie-cream-15",["family:clotrimazole-parsdaru-cream-15"]],["family:hydrocortisone-irandarou-cream-15",["family:hydrocortisone-toliddaru-cream-15","family:dermid-pouber-cream-15"]],["family:betazone-caspian-oint-15",["family:betamethasone-behsa-oint-15"]],["family:alenda-sina-400",["family:albendazole-cipla-400","family:kingazole-rayan-400"]]]);
assert.equal(familyVisuals.schemaVersion,1);
assert.equal(familyVisuals.scope,'standalone_gallery_only');
assert.equal(familyVisuals.clinicalApprovalGranted,false);
assert(!familyVisuals.entries.some(e => e.productKey === 'family:asmavit-vitabiotics'));
assert(!registry.entries.some(e => e.productKey === 'family:asmavit-vitabiotics'));
assert(!read('src/data/catalog-review/normalized-display-photos.json').entries.some(e => e.productKeys.includes('family:asmavit-vitabiotics')));
for (const quarantinedPath of ["public/assets/images/normalized-display/c6b8fdf30839b270cda6f83dec39f3a1506e6e176cef04feb84c942710ae84c4.webp","public/assets/images/published-products/c6b8fdf30839b270cda6f83dec39f3a1506e6e176cef04feb84c942710ae84c4.jpg"]) assert(!existsSync(resolve(root, quarantinedPath)), 'Keep conflicted Asmavit image outside public assets');
assert.equal(familyVisuals.entries.length,familyExpected.size);
const asmavitPackage = catalog.items.find(x => x.key === 'family:asmavit-vitabiotics');
const asmavitVisual = familyVisuals.entries.find(x => x.productKey === 'family:asmavit-vitabiotics');
assert.equal(asmavitPackage.company, 'دکتر مایر');
assert.equal(asmavitPackage.reportedIdentity.manufacturer, 'داروسازی بهامین فرابر پارس');
assert.equal(asmavitPackage.reportedIdentity.authorizationHolder, 'ویتا آریا');
assert.equal(asmavitPackage.clinicalApproved, false);
assert.equal(asmavitVisual.name, asmavitPackage.name);
assert.equal(asmavitVisual.sha256, 'c6b8fdf30839b270cda6f83dec39f3a1506e6e176cef04feb84c942710ae84c4');
assert.equal(asmavitVisual.clinicalApprovalGranted, false);
assert.equal(new Set(familyVisuals.entries.map(e=>e.productKey)).size,familyExpected.size);
for(const v of familyVisuals.entries){
  const pin=familyExpected.get(v.productKey);
  assert(pin && pin.source===v.sourceProductKey && pin.hash===v.sha256);
  const expectedBrandAliases=familyBrandAliasPins.get(v.productKey);
  assert.deepEqual(v.representedProductKeys,expectedBrandAliases);
  if(expectedBrandAliases){
    assert(Array.isArray(v.otherBrandNames) && v.otherBrandNames.length);
    for(const target of expectedBrandAliases){
      const original=catalog.items.find(x=>x.key===v.productKey);
      const named=catalog.items.find(x=>x.key===target);
      assert(original && named && original.group==='medicine' && named.group==='medicine');
      assert(original.reportedIdentity?.active===named.reportedIdentity?.active);
      assert(original.reportedIdentity?.form===named.reportedIdentity?.form);
      assert(!registry.entries.some(e=>e.productKey===target));
      assert(!familyVisuals.entries.some(e=>e.productKey===target));
      assert(v.clinicalApprovalGranted===false && v.labelTextVerified===false);
    }
  }

  assert.equal(v.visualKind,'family_representative');
  assert.equal(v.clinicalApprovalGranted,false);
  assert.equal(v.labelTextVerified,false);
  const reviewedAlternate = v.productKey==='family:thymex-irandarouk' && v.sha256==='be70447454a1416c8740ab768af1857d504974ff0adfa987e9d43994a7a73e65' && v.visualApprovalBasis==='owner_matrix_reviewed_alternate' && v.ownerVisualApproved===false;
  const generalKeys = new Set(['family:alltone-folimax-30','family:vitabiotics-feroglobin-plus-liquid-200']);
  const generalOnly=generalKeys.has(v.productKey);
  assert.equal(v.displayScope==='general_reference',generalOnly);
  if(generalOnly) assert.equal(v.ownerGeneralGalleryAuthorized,true);
  const generalReviewed = generalOnly && v.productKey==='family:vitabiotics-feroglobin-plus-liquid-200' && v.sha256==='e2ac7bf0f2bbe3117240163c6c7dc1c01255a5849fa372b05091efb04d7a0c8f' && v.visualApprovalBasis==='owner_general_gallery_reviewed_reference' && v.ownerVisualApproved===false;
  const recoveredPins=new Map([["family:arta-baby-synbiotic-30","07332d4fef84baf468aef3ecf57c3f02a98bb5ec12272e27ba11ea248afe24a4"],["family:asmavit-vitabiotics","c6b8fdf30839b270cda6f83dec39f3a1506e6e176cef04feb84c942710ae84c4"],["family:thymex-plus-irandarouk-140","902a18e46c22e76ab75469521040eec03280f20ffa46eac3f8fcc4267c9cc310"],["family:fluticomax-nasal-200","0c769e0744ee62fee1ddaa9c34701fef17591220a1c186218406c3bc7a31a8c3"],["family:clobiotic-sina-10","c40370bf7c5f736cb5d5773e96f0111b94ed054ebd9339cf9fd8e4b2b4a76b2f"],["family:stadin-d-raha-200","0e1adb64fa1bba858b46ef3ef6922921d709233ecf5e24551ad03cbb981ca988"],["family:pulmicort-cobel-neb-05","12bc9b336b117f96ed403def21c2ea8727cf856ababa7863cc0e9430689b2e31"],["family:mometasone-irandarou-cream-15","16e7a5a0984bd43a23cdb2bbfe5a9394ac9e245c6318d66ff55e962109c91a55"],["family:phenolglycerin-hannan-10","c65950b7b5ce4ca3ba1e71255f51deef1477e5905d801170c5495c4b25ba728b"],["family:bb-cold-goldaru","ae6fc68a7cc0fc0b6a2351dea99408f63ca16ce2fa1ff3604c595462dc227826"],["family:clotrimazole-hydrocortisone-tolid-15","77f2469a211009d4967d05ca9d93263d5a3813ec96ec654f5c5594d491d326ef"]]);
  const recoveredReviewed=recoveredPins.get(v.productKey)===v.sha256 && v.visualApprovalBasis==='owner_matrix_recovered_reference' && v.ownerVisualApproved===false;
  const sourceReplacement=generalOnly && replacementPins.get(v.productKey)===v.sha256 && v.visualApprovalBasis==='owner_reuse_attested_ai_visual_review' && v.ownerVisualApproved===false && residualReplacement.entries.some(e=>e.productKey===v.productKey&&e.ownerReuseAttested&&e.scope==='general_reference');
  const ownerAttestedGeneral=generalOnly && replacementPins.get(v.productKey)===v.sha256 &&
    v.visualApprovalBasis==='owner_visual_attestation_2026-12-22' && v.ownerVisualApproved===true &&
    residualReplacement.entries.some(e=>e.productKey===v.productKey && e.ownerReuseAttested===true && e.scope==='general_reference');
  const sourcedRecord698=read('src/data/catalog-review/20261226-issue-698-source-review.json').records.find(e=>e.key===v.productKey);
  const sourced698=!!sourcedRecord698 && sourcedRecord698.sourceSha256===v.sha256 && sourcedRecord698.clinicalApprovalGranted===false && v.visualApprovalBasis==='source_review' && v.ownerVisualApproved===false;
  assert(v.ownerVisualApproved===true || reviewedAlternate || generalReviewed || recoveredReviewed || sourceReplacement || sourced698);
  assert(v.limitation && v.sourceName && v.name);
  assert(!registry.entries.some(e=>e.productKey===v.productKey),'Family representative cannot replace exact publication');
  assert.equal(createHash('sha256').update(readFileSync(resolve(root,'public'+v.path))).digest('hex'),v.sha256);
  if(sourced698){
    assert.equal(v.sourceArchive,'public'+v.path);
    assert.equal(v.path,'/assets/images/published-products/'+sourcedRecord698.sourceSha256+'.'+sourcedRecord698.extension);
    assert.equal(createHash('sha256').update(readFileSync(resolve(root,v.sourceArchive))).digest('hex'),v.sha256);
  } else if(v.sourceArchive){
    const allowedArchives = new Map([["family:similac-neosure-400","docs/review/packshots/20261215-owner-selected-ten/35-similac-neosure-400.png"],["family:similac-total-comfort-1-400","docs/review/packshots/20261215-owner-selected-ten/36-similac-total-comfort-1-400.png"],["family:similac-total-comfort-2-400","docs/review/packshots/20261215-owner-selected-ten/37-similac-total-comfort-2-400.png"],["family:dayonix-irofix-forte-drops-30","docs/review/packshots/20261215-owner-selected-ten/02-dayonix-irofix-forte-drops-30.webp"],["family:peliom-plus-behshad-120","docs/review/packshots/20261215-owner-selected-ten/04-peliom-plus-behshad-120.jpg"],["family:pediabest-iron","docs/review/packshots/20261215-owner-selected-ten/33-pediabest-iron.webp"],["base:eurhovital-ferrokids","docs/review/packshots/20261215-v133-five-owner-approved-originals/eurhovital-ferrokids.webp"],["base:eurhovital-kinder-multivitamin","docs/review/packshots/20261215-v133-five-owner-approved-originals/eurhovital-kinder-multivitamin.jpg"],["base:intrapharm-fefol-kids","docs/review/packshots/20261215-v133-five-owner-approved-originals/intrapharm-fefol-kids.webp"],["base:sanostol-plus-iron","docs/review/packshots/20261215-v133-five-owner-approved-originals/sanostol-plus-iron.jpg"],["base:vitabiotics-osteocare","docs/review/packshots/20261215-owner-approved-recovered/osteocare-liquid.png"],["family:flutizox-jaber-mdi-50","docs/review/packshots/20261215-owner-nine-originals/flutizox-250.webp"],["family:bsk-kid3-fort-15","docs/review/packshots/20261215-owner-selected-ten/38-bsk-kid3-fort-15.webp"],["family:thymex-irandarouk","docs/review/packshots/20261215-owner-thymex-enhanced/thymex-140.webp"],["family:alltone-folimax-30","docs/review/packshots/20261220-owner-authorized-residual-photos/folimax-30.webp"],["family:vitabiotics-feroglobin-plus-liquid-200","docs/review/packshots/20261220-owner-authorized-residual-photos/feroglobin-plus-200.webp"],["family:loratadine-tehranchemie-60","docs/review/packshots/20261215-owner-cetadin-eight-originals/loratadine-daroupakhsh-60.webp"],["family:salbutamol-daroupakhsh-120","docs/review/packshots/20261215-owner-cetadin-eight-originals/salbutamol-alborz-120.webp"],["family:carbomer-sina-gel-10","docs/review/packshots/20261215-owner-cetadin-eight-originals/liposic-gel.webp"],["family:picolaxin-behsa-15","docs/review/packshots/20261215-owner-nine-originals/picovi-alhavi.webp"],["family:arta-baby-synbiotic-30","docs/review/packshots/20261215-recovered-three-matrix-reviewed/family-arta-baby-synbiotic-30.webp"],["family:asmavit-vitabiotics","docs/review/packshots/20261215-recovered-three-matrix-reviewed/family-asmavit-vitabiotics.jpg"],["family:thymex-plus-irandarouk-140","docs/review/packshots/20261215-recovered-three-matrix-reviewed/family-thymex-plus-irandarouk-140.jpg"],["family:dextromethorphan-exir-60","docs/review/packshots/20261215-owner-cetadin-eight-originals/dextromethorphan-120.webp"],["family:fluticomax-nasal-200","docs/review/packshots/20261215-fluticomax-recovered/fluticomax.jpg"],["family:clobiotic-sina-10","docs/review/packshots/20261215-direct-three-recovered/chlobiotic10.jpg"],["family:stadin-d-raha-200","docs/review/packshots/20261215-cetadin-d-recovered/cetadin-d.jpg"],["family:pulmicort-cobel-neb-05","docs/review/packshots/20261215-direct-three-recovered/pulmicort05.png"],["family:ondansetron-exir","docs/review/packshots/20261215-owner-demitron/demitron-320.webp"],["family:exidel-aburaihan-cream-30","docs/review/packshots/20261215-owner-exidel/exidel-320.webp"],["family:catosin-plus-sina-mdi-25-125","docs/review/packshots/20261215-owner-catosin-plus/catosin-plus-320.webp"],["family:zimexir-exir","docs/review/packshots/20261215-owner-six-approved/azirocin.webp"],["family:acetagrophen-drops-100","docs/review/packshots/20261215-owner-six-approved/acetagrophen.webp"],["family:zoviramin-amin-120","docs/review/packshots/20261215-owner-six-approved/zoviramin.webp"],["family:domperidone-sinapishgam-120","docs/review/packshots/20261215-owner-six-approved/domperidone.webp"],["family:cefixime-tehranchemie","docs/review/packshots/20261215-owner-six-approved/cefixime.webp"],["family:mebendazole-nikan-100","docs/review/packshots/20261215-owner-six-approved/mebendazole.webp"],["family:salbutamol-ghazi-neb-2p5","docs/review/packshots/20261215-owner-four-white-frames/salbutamol-ghazi-neb-2p5.webp"],["family:betamethasone-aburaihan-cream-15","docs/review/packshots/20261215-owner-four-white-frames/betamethasone-aburaihan-cream-15.webp"],["family:clotrimazole-betamethasone-caspian-15","docs/review/packshots/20261215-owner-four-white-frames/clotrimazole-betamethasone-caspian-15.webp"],["family:clotrimazole-pakdaru-sol-20","docs/review/packshots/20261215-owner-four-white-frames/clotrimazole-pakdaru-sol-20.webp"],["family:cephalexin-dana-125","docs/review/packshots/20261215-owner-cephalexin/cephalexin-125-340.webp"],["family:acetaminophen-pharmachemi-rectal-125","docs/review/packshots/20261215-owner-rectal-acetaminophen/acetaminophen-125-340.webp"],["family:simethicone-amin","docs/review/packshots/20261215-owner-simethicone/amin-dimethicone-300.webp"],["family:bebelac-ha-400","docs/review/packshots/20261215-owner-bebelac-ha/bebelac-ha-300.webp"],["family:truvital-ar","docs/review/packshots/20261215-owner-truvital-ar/truvital-ar-300.webp"],["family:aptamil-fms","docs/review/packshots/20261215-owner-aptamil-fms/aptamil-fms-300.webp"],["family:mometasone-irandarou-cream-15","docs/review/packshots/20261215-final-consolidation/mometasone-cream.webp"],["family:phenolglycerin-hannan-10","docs/review/packshots/20261215-final-consolidation/phenol-glycerin.webp"],["family:bb-cold-goldaru","docs/review/packshots/20261215-bb-cold-cortimould/bb-cold.webp"],["family:clotrimazole-hydrocortisone-tolid-15","docs/review/packshots/20261215-bb-cold-cortimould/cortimould.webp"],["family:clotrimazole-tehranchemie-cream-15","docs/review/packshots/20261215-owner-emad-clotrimazole/clotrimazole-emad-cream-15.webp"],["family:hydrocortisone-irandarou-cream-15","docs/review/packshots/20261215-owner-emad-tamavir/hydrocortisone-emad-cream-15.webp"],["family:betazone-caspian-oint-15","docs/review/packshots/20261215-owner-final-four/betamethasone-aburaihan-cream-ointment.webp"],["family:alenda-sina-400","docs/review/packshots/20261215-owner-final-four/alenda-400.webp"],["family:combiprasal-pars-neb-2p5","docs/review/packshots/20261215-owner-final-four/combiprasal-nebules.webp"],["family:ketoconazole-daroupakhsh-lotion-20","docs/review/packshots/20261215-owner-final-four/ketoconazole-najo-lotion-30.webp"]]);
    assert.equal(v.sourceArchive,allowedArchives.get(v.productKey));
    const folder=v.sourceArchive.slice(0,v.sourceArchive.lastIndexOf('/')+1);
    const unassignedOriginals = new Map([['family:loratadine-tehranchemie-60','loratadine-daroupakhsh-60'],['family:salbutamol-daroupakhsh-120','salbutamol-alborz-120'],['family:carbomer-sina-gel-10','liposic-gel'],['family:picolaxin-behsa-15','picovi-alhavi'],['family:dextromethorphan-exir-60','dextromethorphan-120']]);
     const archiveMatches=read(folder+'manifest.json').entries.filter(e=>folder+e.file===v.sourceArchive && e.sha256===v.sha256 && (v.sourceProductKey==='unassigned:flutizox-250' ? e.productKey===null && e.referenceName==='flutizox-250' && e.sha256==='77814c3e976ae8a8b5c754f8b660fde6c4a9ece65bd2775ce1d5690da75518af' : unassignedOriginals.has(v.productKey) ? e.productKey===null && (e.slug===unassignedOriginals.get(v.productKey) || e.referenceName===unassignedOriginals.get(v.productKey)) : e.productKey===v.productKey));
    assert.equal(archiveMatches.length,1,'Expected exactly one pinned archive entry: '+v.productKey);
    const archive=archiveMatches[0];
    assert.equal(v.path,'/assets/images/family-representatives/'+v.sha256+'.'+archive.file.split('.').pop());
    assert(archive && (archive.ownerVisualApproved===true || ((sourceReplacement || ownerAttestedGeneral) && archive.ownerReuseAttested===true && archive.aiVisualReviewed===true && archive.photoApproved===false) || (reviewedAlternate && archive.id==='thymex-standard-carton' && archive.photoApproved===false) || (generalReviewed && archive.id==='feroglobin-plus-front' && archive.photoApproved===false) || (recoveredReviewed && archive.visualApprovalBasis==='owner_matrix_recovered_reference' && archive.photoApproved===false && archive.ownerVisualApproved===false)) && archive.sha256===v.sha256 && archive.clinicalApproved===false);
    assert.equal(v.sourceArchive,folder+archive.file);
    assert.equal(createHash('sha256').update(readFileSync(resolve(root,v.sourceArchive))).digest('hex'),v.sha256);
  }else{
    const source=registry.entries.find(e=>e.productKey===v.sourceProductKey);
    assert(source && source.sha256===v.sha256 && source.path===v.path && source.clinicalApprovalGranted===false && !source.identityConflictReferenceOnly);
  }
}

// Separate recall-identification visual, never an approved product lookup or coverage entry.
const alfaminoRecallArchive=read('docs/review/packshots/20261215-alfamino-recall-identification/manifest.json');
assert.equal(alfaminoRecallArchive.mode,'recall_identification_only');
assert.equal(alfaminoRecallArchive.entries.length,1);
const alfaminoRecall=alfaminoRecallArchive.entries[0];
assert.equal(alfaminoRecall.productKey,'family:alfamino-400-recall-review');
assert.equal(alfaminoRecall.sha256,'98949203c53868c78513516335ceaef4c15f526a511d40ba7fd845f1d0cd92ae');
assert.equal(alfaminoRecall.recallHold,true);
for(const field of ['photoApproved','clinicalApproved','labelVerified','runtimeImported','productionDisplayAllowed']) assert.equal(alfaminoRecall[field],false);
assert(!registry.entries.some(e=>e.productKey===alfaminoRecall.productKey));
assert(!familyVisuals.entries.some(e=>e.productKey===alfaminoRecall.productKey));
for(const file of ['docs/review/packshots/20261215-alfamino-recall-identification/alfamino-regional-original.png','public/assets/images/recall-identification/98949203c53868c78513516335ceaef4c15f526a511d40ba7fd845f1d0cd92ae.png']) assert.equal(createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex'),alfaminoRecall.sha256);
