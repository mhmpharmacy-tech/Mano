import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesPackageSearch, normalizePackageSearch } from './packagePhotoSearch.ts';

test('gallery search normalizes Persian and Arabic letter and digit variants', () => {
  assert.equal(normalizePackageSearch('كودك ١٢٠'), 'کودک 120');
  assert.equal(matchesPackageSearch('شربت کودک ۱۲۰ میلی‌لیتر', 'كودك 120'), true);
  assert.equal(matchesPackageSearch('قطره آهن پدیا بست', 'پدیابست'), true);
  assert.equal(matchesPackageSearch('شیرخشک آپتامیل', 'شیر خشک'), true);
  assert.equal(matchesPackageSearch('Vitamin D3 ۳۰ mL', 'vitamin 30'), true);
});

test('numeric query does not match a different pack number', () => {
  assert.equal(matchesPackageSearch('شربت ۱۲۰۰ میلی‌لیتر', '120'), false);
  assert.equal(matchesPackageSearch('شربت ۱۲۰ میلی‌لیتر', '۲۰۰'), false);
  assert.equal(matchesPackageSearch('قطره ۳۰ میلی‌لیتر', '  '), true);
});
