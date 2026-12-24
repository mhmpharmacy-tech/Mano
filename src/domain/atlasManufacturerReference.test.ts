import assert from 'node:assert/strict';
import test from 'node:test';
import references from '../data/catalog-review/atlas-manufacturer-reference-review.json';
import catalog from '../data/clinical-rules/unified-product-review.json';

test('manufacturer references are distinct, sourced and limited to existing catalog keys', () => {
  const keys = new Set(catalog.items.map(row=>row.key));
  const seen = new Set<string>();
  for (const row of references.entries) {
    assert.ok(keys.has(row.productKey), row.productKey);
    assert.ok(!seen.has(row.productKey), row.productKey);
    assert.ok(row.source.startsWith('https://') && row.note && row.market);
    seen.add(row.productKey);
  }
  assert.equal(references.scope,'foreign_manufacturer_reference_only');
});
