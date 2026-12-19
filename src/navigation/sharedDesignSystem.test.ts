import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('shared Persian headers and controls preserve readable typography and narrow-screen layout', () => {
  const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  const header = readFileSync(new URL('../components/ManoPageHeader.tsx', import.meta.url), 'utf8');
  assert.match(css, /\.font-display-fa\s*\{[^}]*letter-spacing:\s*normal/);
  assert.match(css, /h1,\s*h2,\s*h3,\s*h4\s*\{[^}]*letter-spacing:\s*normal/);
  assert.match(css, /\.mano-btn-primary,\s*\.mano-btn-outline,\s*\.mano-btn-danger\s*\{[^}]*min-height:\s*var\(--mano-touch-min\)[^}]*font-size:\s*0\.875rem/);
  assert.match(header, /flex min-w-0 flex-col items-start gap-3 sm:flex-row/);
  assert.match(header, /break-words text-sm leading-relaxed/);
  assert.match(header, /<ArrowRight aria-hidden="true"/);
  assert.match(header, /mano-orbit-transparent\.png/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});

test('Atlas and child catalog opt into the same compact hero without changing default headers', () => {
  const component = readFileSync(new URL('../components/ManoPageHeader.tsx', import.meta.url), 'utf8');
  const atlas = readFileSync(new URL('../screens/ProductAtlasScreen.tsx', import.meta.url), 'utf8');
  const catalog = readFileSync(new URL('../screens/SupplementsHygieneScreen.tsx', import.meta.url), 'utf8');
  assert.match(component, /density = 'regular'/);
  for (const screen of [atlas, catalog]) {
    assert.match(screen, /<ManoPageHeader[\s\S]*density="compact"/);
    assert.match(screen, /accentTone="emerald"/);
  }
  assert.match(atlas, /انتخاب دارو، جایگزینی و تعیین دوز نیازمند بررسی با داروساز است/);
  assert.match(catalog, /CATALOG_HERO\[activeTab\]\.title/);
});
