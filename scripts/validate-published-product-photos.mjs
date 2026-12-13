import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = p => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
const registry = read('src/data/catalog-review/published-product-photos.json');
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
  } else {
    const e = decisions.entries.find(e => e.productKey === p.productKey);
    const c = catalog.items.find(c => c.key === p.productKey);
    assert(e?.visualMatchApproved && c && c.sourceStatus !== 'conflict');
    assert.equal(e.sha256, p.sha256); assert.equal(e.visualKind, p.visualKind);
    assert.equal(e.sourcePage, p.sourcePage); assert.equal(c.name, p.name);
    assert.equal(c.group, p.category);
  }
}
console.log(`Verified ${keys.size} published product photos and unchanged clinical scope.`);
