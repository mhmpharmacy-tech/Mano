import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const source = readFileSync(new URL('../components/AtlasCompare.tsx', import.meta.url), 'utf8');
test('atlas comparison stacks narrow-screen values and labels both products', () => {
  assert.ok(source.includes('mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2'));
  assert.ok(source.includes('محصول اول</span><p'));
  assert.ok(source.includes('محصول دوم</span><p'));
  assert.ok(source.includes('مجوز جایگزینی نیست'));
  assert.ok(source.includes('compareAtlasIdentities(a.reportedIdentity'));
});
