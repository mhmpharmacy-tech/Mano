import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import corrections from '../data/catalog-review/20261222-image-corrections.json';
import { correctedPackageVisualFor } from './correctedPackageVisuals.ts';
import { atlasProductPhotoState, findActiveAtlasProduct } from './publicAtlasProduct.ts';
import { supplementPublishedVisualFor } from './supplementPublishedVisual.ts';

const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
test('corrected package photographs retain their originals and exact identities', () => {
  for (const row of corrections.entries) {
    assert.equal(hash(readFileSync(new URL('../../' + row.originalPath, import.meta.url))), row.originalSha256);
    const bytes = readFileSync(new URL('../../public' + row.path, import.meta.url));
    assert.equal(hash(bytes), row.sha256);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    const visual = correctedPackageVisualFor(row.productKey);
    assert.equal(visual?.sha256, row.sha256);
    assert.equal(visual?.clinicalApprovalGranted, false);
    const state = atlasProductPhotoState(row.productKey);
    assert.ok(state.kind === 'available');
    assert.equal(state.entry.visual.path, row.path);
    assert.equal(state.entry.visual.productKey, row.productKey);
  }
  assert.equal(correctedPackageVisualFor('family:nystatin-kimazi'), undefined);
  assert.equal(supplementPublishedVisualFor('var_multi_vitokid_drops')?.visual.sha256,
    corrections.entries.find(row => row.productKey === 'base:alhavi-vitokid')?.sha256);
});

test('Picodrop 30 mL is a separate identification record from the 15 mL representative', () => {
  const thirty = findActiveAtlasProduct('pack:picodrop-nona-30');
  const fifteen = findActiveAtlasProduct('family:picodrop-nona-15');
  assert.ok(thirty?.packageIdentificationOnly);
  assert.equal(thirty.reportedIdentity?.pack, '۳۰ میلی‌لیتر');
  assert.equal(fifteen?.reportedIdentity?.pack, '15 میلی‌لیتر');
  const photo = atlasProductPhotoState('pack:picodrop-nona-30');
  assert.ok(photo.kind === 'available' && !photo.entry.representative);
  assert.equal(photo.entry.visual.productKey, 'pack:picodrop-nona-30');
});
