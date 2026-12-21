import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atlasProductPhotoState, findActiveAtlasProduct, searchPublicAtlasProducts } from './publicAtlasProduct.ts';

const registry = JSON.parse(readFileSync('src/data/catalog-review/shelf-reference-reconstructions.json', 'utf8'));
test('shelf references are searchable and never clinical approvals', () => {
  for (const row of registry.items) {
    const product = findActiveAtlasProduct(row.key);
    assert.ok(product?.packageIdentificationOnly, row.key);
    assert.ok(searchPublicAtlasProducts(row.nameEn).some(item => item.key === row.key), row.key);
    const state = atlasProductPhotoState(row.key);
    assert.equal(state.kind, 'available', row.key);
    if (state.kind !== 'available') continue;
    assert.equal(state.entry.visual.visualKind, 'reference_reconstruction');
    assert.equal(state.entry.visual.clinicalApprovalGranted, false);
    assert.equal(state.entry.visual.labelTextVerified, false);
  }
});
