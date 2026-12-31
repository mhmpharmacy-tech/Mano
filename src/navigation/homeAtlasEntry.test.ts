import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('home has a distinct atlas link, without replacing family, pharmacist or continuing-care controls', () => {
  const page = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');
  const shortcut = page.match(/<a\s+href="([^"]+)"\s+data-testid="home-atlas-shortcut"[\s\S]*?<\/a>/);
  assert.ok(shortcut);
  assert.equal(shortcut[1], '#/product-atlas');
  assert.match(shortcut[0], /min-h-\[44px\]/);
  assert.match(shortcut[0], /focus-visible:outline/);
  const position = (id: string) => page.indexOf(`data-testid="${id}"`);
  for (const id of ['home-continue-care','home-family-entry','home-pharmacist-entry']) {
    assert.ok(position(id) > -1 && position(id) < position('home-atlas-shortcut'));
  }
  assert.equal(position('home-product-atlas'), -1, 'Do not repeat the atlas entry as a separate lower panel');
  assert.match(page, /data-testid="reference-care-tiles"[\s\S]*?id: 'product-atlas'/);
});

test('both homepage roles share the same visual card while retaining different route targets', () => {
  const page = readFileSync(new URL('../screens/HomeScreen.tsx', import.meta.url), 'utf8');
  assert.match(page, /data-testid="home-family-entry"[\s\S]*?name: 'my-child'[\s\S]*?className=\{HOME_ROLE_CARD/);
  assert.match(page, /data-testid="home-pharmacist-entry"[\s\S]*?name: 'pharmacist-portal'[\s\S]*?className=\{HOME_ROLE_CARD/);
  assert.match(page, /راهنمای خانواده و داروساز/);
  assert.match(page, /مانو کید، همراه مراقبت دارویی کودک/);
});
