import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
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
const catalog = read('src/data/clinical-rules/unified-product-review.json');
const decisions = read('src/data/catalog-review/iran-visual-decisions.json');
const central = read('src/data/catalog-review/central-asset-registry.json');
const scope = read('src/data/clinical-rules/owner-catalog-scope-v71.json');
const exclusions = read('src/data/catalog-review/photo-exclusions.json');
const conflicts = read('src/data/clinical-rules/catalog-storage-brand-review.json');
assert(Array.isArray(conflicts.identityConflicts) && conflicts.identityConflicts.length);
const conflictKeys = new Set(conflicts.identityConflicts.map(c => c.key));
assert.equal(registry.schemaVersion, 1);
assert.equal(registry.publicationScope, 'package_visual_only');
const keys = new Set(), hashes = new Set();
for (const p of registry.entries) {
  assert(!keys.has(p.productKey) && !hashes.has(p.sha256), 'Duplicate published photo');
  keys.add(p.productKey); hashes.add(p.sha256);
  assert.equal(p.clinicalApprovalGranted, false);
  assert.equal(p.publicationAuthorizedOn, p.sourceManifest === '20261215-owner-approved-three-reconstructions.json' ? '2026-12-15' : ['v112-owner-approved-reconstructions.json', 'v127-owner-approved-reconstructions.json', 'v128-owner-approved-reconstructions.json', 'v130-owner-approved-package-reference.json'].includes(p.sourceManifest) ? '2026-12-14' : '2026-12-13');
  assert(!scope.excludedKeys.includes(p.productKey));
  assert(!conflictKeys.has(p.productKey), 'Unresolved identity conflict');
  assert(!exclusions.blocked.some(e => e.sha256 === p.sha256));
  assert(/^\/assets\/images\/(published-products\/[a-f0-9]{64}\.(webp|jpg|png)|products\/[a-z0-9-]+\.webp)$/.test(p.path));
  const bytes = readFileSync(resolve(root, 'public' + p.path));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), p.sha256, 'Published bytes changed');
  if (p.productKey.startsWith('variant:')) {
    const e = central.assets.find(e => 'variant:' + e.productId === p.productKey);
    assert(e?.displayAllowed && e.imageOrigin === 'original_packaging' && e.confidenceTier === 'approved_original');
    assert.equal(e.webPath, p.path); assert.equal(e.sha256, p.sha256);
    assert.equal(e.displayNameFa, p.name);
    assert.equal(p.visualKind, 'photographic_reference');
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
  } else if (p.sourceManifest === 'published-v16-source.json') {
    const e = bulk.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e && c && c.sourceStatus !== 'conflict');
    assert(['v16_selected_private_reference', 'v16_owner_approved_illustration'].includes(e.origin));
    assert(['photoApproved', 'labelVerified', 'clinicalApproved', 'runtimeImported', 'productionDisplayAllowed'].every(k => e[k] === false));
    assert.equal(p.path, '/assets/images/published-products/' + e.file);
    assert.equal(e.sha256, p.sha256);
    assert.equal(p.visualKind, e.origin === 'v16_owner_approved_illustration' ? 'reference_reconstruction' : 'package_reference');
    assert.equal(p.sourcePage, null);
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
const publishedPaths = new Set(registry.entries.map(p => p.path));
for (const name of readdirSync(resolve(root, 'public/assets/images/published-products'))) {
  assert(publishedPaths.has('/assets/images/published-products/' + name), 'Unlisted public image');
}
console.log(`Verified ${keys.size} published product photos and unchanged clinical scope.`);
