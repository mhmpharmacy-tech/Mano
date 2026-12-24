import assert from 'node:assert/strict';

/** Exercise the magazine through the production entry with an isolated profile. */
export async function verifyMagazine(browser, origin) {
  const context = await browser.newContext({ viewport: { width: 360, height: 820 }, locale: 'fa-IR' });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/?autostart=1#/topics', { waitUntil: 'networkidle' });
    const magazine = page.getByTestId('topics-screen');
    await magazine.waitFor();
    await page.getByRole('region', { name: 'مطلب منتخب مجله' }).waitFor();
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(await overflow() < 3, 'Magazine must fit a narrow viewport');
    const search = magazine.getByRole('searchbox');
    await search.fill('خواب');
    await magazine.getByRole('heading', { name: /خواب ایمن/ }).waitFor();
    await search.fill('zzqxv93751');
    await magazine.getByRole('button', { name: 'پاک کردن فیلترها' }).click();
    assert.equal(await search.inputValue(), '');
    const age = magazine.getByTestId('topics-match-child-age-chip');
    await age.click();
    assert.equal(await age.getAttribute('aria-pressed'), 'true');
    await magazine.getByRole('button', { name: /سن کودک را در پرونده ثبت کنید/ }).waitFor();
    await age.click();
    const lead = page.getByRole('region', { name: 'مطلب منتخب مجله' });
    // The featured article can change when more reviewed guides are published.
    const featuredTitle = (await lead.getByRole('heading', { level: 2 }).innerText()).trim();
    assert.ok(featuredTitle, 'The editorial spotlight must name an article');
    await lead.getByRole('button', { name: 'مطالعه مطلب' }).click();
    const detail = page.getByTestId('topic-detail-screen');
    await detail.waitFor();
    await detail.getByRole('heading', { level: 1, name: featuredTitle, exact: true }).waitFor();
    const bookmark = detail.getByRole('button', { name: 'ذخیره', exact: true });
    await bookmark.click();
    assert.equal(await detail.getByRole('button', { name: 'نشان‌شده' }).getAttribute('aria-pressed'), 'true');
    await detail.getByRole('button', { name: 'مقالات', exact: true }).click();
    await magazine.waitFor();
    await magazine.getByRole('button', { name: 'ذخیره‌شده‌ها' }).click();
    assert.equal(await lead.count(), 0, 'Saved-only view must hide the editorial spotlight');
    await magazine.getByRole('heading', { level: 2, name: featuredTitle, exact: true }).waitFor();
    assert.ok(await overflow() < 3, 'Saved magazine cards must fit a narrow viewport');
    await page.setViewportSize({ width: 1280, height: 800 });
    assert.ok(await overflow() < 3, 'Magazine must fit a desktop viewport');
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}
