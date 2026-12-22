import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  WHO_WEIGHT_BOYS, WHO_WEIGHT_GIRLS, WHO_LENGTH_BOYS, WHO_LENGTH_GIRLS,
  WHO_HEIGHT_BOYS, WHO_HEIGHT_GIRLS,
} from './whoReferenceData.ts';
import { buildWhoCurves, interpolateLms, valueForZ } from './whoGrowthStandardsEngine.ts';

test('Web LMS tables match the same archived fixture used in Android', () => {
  const tables = {
    weightBoys: WHO_WEIGHT_BOYS, weightGirls: WHO_WEIGHT_GIRLS,
    lengthBoys: WHO_LENGTH_BOYS, lengthGirls: WHO_LENGTH_GIRLS,
    heightBoys: WHO_HEIGHT_BOYS, heightGirls: WHO_HEIGHT_GIRLS,
  };
  const rows = readFileSync(new URL('../../app/src/test/resources/who-published-zscores.csv', import.meta.url), 'utf8')
    .trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length, 246);
  const seen = new Set<string>();
  let compared = 0;
  for (const row of rows) {
    const [name, ...fields] = row.split(',');
    assert.ok(Object.hasOwn(tables, name));
    const [age, l, m, s, ...expected] = fields.map(Number);
    const key = name + ':' + age;
    assert.ok(!seen.has(key));
    seen.add(key);
    const point = tables[name as keyof typeof tables].find(p => p.ageMonths === age);
    assert.ok(point);
    assert.deepEqual([point.l, point.m, point.s], [l, m, s]);
    assert.equal(expected.length, 7);
    expected.forEach((v, i) => {
      assert.ok(Math.abs(valueForZ(point, i - 3) - v) <= 0.051, key + ' z=' + (i - 3));
      compared++;
    });
  }
  assert.equal(compared, 1722);
  assert.equal(seen.size, Object.values(tables).reduce((sum, table) => sum + table.length, 0));
});

test('height reference switches at 24 months without crossing the measurement-method boundary', () => {
  for (const sex of ['boy', 'girl'] as const) {
    const before = interpolateLms('height_for_age', sex, 23.999);
    const at = interpolateLms('height_for_age', sex, 24);
    assert.ok(Math.abs(before.m - at.m - 0.7) < 0.02);
  }
});

test('curve generation rejects invalid or unbounded stepping inputs', () => {
  for (const step of [0, -1, NaN, Infinity, 0.0001]) {
    assert.throws(() => buildWhoCurves('weight_for_age', 'boy', 0, 60, step));
  }
  for (const [min, max] of [[NaN, 60], [0, Infinity], [30, 10]]) {
    assert.throws(() => buildWhoCurves('weight_for_age', 'boy', min, max, 2));
  }
});

test('length curve stops strictly before the standing-height boundary', () => {
  const end = 23.999999;
  const curve = buildWhoCurves('height_for_age', 'boy', 0, end, 1);
  assert.equal(curve.agesMonths.at(-1), end);
  assert.ok(curve.agesMonths.every(age => age < 24));
  assert.ok(curve.agesMonths.every((age, i, ages) => i === 0 || ages[i - 1] < age));
});
