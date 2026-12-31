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

test('localized decimal is one number, not separate fragments', () => {
  const lower = 'پالمیکورت ۰٫۲۵ mg/mL';
  assert.equal(matchesPackageSearch(lower, 'پالمیکورت .250'), true);
  assert.equal(matchesPackageSearch(lower, 'پالمیکورت ٢٥'), false);
  assert.equal(matchesPackageSearch(lower, 'پالمیکورت ۰٫۵'), false);
  assert.equal(matchesPackageSearch('پالمیکورت ۰٫۵ mg/mL', 'پالمیکورت ۰٫۲۵'), false);
});

test('written amount, unit and basis are matched together without conversion', () => {
  const name = 'سفالکسین 250 mg/5 mL، بستهٔ 100 mL';
  assert.equal(matchesPackageSearch(name, 'سفالکسین ۲۵۰میلی‌گرم / ۵ میلی‌لیتر'), true);
  for (const q of ['سفالکسین 250 mg/1 mL','سفالکسین 50 mg/mL','سفالکسین 250 mg/mL','سفالکسین 250 mcg/5 mL','سفالکسین 5 mL']) {
    assert.equal(matchesPackageSearch(name,q),false,q);
  }
  assert.equal(matchesPackageSearch(name,'سفالکسین 100 mL'),true);
  assert.equal(matchesPackageSearch('Flixotide 125 µg/dose', 'flixotide ۱۲۵ میکروگرم در هر پاف'),true);
});

test('quantity matching does not pair unrelated amounts and units', () => {
  assert.equal(matchesPackageSearch('قطره 5 mg، 30 mL', '5 mL'), false);
  assert.equal(matchesPackageSearch('پماد 0.1%، 15 g', '۰٫۱ درصد'), true);
  assert.equal(matchesPackageSearch('پماد 0.1%، 15 g', '1%'), false);
});

test('localized thousands grouping is one exact strength, not a suffix match', () => {
  for (const label of ['KiD3 Forte 12,000 IU/mL', 'KiD3 Forte ۱۲٬۰۰۰ IU/mL', 'KiD3 Forte 12000 IU/mL']) {
    for (const query of ['12000 IU/mL', '12,000 IU/mL', '۱۲٬۰۰۰ IU/mL']) {
      assert.equal(matchesPackageSearch(label, query), true);
    }
    assert.equal(matchesPackageSearch(label, '0 IU/mL'), false);
    assert.equal(matchesPackageSearch(label, '1200 IU/mL'), false);
  }
});
