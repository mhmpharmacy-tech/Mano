import assert from 'node:assert/strict';

export async function verifyScopedCatalogNavigation(browser, origin) {
  const context = await browser.newContext({ locale: 'fa-IR', viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    const openRoute = async (route, screenId) => {
      await page.goto(`${origin}/?autostart=1#/${route}`);
      await page.getByTestId(screenId).waitFor();
    };
    const openPhotos = async () => {
      const trigger = page.getByTestId('scoped-photos-open');
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      assert.equal(await page.getByTestId('scoped-package-gallery').count(), 0, 'A collapsed gallery must not mount its images');
      await trigger.click();
      return page.getByTestId('scoped-package-gallery');
    };
    const assertShelf = async (root, category, requirePhotos = true) => {
      const gallery = root.getByTestId('published-product-photos');
      await gallery.waitFor();
      assert.equal(await gallery.getAttribute('data-photo-category'), category);
      const photos = await gallery.locator('figure[data-photo-category]').evaluateAll(nodes => nodes.map(node => node.dataset.photoCategory));
      if (requirePhotos) assert.ok(photos.length, `Expected photos in ${category}`);
      assert.ok(photos.every(value => value === category), `Cross-category package leaked into ${category}`);
    };

    await openRoute('medicines', 'medicines-screen');
    const medicine = await openPhotos();
    await assertShelf(medicine, 'medicine');
    assert.equal(await page.getByTestId('verified-otc-packaging-gallery').count(), 0, 'Do not repeat legacy mixed packaging');
    await medicine.getByRole('searchbox').fill('نان HA2');
    assert.equal(await medicine.locator('figure').count(), 0, 'A formula query must not return a package in medicine');

    await openRoute('supplements-hygiene', 'supplements-hygiene-screen');
    await assertShelf(await openPhotos(), 'supplement');
    await page.getByTestId('tab-formula').click();
    const formula = await openPhotos();
    await assertShelf(formula, 'formula');
    await formula.getByRole('button', { name: 'شیر خشک تخصصی', exact: true }).click();
    await assertShelf(formula, 'special_formula');
    await page.getByTestId('tab-hygiene').click();
    const hygiene = await openPhotos();
    await assertShelf(hygiene, 'skin_care');
    await hygiene.getByRole('button', { name: 'دهان و دندان', exact: true }).click();
    await assertShelf(hygiene, 'oral_care');

    await openRoute('nutrition', 'nutrition-screen');
    assert.equal(await page.getByTestId('scoped-photos-open').count(), 0, 'The meal planner must not display formula packs');
    await page.getByTestId('nutrition-tab-food-cereal').click();
    await assertShelf(await openPhotos(), 'food');

    await openRoute('skin', 'skin-screen');
    await assertShelf(await openPhotos(), 'skin_care');
    await openRoute('devices', 'devices-screen');
    const devicePhotos = await openPhotos();
    await assertShelf(devicePhotos, 'care_device', false);
    await devicePhotos.getByTestId('atlas-care-device-guides').waitFor();
    const syringe = page.getByRole('button', { name: 'تمرین با سرنگ خوراکی', exact: true });
    const thermometer = page.getByRole('button', { name: 'تمرین با دماسنج', exact: true });
    assert.equal(await syringe.getAttribute('aria-expanded'), 'true');
    await thermometer.click();
    assert.equal(await syringe.getAttribute('aria-expanded'), 'false');
    assert.equal(await thermometer.getAttribute('aria-expanded'), 'true');

    await openRoute('product-atlas', 'product-atlas-screen');
    const atlas = page.getByTestId('published-product-photos');
    await atlas.getByTestId('atlas-choose-category').waitFor();
    assert.equal(await atlas.getByTestId('atlas-public-results').count(), 0, 'Atlas landing must not load a mixed image wall');
    const scoped = atlas.getByTestId('atlas-quick-categories');
    await scoped.getByRole('button', { name: /^مکمل‌ها/ }).click();
    const photoGrid = atlas.getByTestId('atlas-public-results');
    await photoGrid.waitFor();
    assert.ok(await photoGrid.locator('figure[data-photo-category="supplement"]').count());
    assert.equal(await photoGrid.locator('figure:not([data-photo-category="supplement"])').count(), 0);
    await atlas.getByRole('button', { name: 'پاک‌کردن فیلتر', exact: true }).click();
    assert.equal(await photoGrid.count(), 0);
  } finally {
    await context.close();
  }
}
