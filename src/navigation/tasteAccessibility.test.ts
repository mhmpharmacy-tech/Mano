import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
test('family medicine search inputs have explicit accessible names', () => {
  for (const p of ['../components/G6pdActiveShieldCard.tsx', '../components/PediatricSuspensionReferenceCard.tsx']) {
    assert.match(source(p), /type="search"\s+aria-label="[^"]+"/);
  }
  assert.match(source('../screens/MedicinesScreen.tsx'), /aria-label="جست‌وجوی نام دارو"/);
});
function luminance(hex: string) {
  const values = hex.replace(/^#/, '').match(/../g)!.map(x => parseInt(x, 16) / 255)
    .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}
test('home care tile gradient endpoints meet normal-text contrast', () => {
  const css = source('../index.css');
  for (const tone of ['rose', 'amber']) {
    const selector = '.mano-reference-home-tiles .mano-reference-tile[data-tone=' + tone + ']';
    const colorRule = css.slice(css.lastIndexOf(selector + ' {')).split('}')[0];
    const colors = colorRule.match(/#[0-9a-f]{6}\b|#fff\b/gi)!;
    assert.equal(colors.length, 3);
    const fg = colors[2].length === 4 ? '#ffffff' : colors[2];
    for (const bg of colors.slice(0, 2)) {
      const pair = [luminance(bg), luminance(fg)].sort((a, b) => b - a);
      assert.ok((pair[0] + 0.05) / (pair[1] + 0.05) >= 4.5, tone + ' tile contrast');
    }
    const smallRule = css.slice(css.lastIndexOf(selector + ' small {')).split('}')[0];
    assert.match(smallRule, new RegExp('color: ' + colors[2] + ';'));
  }
});
