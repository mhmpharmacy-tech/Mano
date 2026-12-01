import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium, firefox } from 'playwright';
import { setTimeout as sleep } from 'node:timers/promises';

const origin = 'http://127.0.0.1:4173';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: 'inherit' });
try {
  let ready = false;
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw new Error('Review preview exited');
    try { if ((await fetch(origin)).ok) { ready = true; break; } } catch { /* starting */ }
    await sleep(250);
  }
  assert.ok(ready, 'Review preview must start');
  for (const [name, engine] of [['chromium', chromium], ['firefox', firefox]]) {
    const browser = await engine.launch({ headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 375, height: 812 }, locale: 'fa-IR', reducedMotion: 'reduce' });
      await page.goto(origin + '/?autostart=1#/supplements-hygiene');
      const catalog = page.getByTestId('catalog-intake-review');
      await catalog.locator('summary').click();
      const items = catalog.locator('li[data-testid^="intake-product-"]');
      const search = catalog.getByTestId('intake-search');
      await items.first().waitFor();
      assert.equal(await items.count(), 20);
      await catalog.getByTestId('intake-more').click();
      assert.equal(await items.count(), 40);
      const id = 'zisttakhmir-kidilact-zinc';
      await search.fill(id);
      const row = catalog.getByTestId('intake-product-' + id);
      await row.waitFor();
      assert.equal(await items.count(), 1);
      await catalog.getByTestId('intake-category-iron').click();
      assert.equal(await search.inputValue(), id, 'Changing categories preserves query');
      assert.equal(await items.count(), 0);
      await catalog.getByTestId('intake-category-all').click();
      await row.waitFor();
      assert.equal(await row.getByText('در حال بازبینی', { exact: true }).count(), 1);
      const thumbnail = row.getByTestId('intake-photo-' + id);
      await thumbnail.click();
      const dialog = page.locator('#mano-packshot-' + id);
      await dialog.waitFor();
      assert.equal(await dialog.getAttribute('role'), 'dialog');
      const image = dialog.locator('img');
      await image.evaluate(async el => { await el.decode(); });
      assert.equal(await image.evaluate(el => el.naturalWidth), 640);
      assert.equal(await image.evaluate(el => el.naturalHeight), 640);
      assert.equal(await image.evaluate(el => new URL(el.src).origin), origin, 'Actual packshot is local, not hotlinked');
      const zoom = dialog.getByRole('button', { name: 'بزرگ‌نمایی جزئیات' });
      await zoom.click();
      assert.equal(await dialog.getByRole('button', { name: 'نمایش متناسب با صفحه' }).getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.equal(await thumbnail.evaluate(el => el === document.activeElement), true, 'Closing restores focus to photo trigger');
      await catalog.getByTestId('intake-reset').click();
      assert.equal(await search.inputValue(), '');
      assert.equal(await items.count(), 20);
      console.log(name + ': actual local photo, search, pagination, category filter, zoom and keyboard focus passed');
    } finally { await browser.close(); }
  }
} finally { server.kill(); }
