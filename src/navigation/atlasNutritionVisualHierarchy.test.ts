import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const s = readFileSync(new URL('../components/AtlasNutritionCounseling.tsx', import.meta.url), 'utf8');

test('nutrition audience and evidence warnings are visible before ingredient or FAQ drawers', () => {
  const caution = s.indexOf('data-testid="atlas-nutrition-visible-caution"');
  assert.ok(caution > 0);
  assert.ok(s.indexOf('{guide.audience}') < caution);
  assert.ok(s.indexOf('{guide.evidenceStatus}', caution) < s.indexOf('<NutritionDrawer label="ترکیبات ثبت‌شده"'));
  assert.ok(s.indexOf('data-testid="atlas-nutrition-faq"') > caution);
  assert.ok(s.includes('منابع متعارض‌اند؛ جدول کمی نمایش داده نمی‌شود.'));
});

test('native RTL disclosures have a visible keyboard focus style and decorative icons', () => {
  assert.match(s, /<details[\s\S]*?<summary className="[^"]*min-h-\[48px\][^"]*focus-visible:outline-2/);
  assert.match(s, /<ChevronDown aria-hidden="true"/);
  assert.match(s, /<bdi>\{item\}<\/bdi>/);
  assert.ok(s.includes('motion-safe:transition-transform'));
  assert.ok(s.includes('[&[open]>summary>svg[data-atlas-disclosure]]:rotate-180'));
});
