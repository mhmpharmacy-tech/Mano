import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import data from '../data/catalog-review/babyland-guide-packages.json';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates, searchPublicAtlasProducts } from './publicAtlasProduct.ts';

test('Babyland article references are searchable with bound assets and remain identification only', () => {
  const keys = new Set<string>();
  for (const row of data.entries) {
    assert.ok(!keys.has(row.key));
    keys.add(row.key);
    const product = findActiveAtlasProduct(row.key);
    assert.equal(product?.packageIdentificationOnly, true);
    assert.ok(searchPublicAtlasProducts('Babyland ' + row.code, row.group).some(p => p.key === row.key), row.code);
    const state = atlasProductPhotoState(row.key);
    assert.equal(state.kind, 'available');
    if (state.kind !== 'available') throw new Error(row.key);
    assert.equal(state.entry.visual.path, row.photoPath);
    assert.equal(state.entry.visual.clinicalApprovalGranted, false);
    assert.equal(createHash('sha256').update(readFileSync('public' + row.photoPath)).digest('hex'), row.sha256);
    assert.ok(!findLensLabelCandidates('Babyland ' + row.code).candidates.some(c => c.product.key === row.key));
  }
});
