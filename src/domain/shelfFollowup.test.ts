import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct } from './publicAtlasProduct.ts';

const registry = JSON.parse(readFileSync('src/data/catalog-review/20261221-shelf-followup.json', 'utf8'));
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

test('shelf follow-up preserves sources and distinguishes missing imagery', () => {
  assert.equal(new Set(registry.items.map((row: { key: string }) => row.key)).size, registry.items.length);
  assert.equal(registry.visuals.length, registry.items.filter((row: { photo: unknown }) => !!row.photo).length);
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

