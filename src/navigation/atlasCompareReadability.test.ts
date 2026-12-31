import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const source = readFileSync(new URL('../components/AtlasCompare.tsx', import.meta.url), 'utf8');
test('comparison stacks product cards on narrow screens and labels missing fields', () => {
  assert.match(source, /grid grid-cols-1 gap-3 sm:grid-cols-2/);
  assert.match(source, /data-testid="atlas-compare-card"/);
  assert.match(source, /قبل از انتخاب/);
  assert.match(source, /نامشخص/);
  assert.match(source, /مجوز جایگزینی نیست/);
});
