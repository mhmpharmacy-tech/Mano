import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('atlas search precedes Lens and comparison, and shared Web role labels use pharmacist', () => {
  const atlas = readFileSync(new URL('../screens/ProductAtlasScreen.tsx', import.meta.url), 'utf8');
  const gallery = readFileSync(new URL('../components/PublicProductPhotos.tsx', import.meta.url), 'utf8');
  assert.match(atlas, /<PublicProductPhotos\s+atlasMode\s+afterSearch=\{<LensLabelLookup \/>\}\s*\/>/);
  const comparisonIndex = atlas.search(/<AtlasCompare\b/);
  assert.ok(comparisonIndex >= 0);
  assert.ok(atlas.indexOf('<PublicProductPhotos') < comparisonIndex);
  assert.match(atlas, /aria-label="مسیر دسترسی به محصولات"/);
  assert.ok(gallery.indexOf('type="search"') >= 0 && gallery.indexOf('type="search"') < gallery.indexOf('{afterSearch}'));
  assert.match(atlas, /انتخاب دارو، جایگزینی و تعیین دوز نیازمند بررسی/);
  for (const path of ['../components/AppShell.tsx','../components/OrbitCareDashboardSections.tsx','../screens/AskPharmacistScreen.tsx']) {
    assert.doesNotMatch(readFileSync(new URL(path, import.meta.url), 'utf8'), /دکتر داروساز/);
  }
});

 test('educational scope notice wraps instead of hiding the safety boundary', () => {
  const shell = readFileSync(new URL('../components/AppShell.tsx', import.meta.url), 'utf8');
  const start = shell.indexOf('data-testid="preview-notice-banner"');
  const end = shell.indexOf('data-testid="dismiss-preview-banner-btn"', start);
  assert.ok(start >= 0 && end > start);
  const notice = shell.slice(start,end);
  assert.match(notice, /whitespace-normal break-words/);
  assert.doesNotMatch(notice, /\btruncate\b/);
  assert.match(notice, /جایگزین معاینه پزشک یا نسخه رسمی نیست/);
});
