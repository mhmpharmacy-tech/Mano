import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Scope: explicit opaque sRGB token pairs, not actual rendered contrast or WCAG certification.
const css = await readFile(process.env.MANO_EXPECTED_STYLESHEET || new URL('../src/index.css', import.meta.url), 'utf8');
const pairs = [
  [
    "ink",
    "bg"
  ],
  [
    "ink",
    "surface"
  ],
  [
    "ink",
    "surface-soft"
  ],
  [
    "muted",
    "bg"
  ],
  [
    "muted",
    "surface"
  ],
  [
    "muted",
    "surface-soft"
  ],
  [
    "on-primary",
    "primary"
  ],
  [
    "on-primary",
    "primary-hover"
  ],
  [
    "on-danger",
    "danger-solid"
  ],
  [
    "on-danger",
    "danger-solid-hover"
  ],
  [
    "primary",
    "primary-soft"
  ],
  [
    "primary",
    "surface"
  ],
  [
    "banner-ink",
    "banner-bg"
  ],
  [
    "gold-ink",
    "gold-soft"
  ],
  [
    "danger-ink",
    "danger-soft"
  ],
  [
    "danger",
    "surface"
  ],
  [
    "success-ink",
    "success-soft"
  ],
  [
    "success",
    "surface"
  ],
  [
    "info-ink",
    "info-soft"
  ],
  [
    "info",
    "surface"
  ],
  [
    "plum-ink",
    "plum-soft"
  ],
  [
    "on-plum",
    "plum"
  ],
  [
    "family-hero-ink",
    "family-hero-start"
  ],
  [
    "family-hero-ink",
    "family-hero-mid"
  ],
  [
    "family-hero-ink",
    "family-hero-end"
  ],
  [
    "family-hero-muted",
    "family-hero-start"
  ],
  [
    "family-hero-muted",
    "family-hero-mid"
  ],
  [
    "family-hero-muted",
    "family-hero-end"
  ],
  [
    "hero-muted",
    "hero-start"
  ],
  [
    "hero-muted",
    "hero-mid"
  ],
  [
    "hero-muted",
    "hero-end"
  ]
];
function tokens(theme) {
  const block = css.match(theme === ':root' ? /:root\s*\{([^}]+)\}/ : /\.dark\s*\{([^}]+)\}/);
  assert.ok(block, 'Theme missing: '+theme);
  return new Map([...block[1].matchAll(/--mano-([\w-]+):\s*(#[0-9a-f]{6}|var\(--mano-[\w-]+\));/gi)].map(m=>[m[1],m[2]]));
}
function resolve(map, key, seen = new Set()) {
  assert.ok(!seen.has(key), 'Cyclic token '+key);
  seen.add(key);
  const value = map.get(key);
  assert.ok(value, 'Missing or unsupported opaque token '+key);
  const alias = value.match(/^var\(--mano-([\w-]+)\)$/);
  return alias ? resolve(map,alias[1],seen) : value;
}
function luminance(hex) {
  assert.match(hex,/^#[0-9a-f]{6}$/i);
  const rgb = hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
    .map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
  return rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;
}
for(const theme of [':root','.dark']) {
  const map = tokens(theme);
  for(const [foreground,background] of pairs) test(theme+' '+foreground+' / '+background,()=>{
    const a=luminance(resolve(map,foreground)), b=luminance(resolve(map,background));
    const ratio=(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
    assert.ok(ratio>=4.5, 'Contrast '+ratio.toFixed(2)+' below 4.5:1');
  });
}
