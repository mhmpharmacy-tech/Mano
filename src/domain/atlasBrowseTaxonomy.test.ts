import test from 'node:test';
import assert from 'node:assert/strict';
import { ATLAS_CATEGORIES, ATLAS_CATEGORY_SHELVES, atlasSelectedShelf, atlasLeafCategory, atlasScopeIncludes, atlasShelfToken, countAtlasCategories } from './atlasBrowseTaxonomy.ts';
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

test('whole-shelf scope returns every child group, not only the first', () => {
  for (const shelf of ATLAS_CATEGORY_SHELVES) {
    const scope = atlasShelfToken(shelf.id);
    assert.equal(atlasLeafCategory(scope), undefined);
    assert.equal(atlasSelectedShelf(scope)?.id, shelf.id);
    const expected = publicAtlasProducts.filter(p => shelf.categories.includes(p.group));
    assert.deepEqual(publicAtlasProducts.filter(p=>atlasScopeIncludes(scope,p.group)), expected);
    for(const category of Object.keys(ATLAS_CATEGORIES)) assert.equal(atlasScopeIncludes(scope,category),shelf.categories.includes(category));
  }
  assert.ok(publicAtlasProducts.every(p => atlasScopeIncludes('',p.group)));
});
