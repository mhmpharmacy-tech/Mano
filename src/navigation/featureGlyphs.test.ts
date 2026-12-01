import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEATURES } from './featureCatalog.ts';

test('shared feature glyphs cover all existing destinations and are unique', () => {
  const spec = JSON.parse(readFileSync(new URL('../data/feature-glyphs/feature-glyphs.json', import.meta.url), 'utf8'));
  assert.equal(spec.schemaVersion, 1);
  assert.equal(spec.viewBox, 24);
  assert.equal(spec.strokeWidth, 1.75);
  const keys = Object.values(FEATURES).map(f => f.iconKey);
  assert.deepEqual(Object.keys(spec.icons).sort(), [...new Set(keys)].sort());
  const paths = Object.values(spec.icons) as string[][];
  assert.equal(new Set(paths.map(p => p.join('|'))).size, paths.length);
  for (const glyph of paths) {
    assert.ok(glyph.length > 0);
    for (const path of glyph) assert.match(path, /^M[0-9A-Za-z. ,-]+$/);
  }
  const android = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt', import.meta.url), 'utf8');
  const androidKeys = [...android.matchAll(/glyphKey = "([^"]+)"/g)].map(m => m[1]);
  assert.equal(androidKeys.length, 10);
  assert.ok(androidKeys.every(k => Object.hasOwn(spec.icons,k)));
  assert.match(android, /PracticalCareToolGroups\(practicalTools, glyphs\)/);
  assert.doesNotMatch(android, /ارسال پرسش غیرفوری دارویی و پیگیری با داروساز تاییدشده|محاسبه دقیق دوز بر اساس وزن/);
});
