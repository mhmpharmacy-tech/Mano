import test from 'node:test';
import assert from 'node:assert/strict';
import { ATLAS_CATEGORIES, ATLAS_CATEGORY_SHELVES, countAtlasCategories } from './atlasBrowseTaxonomy.ts';
import { publicAtlasProducts, searchPublicAtlasProducts } from './publicAtlasProduct.ts';

test('browse shelves contain every active canonical category once', () => {
  const counts = countAtlasCategories(publicAtlasProducts);
  const ids = ATLAS_CATEGORY_SHELVES.flatMap(shelf => shelf.categories);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...ids].sort(), [...counts.keys()].sort());
  assert.deepEqual([...ids].sort(), Object.keys(ATLAS_CATEGORIES).sort());
  assert.equal([...counts.values()].reduce((sum, n) => sum + n, 0), publicAtlasProducts.length);
  for (const id of ids) {
    assert.ok(ATLAS_CATEGORIES[id].length);
    assert.ok((counts.get(id) ?? 0) > 0);
    const matches = searchPublicAtlasProducts('', id);
    assert.equal(matches.length, counts.get(id));
    assert.ok(matches.every(product => product.group === id));
  }
});
