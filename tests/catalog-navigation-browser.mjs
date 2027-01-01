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

    await openRoute('symptoms', 'symptom-navigator-screen');
    const activeSymptom = page.getByTestId('symptom-current-flow');
    const beforeFilter = await activeSymptom.textContent();
    await page.getByTestId('symptom-category-breathing').click();
    assert.equal(await activeSymptom.textContent(), beforeFilter, 'Filtering symptoms cannot select a new clinical questionnaire');
    await page.getByTestId('symptom-flow-btn-cough').click();
    assert.notEqual(await activeSymptom.textContent(), beforeFilter);
    await page.getByTestId('symptom-jump-to-questions').click();
    assert.equal(await page.getByTestId('symptom-questions-heading').evaluate(el => el === document.activeElement), true);
    assert.ok(await page.getByTestId('symptom-emergency-guide-btn').isVisible());

    await openRoute('medicines', 'medicines-screen');
    const familyCatalog = page.getByTestId('family-medication-catalog');
    await familyCatalog.waitFor();
    assert.ok(await familyCatalog.getByRole('searchbox').isVisible());
    assert.equal(await page.getByTestId('g6pd-active-shield-card').isVisible(), false);
    await page.getByRole('button', { name: /تنظیمات ایمنی فاویسم/ }).click();
    assert.ok(await page.getByTestId('g6pd-active-shield-card').isVisible());
    await page.getByRole('button', { name: /تنظیمات ایمنی فاویسم/ }).click();
    await page.getByRole('button', { name: /راهنماها و ابزارهای دارویی/ }).click();
    const medicineSearch = page.getByRole('searchbox', { name: 'جست‌وجوی نام دارو' });
    await page.getByRole('button', {name:'جست‌وجو در فهرست داروها'}).click();
    assert.ok(await medicineSearch.evaluate(el => document.activeElement === el));
    await medicineSearch.waitFor();
    assert.equal(await medicineSearch.evaluate(input => Boolean(input.compareDocumentPosition(document.querySelector('[data-testid="scoped-photos-open"]')) & Node.DOCUMENT_POSITION_FOLLOWING)), true);
    assert.ok(await page.getByTestId('parent-medication-guard-banner').isVisible());
    const guide = page.getByTestId('medicines-screen');
    assert.equal(await guide.locator('.guide-group').count(), 6);
    await guide.getByTestId('med-form-filter-drops').click();
    const acet = guide.getByTestId('med-card-acetaminophen-pediatric');
    assert.equal(await acet.locator('.guide-art img').count(), 1);
    assert.doesNotMatch(await acet.innerText(), /شربت \/ سوسپانسیون/);
    await guide.getByTestId('med-form-filter-sachet_powder').click();
    assert.equal(await guide.locator('.guide-group button').count(), 1);
    const ors = guide.getByTestId('med-card-ors-oral-rehydration');
    const box = ors.getByRole('img', { name: /روزدارو/ });
    await box.scrollIntoViewIfNeeded();
    await box.evaluate(img => img.decode());
    assert.deepEqual(await box.evaluate(img => [img.naturalWidth, img.naturalHeight]), [1600, 1600]);
    await box.evaluate(img => img.dispatchEvent(new Event('error')));
    await ors.locator('.guide-sachet').waitFor();
    await guide.getByTestId('med-form-filter-drops').click();
    const drop = guide.getByTestId('med-card-acetaminophen-pediatric').locator('img');
    await drop.scrollIntoViewIfNeeded();
    await drop.evaluate(img => img.decode());
    assert.equal(await drop.evaluate(img => img.naturalWidth), 1600);
    assert.match(await drop.getAttribute('alt'), /قطره/);
    assert.equal(await guide.getByTestId('med-card-ibuprofen-pediatric').count(), 0);
    await guide.getByTestId('med-form-filter-spray').click();
    assert.equal(await guide.locator('.guide-group button').count(), 1);
    assert.match(await guide.locator('.guide-art img').getAttribute('alt'), /اسپری/);
    await guide.getByTestId('med-form-filter-all').click();
    const medicine = await openPhotos();
    await assertShelf(medicine, 'medicine');
    assert.equal(await page.getByTestId('verified-otc-packaging-gallery').count(), 0, 'Do not repeat legacy mixed packaging');
    await medicine.getByRole('searchbox').fill('نان HA2');
    assert.equal(await medicine.locator('figure').count(), 0, 'A formula query must not return a package in medicine');

    await openRoute('supplements-hygiene', 'supplements-hygiene-screen');
    await page.getByRole('button', { name: /راهنماها و سایر محصولات کودک/ }).click();
    await assertShelf(await openPhotos(), 'supplement');
    assert.ok(await page.getByTestId('quick-academy-link-multivitamin_drops').isVisible());
    await page.getByTestId('tab-formula').click();
    assert.equal(await page.getByTestId('supplements-academy-quick-links').count(), 0);
    assert.equal(await page.getByTestId('verified-infant-formula-guide-card').count(), 1);
    assert.equal(await page.getByTestId('verified-baby-cereals-gallery').count(), 0);
    const formula = await openPhotos();
    await assertShelf(formula, 'formula');
    await formula.getByRole('button', { name: 'شیر خشک تخصصی', exact: true }).click();
    await assertShelf(formula, 'special_formula');
    await page.getByTestId('tab-hygiene').click();
    const hygiene = await openPhotos();
    await assertShelf(hygiene, 'skin_care');
    await hygiene.getByRole('button', { name: 'دهان و دندان', exact: true }).click();
    await assertShelf(hygiene, 'oral_care');
    const generalCompare = page.getByRole('button', { name: /مرکز یکپارچه مقایسه محصولات و برندها/ });
    await generalCompare.click();
    await page.getByTestId('tab-formula').click();
    assert.equal(await generalCompare.count(), 0, 'Generic comparison must not leak across tabs');
    await page.getByTestId('tab-hygiene').click();
    assert.equal(await generalCompare.getAttribute('aria-expanded'), 'false');

    await openRoute('nutrition', 'nutrition-screen');
    assert.equal(await page.getByTestId('scoped-photos-open').count(), 0, 'The meal planner must not display formula packs');
    await page.getByTestId('nutrition-tab-food-cereal').click();
    assert.equal(await page.getByTestId('nutrition-family-guide').count(), 0);
    assert.equal(await page.getByTestId('verified-baby-cereals-gallery').count(), 1);
    await assertShelf(await openPhotos(), 'food');

    await openRoute('skin', 'skin-screen');
    const skinCompare = page.getByRole('button', { name: /مقایسه روش‌های محافظت از پوست/ });
    assert.equal(await skinCompare.getAttribute('aria-expanded'), 'false');
    await skinCompare.click();
    const skinComparison = page.getByTestId('scientific-product-comparison-section');
    await skinComparison.getByRole('heading', { name: 'مقایسه علمی مراقبت پوست' }).waitFor();
    assert.equal(await skinComparison.getByRole('tab').count(), 0);
    await assertShelf(await openPhotos(), 'skin_care');
    await page.getByTestId('skin-hygiene-catalog-btn').click();
    await page.waitForURL(url => url.hash === '#/supplements-hygiene?tab=hygiene');
    assert.equal(await page.getByTestId('tab-hygiene').getAttribute('aria-selected'), 'true');

    await openRoute('devices', 'devices-screen');
    assert.equal(await page.getByTestId('devices-academy-open').getAttribute('aria-expanded'), 'false');
    const devicePhotos = await openPhotos();
    await assertShelf(devicePhotos, 'care_device', false);
    await devicePhotos.getByTestId('atlas-care-device-guides').waitFor();
    const syringe = page.getByRole('button', { name: 'تمرین با سرنگ خوراکی', exact: true });
    const thermometer = page.getByRole('button', { name: 'تمرین با دماسنج', exact: true });
    assert.equal(await syringe.getAttribute('aria-expanded'), 'false');
    await syringe.click();
    assert.equal(await syringe.getAttribute('aria-expanded'), 'true');
    await thermometer.click();
    assert.equal(await syringe.getAttribute('aria-expanded'), 'false');
    assert.equal(await thermometer.getAttribute('aria-expanded'), 'true');
    const temperature = page.getByLabel('دمای تمرینی', { exact: true });
    await temperature.press('End');
    assert.equal(await page.locator('.practice-tube span').evaluate(el => el.style.transform), 'scaleX(1)');
    await temperature.press('Home');
    assert.equal(await page.locator('.practice-tube span').evaluate(el => el.style.transform), 'scaleX(0)');
    await page.getByRole('button', { name: 'مقایسه تجهیزات', exact: true }).click();
    const deviceComparison = page.getByTestId('scientific-product-comparison-section');
    await deviceComparison.getByRole('heading', { name: 'مقایسه علمی ابزارهای مراقبت خانگی' }).waitFor();
    assert.equal(await deviceComparison.getByRole('tab').count(), 2);
    assert.equal(await thermometer.getAttribute('aria-expanded'), 'false');

    await openRoute('devices?guide=multivitamin_drops', 'devices-screen');
    await page.getByTestId('academy-panel-multivitamin_drops').waitFor();
    assert.equal(await page.getByTestId('devices-academy-open').count(), 0);

    await openRoute('product-atlas', 'product-atlas-screen');
    assert.equal(await page.locator('.mano-reference-atlas-steps button').evaluateAll(nodes => new Set(nodes.map(el => el.offsetTop)).size), 1);
    const atlas = page.getByTestId('published-product-photos');
    await atlas.getByTestId('atlas-choose-category').waitFor();
    assert.equal(await atlas.getByTestId('atlas-public-results').count(), 0, 'Atlas landing must not load a mixed image wall');
    const examples = atlas.locator('.orbit-pack-examples a');
    assert.equal(await examples.count(), 4, 'Show the four curated package links on landing');
    const sampleImages = examples.locator('img');
    assert.equal(await sampleImages.count(), 4);
    await sampleImages.evaluateAll(images => Promise.all(images.map(image => image.decode())));
    assert.equal(await sampleImages.evaluateAll(images => images.every(img => img.naturalWidth === 1600)), true);
    const quick = atlas.locator('.orbit-pack-examples [data-compare-key]');
    const panel = page.getByTestId('atlas-comparison');
    assert.equal(await quick.count(), 4);
    await quick.first().click();
    await quick.last().click();
    assert.equal(await panel.locator('[data-atlas-choice]').count(), 0);
    assert.equal(await atlas.locator('.orbit-pack-examples').getByRole('button', {name: /مشاهده مقایسه/}).count(), 0);
    await page.getByRole('navigation', {name: 'مسیر دسترسی به محصولات'}).getByRole('button', {name: /مقایسه بسته‌ها \(۲\)/}).click();
    await panel.getByTestId('atlas-compare-differences').waitFor();
    assert.equal(await panel.getByLabel('دستهٔ مقایسه').inputValue(), 'supplement');
    assert.equal(await panel.getByTestId('atlas-compare-card').count(), 2);
    assert.match(await panel.getByTestId('atlas-compare-card').last().innerText(), /لیپوزوفر/);
    await panel.getByRole('button', {name:'پاک‌کردن انتخاب‌ها'}).click();
    assert.equal(await atlas.locator('.orbit-pack-examples [aria-pressed=true]').count(), 0);
    await panel.locator('summary').click();
    const scoped = atlas.getByTestId('atlas-quick-categories');
    await scoped.getByRole('button', { name: /^مکمل‌ها/ }).click();
    const photoGrid = atlas.getByTestId('atlas-public-results');
    await photoGrid.waitFor();
    assert.equal(await examples.count(), 0, 'Do not duplicate examples in category results');
    assert.ok(await photoGrid.locator('figure[data-photo-category="supplement"]').count());
    assert.equal(await photoGrid.locator('figure:not([data-photo-category="supplement"])').count(), 0);
    await atlas.getByRole('searchbox').fill('عبارت ناموجود آزمایشی');
    await scoped.getByRole('button', { name: 'پوست و بهداشت', exact: true }).click();
    assert.equal(await atlas.getByRole('searchbox').inputValue(), '');
    assert.equal(await scoped.getByRole('button', { name: 'پوست و بهداشت', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(await photoGrid.count(),0,'A main shelf shows aggregate catalogue results, not a mixed photo wall');
    const aggregate = atlas.getByTestId('atlas-catalog-results');
    assert.equal(await aggregate.evaluate(el=>el.open), true);
    assert.ok(await aggregate.locator('[data-atlas-result-category]').count());
    assert.equal(await aggregate.locator('[data-atlas-result-category="supplement"]').count(),0);
    await scoped.getByRole('button', { name: /^پوست [۰-۹]/ }).click();
    assert.equal(await scoped.getByRole('button', { name: /^پوست [۰-۹]/ }).getAttribute('aria-pressed'), 'true');
    assert.ok(await photoGrid.locator('figure[data-photo-category="skin_care"]').count());
    assert.equal(await photoGrid.locator('figure[data-photo-category="supplement"]').count(), 0);
    await atlas.getByRole('button', { name: 'پاک‌کردن فیلتر', exact: true }).click();
    assert.equal(await photoGrid.count(), 0);
    await openRoute('fever-dose', 'fever-dose-screen');
    const scale = page.getByTestId('empty-oral-syringe');
    await page.getByRole('button', { name: 'بزرگ‌نمایی درجه‌ها' }).click();
    assert.ok(await scale.evaluate(el => el.scrollWidth > el.clientWidth));
    assert.equal(await page.getByTestId('educational-syringe-scale').count(), 0);
    await page.getByRole('button', { name: 'نمای کامل سرنگ' }).click();
    assert.ok(await scale.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await openRoute('my-child', 'my-child-screen');
    await page.getByTestId('child-overview-edit-btn').click();
    const meds = page.getByTestId('child-current-meds-input');
    await meds.fill('نمونه تست');
    const picker = page.getByTestId('profile-pack-picker');
    await picker.locator('summary').click();
    await picker.locator('select').selectOption('supplement');
    await picker.getByRole('searchbox').fill('لیپوزوفر');
    const sample = picker.getByRole('button', { name: 'قطره آهن لیپوزوفر بنیان سلامت کسری', exact: true });
    await sample.click();
    assert.equal(await meds.inputValue(), 'نمونه تست\nقطره آهن لیپوزوفر بنیان سلامت کسری');
    await page.getByTestId('child-profile-save-btn').click();
    const shelf = page.locator('.profile-pack-summary');
    await shelf.waitFor();
    await page.getByText("مشخصات کودک در حافظه همین دستگاه ذخیره شد.", { exact: true }).first().waitFor();
    await page.reload();
    await shelf.waitFor();
    assert.equal(await shelf.locator('li').count(), 2);
    assert.equal(await shelf.locator('img').count(), 1);
    assert.equal(await shelf.locator('figcaption').innerText(), '۲');
    await shelf.locator('img').evaluate(img => img.decode());
    assert.equal(await shelf.locator('img').getAttribute('alt'), 'قطره آهن لیپوزوفر بنیان سلامت کسری');
    assert.ok(await shelf.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await shelf.locator('img').evaluate(img=>img.dispatchEvent(new Event('error')));
    await shelf.getByText('تصویر بارگیری نشد',{exact:true}).waitFor();
    assert.equal(await shelf.locator('figcaption').innerText(),'۲');
    assert.equal(await shelf.locator('li').count(),2);

    // Use a fresh tab for direct deep links and comparison from the atlas landing.
    const mobile = await context.newPage();
    await mobile.goto(origin + '/?autostart=1#/product-atlas/family%3Anan-comfort');
    const sizeLabel = mobile.getByText('حجم یا اندازه بسته', { exact: true }).first();
    await sizeLabel.waitFor({ state: 'attached' });
    const grams = /(?:400|۴۰۰)\s*گرم/;
    assert.match(await sizeLabel.evaluate(el => el.nextElementSibling.textContent), grams);
    assert.match(await mobile.locator('[aria-label="مشخصات بسته و سازنده"]').first().textContent(), grams);

    await mobile.goto(origin + '/?autostart=1#/product-atlas');
    const compare = mobile.getByTestId('atlas-comparison');
    await compare.locator('summary').waitFor();
    await mobile.keyboard.press('Escape');
    if (!await compare.evaluate(el => el.open)) await compare.locator('summary').click();
    for (const key of ['family:nystatin-kimazi', 'family:nystat-jaber']) {
      await compare.getByPlaceholder('نام، برند یا غلظت').fill('نیستاتین');
      await compare.locator('[data-atlas-choice="' + key + '"]').click();
    }
    await compare.getByRole('button', { name: 'مشاهده نتیجهٔ مقایسه', exact: true }).click();
    const results = compare.getByTestId('atlas-difference-first-results');
    await results.waitFor();
    const identities = await results.getByTestId('atlas-compare-selected-identity').allInnerTexts();
    assert.equal(identities.length, 2);
    assert.match(identities[0], /کیمازی/);
    assert.match(identities[1], /جابر/);
    for (const title of identities) assert.match(title, /(?:12|۱۲)\s*(?:mL|میلی[‌ ]*لیتر)/i);
    const copy = await results.innerText();
    assert.doesNotMatch(copy, /حجم بسته نامعلوم/);
    assert.doesNotMatch(copy, /تفاوت‌های ثبت‌شده:[^\n]*حجم یا اندازه بسته/);
    await mobile.close();
  } finally {
    await context.close();
  }
}

export async function verifyAtlasNarrowViewports(browser, origin) {
  for (const width of [320,360,430]) {
    const context = await browser.newContext({locale:'fa-IR',viewport:{width,height:844}});
    try {
      const page = await context.newPage();
      await page.goto(origin+'/?autostart=1#/product-atlas');
      const scoped = page.getByTestId('atlas-quick-categories');
      await scoped.waitFor();
      assert.equal(await scoped.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true, 'Atlas controls fit '+width);
      assert.equal(await scoped.getByRole('button',{name:'همه محصولات'}).getAttribute('aria-pressed'),'true');
      await scoped.getByRole('button',{name:'تغذیه و رشد',exact:true}).click();
      assert.equal(await scoped.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true, 'Nutrition shelf fits '+width);
      const leaf = scoped.getByRole('button',{name:/^شیر خشک معمولی/});
      const leafId = await leaf.getAttribute('data-atlas-leaf');
      assert.ok(leafId);
      const stableLeaf = scoped.locator('[data-atlas-leaf="'+leafId+'"]');
      await stableLeaf.click();
      assert.equal(await stableLeaf.getAttribute('aria-pressed'),'true');
      const preview = stableLeaf.locator('img');
      if(await preview.count()) {
        await preview.evaluate(img=>img.dispatchEvent(new Event('error')));
      }
      await stableLeaf.getByText('نمونه تصویری موجود نیست',{exact:true}).waitFor();
    } finally { await context.close(); }
  }
}
