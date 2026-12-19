import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');

test('home names the family and pharmacist entry paths independently', () => {
  for (const role of ['family', 'pharmacist']) {
    assert.ok(source.includes(`data-testid="home-${role}-entry"\n            aria-labelledby="home-${role}-title"\n            aria-describedby="home-${role}-description"`));
    assert.ok(source.includes(`id="home-${role}-title"`));
    assert.ok(source.includes(`id="home-${role}-description"`));
  }
  assert.ok(source.includes("privateCareEnabled ? 'ورود خانواده' : 'فضای خانواده'"));
  assert.ok(source.includes("privateCareEnabled ? 'ورود داروساز' : 'راهنمای پرتال داروسازان'"));
  assert.ok(source.includes('پروندهٔ محلی کودک روی همین دستگاه'));
  assert.ok(source.includes("loginEntry: 'family'"));
  assert.ok(source.includes("loginEntry: 'professional'"));
});
