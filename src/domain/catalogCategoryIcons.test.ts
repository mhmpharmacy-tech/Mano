import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('category icon system has one distinct shared glyph for each catalog category', () => {
  const read = (file: string) => JSON.parse(readFileSync(new URL('../data/catalog-review/' + file, import.meta.url), 'utf8'));
  const catalog = read('pediatric-products.json');
  const spec = read('category-icons.json');
  assert.equal(spec.schemaVersion, 1);
  assert.equal(spec.viewBox, 24);
  assert.equal(spec.strokeWidth, 1.75);
  const ids = catalog.categories.map((c: { id: string }) => c.id).sort();
  assert.deepEqual(Object.keys(spec.icons).sort(), ids);
  const paths = Object.values(spec.icons) as string[][];
  assert.equal(new Set(paths.map(p => p.join('|'))).size, ids.length);
  for (const glyph of paths) {
    assert.ok(glyph.length >= 1 && glyph.length <= 4);
    for (const path of glyph) assert.match(path, /^M[0-9A-Za-z. ,\-]+$/);
  }
  assert.match(readFileSync(new URL('../components/CatalogCategoryIcon.tsx', import.meta.url), 'utf8'), /category-icons\.json\?raw/);
  assert.match(readFileSync(new URL('../../app/src/main/java/com/example/ui/components/CatalogCategoryIcon.kt', import.meta.url), 'utf8'), /assets\.open\("category-icons\.json"\)/);
});
