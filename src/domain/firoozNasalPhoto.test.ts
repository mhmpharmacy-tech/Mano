import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct } from './publicAtlasProduct.ts';

const registry = JSON.parse(readFileSync('src/data/catalog-review/20261221-shelf-followup.json', 'utf8'));
const key = 'pack:shelf-firooz-nasal-cleaner';
const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

test('Firooz nasal cleaner binds the supplied package and rejects substituted images', () => {
  const row = registry.items.find((r: { key: string }) => r.key === key);
  const visual = registry.visuals.find((r: { productKey: string }) => r.productKey === key);
  assert.ok(row && visual);
  assert.equal(row.brand, 'فیروز');
  assert.equal(row.evidenceType, 'owner_supplied');
  assert.ok(isAtlasOwnerPackageEntry(row));
  assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...row.photo, originalSha256: '0'.repeat(64) } }), false);
  assert.equal(isAtlasOwnerPackageEntry({ ...row, photo: { ...row.photo, sha256: '0'.repeat(64) } }), false);
  assert.equal(hash(visual.originalPath), row.photo.originalSha256);
  assert.equal(hash('public' + row.photo.path), row.photo.sha256);
  assert.equal(visual.clinicalApprovalGranted, false);
  assert.equal(visual.labelTextVerified, false);
  assert.ok(findActiveAtlasProduct(key));
  assert.equal(atlasProductPhotoState(key).kind, 'available');
});
