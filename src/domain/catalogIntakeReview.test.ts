import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterIntakeProducts } from './catalogIntakeReview.ts';

test('intake is a neutral shared 97-product index, not a clinical catalog', () => {
  const data = JSON.parse(readFileSync(new URL('../data/catalog-review/pediatric-products.json', import.meta.url), 'utf8'));
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.status, 'unverified_intake');
  assert.deepEqual(data.categories.map((c: {id: string; products: unknown[]}) => [c.id, c.products.length]), [
    ['multivitamin',10], ['iron',8], ['zinc',8], ['vitamin_ad',8], ['probiotics',12], ['omega3',5],
    ['calcium_growth',7], ['sleep',5], ['baby_care',12], ['infant_formula',22],
  ]);
  const products = data.categories.flatMap((c: {products: {id: string; nameFa: string}[]}) => c.products);
  assert.equal(products.length, 97);
  assert.equal(new Set(products.map((p: {id: string}) => p.id)).size, 97);
  for (const product of products) {
    assert.deepEqual(Object.keys(product).sort(), ['id','nameFa']);
    assert.match(product.id, /^[a-z0-9-]+$/);
    assert.ok(product.nameFa.trim());
  }
});

test('search stays within its selected category and normalizes Persian/Arabic letters and digits', () => {
  const items = [{id:'zinc-10', nameFa:'زینک ۱۰ میلی‌گرم'}, {id:'zinc-5', nameFa:'زینک ۵ میلی‌گرم'}];
  assert.deepEqual(filterIntakeProducts(items, 'زينك 10'), [items[0]]);
  assert.deepEqual(filterIntakeProducts(items, 'آهن'), []);
  assert.deepEqual(filterIntakeProducts(items, ''), items);
  assert.deepEqual(filterIntakeProducts(items, 'zinc-5'), [items[1]]);
});
