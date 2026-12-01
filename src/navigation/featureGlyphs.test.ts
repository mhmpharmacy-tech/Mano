import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEATURES } from './featureCatalog.ts';

test('shared feature and navigation glyphs cover every destination consistently', () => {
  const spec = JSON.parse(readFileSync(new URL('../data/feature-glyphs/feature-glyphs.json', import.meta.url), 'utf8'));
  assert.equal(spec.schemaVersion, 1);
  assert.equal(spec.viewBox, 24);
  assert.equal(spec.strokeWidth, 1.75);
  const keys = Object.values(FEATURES).map(f => f.iconKey);
  assert.deepEqual(Object.keys(spec.icons).sort(), [...new Set([...keys, 'Home', 'GridView'])].sort());
  const paths = Object.values(spec.icons) as string[][];
  assert.equal(new Set(paths.map(p => p.join('|'))).size, paths.length);
  for (const glyph of paths) {
    assert.ok(glyph.length > 0);
    for (const path of glyph) assert.match(path, /^M[0-9A-Za-z. ,-]+$/);
  }
  const androidHome = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt', import.meta.url), 'utf8');
  const androidKeys = [...androidHome.matchAll(/glyphKey = "([^"]+)"/g)].map(m => m[1]);
  assert.equal(androidKeys.length, 10);
  assert.ok(androidKeys.every(k => Object.hasOwn(spec.icons,k)));
  assert.match(androidHome, /PracticalCareToolGroups\(practicalTools, glyphs\)/);
  assert.doesNotMatch(androidHome, /ارسال پرسش غیرفوری دارویی و پیگیری با داروساز تاییدشده|محاسبه دقیق دوز بر اساس وزن/);
  const app = readFileSync(new URL('../../app/src/main/java/com/example/ui/ManoApp.kt', import.meta.url), 'utf8');
  const navKeys = [...app.matchAll(/NavTab\("[^"]+", "([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(navKeys, ['Home', 'Stethoscope', 'Calculator', 'Scale', 'GridView']);
  assert.match(app, /CatalogCategoryIcon\(glyph, Modifier\.size\(24\.dp\)/);
  assert.match(app, /CatalogCategoryIcon\(glyph, Modifier\.size\(22\.dp\)/);
  const web = readFileSync(new URL('../components/AppShell.tsx', import.meta.url), 'utf8');
  for (const key of navKeys) {
    if (key === 'GridView') assert.match(web, /ManoFeatureGlyph iconKey="GridView"/);
    else assert.ok(web.includes(`iconKey: '${key}'`), `Web bottom nav missing ${key}`);
  }
  assert.match(web, /ManoFeatureGlyph iconKey=\{tab.iconKey\}/);
});

test('home copy reflects current educational functionality without unsupported clinical claims', () => {
  const web = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');
  const android = readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/ManoCareHomeScreen.kt', import.meta.url), 'utf8');
  for (const source of [web, android]) {
    assert.match(source, /مراقبت آرام‌تر کودک با اطلاعات روشن و ثبت‌های منظم/);
    assert.match(source, /نمایش حجم تب‌بر/);
    assert.doesNotMatch(source, /محاسبه‌گر ایمن دوز تب‌بر|بر پایه شواهد بالینی|شواهد‌محور کودک/);
  }
});
