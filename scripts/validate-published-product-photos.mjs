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
  assert.equal(p.publicationAuthorizedOn, '2026-12-13');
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
// Care cards use a narrower, exact identity list, never the review-only image library.
const care = read('src/data/catalog-review/care-card-photo-options.json');
assert.equal(care.schemaVersion,1);
assert.equal(care.scope,'pharmacist_attested_visual_reference_only');
assert.equal(new Set(care.entries.map(e=>e.key)).size,care.entries.length);
const identityEvidence=read('src/data/catalog-review/care-card-identity-evidence.json');
assert.equal(identityEvidence.scope,'reported_identity_only');
assert.equal(new Set(identityEvidence.entries.map(e=>e.key)).size,identityEvidence.entries.length);
for(const e of identityEvidence.entries){
  assert.equal(e.clinicalApprovalGranted,false);
  assert(care.entries.some(x=>x.key===e.key));
  const p=registry.entries.find(x=>x.productKey===e.key);
  const c=catalog.items.find(x=>x.key===e.key);
  assert(p&&p.visualKind==='photographic_reference');
  if(e.basis==='reported_company_and_matching_package'){
    assert(c&&c.sourceStatus!=='conflict'&&c.sources.includes(e.source));
    assert.equal(e.identity.manufacturer,c.company);
    assert.equal(c.reportedIdentity.manufacturer,null);
    for(const k of ['active','form','strength','pack'])assert.equal(e.identity[k],c.reportedIdentity[k]);
    assert(decisions.entries.some(x=>x.productKey===e.key&&x.visualMatchApproved&&x.sha256===p.sha256));
  }else{
    assert.equal(e.basis,'manufacturer_and_approved_original_variant');
    assert(e.key.startsWith('variant:')&&new URL(e.source).protocol==='https:'&&new URL(e.source).hostname==='bsk.ir');
    assert(central.assets.some(x=>'variant:'+x.productId===e.key&&x.sha256===p.sha256&&x.displayAllowed&&x.imageOrigin==='original_packaging'&&x.confidenceTier==='approved_original'&&!x.representativeMapping.isRepresentative));
  }
}

const observed=read('src/data/catalog-review/care-card-package-observations-20261213.json');
const manufacturerReports=read('src/data/catalog-review/care-identity-manufacturer-review.json');
assert.equal(observed.schemaVersion,1);
assert.equal(observed.scope,'visual_reference_not_label_or_clinical_verification');
assert.equal(new Set(observed.entries.map(e=>e.key)).size,observed.entries.length);
for(const e of observed.entries){
  const p=registry.entries.find(x=>x.productKey===e.key);
  const c=catalog.items.find(x=>x.key===e.key);
  const r=manufacturerReports.entries.find(x=>x.key===e.key);
  assert(p&&c&&r&&c.sourceStatus!=='conflict');
  assert(!identityEvidence.entries.some(x=>x.key===e.key));
  assert(p.visualKind==='package_reference'&&p.sha256===e.sha256);
  assert(bulk.entries.some(x=>x.productKey===e.key&&x.sha256===e.sha256&&x.origin==='v16_selected_private_reference'));
  assert.equal(e.source,r.source);
  assert.equal(e.identity.manufacturer,r.manufacturer);
  for(const field of ['active','form','strength','pack'])assert.equal(e.identity[field],c.reportedIdentity[field]);
  assert(e.observation.trim().length>20&&e.decision==='eligible_reference_requires_pharmacist_physical_package_confirmation');
  assert.equal(e.clinicalApproved,false);assert.equal(e.labelVerified,false);
  assert(care.entries.some(x=>x.key===e.key&&x.sha256===e.sha256));
}
for(const option of care.entries){
  const p=registry.entries.find(e=>e.productKey===option.key);
  const c=catalog.items.find(e=>e.key===option.key);
  const evidence=identityEvidence.entries.find(e=>e.key===option.key)??observed.entries.find(e=>e.key===option.key);
  assert(p&&(c?.sourceStatus!=='conflict')&&(c||evidence)&&['medicine','supplement','cough','colic_support'].includes(p.category));
  assert(!scope.excludedKeys.includes(option.key)&&!conflictKeys.has(option.key));
  assert(['manufacturer_visual','photographic_reference','package_reference'].includes(p.visualKind));
  assert.equal(option.name,p.name);assert.equal(option.path,p.path);
  assert.equal(option.sha256,p.sha256);assert.equal(option.kind,p.visualKind);
  for(const field of ['active','form','strength','pack','manufacturer']){
    assert(typeof option.identity[field]==='string'&&option.identity[field].trim());
    assert.equal(option.identity[field],(evidence?.identity??c.reportedIdentity)[field]);
  }
  assert(option.name.length<=120&&option.identity.strength.length<=100&&!/نیازمند|گزارش فروشگاهی|نامشخص/.test(option.identity.strength));
}
const publishedPaths = new Set(registry.entries.map(p => p.path));
for (const name of readdirSync(resolve(root, 'public/assets/images/published-products'))) {
  assert(publishedPaths.has('/assets/images/published-products/' + name), 'Unlisted public image');
}
console.log(`Verified ${keys.size} published product photos and unchanged clinical scope.`);

await import('./care-photo-coverage.mjs');
