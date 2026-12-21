import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct } from './publicAtlasProduct.ts';

const registry = JSON.parse(readFileSync('src/data/catalog-review/20261221-shelf-followup.json', 'utf8'));
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

test('shelf follow-up preserves sources and distinguishes missing imagery', () => {
  const itemKeys = registry.items.map((row: { key: string }) => row.key);
  const visualKeys = registry.visuals.map((row: { productKey: string }) => row.productKey);
  assert.equal(new Set(itemKeys).size, itemKeys.length);
  assert.equal(new Set(visualKeys).size, visualKeys.length);
  assert.deepEqual([...visualKeys].sort(), registry.items.filter((row: { photo?: unknown }) => row.photo)
    .map((row: { key: string }) => row.key).sort());
  assert.ok(registry.items.find((row: { key: string }) => row.key === 'pack:shelf-peponen-zardband-30')?.photo);
  assert.ok(registry.items.find((row: { key: string }) => row.key === 'pack:shelf-firooz-nappy-liners-50')?.photo);
  const unresolved = registry.items.find((row: { key: string }) => row.key === 'pack:shelf-mucolin-toliddaru-8-tablet');
  assert.ok(unresolved);
  assert.ok(!unresolved.photo);
  for (const excluded of registry.excludedFromPediatricIntake) {
    assert.equal(findActiveAtlasProduct(excluded.key), undefined);
    assert.equal(atlasProductPhotoState(excluded.key).kind, 'missing');
  }
  for (const row of registry.items) {
    assert.ok(isAtlasOwnerPackageEntry(row), row.key);
    assert.ok(findActiveAtlasProduct(row.key), row.key);
    const state = atlasProductPhotoState(row.key);
    if (!row.photo) { assert.equal(state.kind, 'missing'); continue; }
    assert.equal(state.kind, 'available');
    const visual = registry.visuals.find((v: { productKey: string }) => v.productKey === row.key);
    assert.ok(visual);
    assert.equal(visual.clinicalApprovalGranted, false);
    assert.equal(visual.labelTextVerified, false);
    assert.equal(hash(readFileSync(visual.originalPath)), row.photo.originalSha256);
    assert.equal(hash(readFileSync('public' + row.photo.path)), row.photo.sha256);
    assert.equal(visual.sourceImageUrl, row.photo.sourceImageUrl);
  }
});

