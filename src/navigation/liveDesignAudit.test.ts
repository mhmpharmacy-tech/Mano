import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('atlas search precedes comparison and shared Web role labels use pharmacist', () => {
  const atlas = readFileSync(new URL('../screens/ProductAtlasScreen.tsx', import.meta.url), 'utf8');
  const gallery = readFileSync(new URL('../components/PublicProductPhotos.tsx', import.meta.url), 'utf8');
  assert.match(atlas, /<PublicProductPhotos atlasMode afterSearch=\{<AtlasCompare \/>\} \/>/);
  assert.ok(gallery.indexOf('type="search"') >= 0 && gallery.indexOf('type="search"') < gallery.indexOf('{afterSearch}'));
  assert.match(atlas, /انتخاب دارو، جایگزینی و تعیین دوز نیازمند بررسی/);
  for (const path of ['../components/AppShell.tsx','../components/OrbitCareDashboardSections.tsx','../screens/AskPharmacistScreen.tsx']) {
    assert.doesNotMatch(readFileSync(new URL(path, import.meta.url), 'utf8'), /دکتر داروساز/);
  }
});
