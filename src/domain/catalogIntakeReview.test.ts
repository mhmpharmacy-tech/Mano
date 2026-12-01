import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  classifyIntakeFormula,
  filterIntakeProducts,
} from './catalogIntakeReview.ts';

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

test('all 22 infant formulas classify into age stage or specialty clinical sub-filters', () => {
  const data = JSON.parse(readFileSync(new URL('../data/catalog-review/pediatric-products.json', import.meta.url), 'utf8'));
  const formulaCategory = data.categories.find((c: {id: string}) => c.id === 'infant_formula');
  assert.equal(formulaCategory.products.length, 22);

  for (const formula of formulaCategory.products) {
    const info = classifyIntakeFormula(formula);
    assert.ok(info.tags.length > 0, `Formula ${formula.id} must match at least one age/clinical tag`);
    assert.ok(info.badgeFa.trim().length > 0);
  }

  const stage1 = filterIntakeProducts(formulaCategory.products, '', 'STAGE_1_0_6M');
  const stage2 = filterIntakeProducts(formulaCategory.products, '', 'STAGE_2_6_12M');
  const stage3 = filterIntakeProducts(formulaCategory.products, '', 'STAGE_3_12M_PLUS');
  const reflux = filterIntakeProducts(formulaCategory.products, '', 'SPECIALTY_REFLUX_COMFORT');
  const allergyLfSoy = filterIntakeProducts(formulaCategory.products, '', 'SPECIALTY_ALLERGY_LF_SOY');

  assert.equal(stage1.length, 8);
  assert.equal(stage2.length, 6);
  assert.equal(stage3.length, 3);
  assert.deepEqual(reflux.map((p) => p.id), ['bebelac-ar', 'bebelac-comfort']);
  assert.deepEqual(allergyLfSoy.map((p) => p.id), [
    'aptamil-pepti-1',
    'aptamil-pepti-2',
    'nan-ha-1',
    'nan-al110',
    'bebelac-lf',
    'biomil-soy',
  ]);
});
