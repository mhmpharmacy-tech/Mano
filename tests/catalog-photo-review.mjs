import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
      const page = await browser.newPage({ acceptDownloads: true, viewport: { width: 375, height: 812 }, locale: 'fa-IR', reducedMotion: 'reduce' });
      await page.addInitScript(() => {
        if (!sessionStorage.getItem('__mano_photo_review_seeded')) {
          const staleKey = 'probiotics/zisttakhmir-kidilact-zinc/' + '0'.repeat(64);
          localStorage.setItem('mano.catalog.photo-review.v2', JSON.stringify({
            schemaVersion: 1, status: 'draft_only',
            decisions: { [staleKey]: { status: 'matched', nameConfirmed: true, detailConfirmed: true, note: 'stale image checksum', reviewedAt: new Date().toISOString() } },
          }));
          sessionStorage.setItem('__mano_photo_review_seeded', '1');
        }
      });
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
      assert.match(await catalog.getByTestId('photo-review-status-' + id).textContent(), /هنوز بررسی نشده/, 'A decision for a different image checksum must not carry over');
      assert.match(await catalog.getByTestId('photo-review-reviewed-count').textContent(), /۰ از ۹۷|0 از 97/);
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
      const matchButton = catalog.getByTestId('photo-review-match-' + id);
      await matchButton.waitFor();
      assert.equal(await matchButton.isDisabled(), true, 'Visual match requires both identity checks');
      await catalog.getByTestId('photo-review-check-name-' + id).check();
      await catalog.getByTestId('photo-review-check-detail-' + id).check();
      await catalog.getByTestId('photo-review-note-' + id).fill('نام و مشخصه قابل مشاهده با رکورد تطبیق داده شد');
      assert.equal(await matchButton.isEnabled(), true);
      await matchButton.click();
      assert.match(await catalog.getByTestId('photo-review-status-' + id).textContent(), /تطبیق ظاهری ثبت شده/);
      assert.match(await catalog.getByTestId('photo-review-reviewed-count').textContent(), /۱ از ۹۷|1 از 97/);
      const registry = JSON.parse(await readFile('src/data/catalog-review/photo-candidates.json', 'utf8'));
      const currentCandidate = registry.candidates.find(item => item.id === id);
      assert.ok(currentCandidate, 'The searched product must have a staged image candidate');
      const currentDecisionKey = currentCandidate.category + '/' + id + '/' + currentCandidate.sha256;
      await page.waitForFunction(key => {
        try {
          const stored = JSON.parse(localStorage.getItem('mano.catalog.photo-review.v2') || '{}');
          return stored.decisions?.[key]?.status === 'matched';
        } catch { return false; }
      }, currentDecisionKey);
      await page.reload({ waitUntil: 'networkidle' });
      const reloadedCatalog = page.getByTestId('catalog-intake-review');
      await reloadedCatalog.locator('summary').click();
      await reloadedCatalog.getByTestId('intake-search').fill(id);
      assert.match(await reloadedCatalog.getByTestId('photo-review-status-' + id).textContent(), /تطبیق ظاهری ثبت شده/);
      const downloadPromise = page.waitForEvent('download');
      await reloadedCatalog.getByTestId('photo-review-export').click();
      const download = await downloadPromise;
      assert.equal(download.suggestedFilename(), 'mano-package-photo-review-draft.json');
      const report = JSON.parse(await readFile(await download.path(), 'utf8'));
      const candidateRegistry = JSON.parse(await readFile('src/data/catalog-review/photo-candidates.json', 'utf8'));
      const approvalManifest = JSON.parse(await readFile('src/data/catalog-review/photo-approvals.json', 'utf8'));
      assert.equal(candidateRegistry.candidates.length, 97);
      assert.deepEqual(approvalManifest.approved, [], 'A visual-review draft must not alter production photo approvals');
      assert.equal(report.status, 'visual_review_draft_only');
      assert.equal(report.approvedForProduction, false);
      assert.equal(report.reviewedCount, 1);
      const exported = report.decisions.find(item => item.productId === id);
      assert.equal(exported.status, 'matched');
      assert.equal(exported.productNameFa, 'ساشه کیدی لاکت زینک زیست تخمیر (۱۵ عددی)');
      assert.match(exported.imageSha256, /^[a-f0-9]{64}$/);
      assert.equal(exported.imageSha256, currentCandidate.sha256, 'Export must identify the exact reviewed image bytes');
      assert.equal(exported.checks.nameAndBrand, true);
      assert.equal(exported.checks.formOrStrength, true);
      await reloadedCatalog.getByTestId('intake-reset').click();
      assert.equal(await search.inputValue(), '');
      assert.equal(await items.count(), 20);
      console.log(name + ': actual local photo, search, pagination, category filter, zoom and keyboard focus passed');
    } finally { await browser.close(); }
  }
} finally { server.kill(); }
