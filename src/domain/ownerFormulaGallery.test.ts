import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import gallery from '../data/catalog-review/owner-formula-gallery.json';
import { findActiveAtlasProduct } from './publicAtlasProduct.ts';

test('approved formula references remain gallery-only with intact provenance and lossless images', () => {
  assert.equal(gallery.entries.length, 11);
  assert.equal(new Set(gallery.entries.map(row => row.productKey)).size, 11);
  for (const row of gallery.entries) {
    assert.equal(row.ownerVisualApproved, true);
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
    assert.equal(row.displayScope, 'general_reference');
    assert.equal(findActiveAtlasProduct(row.productKey), undefined);
    const bytes = readFileSync(new URL('../../public' + row.path, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256);
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8L');
    assert.match(row.path, /family-representatives\/[a-f0-9]{64}\.webp$/);
  }
  assert.equal(gallery.entries.filter(row => row.imageOrigin === 'manufacturer_pack_render').length, 5);
});
