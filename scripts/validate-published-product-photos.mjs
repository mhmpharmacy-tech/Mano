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