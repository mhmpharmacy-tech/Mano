import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { verifyMagazine } from "./magazine-browser.mjs";
import { verifyScopedCatalogNavigation, verifyAtlasNarrowViewports } from "./catalog-navigation-browser.mjs";

const browserName = process.env.MANO_BROWSER || "chromium";
const browserType = new Map([["chromium", chromium], ["firefox", firefox], ["webkit", webkit]]).get(browserName);
assert.ok(browserType, "MANO_BROWSER must be chromium, firefox or webkit");

const projectDir = fileURLToPath(new URL("../", import.meta.url));
const portReservation = createServer();
portReservation.listen(0, "127.0.0.1");
await once(portReservation, "listening");
const port = portReservation.address().port;
await new Promise((resolve, reject) => portReservation.close(err => err ? reject(err) : resolve()));
const origin = `http://127.0.0.1:${port}`;
const serverOnlyToken = "ci-server-only-token-must-never-reach-browser-8d85a1d0";
const server = spawn(process.execPath, ["--import", "tsx", "server.ts"], {
  cwd: projectDir,
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: String(port),
    MANO_NO_LISTEN: "0",
    MANO_CLINICAL_SERVICE_ENABLED: "false",
    MANO_GATEWAY_ACCESS_TOKEN: serverOnlyToken,
    GEMINI_API_KEY: "",
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverOutput = "";
server.stdout.on("data", data => { serverOutput += data.toString(); });
server.stderr.on("data", data => { serverOutput += data.toString(); });

async function waitForServer() {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw Error(`Production server exited: ${serverOutput}`);
    try {
      const response = await fetch(`${origin}/api/health`);
      if (response.ok) return;
    } catch { /* Server may still be starting. */ }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw Error(`Production server did not become ready: ${serverOutput}`);
}

async function assertNoPageOverflow(page, name) {
  const diagnostic = await page.evaluate(() => {
    const root = document.documentElement;
    const overflow = root.scrollWidth - root.clientWidth;
    const offenders = overflow >= 3 ? Array.from(document.querySelectorAll('body *')).filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.left < -2 || r.right > root.clientWidth + 2) && getComputedStyle(el).visibility !== 'hidden';
    }).slice(0, 24).map(el => {
      const r = el.getBoundingClientRect();
      return {tag: el.tagName, testId: el.getAttribute('data-testid'), class: el.getAttribute('class')?.slice(0, 180), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width)};
    }) : [];
    return {overflow, offenders};
  });
  assert.ok(diagnostic.overflow < 3, `${name}: unexpected horizontal overflow (${diagnostic.overflow}px); elements: ${JSON.stringify(diagnostic.offenders)}`);
}

async function verifyGuestPreviewScreen(browser){
  const guest=await browser.newContext({viewport:{width:360,height:800},locale:'fa-IR'});
  try{
    const page=await guest.newPage(),locator='A'.repeat(43);
    let authorized=false,enabled=false,beginCount=0;
    await page.route('**/api/care/auth/guest/**',async route=>{
      const step=new URL(route.request().url()).pathname.split('/').pop();
      let status=200,body={};
      if(step==='options')body={enabled};
      else if(step==='begin'){beginCount++;body={expiresIn:300};}
      else if(step==='finish'){authorized=route.request().postDataJSON().code==='12345678';status=authorized?200:401;body={ok:authorized};}
      else if(step==='view'){status=authorized?200:401;body=authorized?{card:{medicine:'Synthetic medication fixture',strength:'Synthetic strength',instructions:'Synthetic fixture direction',followUp:'Synthetic follow-up',issuerLabel:'Synthetic pharmacist',issuedAt:'2026-01-01',patientSnapshot:{ageMonths:36,weightGrams:10000,ageDate:'2026-01-01',weightDate:'2026-01-01'}}}:{code:'GUEST_UNAVAILABLE'};}
      else if(step==='leave'){authorized=false;body={ok:true};}
      await route.fulfill({status,contentType:'application/json',headers:{'Cache-Control':'no-store'},body:JSON.stringify(body)});
    });
    const target=origin+'/#/guest-care?invite='+locator;
    await page.goto(target);
    await page.getByText('مشاهدهٔ مهمان فعلاً در دسترس نیست.',{exact:false}).waitFor();
    assert.equal(await page.getByTestId('guest-private-card').count(),0);
    enabled=true;await page.reload();
    await page.getByRole('button',{name:'ارسال کد مشاهده'}).waitFor();
    assert.equal(await page.getByTestId('guest-private-card').count(),0);
    await page.getByRole('button',{name:'ارسال کد مشاهده'}).click();
    await page.getByLabel('کد ۸ رقمی پیامک').fill('۱۲۳۴۵۶۷۸');
    await page.getByRole('button',{name:'مشاهده دستور'}).click();
    await page.getByTestId('guest-private-card').waitFor();
    await page.getByText('Synthetic fixture direction',{exact:true}).waitFor();
    assert.equal(beginCount,1);
    assert.ok(!(await page.evaluate(()=>JSON.stringify(Object.values(localStorage))+JSON.stringify(Object.values(sessionStorage)))).includes('Synthetic medication fixture'));
    await assertNoPageOverflow(page,'Guest preview mobile');
    await page.screenshot({path:'web-artifacts/guest-preview-synthetic-360.png',fullPage:true});
    await page.getByRole('button',{name:'ساخت حساب یا ورود (اختیاری)'}).click();
    await page.waitForURL(/#\/family-login$/);
    assert.equal(await page.getByTestId('guest-private-card').count(),0);
    console.log('Guest preview browser: disabled default, synthetic OTP, card only after proof, optional account, 360px reflow.');
  }finally{await guest.close();}
}

async function openRoute(page, routeName, testId) {
  await page.evaluate(route => { window.location.hash = `/${route}`; }, routeName);
  if (testId) await page.getByTestId(testId).waitFor({ state: "visible" });
}

// Reproduce a stale tab after an update: the old lazy route asset no longer
// loads. Recovery must keep navigation available and preserve the deep link.
async function verifyLazyRouteFailureRecovery(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "fa-IR" });
  try {
    const page = await context.newPage();
    const chunk = /\/assets\/SupplementsHygieneScreen-[^/]+\.js(?:\?.*)?$/;
    let blocked = 0;
    await page.route(chunk, async route => { blocked++; await route.abort("failed"); });
    await page.goto(`${origin}/?autostart=1`, { waitUntil: "networkidle" });
    await page.getByTestId("home-screen").waitFor({ state: "visible" });
    await page.getByTestId("open-hub-drawer-btn").click();
    await page.getByTestId("toolbar-supplement-rec_probiotic").click();
    await page.getByTestId("route-load-error").waitFor({ state: "visible" });
    assert.ok(blocked > 0, "The test must actually fail a lazy route asset");
    assert.match(page.url(), /#\/supplements-hygiene\?guide=supp_probiotic$/);
    assert.ok(await page.getByRole("button", { name: "خانه", exact: true }).first().isVisible(), "App shell must remain usable");
    await assertNoPageOverflow(page, "Route load failure desktop");
    await page.getByTestId("route-load-home").click();
    await page.getByTestId("home-screen").waitFor({ state: "visible" });
    // React.lazy may retain the failed promise until a full document reload.
    await openRoute(page, "supplements-hygiene?guide=supp_probiotic", "route-load-error");
    await page.unroute(chunk);
    await page.getByTestId("route-load-retry").click();
    await page.getByTestId("dedicated-category-hub-supp_probiotic").waitFor({ state: "visible" });
    assert.equal(await page.getByTestId("route-load-error").count(), 0);
    assert.match(page.url(), /#\/supplements-hygiene\?guide=supp_probiotic$/);
    await page.getByTestId("open-supplement-variant-var_prob_pedilact").click();
    await page.getByTestId("supplement-variant-page-var_prob_pedilact").waitFor({ state: "visible" });
  } finally {
    await context.close();
  }
}

// Open the actual accessible disclosure, not a hidden control or forced click.
async function openChildDisclosure(page, title) {
  const summary = page.locator("details > summary, button[aria-expanded][aria-controls]").filter({ hasText: title });
  await summary.waitFor({ state: "visible" });
  assert.equal(await summary.count(), 1, "Expected a single child-data disclosure");
  const isOpen = () => summary.evaluate(element => element.tagName === "SUMMARY" ? element.parentElement.open : element.getAttribute("aria-expanded") === "true");
  if (!(await isOpen())) await summary.click();
  assert.equal(await isOpen(), true);
  if (await summary.getAttribute("aria-controls")) {
    assert.equal(await summary.evaluate(element => {
      const content = document.getElementById(element.getAttribute("aria-controls"));
      return !!content && !content.inert && content.getAttribute("aria-hidden") === "false";
    }), true, "Expanded disclosure content must be accessible");
  }
}

async function savedSnapshot(page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null"));
}

async function waitForSavedAge(page, age) {
  await page.waitForFunction(expected => {
    const state = JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null");
    return state?.childProfile?.ageMonthsExact === expected;
  }, age);
}

async function recordedTime(page) {
  return page.evaluate(() => {
    const now = new Date(Date.now() - 60_000);
    const pad = number => String(number).padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  });
}

async function assertShortScreenModal(page, dialog, { requireScroll = true } = {}) {
  const rect = await dialog.boundingBox();
  const viewport = page.viewportSize();
  assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= viewport.width + 1 && rect.y + rect.height <= viewport.height + 1, "The modal panel must fit the short viewport");
  if (requireScroll) assert.equal(await dialog.evaluate(element => element.scrollHeight > element.clientHeight), true, "Long modal content must remain scrollable");
  assert.equal(await page.locator("#root").evaluate(element => element.inert), true);
  assert.equal(await page.evaluate(() => document.body.style.overflow), "hidden");
  await dialog.evaluate(panel => {
    const controls = [...panel.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length);
    controls.at(-1).focus();
  });
  await page.keyboard.press("Tab");
  assert.equal(await dialog.evaluate(panel => document.activeElement === [...panel.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].find(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length)), true);
  await page.keyboard.press("Shift+Tab");
  assert.equal(await dialog.evaluate(panel => document.activeElement === [...panel.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length).at(-1)), true);
}

async function verifyIronProductDesign(browser) {
  const context = await browser.newContext({ viewport: { width: 320, height: 820 }, locale: 'fa-IR' });
  try {
    const page = await context.newPage();
    await page.goto(`${origin}/?autostart=1`, { waitUntil: 'networkidle' });
    await page.getByTestId('home-screen').waitFor();
    // Owner-provided packaging references, not clinical advice or cross-variant substitution.
    await openRoute(page, 'supplements-hygiene?guide=supp_zinc_multi&variant=var_multi_adzir', 'supplement-variant-page-var_multi_adzir');
    const adzir = page.getByTestId('supplement-variant-page-var_multi_adzir').getByTestId('owner-supplement-card-photo');
    await adzir.locator('img').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('[data-testid="owner-supplement-card-photo"] img')?.naturalWidth === 1600);
    assert.match(await adzir.textContent(), /آدزیر.*۳۰ میلی‌لیتر/);
    await openRoute(page, 'supplements-hygiene?guide=supp_food_cereal&variant=var_food_gainup_pediatric', 'supplement-variant-page-var_food_gainup_pediatric');
    const gain = page.getByTestId('supplement-variant-page-var_food_gainup_pediatric');
    const cover = gain.getByTestId('owner-supplement-card-photo');
    await cover.locator('img').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('[data-testid="owner-supplement-card-photo"] img')?.naturalWidth === 1600);
    assert.match(await cover.textContent(), /موزی.*نمونهٔ یکی از طعم‌ها/);
    const variants = gain.getByTestId('supplement-pack-flavors');
    await variants.locator('summary').press('Enter');
    assert.equal(await variants.evaluate(el => el.open), true);
    assert.equal(await variants.locator('img').count(), 5);
    assert.equal(new Set(await variants.locator('img').evaluateAll(imgs => imgs.map(img => img.getAttribute('src')))).size, 5);
    await assertNoPageOverflow(page, '320px GainUp pack references');
    await openRoute(page, 'supplements-hygiene?guide=supp_food_cereal&variant=var_food_pediasure_complete', 'supplement-variant-page-var_food_pediasure_complete');
    const completePhoto = page.getByTestId('supplement-variant-page-var_food_pediasure_complete').getByTestId('owner-supplement-card-photo');
    await completePhoto.locator('img').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('[data-testid="owner-supplement-card-photo"] img')?.naturalWidth === 1600);
    assert.match(await completePhoto.textContent(), /کامپلیت وانیلی ابوت ۹۰۰ گرم.*بسته‌بندی خارجی.*Smart Choice FSMP نیست/);
    await openRoute(page, 'supplements-hygiene?guide=supp_vit_ad_d3&variant=var_vit_ad_hph', 'supplement-variant-page-var_vit_ad_hph');
    const hph = page.getByTestId('supplement-variant-page-var_vit_ad_hph').getByTestId('product-photo-published');
    await hph.locator('img').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('[data-testid="product-photo-published"] img')?.naturalWidth === 1600);
    assert.match(await hph.locator('img').getAttribute('src'), /normalized-display\/858540d284/);
    // A failed derivative must recover only its own registered, unflagged source.
    const hphDerivative = '**/normalized-display/858540d2849907216babfb9422e5b959ac2aea1c3e9ddf2fbccd75c9a55703d5.webp';
    await page.route(hphDerivative, route => route.abort());
    try {
      await page.reload({waitUntil:'networkidle'});
      const recovered = page.getByTestId('supplement-variant-page-var_vit_ad_hph').getByTestId('product-photo-published').locator('img');
      await recovered.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => {
        const img = document.querySelector('[data-testid="product-photo-published"] img');
        return img?.getAttribute('src')?.includes('/published-products/858540d284') && img.naturalWidth > 0;
      });
      assert.match(await recovered.getAttribute('src'), /published-products\/858540d284/);
    } finally {
      await page.unroute(hphDerivative);
    }
    // Formula: lactose-free does not remove the allergy warning.
    const formulaVariant = 'var_form_bebelac_lf';
    await openRoute(page, 'supplements-hygiene?guide=supp_formula&variant='+formulaVariant, 'supplement-variant-page-'+formulaVariant);
    const formula = page.getByTestId('supplement-variant-page-'+formulaVariant);
    await formula.getByRole('heading',{name:/ببلاک LF/}).first().waitFor();
    assert.equal(await formula.getByTestId('formula-product-audience').getAttribute('aria-expanded'),'false');
    assert.equal(await formula.getByTestId('formula-product-use').getAttribute('aria-expanded'),'false');
    const allergy = formula.getByTestId('variant-overlap-warning');
    await allergy.waitFor({state:'visible'});
    assert.match(await allergy.textContent(),/آلرژی به پروتئین شیر گاو/);
    assert.equal(await allergy.evaluate(el=>Boolean(el.closest('[hidden], [aria-hidden="true"], details:not([open])'))),false,'Allergy warning is not inside a collapsed panel');
    await assertNoPageOverflow(page, '320px lactose-free formula detail');
    // Iron pilot: test real deep links, mobile disclosures, and deliberate selection.
    await openRoute(page, 'supplements-hygiene?guide=supp_iron&variant=var_iron_ferrofort', 'supplement-variant-page-var_iron_ferrofort');
    const ironPage = page.getByTestId('supplement-variant-page-var_iron_ferrofort');
    const ingredients = ironPage.getByTestId('iron-product-ingredients');
    assert.equal(await ingredients.getAttribute('aria-expanded'), 'false');
    assert.equal(await ironPage.getByTestId('iron-product-use').getAttribute('aria-expanded'), 'false');
    assert.equal(await ironPage.getByTestId('iron-product-faq').getAttribute('aria-expanded'), 'false');
    assert.ok(await ironPage.getByTestId('variant-overlap-warning').isVisible());
    await ingredients.press('Enter');
    assert.equal(await ingredients.getAttribute('aria-expanded'), 'true');
    await assertNoPageOverflow(page, '320px iron detail');
    await ironPage.getByTestId('supplement-variant-back').click();
    const ironHub = page.getByTestId('dedicated-category-hub-supp_iron');
    await ironHub.getByRole('button', { name: 'مقایسه برندهای این دسته', exact: true }).click();
    const names = ironHub.getByTestId('iron-name-picker');
    await names.waitFor();
    const result = ironHub.getByTestId('iron-comparison-results');
    assert.equal(await result.count(), 0, 'No default pair is compared');
    const search = names.getByTestId('iron-compare-search');
    await search.fill('zzzznonexistent');
    assert.equal(await names.getByRole('status').isVisible(), true);
    await search.fill('');
    const firstChoice = names.getByTestId('visual-compare-left-var_iron_ferrofort');
    const duplicate = names.getByTestId('visual-compare-right-var_iron_ferrofort');
    await firstChoice.click();
    assert.equal(await result.count(), 0, 'One selected product does not start a comparison');
    assert.equal(await duplicate.isDisabled(), true);
    await names.getByTestId('visual-compare-right-var_iron_sideral').click();
    await result.waitFor();
    assert.match(await result.innerText(), /مقدار ترکیبات فقط در صفحه/);
    await assertNoPageOverflow(page, '320px iron comparison');
    await page.setViewportSize({ width: 1024, height: 900 });
    await assertNoPageOverflow(page, '1024px iron comparison');
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    console.log('Iron product details and image-first comparison passed at mobile and desktop widths.');
  } finally {
    await context.close();
  }
}

async function verifyRemainingFormDialogs(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 320, height: 480 }, locale: "fa-IR", reducedMotion: "reduce" });
  context.setDefaultTimeout(12_000);
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`${origin}/?autostart=1`, { waitUntil: "networkidle" });

  await openRoute(page, "my-child", "my-child-screen");
  const tempTrigger = page.getByTestId("timeline-add-temp-btn");
  await tempTrigger.click();
  const temperature = page.locator("#mano-temperature-entry-dialog");
  await temperature.waitFor();
  assert.equal(await temperature.locator("h3").evaluate(element => element === document.activeElement), true, "A new temperature form must initially announce its heading");
  await page.getByTestId("timeline-temp-input").fill("37.3");
  await page.getByLabel("ثبت‌کننده دما (اختیاری)", { exact: true }).fill("qa-caregiver-draft");
  await page.getByLabel("یادداشت دما (اختیاری)", { exact: true }).fill("qa-temperature-draft");
  await page.mouse.click(2, 2);
  assert.ok(await temperature.isVisible(), "A backdrop click must not discard unsaved temperature input");
  assert.equal(await page.getByTestId("timeline-temp-input").inputValue(), "37.3");
  await page.keyboard.press("Control+k");
  assert.equal(await page.locator("#mano-search-dialog").count(), 0, "Global search must not obscure an entry form");
  await assertShortScreenModal(page, temperature);
  await page.screenshot({ path: "web-artifacts/temperature-entry-dialog-short.png" });
  await page.keyboard.press("Escape");
  await temperature.waitFor({ state: "hidden" });
  assert.equal(await tempTrigger.evaluate(element => element === document.activeElement), true);
  assert.equal((await savedSnapshot(page)).feverLogs.length, 0, "Cancelling a draft must not create a temperature record");
  await tempTrigger.click();
  assert.equal(await page.getByTestId("timeline-temp-input").inputValue(), "", "Reopening an explicitly cancelled form must not reuse its measurement");
  await page.keyboard.press("Escape");

  const doseTrigger = page.getByTestId("timeline-add-dose-btn");
  await doseTrigger.click();
  const dose = page.locator("#mano-dose-entry-dialog");
  await dose.waitFor();
  assert.equal(await dose.locator("h3").evaluate(element => element === document.activeElement), true);
  await page.getByTestId("timeline-dose-form-input").fill("qa-unsaved-formulation");
  await page.mouse.click(2, 2);
  assert.ok(await dose.isVisible(), "A backdrop click must not discard unsaved medication input");
  assert.equal(await page.getByTestId("timeline-dose-form-input").inputValue(), "qa-unsaved-formulation");
  assert.ok(await page.getByTestId("timeline-dose-save-btn").isDisabled(), "Partial input must still respect administration validation");
  await assertShortScreenModal(page, dose);
  await page.screenshot({ path: "web-artifacts/dose-entry-dialog-short.png" });
  await page.keyboard.press("Escape");
  await dose.waitFor({ state: "hidden" });
  assert.equal(await doseTrigger.evaluate(element => element === document.activeElement), true);
  assert.equal((await savedSnapshot(page)).doseLogs.length, 0);

  await openRoute(page, "treatment-plan", "treatment-plan-screen");
  const treatmentTrigger = page.getByTestId("treatment-add-med-btn");
  await treatmentTrigger.click();
  const treatment = page.locator("#mano-treatment-editor-dialog");
  await treatment.waitFor();
  assert.equal(await treatment.locator("h3").evaluate(element => element === document.activeElement), true);
  await page.getByLabel("نام دارو و غلظت دقیق", { exact: true }).fill("qa-unsaved-care-entry");
  await page.mouse.click(2, 2);
  assert.ok(await treatment.isVisible(), "A backdrop click must not discard the care-plan editor");
  await assertShortScreenModal(page, treatment);
  await page.getByLabel("تعداد نوبت قابل ثبت در روز (۱ تا ۶)", { exact: true }).fill("2");
  await page.getByLabel("مقدار هر نوبت طبق دستور", { exact: true }).fill("qa-copied-label-amount");
  await treatment.getByRole("button", { name: "ذخیره در برنامه درمانی", exact: true }).click();
  assert.ok(await treatment.isVisible());
  assert.equal(await page.getByLabel("دستور زمان‌بندی مصرف", { exact: true }).evaluate(element => element === document.activeElement), true, "Invalid submission must move focus to the missing schedule");
  assert.equal((await savedSnapshot(page)).treatmentPlan.medications.length, 0);
  await page.screenshot({ path: "web-artifacts/treatment-editor-dialog-short.png" });
  await page.keyboard.press("Escape");
  await treatment.waitFor({ state: "hidden" });
  assert.equal(await treatmentTrigger.evaluate(element => element === document.activeElement), true);

  await openRoute(page, "supplements-hygiene", "supplements-hygiene-screen");
  await page.getByRole("button", { name: /راهنماها و سایر محصولات کودک/ }).click();
  const categoryTrigger = page.locator('[data-testid^="supplement-guide-"]').first();
  const categoryId = (await categoryTrigger.getAttribute("data-testid")).replace("supplement-guide-", "");
  await categoryTrigger.click();
  const categoryHub = page.getByTestId(`dedicated-category-hub-${categoryId}`);
  await categoryHub.waitFor({ state: "visible" });
  const back = categoryHub.getByTestId("category-hub-back-btn");
  assert.equal(await back.evaluate(element => element === document.activeElement), true, "Category navigation must move focus to a usable control");
  await assertNoPageOverflow(page, "320px supplement category");
  await back.click();
  await categoryHub.waitFor({ state: "hidden" });
  assert.equal(await categoryTrigger.evaluate(element => element === document.activeElement), true, "Returning from a category must restore focus");
  await categoryTrigger.click();
  await categoryHub.waitFor();
  const supplementVariantTrigger = categoryHub.locator('[data-testid^="open-supplement-variant-"]').first();
  const productId = (await supplementVariantTrigger.getAttribute('data-testid')).replace('open-supplement-variant-', '');
  assert.equal(await categoryHub.locator('[data-testid^="variant-ingredients-table-"]').count(), 0, 'Category list must not contain expanded product ingredient tables');
  await supplementVariantTrigger.click();
  const productPage = page.getByTestId(`supplement-variant-page-${productId}`);
  await productPage.waitFor();
  assert.equal(await productPage.locator('[data-testid^="iranian-variant-"]').count(), 1);
  assert.ok(await productPage.getByTestId('supplement-audience').isVisible());
  const productFaq = productPage.getByTestId('supplement-product-faq');
  const ironFaq = productPage.getByTestId('iron-product-faq');
  if (await ironFaq.count()) await ironFaq.click();
  assert.ok(await productFaq.locator('details').count() >= 5);
  const question = productFaq.locator('details').first();
  assert.equal(await question.getAttribute('open'), null);
  await question.locator('summary').click();
  assert.ok(await question.locator('p').isVisible());
  assert.ok(page.url().includes('variant='));
  await assertNoPageOverflow(page, '320px supplement product');
  await page.reload({waitUntil:'networkidle'});
  await productPage.waitFor();
  await productPage.getByTestId('supplement-variant-back').click();
  await categoryHub.waitFor();
  assert.equal(await categoryHub.getByTestId(`open-supplement-variant-${productId}`).evaluate(element => element === document.activeElement), true, 'Returning to products restores focus to the selected product');
  await categoryHub.getByTestId('category-hub-back-btn').click();
  await categoryHub.waitFor({ state: "hidden" });
  assert.ok(await categoryTrigger.isVisible(), 'Returning from a product and category must restore the list');
  await page.getByTestId('tab-food-supplements').click();
  await page.getByTestId('open-supplement-variant-var_food_cerelac_wheat_honey').click();
  const honeyPage=page.getByTestId('supplement-variant-page-var_food_cerelac_wheat_honey');
  await honeyPage.waitFor();
  assert.ok(await honeyPage.getByTestId('supplement-audience').isVisible());
  await honeyPage.getByTestId('supplement-variant-back').click();
  await page.getByTestId('tab-formula').click();
  await page.getByTestId('open-supplement-variant-var_form_nan_ha_1').click();
  const formulaPage=page.getByTestId('supplement-variant-page-var_form_nan_ha_1');
  await formulaPage.waitFor();
  assert.ok(await formulaPage.getByTestId('supplement-product-faq').isVisible());
  await formulaPage.getByTestId('supplement-variant-back').click();
  // Supplement guides now use dedicated pages; hygiene guides still exercise the modal contract.
  await page.getByTestId("tab-hygiene").click();
  const guideTrigger = page.locator('[data-testid^="supplement-guide-"][aria-haspopup="dialog"]').first();
  await guideTrigger.click();
  const guide = page.locator("#mano-supplement-guide-dialog");
  await guide.waitFor();
  assert.equal(await guide.locator("h2").evaluate(element => element === document.activeElement), true);
  await assertShortScreenModal(page, guide, { requireScroll: false });
  await page.screenshot({ path: "web-artifacts/supplement-guide-dialog-short.png" });
  await page.keyboard.press("Escape");
  await guide.waitFor({ state: "hidden" });
  assert.equal(await guideTrigger.evaluate(element => element === document.activeElement), true);

  const checklistTrigger = page.getByTestId("supplements-open-checklist-btn");
  await checklistTrigger.click();
  const checklist = page.locator("#mano-hygiene-checklist-dialog");
  await checklist.waitFor();
  assert.equal(await checklist.locator("h3").evaluate(element => element === document.activeElement), true);
  await assertShortScreenModal(page, checklist, { requireScroll: false });
  const checklistItem = checklist.getByRole("checkbox").first();
  await checklistItem.check();
  await page.keyboard.press("Escape");
  await checklist.waitFor({ state: "hidden" });
  assert.equal(await checklistTrigger.evaluate(element => element === document.activeElement), true);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.checkedHygieneIds.length === 1);
  await checklistTrigger.click();
  assert.equal(await checklist.getByRole("checkbox").first().isChecked(), true, "An explicitly checked routine must survive reopening its dialog");
  await page.keyboard.press("Escape");

  await page.getByTestId("tab-supplements").click();
  await openChildDisclosure(page, "مرور سریع مکمل‌های کودک");
  const productTrigger = page.locator('[data-testid^="supplement-product-"]').first();
  await productTrigger.click();
  const product = page.locator("#mano-supplement-product-dialog");
  await product.waitFor();
  const productTitle = product.locator("#mano-supplement-product-title");
  assert.equal(await productTitle.count(), 1, "The dialog must have exactly one primary title");
  assert.equal(await productTitle.textContent().then(text => text.trim()), await product.getAttribute("aria-label"), "The focused title must identify the selected product");
  assert.equal(await productTitle.evaluate(element => element === document.activeElement), true, "Opening product details must focus its primary title, not a nested catalog heading");
  await assertShortScreenModal(page, product, { requireScroll: false });
  await page.screenshot({ path: "web-artifacts/supplement-product-dialog-short.png" });
  await page.keyboard.press("Escape");
  await product.waitFor({ state: "hidden" });
  assert.equal(await productTrigger.evaluate(element => element === document.activeElement), true);
  assert.equal(await page.locator("#root").evaluate(element => element.inert), false);
  assert.equal(await page.evaluate(() => document.body.style.overflow), "");
  await assertNoPageOverflow(page, "320px supplement dialogs and restored page");
  await context.close();
  console.log("Remaining form dialog browser checks passed: six short-screen modal contracts, dirty-input backdrop protection, native validation focus, explicit cancellation and retained routine records.");
}

async function verifyDailyChecklistRollover(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 360, height: 820 }, locale: "fa-IR", timezoneId: "Pacific/Honolulu", reducedMotion: "reduce" });
  context.setDefaultTimeout(12_000);
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  // Deliberately use a device timezone whose midnight differs from both UTC
  // and Tehran; the checklist follows the caregiver's local calendar.
  await page.clock.install({ time: new Date("2026-11-28T09:59:00Z") });
  await page.goto(`${origin}/?autostart=1#/supplements-hygiene`, { waitUntil: "networkidle" });
  await page.getByTestId("supplements-hygiene-screen").waitFor();
  await page.waitForFunction(() => localStorage.getItem("mano_kid_v2_store") !== null);
  await page.evaluate(() => {
    const snapshot = JSON.parse(localStorage.getItem("mano_kid_v2_store"));
    snapshot.checkedHygieneIds = ["chk_vit_d"];
    localStorage.setItem("mano_kid_v2_store", JSON.stringify(snapshot));
  });
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: /راهنماها و سایر محصولات کودک/ }).click();
  const trigger = page.getByTestId("supplements-open-checklist-btn");
  await trigger.click();
  const checklist = page.locator("#mano-hygiene-checklist-dialog");
  const first = checklist.getByRole("checkbox").nth(0);
  const second = checklist.getByRole("checkbox").nth(1);
  assert.equal(await first.isChecked(), false, "An undated legacy checkmark must not be presented as today's completed care");
  await first.check();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.checkedHygieneIds.some(value => value.endsWith("|chk_vit_d")));
  await page.keyboard.press("Escape");
  await trigger.click();
  assert.equal(await first.isChecked(), true, "A current-day check must survive reopening its dialog");
  await page.clock.setSystemTime(new Date("2026-11-28T10:01:00Z"));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.waitForFunction(() => document.querySelector('#mano-hygiene-checklist-dialog input[type="checkbox"]')?.checked === false);
  assert.equal(await first.isChecked(), false, "Yesterday's check must expire after device midnight even when the UTC and Tehran dates do not change");
  await second.check();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.checkedHygieneIds.some(value => value.endsWith("|chk_iron")));
  await page.keyboard.press("Escape");
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: /راهنماها و سایر محصولات کودک/ }).click();
  await trigger.click();
  assert.equal(await first.isChecked(), false);
  assert.equal(await second.isChecked(), true, "The new day's record must persist independently of yesterday's completion");
  await page.screenshot({ path: "web-artifacts/hygiene-device-midnight-rollover.png" });
  await context.close();
  console.log("Daily checklist browser checks passed: undated legacy checks stay unassigned, device-midnight rollover resets completion, and the next day's record persists.");
}

async function verifyEncryptedBackupAndRestore(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 360, height: 820 }, locale: "fa-IR", reducedMotion: "reduce", acceptDownloads: true });
  context.setDefaultTimeout(12_000);
  context.on("page", tab => tab.on("pageerror", error => errors.push(error.message)));
  const originalAlias = "qa-backup-original-child";
  const originalAllergy = "qa-backup-original-allergy";
  const originalNote = "qa-backup-original-temperature-note";
  const passphrase = "qa-backup-long-private-passphrase";
  const leakedRequests = [];
  const uploadRequests = [];
  context.on("request", request => {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method())) {
      uploadRequests.push({ url: request.url(), method: request.method() });
    }
    const body = request.postData();
    if (body && [originalAlias, originalAllergy, originalNote, passphrase].some(value => body.includes(value))) {
      leakedRequests.push({ url: request.url(), method: request.method() });
    }
  });
  const page = await context.newPage();
  await page.goto(`${origin}/?autostart=1#/my-child`, { waitUntil: "networkidle" });
  await page.locator("#child-alias").fill(originalAlias);
  await page.locator("#child-age-months").fill("18");
  await page.locator("#child-weight").fill("11.25");
  await page.locator("#child-allergies").fill(originalAllergy);
  await page.getByRole("button", { name: "ذخیره مشخصات کودک", exact: true }).click();
  await waitForSavedAge(page, 18);
  await openRoute(page, "home", "home-screen");
  await page.getByTestId("open-hub-drawer-btn").click();
  const supplementsDrawer = page.locator("#mano-tools-dialog");
  await supplementsDrawer.waitFor({ state: "visible" });
  for (const id of ["rec_vit_d3", "rec_iron_drops", "rec_zinc_multi", "rec_probiotic", "rec_omega3"]) {
    const card = page.getByTestId("toolbar-supplement-" + id);
    await card.waitFor();
    const glyph = card.getByTestId("supplement-glyph-" + id);
    assert.equal(await glyph.count(), 1, "Each supplement category must have its own glyph");
    assert.equal(await glyph.getAttribute("aria-hidden"), "true");
    const categoryArt = {
      rec_vit_d3: [290,330],
      rec_iron_drops: [777,330],
      rec_zinc_multi: [1758,330],
      rec_probiotic: [290,975],
      rec_omega3: [777,975],
    };
    const art = glyph.locator("img");
    if (await art.count()) {
      assert.equal(await art.getAttribute("src"), "/assets/images/orbit-supplement-sprite.webp", "Only the supplied category sheet belongs here");
      const [x,y] = categoryArt[id];
      const [left,top,width] = await art.evaluate(i => [i.style.left,i.style.top,i.style.width].map(parseFloat));
      assert.ok(Math.abs(left-(230-x)/4.6)<0.01 && Math.abs(top-(230-y)/4.6)<0.01 && Math.abs(width-2048/4.6)<0.01, "Wrong illustration cell for "+id);
      assert.equal(await art.getAttribute("alt"), "");
      await art.scrollIntoViewIfNeeded();
      await page.waitForFunction(testId => {
        const image = document.querySelector('[data-testid="' + testId + '"] img');
        return image?.complete && image.naturalWidth > 0;
      }, "supplement-glyph-" + id);
      assert.equal(await card.locator("img").count(), 1, "No additional package photo belongs in the category card");
    } else {
      assert.ok(await glyph.locator("svg path").count() >= 4, "Layered fallback icon geometry must render");
      assert.equal(await card.locator("img").count(), 0, "Fallback category artwork is not a package photo");
    }
  }

  await page.keyboard.press("Escape");
  await supplementsDrawer.waitFor({ state: "hidden" });
  assert.equal(await page.locator("#root").evaluate(element => element.inert), false);

  await openRoute(page, "my-child", "my-child-screen");
  await page.getByTestId("timeline-add-temp-btn").click();
  await page.getByTestId("timeline-temp-input").fill("37.3");
  await page.getByTestId("timeline-temp-site-select").selectOption("زیر بغل (دیجیتال)");
  await page.getByTestId("timeline-temp-time-input").fill(await recordedTime(page));
  await page.getByLabel("یادداشت دما (اختیاری)", { exact: true }).fill(originalNote);
  await page.getByTestId("timeline-temp-save-btn").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.feverLogs.length === 1);
  const original = await savedSnapshot(page);

  await openRoute(page, "my-child", "my-child-screen");
  await openChildDisclosure(page, "پشتیبان رمزدار و بازیابی فایل");
  const exportTrigger = page.getByTestId("backup-export-open");
  await exportTrigger.click();
  const dialog = page.locator("#mano-local-backup-dialog");
  await dialog.waitFor();
  assert.equal(await dialog.locator("h2").evaluate(element => element === document.activeElement), true);
  await page.getByTestId("backup-passphrase").fill(passphrase);
  await page.getByTestId("backup-confirm-passphrase").fill(`${passphrase}-mismatch`);
  assert.ok(await page.getByTestId("backup-export-submit").isDisabled(), "A mistyped backup password must not silently create an unrecoverable file");
  await page.getByTestId("backup-confirm-passphrase").fill(passphrase);
  const downloadPromise = page.waitForEvent("download");
  await page.getByTestId("backup-export-submit").click();
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /^mano-backup-\d{4}-\d{2}-\d{2}\.manobackup\.json$/);
  const downloadPath = await download.path();
  assert.ok(downloadPath);
  const encryptedFile = await readFile(downloadPath);
  const encryptedText = encryptedFile.toString("utf8");
  const envelope = JSON.parse(encryptedText);
  assert.equal(envelope.format, "mano-local-backup");
  assert.equal(envelope.version, 1);
  for (const secret of [originalAlias, originalAllergy, originalNote, passphrase, '"childProfile"', '"tempCelsius"']) {
    assert.ok(!encryptedText.includes(secret), "A downloaded encrypted file must not expose its passphrase or clinical payload");
  }
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await exportTrigger.evaluate(element => element === document.activeElement), true);
  const openBackupReview = async () => {
    await openChildDisclosure(page, "پشتیبان رمزدار و بازیابی فایل");
    await page.getByTestId("backup-import-open").click();
    await page.getByTestId("backup-file-input").setInputFiles({ name: download.suggestedFilename(), mimeType: "application/json", buffer: encryptedFile });
    await page.getByTestId("backup-passphrase").fill(passphrase);
    await page.getByTestId("backup-inspect-submit").click();
    await page.getByTestId("backup-review").waitFor();
    await page.waitForFunction(() => document.activeElement === document.querySelector('[data-testid="backup-review"] h3'));
    assert.equal(await page.getByTestId("backup-review").locator("h3").evaluate(element => element === document.activeElement), true, "Successful inspection must move keyboard focus to its review heading");
  };

  // Create visibly different current data so inspection and replacement cannot
  // accidentally pass by restoring an identical snapshot.
  await page.locator("#child-alias").fill("qa-backup-current-child");
  await page.locator("#child-age-months").fill("24");
  await page.locator("#child-weight").fill("13.5");
  await page.locator("#child-allergies").fill("qa-backup-current-allergy");
  await page.getByRole("button", { name: "ذخیره مشخصات کودک", exact: true }).click();
  await waitForSavedAge(page, 24);
  const current = await savedSnapshot(page);
  assert.notEqual(current.childProfile.aliasFa, original.childProfile.aliasFa);

  const normalTab = await context.newPage();
  await normalTab.goto(`${origin}/?autostart=1#/my-child`, { waitUntil: "networkidle" });
  await normalTab.locator("#child-alias").fill("qa-backup-dirty-normal-tab");
  await normalTab.locator("#child-allergies").fill("qa-backup-dirty-normal-allergy");
  const delayedTab = await context.newPage();
  await delayedTab.addInitScript(() => {
    // Model a suspended tab that misses storage events until its next write.
    window.addEventListener("storage", event => event.stopImmediatePropagation(), true);
  });
  await delayedTab.goto(`${origin}/?autostart=1#/my-child`, { waitUntil: "networkidle" });
  await delayedTab.locator("#child-alias").fill("qa-backup-dirty-delayed-tab");

  await page.getByTestId("backup-import-open").click();
  await dialog.waitFor();
  await page.getByTestId("backup-file-input").setInputFiles({ name: download.suggestedFilename(), mimeType: "application/json", buffer: encryptedFile });
  await page.getByTestId("backup-passphrase").fill("qa-backup-wrong-passphrase");
  await page.getByTestId("backup-inspect-submit").click();
  await page.getByTestId("backup-error").waitFor();
  assert.equal(await page.getByTestId("backup-review").count(), 0);
  assert.deepEqual(await savedSnapshot(page), current, "A wrong password must leave every saved record unchanged");
  await page.getByTestId("backup-passphrase").fill(passphrase);
  await page.getByTestId("backup-inspect-submit").click();
  const review = page.getByTestId("backup-review");
  await review.waitFor();
  await page.waitForFunction(() => document.activeElement === document.querySelector('[data-testid="backup-review"] h3'));
  assert.equal(await review.locator("h3").evaluate(element => element === document.activeElement), true);
  assert.ok((await review.textContent()).includes(originalAlias));
  assert.equal(await page.getByTestId("backup-replace-confirm").isChecked(), false);
  assert.ok(await page.getByTestId("backup-restore-submit").isDisabled(), "Opening a file must not authorize replacing current records");
  assert.deepEqual(await savedSnapshot(page), current, "Decryption and review must not modify current clinical records");
  await page.screenshot({ path: "web-artifacts/encrypted-backup-review.png", fullPage: true });
  await page.getByTestId("backup-replace-confirm").check();
  await page.getByTestId("backup-restore-submit").click();
  await dialog.waitFor({ state: "hidden" });
  await page.waitForFunction(previousEpoch => {
    const snapshot = JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null");
    return snapshot?.storageEpoch !== previousEpoch && snapshot?.childProfile?.aliasFa === "qa-backup-original-child";
  }, current.storageEpoch);
  const restored = await savedSnapshot(page);
  assert.notEqual(restored.storageEpoch, current.storageEpoch, "Restoring a backup must create a fresh storage generation");
  assert.deepEqual(restored.childProfile, original.childProfile);
  for (const key of ["feverLogs", "doseLogs", "growthMeasurements", "savedVisitDrafts", "savedSyrupScans", "nutritionPlans", "pharmacistConsultations", "careCards"]) {
    assert.equal(restored[key].length, original[key].length, `Restored ${key} must preserve the backup's record count`);
  }
  assert.equal(restored.feverLogs[0].noteFa, originalNote);
  assert.equal(restored.feverLogs[0].tempCelsius, 37.3);
  assert.equal(restored.feverLogs[0].isSyncedCloud, false, "A local file must never create a cloud synchronization claim");
  assert.equal(await page.getByRole("alertdialog").count(), 0, "Restored historical measurements must not become a new emergency event");
  for (const tab of [page, normalTab]) {
    await tab.waitForFunction(() => document.querySelector("#child-alias")?.value === "qa-backup-original-child");
    assert.equal(await tab.locator("#child-age-months").inputValue(), "18");
    assert.equal(await tab.locator("#child-allergies").inputValue(), originalAllergy, "Restoration must replace unsaved drafts in other open tabs");
  }
  await page.waitForFunction(() => document.activeElement === document.querySelector("#mano-main-content"));
  assert.equal(await delayedTab.locator("#child-alias").inputValue(), "qa-backup-dirty-delayed-tab");
  await delayedTab.getByTestId("open-hub-drawer-btn").click();
  await delayedTab.getByTestId("theme-toggle-btn").click();
  await delayedTab.waitForFunction(() => document.querySelector("#child-alias")?.value === "qa-backup-original-child");
  const afterDelayedWrite = await savedSnapshot(page);
  assert.equal(afterDelayedWrite.storageEpoch, restored.storageEpoch);
  assert.deepEqual(afterDelayedWrite.childProfile, original.childProfile, "A pre-restore tab must not overwrite the restored profile when it resumes writing");
  assert.equal(afterDelayedWrite.feverLogs.length, original.feverLogs.length);
  await delayedTab.close();

  // Deletion in another tab must destroy an already-decrypted review and any
  // staged restore, so an old confirmation cannot bring deleted data back.
  await openBackupReview();
  await openChildDisclosure(normalTab, "حریم خصوصی و مدیریت داده‌های این مرورگر");
  await normalTab.getByRole("button", { name: "پاک‌سازی کامل داده‌های محلی", exact: true }).click();
  await normalTab.getByRole("button", { name: "تایید حذف همه‌چیز", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await page.waitForFunction(() => {
    const snapshot = JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null");
    return snapshot?.childProfile?.aliasFa === "کودک من" && snapshot?.feverLogs.length === 0;
  });
  assert.equal(await page.getByTestId("backup-review").count(), 0);
  assert.equal(await page.evaluate(() => localStorage.getItem("mano_kid_v2_pending_restore")), null);
  assert.ok(!(await page.locator("body").textContent()).includes(originalAlias));
  assert.ok(!(await page.evaluate(() => JSON.stringify(localStorage))).includes(passphrase), "Backup passphrases must not be retained in local storage");
  await normalTab.close();

  // Corrupt local data must remain recoverable: showing a safe empty screen is
  // not permission to overwrite the original bytes or export a false backup.
  const corruptObject = await page.evaluate(snapshot => {
    const epoch = JSON.parse(localStorage.getItem("mano_kid_v2_store")).storageEpoch;
    const corrupt = {
      ...snapshot, storageEpoch: epoch,
      childProfile: { ...snapshot.childProfile, aliasFa: "qa-corrupt-retained-child" },
      treatmentPlan: { ...snapshot.treatmentPlan, medications: null },
    };
    const raw = JSON.stringify(corrupt);
    localStorage.setItem("mano_kid_v2_store", raw);
    return raw;
  }, original);
  await page.reload({ waitUntil: "networkidle" });
  const recoveryWarning = page.getByRole("alert").filter({ hasText: "اطلاعات ذخیره‌شده قابل خواندن نیست" });
  await recoveryWarning.waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem("mano_kid_v2_store")), corruptObject);
  await page.getByTestId("open-hub-drawer-btn").click();
  await page.getByTestId("theme-toggle-btn").click();
  await page.getByRole("button", { name: "بستن منو", exact: true }).click();
  assert.ok(await recoveryWarning.isVisible(), "Ordinary settings changes must not clear the recovery lock");
  assert.equal(await page.evaluate(() => localStorage.getItem("mano_kid_v2_store")), corruptObject, "A theme edit must not overwrite a corrupt snapshot with display defaults");
  await openChildDisclosure(page, "پشتیبان رمزدار و بازیابی فایل");
  await page.getByTestId("backup-export-open").click();
  await page.getByTestId("backup-passphrase").fill(passphrase);
  await page.getByTestId("backup-confirm-passphrase").fill(passphrase);
  await page.getByTestId("backup-export-submit").click();
  await page.getByTestId("backup-error").waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem("mano_kid_v2_store")), corruptObject, "Exporting a fallback view must be blocked while original records need recovery");
  await page.keyboard.press("Escape");
  await openBackupReview();
  assert.equal(await page.evaluate(() => localStorage.getItem("mano_kid_v2_store")), corruptObject, "Recovery still requires explicit replacement after review");
  await page.getByTestId("backup-replace-confirm").check();
  await page.getByTestId("backup-restore-submit").click();
  await dialog.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.querySelector("#child-alias")?.value === "qa-backup-original-child");
  assert.equal(await page.getByRole("alert").count(), 0, "A successful explicit restore must clear the persistent recovery warning");

  const malformedJson = '{"qa-original-unparsed-records":';
  await page.evaluate(raw => localStorage.setItem("mano_kid_v2_store", raw), malformedJson);
  await page.reload({ waitUntil: "networkidle" });
  await recoveryWarning.waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem("mano_kid_v2_store")), malformedJson, "Malformed JSON must remain untouched until an explicit recovery action");
  await openBackupReview();
  await page.getByTestId("backup-replace-confirm").check();
  await page.getByTestId("backup-restore-submit").click();
  await dialog.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.querySelector("#child-alias")?.value === "qa-backup-original-child");
  assert.equal((await savedSnapshot(page)).feverLogs[0].noteFa, originalNote);
  assert.equal(await page.getByRole("alert").count(), 0);
  assert.deepEqual(leakedRequests, [], "Backup encryption, review and restore must never upload child context or passphrases");
  assert.deepEqual(uploadRequests, [], "Local backup operations must not upload even an encrypted payload to any endpoint");
  await context.close();
  console.log("Encrypted backup browser checks passed: private download, wrong-password rejection, explicit review/replace, atomic cross-tab restore, delayed-tab protection, deletion of decrypted staging and lossless recovery from corrupt records.");
}

async function verifyShortScreenCareDialogs(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 320, height: 480 }, locale: "fa-IR", reducedMotion: "reduce" });
  context.setDefaultTimeout(12_000);
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`${origin}/?autostart=1`, { waitUntil: "networkidle" });
  const comfortTrigger = page.getByTestId("home-fever-comfort-btn");
  await comfortTrigger.click();
  const comfort = page.locator("#mano-non-drug-fever-dialog");
  await comfort.waitFor();
  assert.equal(await comfort.getAttribute("role"), "dialog");
  assert.equal(await comfort.locator("h2").evaluate(element => element === document.activeElement), true, "Care guidance must focus its heading before keyboard traversal");
  await assertShortScreenModal(page, comfort);
  await page.screenshot({ path: "web-artifacts/non-drug-fever-dialog-short.png" });
  await page.keyboard.press("Escape");
  await comfort.waitFor({ state: "hidden" });
  assert.equal(await comfortTrigger.evaluate(element => element === document.activeElement), true);
  assert.equal(await page.locator("#root").evaluate(element => element.inert), false);
  assert.equal(await page.evaluate(() => document.body.style.overflow), "");
  await comfortTrigger.click();
  await comfort.getByRole("button", { name: "متوجه شدم", exact: true }).click();
  await comfort.waitFor({ state: "hidden" });
  assert.equal(await comfortTrigger.evaluate(element => element === document.activeElement), true, "The bottom acknowledgement must remain reachable and restore focus");

  await openRoute(page, "my-child", "my-child-screen");
  await page.getByTestId("timeline-add-temp-btn").click();
  await page.getByTestId("timeline-temp-input").fill("38.1");
  await page.getByTestId("timeline-temp-site-select").selectOption("زیر بغل (دیجیتال)");
  await page.getByTestId("timeline-temp-time-input").fill(await recordedTime(page));
  await page.getByTestId("timeline-temp-save-btn").click();
  const urgent = page.getByRole("alertdialog", { name: "هشدار دمای بالا ثبت شد", exact: true });
  await urgent.waitFor();
  assert.equal(await urgent.locator("h2").evaluate(element => element === document.activeElement), true);
  assert.match(await urgent.textContent(), /سن کودک تأیید نشده/);
  assert.equal(await urgent.locator('a[href^="tel:"]').count(), 0, "The fever alert must not include a direct call link");
  assert.equal(await urgent.getByRole("button", { name: /حجم دارو|محاسبه‌گر.*تب‌بر/ }).count(), 0, "Unknown infant age must not expose a self-treatment action");
  await assertShortScreenModal(page, urgent, { requireScroll: false });
  await page.keyboard.press("Escape");
  assert.ok(await urgent.isVisible(), "Escape cannot acknowledge an emergency");
  await page.keyboard.press("Control+k");
  assert.equal(await page.locator("#mano-search-dialog").count(), 0);
  assert.equal(await page.locator("#mano-tools-dialog").count(), 0);
  await page.mouse.click(2, 2);
  assert.ok(await urgent.isVisible(), "Backdrop clicks cannot acknowledge an emergency");
  assert.equal(await page.locator("#root").evaluate(element => element.inert), true);
  await page.screenshot({ path: "web-artifacts/urgent-fever-dialog-short.png" });
  await urgent.getByRole("button", { name: "متوجه شدم", exact: true }).focus();
  await page.keyboard.press("Enter");
  await urgent.waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => {
    const focused = document.activeElement;
    return focused instanceof HTMLElement && focused.isConnected && !focused.closest('[inert]') &&
      Boolean(focused.closest('main')) &&
      (focused.id === 'mano-main-content' || focused.dataset.testid === 'timeline-add-temp-btn');
  }), true, "Explicit acknowledgement must restore the actual temperature opener or its connected main-content fallback");
  assert.equal(await page.locator("#root").evaluate(element => element.inert), false);
  assert.equal(await page.evaluate(() => document.body.style.overflow), "");
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.feverLogs.length === 1);
  assert.equal((await savedSnapshot(page)).feverLogs[0].tempCelsius, 38.1, "Acknowledging the warning must preserve the actual temperature record");
  await page.keyboard.press("Control+k");
  await page.locator("#mano-search-dialog").waitFor();
  await page.keyboard.press("Escape");
  await context.close();
  console.log("Short-screen care dialog browser checks passed: heading focus, both keyboard traps, inert background, scrolling, explicit emergency acknowledgement and preserved measurements.");
}

async function verifyDesktopFamilyQuickRail(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fa-IR" });
  try {
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(`${origin}/?autostart=1#/home`, { waitUntil: "networkidle" });
    const rail = page.getByRole("navigation", { name: "دسترسی سریع مانو کید" });
    await rail.waitFor({ state: "visible" });
    const actions = rail.getByRole("button");
    assert.equal(await actions.count(), 5);
    for (const action of await actions.all()) {
      const box = await action.boundingBox();
      assert.ok(box && box.height >= 44, "Quick actions need a 44px touch target");
      assert.equal(await action.locator('svg[aria-hidden="true"]').count(), 2);
    }
    await assertNoPageOverflow(page, "Desktop family quick rail");
    await page.screenshot({ path: "web-artifacts/family-desktop-quick-rail.png", fullPage: true });
    await rail.getByRole("button", { name: "اطلس دارو" }).click();
    await page.getByTestId("product-atlas-screen").waitFor();
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`${origin}/?autostart=1#/home`, { waitUntil: "networkidle" });
    assert.equal(await rail.isVisible(), false, "Mobile uses the compact care cards");
    await page.getByTestId("reference-care-tiles").waitFor();
    await assertNoPageOverflow(page, "Mobile family home");
  } finally { await context.close(); }
}

async function verifyHomeTileContrast(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "fa-IR" });
  try {
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(`${origin}/?autostart=1#/home`, { waitUntil: "networkidle" });
    const tiles = page.getByTestId("reference-care-tiles");
    await tiles.waitFor();
    for (const mode of ["light", "dark"]) {
      if (mode === "dark") {
        await page.getByTestId("open-hub-drawer-btn").click();
        await page.getByTestId("theme-toggle-btn").click();
        await page.getByRole("button", { name: "بستن منو", exact: true }).click();
        assert.equal(await page.evaluate(() => document.documentElement.classList.contains("dark")), true);
      }
      const ratios = await tiles.locator("button").evaluateAll(nodes => {
        const luminance = value => {
          const parts = value.match(/[0-9.]+/g);
          if (!parts || parts.length < 3) throw new Error("Unrecognised computed colour: " + value);
          const channels = parts.slice(0, 3).map(v => Number(v) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
        };
        return nodes.flatMap(node => {
          const bg = luminance(getComputedStyle(node).backgroundColor);
          const label = node.querySelector(":scope > span.min-w-0");
          if (!label) throw new Error("Missing card text");
          return [...label.querySelectorAll("strong, small")].map(text => {
            const fg = luminance(getComputedStyle(text).color);
            return (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
          });
        });
      });
      assert.equal(ratios.length, 8);
      assert.ok(ratios.every(ratio => ratio >= 4.5), mode + " home card text must meet 4.5:1 contrast");
      await assertNoPageOverflow(page, mode + " home cards");
    }
  } finally { await context.close(); }
}

async function verifyAtlasComparePicker(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, locale: "fa-IR" });
  try {
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(`${origin}/?autostart=1#/product-atlas`, { waitUntil: "networkidle" });
    const panel = page.getByTestId("atlas-comparison");
    await page.getByTestId("product-atlas-screen").waitFor();
    await page.screenshot({ path: "web-artifacts/reference-atlas-360.png" });
    await panel.locator("summary").first().click();
    const search = panel.getByRole("searchbox", { name: "جست‌وجوی محصول برای مقایسه", exact: true });
    const picker = panel.getByRole("group", { name: "انتخاب تصویری محصولات", exact: true });
    const category = panel.getByLabel("دستهٔ مقایسه");
    const cards = panel.getByTestId("atlas-compare-card");
    await picker.waitFor();
    assert.equal(await picker.locator("[data-atlas-choice]").count(), 12);
    await panel.getByRole("button", { name: "نمایش گزینه‌های بیشتر", exact: true }).click();
    assert.equal(await picker.locator("[data-atlas-choice]").count(), 24);
    await search.fill("Pulmicort 0.25 mg/mL");
    await picker.locator('[data-atlas-choice="family:pulmicort-cobel-neb-025"]').click();
    assert.equal(await category.inputValue(), "medicine");
    await search.fill("Pulmicort 0.5 mg/mL");
    await picker.locator('[data-atlas-choice="family:pulmicort-cobel-neb-05"]').click();
    await panel.getByTestId("atlas-compare-differences").waitFor();
    await search.fill("zzzz-unknown-pack");
    assert.equal(await picker.locator("[data-atlas-choice]").count(), 0);
    assert.equal(await cards.count(), 2);
    assert.match(await cards.first().textContent(), /0\.25|۰٫۲۵/);
    await panel.getByRole("button", { name: "پاک‌کردن جست‌وجو", exact: true }).click();
    assert.equal(await search.inputValue(), "");
    assert.equal(await search.evaluate(el => el === document.activeElement), true);
    assert.equal(await cards.count(), 2, "Clearing search must preserve comparison selections");
    assert.equal(await picker.locator("[data-atlas-choice]").count(), 12, "Clearing restores the initial result limit");
    const unpicked = picker.locator('[data-atlas-choice][aria-pressed="false"]');
    await unpicked.first().click();
    await unpicked.first().click();
    assert.equal(await cards.count(), 4);
    assert.equal(await unpicked.first().isDisabled(), true);
    await page.setViewportSize({ width: 1440, height: 900 });
    const boxes = await cards.evaluateAll(nodes => nodes.map(node => {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, left: rect.left, right: rect.right };
    }));
    assert.ok(boxes.every(box => Math.abs(box.top - boxes[0].top) < 1), "Four comparison cards share a row on wide screens");
    const ordered = [...boxes].sort((a, b) => a.left - b.left);
    assert.ok(ordered.every((box, index) => index === 0 || box.left >= ordered[index - 1].right), "Comparison cards must not overlap");
    await page.setViewportSize({ width: 360, height: 800 });
    await panel.getByRole("button", { name: "مشاهده نتیجهٔ مقایسه", exact: true }).click();
    assert.equal(await panel.getByRole("heading", { name: "نتیجهٔ مقایسه", exact: true }).evaluate(el => el === document.activeElement), true);
    await assertNoPageOverflow(page, "Four atlas product cards at 360px");
    await panel.getByRole("button", { name: /^برداشتن / }).last().click();
    assert.equal(await cards.count(), 3);
    assert.equal(await unpicked.first().isEnabled(), true);
    await category.selectOption("formula");
    assert.equal(await cards.count(), 0);
    await assertNoPageOverflow(page, "360px Atlas comparison");
  } finally {
    await context.close();
  }
}

async function verifyKeyboardAndTaskNavigation(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 360, height: 820 }, locale: "fa-IR", reducedMotion: "reduce" });
  context.setDefaultTimeout(12_000);
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`${origin}/?autostart=1`, { waitUntil: "networkidle" });
  await page.getByTestId("home-screen").waitFor();
  for (const width of [360, 412]) {
    await page.setViewportSize({ width, height: 820 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const navTop = (await page.getByRole("navigation", { name: "ناوبری موبایل" }).boundingBox()).y;
    const searchBox = await page.getByTestId("home-search-btn").boundingBox();
    const symptomsBox = await page.getByTestId("home-cta-symptoms").boundingBox();
    assert.ok(searchBox && symptomsBox && searchBox.y < symptomsBox.y, "Home search appears before the care shortcuts on mobile");
    for (const id of ["home-cta-symptoms", "home-cta-fever-guide"]) {
      const rect = await page.getByTestId(id).boundingBox();
      assert.ok(rect && rect.y >= 0 && rect.y + rect.height <= navTop, `${id} must be reachable in the first ${width}px viewport`);
      assert.ok(rect.height >= 44, "Primary touch targets must remain usable on mobile");
    }
    await assertNoPageOverflow(page, `Task-first home ${width}px`);
  }

  for (const [shortcut, destination] of [["home-quick-skin", "skin-screen"], ["home-quick-devices", "devices-screen"]]) {
    await page.getByTestId(shortcut).click();
    await page.getByTestId(destination).waitFor();
    await assertNoPageOverflow(page, `${destination} at mobile width`);
    await page.goto(`${origin}/?autostart=1`, { waitUntil: "networkidle" });
    await page.getByTestId("home-screen").waitFor();
  }
  await page.getByTestId("home-cta-nutrition-guide").click();
  const nutrition = page.getByTestId("family-guide-nutrition");
  await nutrition.waitFor();
  await assertNoPageOverflow(page, "Family nutrition guide");
  assert.match(await nutrition.textContent(), /مولتی‌ویتامین اضافه نیاز ندارند/);
  await nutrition.getByRole("link", { name: "مشاهدهٔ برچسب و اطلاعات مکمل‌ها" }).click();
  await page.getByTestId("nutrition-family-guide").click();
  await nutrition.waitFor();
  await page.goto(`${origin}/?autostart=1#/medicines`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /راهنماها و ابزارهای دارویی/ }).click();
  // The GI filter previously exposed an empty ORS frame and a clipped drop image.
  await page.getByTestId("med-cat-filter-hydration_gi").click();
  const guideArt = page.locator('[data-testid^="med-guide-art-"]');
  assert.equal(await guideArt.count(), 2);
  for (const slug of ["ors-oral-rehydration","simethicone-dimethicone-drops"]) {
    const art = page.getByTestId("med-guide-art-"+slug);
    await art.scrollIntoViewIfNeeded();
    await art.locator('[data-image-state="loaded"]').waitFor();
    const img = art.locator("img");
    assert.equal(await img.getAttribute("loading"), "eager", slug+" filtered images must load eagerly");
    assert.equal(await img.getAttribute("fetchpriority"), "high");
    assert.ok(await img.evaluate(el=>el.complete && el.naturalWidth===1600 && el.naturalHeight===1600));
    const box = await img.boundingBox();
    assert.ok(box && box.width>=80 && Math.abs(box.width-box.height)<=2,slug+" image must be visible in a square frame");
  }
  await assertNoPageOverflow(page,"GI guide images");
  await page.getByTestId("med-form-filter-sachet_powder").click();
  assert.equal(await guideArt.count(),1);
  await page.getByTestId("med-guide-art-ors-oral-rehydration").locator('[data-image-state="loaded"]').waitFor();
  await page.getByTestId("med-form-filter-all").click();
  await page.getByTestId("med-cat-filter-vitamins_supplements").click();
  const vitaminArt=page.getByTestId("med-guide-art-vitamin-d3-iron-drops");
  await vitaminArt.scrollIntoViewIfNeeded();
  await vitaminArt.locator('[data-image-state="loaded"]').nth(2).waitFor();
  assert.equal(await vitaminArt.locator('[data-guide-pack]').count(),3);
  const guideViewport = page.viewportSize();
  await page.setViewportSize({width:320,height:guideViewport.height});
  const widths = await vitaminArt.locator('img').evaluateAll(images=>images.map(img=>img.getBoundingClientRect().width));
  assert.ok(widths.length===3 && widths.every(w=>w>=80), 'All three supplement packs must remain readable at 320px');
  await assertNoPageOverflow(page,"Narrow supplement guide");
  await page.setViewportSize(guideViewport);
  await assertNoPageOverflow(page,"Multi-package guide images");
  await page.getByTestId("med-cat-filter-all").click();
  await page.getByTestId("medicine-overlap-open").click();
  await page.getByLabel("داروی اول").waitFor({ state: "visible" });
  await page.getByTestId("medicine-family-safety-guide").click();
  await page.getByTestId("family-guide-medicines").getByText(/بی‌خطر بودن مصرف هم‌زمان را ثابت نمی‌کند/).waitFor();
  await page.goto(`${origin}/?autostart=1#/topics`, { waitUntil: "networkidle" });
  const topics = page.getByTestId("topics-screen");
  const groups = topics.getByTestId("topics-category-filters");
  await groups.waitFor();
  assert.ok(await groups.getByRole("button").count() > 2);
  assert.equal(await groups.getByRole("button", { name: "همه", exact: true }).getAttribute("aria-pressed"), "true");
  await groups.getByRole("button", { name: "خواب و روتین", exact: true }).click();
  await topics.getByRole("heading", { name: /راهنمای جامع خواب ایمن/ }).waitFor();
  assert.equal(await topics.getByRole("heading", { name: /رشد و تکامل کودک/ }).count(), 0);
  await assertNoPageOverflow(page, "Topic categories");
  // Use a fresh document for the cold-start keyboard check. A fragment-only
  // goto can resolve before Firefox commits the route/history entry.
  await page.goto(`${origin}/?autostart=1&qa=keyboard#/home`, { waitUntil: "networkidle" });
  await page.getByTestId("home-screen").waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByTestId("home-screen").waitFor();
  const mainHash = new URL(page.url()).hash;
  assert.equal(mainHash, "#/home", "Keyboard test must start on the home route after reload");
  await page.keyboard.press("Tab");
  const skip = page.getByTestId("skip-to-main-link");
  assert.equal(await skip.evaluate(element => element === document.activeElement), true, "The first keyboard stop must offer a visible skip link");
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#mano-main-content").evaluate(element => element === document.activeElement), true);
  assert.equal(new URL(page.url()).hash, mainHash, "Skipping to main must not overwrite application routing");

  const trigger = page.getByTestId("open-hub-drawer-btn");
  await trigger.focus();
  await page.keyboard.press("Enter");
  const tools = page.locator("#mano-tools-dialog");
  await tools.waitFor();
  assert.ok(await tools.getByRole("button", { name: "بستن منو", exact: true }).evaluate(element => element === document.activeElement), "Drawer must receive useful initial keyboard focus");
  assert.equal(await page.locator("#root").evaluate(element => element.inert), true, "Background controls must be inert while the drawer is open");
  assert.equal(await page.evaluate(() => document.body.style.overflow), "hidden");
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
  await tools.evaluate(panel => {
    const controls = [...panel.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length);
    controls.at(-1).focus();
  });
  await page.keyboard.press("Tab");
  assert.equal(await tools.evaluate(panel => document.activeElement === [...panel.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].find(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length)), true, "Tab must wrap inside the modal");
  await page.keyboard.press("Shift+Tab");
  assert.equal(await tools.evaluate(panel => document.activeElement === [...panel.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length).at(-1)), true, "Shift+Tab must wrap inside the modal");
  await page.keyboard.press("Escape");
  await tools.waitFor({ state: "hidden" });
  assert.equal(await trigger.evaluate(element => element === document.activeElement), true, "Closing the drawer must restore its trigger focus");
  assert.equal(await page.locator("#root").evaluate(element => element.inert), false);
  assert.equal(await page.evaluate(() => document.body.style.overflow), "");

  await trigger.click();
  await page.getByTestId("drawer-search-btn").click();
  const search = page.locator("#mano-search-dialog");
  await search.waitFor();
  const searchInput = search.getByRole("searchbox", { name: "عبارت جست‌وجو", exact: true });
  assert.equal(await searchInput.evaluate(element => element === document.activeElement), true);
  assert.equal(await tools.count(), 0, "Moving from tools to search must leave exactly one active modal");
  assert.equal(await page.locator("#root").evaluate(element => element.inert), true);
  await searchInput.fill("تب");
  await page.keyboard.press("Escape");
  await search.waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => document.activeElement === document.body), false, "Search must restore focus to a connected control or main content");
  assert.equal(await page.locator("#root").evaluate(element => element.inert), false);

  await trigger.click();
  await tools.getByTestId("open-pharmacist-portal-link").click();
  await page.getByTestId("pharmacist-portal-screen").waitFor();
  assert.equal(new URL(page.url()).hash, "#/pharmacist-portal");
  assert.ok(await page.getByTestId("mobile-nav-pharmacist").isVisible());
  assert.equal(await page.getByTestId("mobile-nav-family").count(), 0);
  assert.equal(await page.getByTestId("pharmacist-portal-external-link").getAttribute("href"), "/pharmacist/", "The server-authenticated staff entry must remain reachable");
  await page.getByTestId("pharmacist-quick-atlas").click();
  await page.getByTestId("product-atlas-screen").waitFor();
  assert.ok(await page.getByTestId("mobile-nav-pharmacist").isVisible(), "Opening atlas preserves the pharmacist workspace");
  await page.goBack();
  await page.getByTestId("pharmacist-portal-screen").waitFor();
  const familyReturn = page.getByTestId("pharmacist-portal-screen").getByRole("button", { name: "بازگشت به فضای خانواده", exact: true });
  assert.equal(await familyReturn.count(), 1);
  await familyReturn.click();
  await page.getByTestId("home-screen").waitFor();
  assert.ok(await page.getByTestId("mobile-nav-family").isVisible());
  assert.equal(await page.getByTestId("mobile-nav-pharmacist").count(), 0);

  // The compact navigation must bridge the tablet widths before desktop navigation begins.
  const navigationTestViewport = page.viewportSize();
  try {
    await page.setViewportSize({ width: 820, height: 1180 });
    assert.ok(await page.getByTestId("mobile-nav-family").isVisible(), "Tablet must retain direct family navigation");
    assert.equal(await page.getByRole("navigation", { name: "ناوبری اصلی", exact: true }).isVisible(), false);
    await page.setViewportSize({ width: 1280, height: 900 });
    assert.ok(await page.getByRole("navigation", { name: "ناوبری اصلی", exact: true }).isVisible());
    assert.equal(await page.getByTestId("mobile-nav-family").isVisible(), false);
  } finally {
    if (navigationTestViewport) await page.setViewportSize(navigationTestViewport);
  }

  const destinations = [
    ["symptoms", "symptom-navigator-screen"], ["fever-dose", "fever-dose-screen"],
    ["syrup-scanner", "syrup-scanner-screen"], ["medicines", "medicines-screen"],
    ["supplements-hygiene", "supplements-hygiene-screen"], ["skin", "skin-screen"],
    ["devices", "devices-screen"], ["growth", "growth-screen"],
    ["vaccines", "vaccines-screen"], ["treatment-plan", "treatment-plan-screen"],
    ["care-cards", "care-cards-screen"], ["visit-sheet", "clinical-visit-sheet-screen"], ["nutrition", "nutrition-screen"], ["labs", "labs-screen"],
    ["topics", "topics-screen"], ["faq", "faq-screen"],
    ["ask-pharmacist", "ask-pharmacist-screen"], ["my-child", "my-child-screen"],
  ];
  for (const [id, screenId] of destinations) {
    await trigger.click();
    await tools.waitFor();
    assert.equal(await tools.locator("section[aria-labelledby^=\"mano-tools-group-\"]").count(), 4, "The complete family catalog must remain grouped by user task");
    assert.ok(await tools.getByTestId("open-pharmacist-portal-link").isVisible(), "Separate staff portal must remain reachable");
    assert.equal(await tools.locator('[data-testid^="hub-destination-"]').count(), destinations.length);
    await tools.getByTestId(`hub-destination-${id}`).click();
    await page.getByTestId(screenId).waitFor();
    assert.equal(new URL(page.url()).hash, `#/${id}`, `${id} must open its real routed screen`);
    assert.equal(await tools.count(), 0);
  }

  await openRoute(page, "care-cards", "care-cards-screen");
  const followup = page.getByTestId("care-followup-panel");
  const trend = followup.getByTestId("followup-trend-IMPROVING");
  const adherence = followup.getByTestId("followup-adherence-TAKEN_AS_DIRECTED");
  const report = followup.getByTestId("care-followup-handoff-preview");
  assert.equal(await trend.getAttribute("aria-pressed"), "false");
  assert.equal(await adherence.getAttribute("aria-pressed"), "false");
  assert.equal(await report.count(), 0);
  assert.equal(await followup.getByTestId("care-followup-send-queue-btn").count(), 0);
  const earlyUrgent = followup.getByTestId("care-followup-early-urgent");
  const askPharmacist = followup.getByTestId("care-followup-ask-pharmacist-btn");
  assert.ok(await askPharmacist.isVisible(), "Consultation must be available before answers");
  assert.equal(await earlyUrgent.count(), 0);
  await followup.getByTestId("followup-trend-WORSENING").click();
  assert.ok(await earlyUrgent.isVisible());
  assert.match(await earlyUrgent.textContent(), /منتظر تکمیل فرم یا پاسخ آنلاین نمانید/);
  assert.equal(await report.count(), 0);
  assert.ok(await askPharmacist.isEnabled());
  await followup.getByRole("button", {name:"شروع مجدد"}).click();
  assert.equal(await earlyUrgent.count(), 0);
  await followup.getByTestId("followup-flag-breathing_trouble").check();
  assert.ok(await earlyUrgent.isVisible(), "Red flag alone triggers urgent warning");
  assert.equal(await report.count(), 0);
  for (const id of ["care-followup-save-btn","care-followup-print-btn","care-followup-copy-btn","care-followup-send-queue-btn"]) {
    assert.equal(await followup.getByTestId(id).count(), 0, "Incomplete report actions must remain absent");
  }
  await followup.getByRole("button", {name:"شروع مجدد"}).click();
  assert.equal(await earlyUrgent.count(), 0);
  await trend.click();
  assert.equal(await report.count(), 0);
  await adherence.click();
  await report.waitFor();
  assert.match(await report.textContent(), /علائم بهتر شده/);
  await followup.getByTestId("followup-flag-breathing_trouble").check();
  assert.match(await report.textContent(), /ارجاع فوری/);
  await followup.getByRole("button", {name:"شروع مجدد"}).click();
  assert.equal(await trend.getAttribute("aria-pressed"), "false");
  assert.equal(await adherence.getAttribute("aria-pressed"), "false");
  assert.equal(await report.count(), 0);

  await openRoute(page, "fever-dose", "fever-dose-screen");
  const countdownSafety = await page.getByTestId("dose-countdown-safety-note").textContent();
  assert.match(countdownSafety, /فقط نوبت‌های ثبت‌شده/);
  assert.match(countdownSafety, /مصرف بیش‌ازحد/);
  await page.getByTestId("dose-age-input").fill("18");
  await page.getByTestId("dose-weight-input").fill("11");
  await page.getByTestId("formulation-btn-acetaminophen_drops_100").click();
  await page.getByTestId("dose-label-confirm-checkbox").check();
  await page.getByTestId("dose-calculated-result").waitFor();
  const syringeText = await page.getByTestId("visual-syringe-canvas").textContent();
  assert.match(syringeText, /mL/);
  assert.doesNotMatch(syringeText, /قطره استاندارد|۲۰\s*قطره|20\s*(?:drops|قطره)/, "Generic drops-per-mL conversions must not appear even on the drops formulation");

  await openRoute(page, "growth", "growth-screen");
  await page.getByTestId("growth-sex-boy").click();
  assert.equal(await page.getByTestId("growth-sex-boy").getAttribute("aria-pressed"), "true");
  assert.equal(await page.getByTestId("growth-sex-girl").getAttribute("aria-pressed"), "false");
  await page.getByRole("button", { name: "قد (cm)", exact: true }).click();
  assert.equal(await page.getByRole("button", { name: "قد (cm)", exact: true }).getAttribute("aria-pressed"), "true");
  await page.getByTestId("growth-age-input").fill("23");
  await page.getByTestId("growth-value-input").fill("84");
  const method = page.getByTestId("growth-height-method-confirm");
  const assessment = page.getByTestId("who-growth-assessment");
  assert.equal(await page.getByTestId("who-growth-reference-segment").count(), 2, "Height curve must not bridge measurement methods");
  assert.equal(await assessment.count(), 0, "Height requires method confirmation");
  await method.check();
  await assessment.waitFor();
  await page.getByTestId("growth-age-input").fill("24");
  assert.equal(await method.isChecked(), false, "Changing age must invalidate height method confirmation");
  assert.equal(await assessment.count(), 0);
  await method.check();
  await assessment.waitFor();
  await page.getByTestId("growth-value-input").fill("85");
  assert.equal(await method.isChecked(), false, "Changing height invalidates the previous method confirmation");
  await page.getByRole("button", { name: "وزن (kg)", exact: true }).click();
  assert.equal(await page.getByTestId("growth-value-input").inputValue(), "", "Height must never be reused as weight");
  assert.equal(await assessment.count(), 0);

  await openRoute(page, "home", "home-screen");
  await page.getByTestId("home-role-entry").waitFor();
  await page.getByTestId("home-family-entry").click();
  await page.getByTestId("my-child-screen").waitFor();
  assert.equal(new URL(page.url()).hash, "#/my-child");
  await openRoute(page, "home", "home-screen");
  await page.getByTestId("home-pharmacist-entry").click();
  await page.getByTestId("pharmacist-portal-screen").waitFor();
  assert.equal(new URL(page.url()).hash, "#/pharmacist-portal");
  await openRoute(page, "home", "home-screen");
  assert.ok(await page.getByTestId("mobile-nav-family").isVisible());
  const homeOrder = await page.getByTestId("home-screen").evaluate(root => {
    const role = root.querySelector('[data-testid="home-role-entry"]');
    const hero = root.querySelector('[data-testid="home-hero-banner"]');
    const tasks = root.querySelector('[data-testid="reference-care-tiles"]');
    return Boolean(role && hero && tasks &&
      (role.compareDocumentPosition(hero) & Node.DOCUMENT_POSITION_FOLLOWING) &&
      (hero.compareDocumentPosition(tasks) & Node.DOCUMENT_POSITION_FOLLOWING));
  });
  assert.equal(homeOrder, true, "Role access and primary care stay on the shortened homepage");
  for (const id of ["home-product-atlas", "home-active-safety-digest", "home-vaccine-next-summary", "fever-dose-timeline-card", "home-pharmacist-spotlight", "home-apothecary-toolbox"]) {
    assert.equal(await page.getByTestId(id).count(), 0, `Repeated homepage section must be removed: ${id}`);
  }
  assert.equal(await page.getByTestId("home-urgent-safety-strip").count(), 0, "No empty warnings panel on Home");
  const toolbarTools = page.getByTestId("open-hub-drawer-btn");
  await toolbarTools.focus();
  await page.keyboard.press("Enter");
  const toolsDialog = page.locator("#mano-tools-dialog");
  await toolsDialog.waitFor();
  await toolsDialog.screenshot({ path: "web-artifacts/reference-toolbox-412.png" });
  for (const id of ["care", "tracking", "learn", "profile"]) {
    const group = toolsDialog.getByTestId(`tool-group-${id}`);
    await group.click();
    assert.equal(await group.getAttribute("aria-pressed"), "true");
    assert.ok(await toolsDialog.getByTestId(/^hub-destination-/).count(), "Each group retains actual destinations");
  }
  await page.keyboard.press("Escape");
  await toolsDialog.waitFor({ state: "detached" });
  assert.equal(await toolbarTools.evaluate(el => el === document.activeElement), true);
  await toolbarTools.click();
  await page.getByTestId("hub-product-atlas").click();
  await page.getByTestId("product-atlas-screen").waitFor();
  assert.equal(await page.locator("#mano-tools-dialog").count(), 0, "Opening the atlas closes the tools dialog");
  await openRoute(page, "my-child", "my-child-screen");
  const profileTimeline = page.getByTestId("profile-fever-timeline-section");
  await profileTimeline.getByTestId("fever-dose-timeline-card").screenshot({ path: "web-artifacts/reference-timeline-412.png" });
  const vaccineRow = page.getByTestId("child-hub-vaccines");
  await vaccineRow.getByTestId("profile-vaccine-next-summary").waitFor();
  assert.equal(await page.getByTestId("profile-vaccine-next-summary").count(), 1);
  await page.getByTestId("home-active-safety-digest").waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await assertNoPageOverflow(page, "Reference child profile 412px");
  await page.screenshot({ path: "web-artifacts/reference-child-profile-412.png" });
  await openRoute(page, "home", "home-screen");
  assert.equal(await page.getByTestId("reference-care-tiles").getByRole("button").count(), 4);
  await page.getByTestId("reference-care-symptoms").click();
  await page.getByTestId("symptom-category-breathing").click();
  assert.equal(await page.getByTestId("symptom-category-breathing").getAttribute("aria-pressed"), "true");
  assert.ok(await page.getByTestId("symptom-flow-btn-cough").isVisible());
  assert.equal(await page.getByTestId("symptom-flow-btn-fever").count(), 0);
  assert.ok(await page.getByTestId("symptom-emergency-guide-btn").isVisible());
  await page.getByTestId("symptom-category-all").click();
  assert.ok(await page.getByTestId("symptom-flow-btn-fever").isVisible());
  await openRoute(page, "home", "home-screen");
  assert.equal(await page.getByTestId("hero-emergency-status").count(), 0);
  assert.equal(await page.getByTestId("hero-quick-call-115-btn").count(), 0);
  assert.ok(await page.getByTestId("hero-quick-emergency-btn").isVisible());
  await page.setViewportSize({ width: 1024, height: 768 });
  await toolbarTools.hover();
  const tabletFlyout = page.getByTestId("header-tools-flyout");
  await tabletFlyout.waitFor({ state: "visible" });
  const tabletPanel = await tabletFlyout.boundingBox();
  assert.ok(tabletPanel && tabletPanel.x >= 0 && tabletPanel.x + tabletPanel.width <= 1025, "Flyout remains visible when tablet navigation wraps");
  await page.keyboard.press("Escape");
  await tabletFlyout.waitFor({ state: "detached" });
  await page.mouse.move(500, 630);
  await page.setViewportSize({ width: 1440, height: 900 });
  await toolbarTools.hover();
  const flyout = page.getByTestId("header-tools-flyout");
  await flyout.waitFor({ state: "visible" });
  const panelBounds = await flyout.boundingBox();
  assert.ok(panelBounds && panelBounds.x >= 0 && panelBounds.x + panelBounds.width <= 1441, "RTL flyout stays inside the desktop viewport");
  await page.keyboard.press("Escape");
  await flyout.waitFor({ state: "detached" });
  await page.mouse.move(720, 620);
  await toolbarTools.hover();
  await flyout.getByTestId("header-tool-vaccines").click();
  await page.waitForURL(url => url.hash === "#/vaccines");
  await flyout.waitFor({ state: "detached" });
  await openRoute(page, "home", "home-screen");
  await page.setViewportSize({ width: 360, height: 820 });
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  const roleLayout = await page.getByTestId('home-role-entry').evaluate(async section => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const family = section.querySelector('[data-testid="home-family-entry"]')?.getBoundingClientRect();
    const pharmacist = section.querySelector('[data-testid="home-pharmacist-entry"]')?.getBoundingClientRect();
    const brokenWords = [];
    for (const id of ['home-family-title', 'home-family-description', 'home-pharmacist-title', 'home-pharmacist-description']) {
      const label = section.querySelector('#' + id);
      const bounds = label?.getBoundingClientRect();
      if (!bounds?.width || !bounds.height || !label.textContent.trim()) {
        brokenWords.push([id, 'missing or hidden label']);
        continue;
      }
      const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const match of node.data.matchAll(/\S+/gu)) {
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          const parts = [...range.getClientRects()].filter(rect => rect.width > 0);
          if (!parts.length || parts.some(rect =>
            Math.abs(rect.top - parts[0].top) > 2 || rect.left < bounds.left - 1 || rect.right > bounds.right + 1
          )) brokenWords.push([id, match[0]]);
        }
      }
    }
    // Read both positions in the same frame so Chromium scroll anchoring after
    // changing root text size cannot shift the coordinate origin between reads.
    return family && pharmacist ? {
      brokenWords,
      familyBottom: family.bottom, pharmacistTop: pharmacist.top,
      familyWidth: family.width, pharmacistWidth: pharmacist.width,
      familyLeft: family.left, pharmacistLeft: pharmacist.left,
      familyTextWidth: section.querySelector('#home-family-title')?.getBoundingClientRect().width,
      pharmacistTextWidth: section.querySelector('#home-pharmacist-title')?.getBoundingClientRect().width,
    } : null;
  });
  assert.ok(roleLayout && roleLayout.familyWidth > 0 && roleLayout.pharmacistWidth > 0 &&
    Math.abs(roleLayout.familyLeft - roleLayout.pharmacistLeft) <= 1 &&
    roleLayout.pharmacistTop >= roleLayout.familyBottom - 1,
    `Role entry cards must stack rather than split Persian words into narrow columns at 200% text size: ${JSON.stringify(roleLayout)}`);
  assert.ok(roleLayout.familyTextWidth >= 160 && roleLayout.pharmacistTextWidth >= 160,
    `Role cards must leave space for Persian text at 200% size: ${JSON.stringify(roleLayout)}`);
  assert.deepEqual(roleLayout.brokenWords, [], 'Persian role titles and descriptions must wrap between words at 200%');
  await assertNoPageOverflow(page, "200% text-size home reflow");
  assert.ok(await page.getByTestId('home-atlas-shortcut').isVisible(), 'Atlas remains directly accessible at 200%');
  for (const control of await page.locator('header button').all()) {
    const rect = await control.boundingBox();
    if (rect) assert.ok(rect.x >= 0 && rect.x + rect.width <= 361, "Header controls must not clip at 200% text size");
  }
  await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement?.blur(); });
  await page.keyboard.press("Control+Home");
  const assertVisibleKeyboardFocus = async (key, stops) => {
    for (let stop = 0; stop < stops; stop++) {
      await page.keyboard.press(key);
      const focused = await page.evaluate(() => {
        const element = document.activeElement;
        const rect = element.getBoundingClientRect();
        const nav = document.querySelector('nav[aria-label="ناوبری موبایل"]');
        return { inMain: Boolean(element.closest('main')), tag: element.tagName, testId: element.getAttribute('data-testid'), top: rect.top, bottom: rect.bottom, headerBottom: document.querySelector('header').getBoundingClientRect().bottom, navTop: nav.getBoundingClientRect().top, scrollY: window.scrollY };
      });
      if (focused.inMain) assert.ok(focused.top >= focused.headerBottom - 1 && focused.bottom <= focused.navTop + 1, `Keyboard focus must remain visible between the sticky header and fixed bottom navigation (${key} stop ${stop}): ${JSON.stringify(focused)}`);
    }
  };
  await assertVisibleKeyboardFocus("Tab", 14);
  await assertVisibleKeyboardFocus("Shift+Tab", 10);
  await page.screenshot({ path: "web-artifacts/react-home-font-200.png", fullPage: true });
  await context.close();

  const onboardingContext = await browser.newContext({ viewport: { width: 320, height: 480 }, locale: "fa-IR", reducedMotion: "reduce" });
  const onboardingPage = await onboardingContext.newPage();
  onboardingPage.on("pageerror", error => errors.push(error.message));
  await onboardingPage.goto(origin, { waitUntil: "networkidle" });
  const onboarding = onboardingPage.locator("#mano-onboarding-dialog");
  await onboarding.waitFor();
  assert.equal(await onboarding.getAttribute("aria-label"), "آشنایی با مانو کید", "Onboarding dialog must retain its accessible name");
  assert.equal(await onboarding.getByRole("heading", { name: "به مانو کید خوش آمدید", exact: true }).evaluate(element => element === document.activeElement), true, "Onboarding must focus its actual first-slide heading");
  const onboardingRect = await onboarding.boundingBox();
  assert.ok(onboardingRect.y >= 0 && onboardingRect.y + onboardingRect.height <= 481, "Short-screen onboarding must fit within the viewport");
  assert.equal(await onboarding.evaluate(element => element.scrollHeight > element.clientHeight), true, "Long onboarding content must scroll rather than clip");
  assert.equal(await onboardingPage.locator("#root").evaluate(element => element.inert), true);
  await onboardingPage.keyboard.press("Escape");
  await onboarding.waitFor({ state: "hidden" });
  assert.equal(await onboardingPage.locator("#mano-main-content").evaluate(element => element === document.activeElement), true, "Optional onboarding must be dismissible with focus moved to main content");
  await assertNoPageOverflow(onboardingPage, "320px short-screen home");
  await onboardingPage.screenshot({ path: "web-artifacts/react-home-short-screen.png", fullPage: true });
  await onboardingContext.close();
  console.log("UX browser checks passed: first-viewport tasks, 18 grouped routes, modal keyboard/inert/focus contracts, reduced motion, 200% text reflow and optional short-screen onboarding.");
}

async function verifyRetiredAtlasSearch(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, locale: "fa-IR" });
  try {
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(`${origin}/?autostart=1#/product-atlas`, { waitUntil: "networkidle" });
    const section = page.getByTestId("published-product-photos");
    const search = section.getByRole("searchbox", { name: "جست‌وجوی محصول", exact: true });
    const notice = section.getByTestId("atlas-retired-search");
    const catalog = section.getByTestId("atlas-catalog-results");
    // No query: opening the catalog shows a registered product image on the first page.
    if ((await catalog.getAttribute("open")) === null) await catalog.locator("summary").click();
    const ordinaryRow = catalog.locator("ul > li")
      .filter({ hasNotText: "فقط شناسایی بسته" }).filter({ has: page.locator("img") })
      .filter({ hasNot: page.getByTestId("atlas-result-photo-status") }).first();
    const browsePhoto = ordinaryRow.locator("img");
    await browsePhoto.scrollIntoViewIfNeeded();
    await browsePhoto.evaluate(image => image.decode());
    assert.equal(await search.inputValue(), "");
    assert.doesNotMatch(await ordinaryRow.innerText(), /مرجع تصویری عمومی/);
    const gallery = section.getByTestId("atlas-public-results");
    assert.equal(await gallery.count(), 0, "Unscoped atlas has no mixed photo gallery");
    for (const q of ["NAN AL 110", "نان ال ۱۱۰"]) {
      await search.fill(q);
      await notice.waitFor();
      assert.equal(await notice.getAttribute("role"), "status");
      assert.match(await notice.textContent(), /در فهرست فعال اطلس نیست/);
      assert.doesNotMatch(await notice.textContent(), /AL\s*110|نان ال\s*۱۱۰/i);
      assert.equal(await catalog.count(), 0, "A retired query must not display a substitute card");
      assert.equal(await section.getByTestId("atlas-public-results").locator("img").count(), 0);
      assert.equal(await section.getByTestId("family-representative-gallery").count(), 0);
      assert.equal(await section.getByTestId("general-reference-gallery").count(), 0);
    }
    for (const q of ["NAN-LF", "نان ال‌اف"]) {
      await search.fill(q);
      await notice.waitFor({ state: "detached" });
      await catalog.getByText(/NAN Expertpro LF/).waitFor();
      assert.equal(await catalog.locator("ul > li").count(), 1, "Only the active LF record should match an exact LF query");
    }
    await search.fill("NAN HA2");
    await catalog.locator('[data-atlas-product-link="family:nan-ha-2"]').waitFor();
    assert.equal(await catalog.getByTestId("atlas-result-open").getAttribute("href"), "#/product-atlas/" + encodeURIComponent("family:nan-ha-2"));
    assert.equal(await catalog.locator("ul > li").count(), 1);
    for (const [query, guideId] of [["تب‌سنج", "thermometry"], ["ترمومتر", "thermometry"], ["سرنگ", "oral_syringe_liquid"]]) {
      await search.fill(query);
      const guide = catalog.getByTestId("atlas-device-guide");
      await guide.waitFor();
      assert.equal(await guide.getAttribute("href"), "#/devices?guide=" + guideId);
      assert.equal(await catalog.locator("ul > li").count(), 0, "A device guide is not a product");
    }
    for (const [q, key] of [
      ["فولیمکس", "family:alltone-folimax-30"],
      ["فروگلوبین پلاس", "family:vitabiotics-feroglobin-plus-liquid-200"],
    ]) {
      await search.fill(q);
      await catalog.locator('[data-atlas-product-link="'+key+'"]').waitFor();
      const result = catalog.locator("ul > li");
      assert.equal(await result.count(), 1);
      if (key === "family:alltone-folimax-30") {
        assert.match(await result.getByTestId("atlas-result-photo-status").textContent(), /تصویر نماینده؛ عکس دقیق این فرآورده نیست/);
        assert.equal(await result.locator("img").count(), 1, "Folimax has a labeled photographic reference");
      } else {
        assert.match(await result.getByTestId("atlas-result-photo-status").textContent(), /مرجع تصویری عمومی؛ توصیه مصرف کودک نیست/);
        const photo = result.locator('img[src*="51cfc87aa08415b74"]');
        assert.equal(await photo.count(), 1, "Owner-authorized Feroglobin general reference must be visible");
        await photo.scrollIntoViewIfNeeded();
        await photo.evaluate(img => img.decode());
        assert.ok(await photo.evaluate(img => img.naturalWidth > 0));
      }
    }
    await search.fill("تاماویر");
    const tamavirResult = catalog.locator("ul > li").filter({ has: page.locator('[data-atlas-product-link="family:tamavir-60-75"]') });
    await tamavirResult.waitFor();
    assert.match(await tamavirResult.getByTestId("atlas-result-photo-status").textContent(), /مرجع آرشیوی کم‌وضوح.*حجم بسته از تصویر تأیید نشده/);
    const tamavirPhoto = tamavirResult.locator('img[src*="7c21ee5ffaa084a5"]');
    await tamavirPhoto.scrollIntoViewIfNeeded();
    await tamavirPhoto.evaluate(img => img.decode());
    assert.ok(await tamavirPhoto.evaluate(img => img.naturalWidth > 0));
    await search.fill("استامینوفن فارماشیمی");
    const resultFor = (key) => catalog.locator("ul > li").filter({ has: page.locator('[data-atlas-product-link="'+key+'"]') });
    const existing125 = resultFor("family:acetaminophen-pharmachemi-rectal-125");
    await existing125.waitFor();
    assert.match(await existing125.getByTestId("atlas-result-photo-status").innerText(), /تصویر نماینده/);
    assert.equal(await resultFor("family:acetaminophen-pharmachemi-rectal-325").count(), 0);
    assert.equal(await existing125.locator('img[src*="6408f6f6359f61c2"]').count(), 0);
    for (const [query,key] of [
      ["استامینوفن داروپخش","family:acetaminophen-daroupakhsh-rectal-325"],
      ["سالبوتامول داروپخش","family:salbutamol-daroupakhsh-120"],
    ]) {
      await search.fill(query);
      assert.equal(await section.locator('[data-atlas-product-link="'+key+'"]').count(),0);
    }
    await page.setViewportSize({ width: 320, height: 800 });
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    const status = section.getByTestId("atlas-search-status");
    const subcategory = section.getByTestId("atlas-subcategory-filters").getByRole("combobox");
    const shelves = section.getByTestId("atlas-quick-categories");
    assert.equal(await shelves.locator(".atlas-shelf-button").count(), 5);
    assert.equal(await shelves.locator('.atlas-shelf-button [aria-hidden="true"] svg').count(), 5, "Each shelf has a decorative icon and an accessible text label");
    await shelves.getByRole("button", { name: "دارو و مکمل", exact: true }).click();
    const medicine = shelves.getByRole("button", { name: /^داروها/ });
    await medicine.click();
    assert.equal(await medicine.getAttribute("aria-pressed"), "true");
    const categoryDisclosure = section.getByTestId("atlas-category-disclosure");
    await categoryDisclosure.locator("summary").click();
    assert.equal(await categoryDisclosure.evaluate(node => node.open), false);
    await page.getByRole("navigation", { name: "مسیر دسترسی به محصولات" }).getByRole("button", { name: /دسته‌بندی تصویری/ }).click();
    assert.equal(await categoryDisclosure.evaluate(node => node.open), true, "Category shortcut must reopen the collapsed filter");
    assert.equal(await shelves.locator("button").first().evaluate(node => node === document.activeElement), true, "Category shortcut must move focus to a visible button");
    assert.equal(await medicine.getAttribute("aria-pressed"), "true", "Collapsing the category filter must preserve the selected category");
    const browseResults = section.locator("#atlas-browse-results");
    await section.getByRole("link", { name: "رفتن به نتایج", exact: true }).click();
    assert.equal(await browseResults.locator("details").evaluate(node => node.open), true, "Jumping to category results must open the list");
    assert.equal(await browseResults.evaluate(node => node === document.activeElement), true);
    await subcategory.selectOption("antiviral");
    const pulmicort = "پالمیکورت ۰٫۲۵ mg/mL";
    await search.fill(pulmicort);
    assert.equal(await status.getAttribute("role"), "status");
    assert.match(await status.textContent(), /۰ نتیجه در داروها، ضد ویروس/);
    assert.equal(await catalog.locator("ul > li").count(), 0, "The unrelated subcategory must not show substitute cards");
    assert.equal(await catalog.getByRole("status").count(), 0, "The search count must own the results announcement");
    const broaden = section.getByRole("button", { name: "جست‌وجو در همهٔ زیرگروه‌های همین دسته", exact: true });
    await broaden.focus();
    await page.keyboard.press("Enter");
    await catalog.locator('[data-atlas-product-link="family:pulmicort-cobel-neb-025"]').waitFor();
    assert.equal(await catalog.locator("ul > li").count(), 1);
    assert.equal(await search.inputValue(), pulmicort, "Widening the subcategory must keep the original query");
    assert.equal(await medicine.getAttribute("aria-pressed"), "true");
    assert.equal(await subcategory.inputValue(), "");
    assert.equal(await search.evaluate(element => element === document.activeElement), true);
    assert.doesNotMatch(await status.textContent(), /ضد ویروس/);
    const atlasHash = await page.evaluate(() => location.hash);
    await section.getByRole("link", { name: "رفتن به نتایج", exact: true }).click();
    const resultJump = section.locator("#atlas-browse-results");
    assert.equal(await resultJump.evaluate(node => node === document.activeElement), true);
    assert.equal(await page.evaluate(() => location.hash), atlasHash);

    await assertNoPageOverflow(page, "320px Atlas query widening at 200% text size");

    // A detail round-trip belongs to the same mounted browse session.
    await subcategory.selectOption("respiratory");
    const result = catalog.locator('[data-atlas-product-link="family:pulmicort-cobel-neb-025"]');
    await result.click();
    const detail = page.getByTestId("atlas-product-detail");
    await detail.getByRole("button", { name: "بازگشت به اطلس", exact: true }).click();
    await result.waitFor();
    assert.equal(await search.inputValue(), pulmicort);
    assert.equal(await medicine.getAttribute("aria-pressed"), "true");
    assert.equal(await subcategory.inputValue(), "respiratory");
    assert.equal(await result.evaluate(element => element === document.activeElement), true, "Returning should focus the opened product");

    const clearFilters = section.getByRole("button", { name: "پاک‌کردن فیلتر", exact: true });
    await clearFilters.click();
    assert.equal(await shelves.getByRole("button", { name: "همه محصولات", exact: true }).getAttribute("aria-pressed"), "true");
    assert.equal(await subcategory.count(), 0);
    assert.ok(await clearFilters.isDisabled());
    assert.equal(await search.inputValue(), pulmicort, "Clearing filters must not erase the exact package query");
    assert.equal(await search.evaluate(element => element === document.activeElement), true);
    assert.equal(await catalog.locator("ul > li").count(), 1);
    assert.match(await status.textContent(), /۱ نتیجه در همهٔ دسته‌ها/);

    await search.fill("FTECO Nasal Aspirator");
    const aspirator = catalog.locator('[data-atlas-product-link="pack:fteco-nasal-aspirator"]');
    await aspirator.waitFor();
    assert.equal(await catalog.locator('img[src*="device-detail-references"]').count(), 0);
    assert.equal(await catalog.locator('img[src*="mano-intake-fteco-nasal-aspirator"]').count(), 0);
    await aspirator.click();
    const device = page.getByTestId("atlas-product-detail");
    const caption = device.getByTestId("atlas-device-photo-caption");
    await caption.waitFor();
    assert.match(await caption.textContent(), /شمارهٔ مدل در عکس قابل تأیید نیست/);
    const deviceImage = device.locator('img[src*="device-detail-references/fteco-nasal-aspirator.webp"]');
    await deviceImage.scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => {
        const img = document.querySelector('[data-testid="atlas-product-detail"] img[src*="device-detail-references/fteco-nasal-aspirator.webp"]');
        return img instanceof HTMLImageElement && img.complete && img.naturalWidth === 1600;
      },
      undefined,
      { timeout: 12_000 }
    );
    assert.equal(await deviceImage.count(), 1);
    await assertNoPageOverflow(page, "320px FTECO aspirator detail at 200% text size");
    // Bring the lazy photo into view before waiting for its recovery at 200%.
    const supramilHash = '006856c8bf13fa4454e33ce5b065f8862672de7ec07800a8f32c34b79e4c4cc7';
    const source = '/assets/images/published-products/'+supramilHash+'.jpg';
    const derivative = '/assets/images/normalized-display/'+supramilHash+'.webp';
    const matchesDerivative = url => url.pathname === derivative;
    let intercepted = 0;
    const failDerivative = async route => { intercepted++; await route.abort(); };
    await page.route(matchesDerivative, failDerivative);
    try {
      await openRoute(page,'product-atlas/'+encodeURIComponent('base:supramil-2'),'atlas-product-detail');
      // Force the lazy detail image to load without scrolling a transient link.
      await detail.locator('img').evaluateAll(images => {
        for (const image of images) image.loading = 'eager';
      });
      await page.waitForFunction(src => {
        const image = document.querySelector('img[src="'+src+'"]');
        return image?.complete && image.naturalWidth > 0;
      },source,{timeout:12_000}).catch(async error => {
        const images = await detail.locator('img').evaluateAll(nodes => nodes.map(image => ({src:image.getAttribute('src'),complete:image.complete,width:image.naturalWidth})));
        throw new Error('Fallback image did not recover: '+JSON.stringify({intercepted,images}),{cause:error});
      });
      assert.equal(await detail.locator('a[href="'+source+'"]').count(),1,'the recovered source link must be present');
      assert.equal(intercepted,1,'the normalized Supramil asset must fail exactly once');
    } finally {
      await page.unroute(matchesDerivative,failDerivative);
    }
    // Use a pack actually rendered by the current catalog, rather than a stale hard-coded binding.
    await page.goto(`${origin}/?autostart=1#/product-atlas`, { waitUntil: "networkidle" });
    if ((await catalog.getAttribute("open")) === null) await catalog.locator("summary").click();
    await search.fill("reset");
    await search.fill("");
    const resetCatalog = section.getByRole("button", { name: "پاک‌کردن فیلتر", exact: true });
    if (await resetCatalog.isEnabled()) await resetCatalog.click();
    const registry = JSON.parse(await readFile(new URL("../src/data/catalog-review/normalized-display-photos.json", import.meta.url), "utf8"));
    const safePaths = new Map(registry.entries
      .filter(row => row.displayAllowed && row.sourceFlags?.length === 0 && row.sourcePath !== row.displayPath)
      .map(row => [row.displayPath, row.sourcePath]));
    const nextPage = catalog.getByRole("button", { name: "بعدی", exact: true });
    const findDerivative = async () => {
      const rows = await catalog.locator("ul > li").evaluateAll(elements => elements.map(row => ({
        key: row.querySelector("[data-atlas-product-link]")?.getAttribute("data-atlas-product-link"),
        path: row.querySelector("img")?.getAttribute("src"),
      })));
      return rows.find(row => row.key && safePaths.has(row.path));
    };
    let candidate = await findDerivative();
    let candidatePage = 0;
    while (!candidate && await nextPage.count() && await nextPage.isEnabled()) {
      await nextPage.click();
      candidatePage++;
      candidate = await findDerivative();
    }
    assert.ok(candidate, "The unfiltered catalog must render a clean registered derivative");
    const targetRow = catalog.locator("ul > li").filter({ has: page.locator(`[data-atlas-product-link=${JSON.stringify(candidate.key)}]`) });
    const thumbnail = targetRow.locator(`img[src=${JSON.stringify(candidate.path)}]`);
    await thumbnail.evaluate(async image => { image.loading = "eager"; await image.decode(); });
    assert.equal(await thumbnail.evaluate(image => image.naturalWidth), 1600);
    assert.equal(await targetRow.locator("img").count(), 1, "The row must keep a single image");

  } finally {
    await context.close();
  }
}

async function verifyCarePlanTrust(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "fa-IR" });
  context.setDefaultTimeout(12_000);
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`${origin}/?autostart=1#/treatment-plan`, { waitUntil: "networkidle" });
  const screen = page.getByTestId("treatment-plan-screen");
  await screen.waitFor();
  await page.getByTestId("treatment-empty-state").waitFor();
  assert.match(await page.getByTestId("treatment-progress-counter").textContent(), /۰\s*\/\s*۰/);
  assert.equal(await page.locator('article[data-testid^="treatment-med-"]').count(), 0, "A fresh care plan must not contain demo medicines");
  assert.doesNotMatch(await screen.textContent(), /داروخانه شبانه‌روزی دکتر رضایی|۱۲۳۴۵|آزیترومایسین|آراد/);
  const reminder = screen.getByRole("checkbox", { name: /یادآور خودکار/ });
  assert.ok(await reminder.isDisabled(), "An unimplemented reminder service cannot be enabled");
  assert.equal(await reminder.isChecked(), false);
  await page.screenshot({ path: "web-artifacts/care-plan-empty.png", fullPage: true });

  await page.getByTestId("treatment-add-med-btn").click();
  const editor = page.getByRole("dialog", { name: "افزودن داروی جدید به برنامه درمانی", exact: true });
  await editor.waitFor();
  const slots = page.getByLabel("تعداد نوبت قابل ثبت در روز (۱ تا ۶)", { exact: true });
  const schedule = page.getByLabel("دستور زمان‌بندی مصرف", { exact: true });
  const food = page.getByLabel("دستور درباره غذا (اختیاری)", { exact: true });
  const dose = page.getByLabel("مقدار هر نوبت طبق دستور", { exact: true });
  for (const input of [slots, schedule, food, dose]) {
    assert.equal(await input.inputValue(), "", "A new entry must not invent a dose, schedule, food instruction or count");
  }
  const save = editor.getByRole("button", { name: "ذخیره در برنامه درمانی", exact: true });
  const customName = "داروی ثبت‌شده مراقب — نمونه آزمایشی";
  await page.getByLabel("نام دارو و غلظت دقیق", { exact: true }).fill(customName);
  await dose.fill("مقدار رونویسی‌شده از برچسب آزمایشی");
  await slots.fill("2");
  await save.click();
  assert.ok(await editor.isVisible(), "A medication cannot be saved without entered timing instructions");
  assert.equal(await schedule.evaluate(input => input.validity.valueMissing), true);
  await schedule.fill("زمان‌بندی واردشده از دستور مکتوب مراقب");
  for (const invalidCount of ["", "0", "7", "1.5"]) {
    await slots.fill(invalidCount);
    await save.click();
    assert.ok(await editor.isVisible(), `Slot count ${JSON.stringify(invalidCount)} must not be silently defaulted or clamped`);
    assert.equal(await slots.evaluate(input => input.validity.valid), false);
    assert.equal((await savedSnapshot(page)).treatmentPlan.medications.length, 0);
  }
  await slots.fill("2");
  await save.click();
  await editor.waitFor({ state: "hidden" });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.treatmentPlan.medications.length === 1);
  const created = (await savedSnapshot(page)).treatmentPlan.medications[0];
  assert.equal(created.nameWithStrengthFa, customName);
  assert.equal(created.dailyDoseSlots, 2);
  assert.equal(created.foodRelationFa, "", "Optional food advice must remain absent unless entered");
  assert.equal(created.intervalHours, null, "A slot count must not become an inferred administration interval");
  await page.getByTestId(`treatment-slot-${created.id}-1`).click();
  assert.match(await page.getByTestId("treatment-progress-counter").textContent(), /۱\s*\/\s*۲/);
  await page.waitForFunction(id => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.treatmentPlan.medications.find(med => med.id === id)?.completedSlotTimesFa[1], created.id);

  // Simulate an older saved installation: preserve edited examples in an archive,
  // while keeping genuine caregiver entries and their existing checkoffs active.
  const legacyIds = ["rx_azithromycin_200", "rx_acetaminophen_160", "rx_saline_spray_09"];
  await page.evaluate(ids => {
    const state = JSON.parse(localStorage.getItem("mano_kid_v2_store"));
    const legacyRows = ids.map((id, index) => ({
      id, nameWithStrengthFa: `متن ویرایش‌شده نمونه قدیمی ${index + 1}`,
      form: "SYRUP_SUSPENSION", doseAmountFa: `مقدار قدیمی حفظ‌شده ${index + 1}`,
      intervalHours: null, scheduleLabelFa: `زمان‌بندی قدیمی حفظ‌شده ${index + 1}`,
      foodRelationFa: "دستور قدیمی درباره غذا", counselingNoteFa: "یادداشت تاریخی مراقب",
      isWarningHighlight: false, dailyDoseSlots: 2, completedSlotTimesFa: { 1: "۱۰:۳۰" },
    }));
    state.treatmentPlan = {
      ...state.treatmentPlan,
      pharmacyNameFa: "داروخانه شبانه‌روزی دکتر رضایی",
      pharmacistBadgeFa: "تأیید دکتر داروساز (نظام: ۱۲۳۴۵)",
      fallbackChildSummaryFa: "آراد عزیز • ۴ ساله (۱۶ کیلوگرم)",
      prescriptionDateFa: "نسخه فعال • قابل ویرایش بر اساس دستور پزشک",
      smartRemindersEnabled: true,
      legacyUnreviewedMedications: [],
      medications: [...legacyRows, ...state.treatmentPlan.medications],
    };
    localStorage.setItem("mano_kid_v2_store", JSON.stringify(state));
  }, legacyIds);
  await page.reload({ waitUntil: "networkidle" });
  const archive = page.getByTestId("treatment-legacy-notice");
  await archive.waitFor();
  assert.equal(await page.locator('article[data-testid^="treatment-med-"]').count(), 1);
  await page.getByTestId(`treatment-med-${created.id}`).waitFor();
  for (const id of legacyIds) {
    assert.equal(await page.getByTestId(`treatment-med-${id}`).count(), 0, "Old examples must never remain active medications");
    assert.equal(await page.getByTestId(`treatment-slot-${id}-1`).count(), 0, "Archived records must not expose daily checkoff controls");
  }
  assert.match(await page.getByTestId("treatment-progress-counter").textContent(), /۱\s*\/\s*۲/);
  await archive.locator("summary").click();
  for (let index = 1; index <= legacyIds.length; index++) {
    assert.match(await archive.textContent(), new RegExp(`متن ویرایش‌شده نمونه قدیمی ${index}`));
    assert.match(await archive.textContent(), new RegExp(`مقدار قدیمی حفظ‌شده ${index}`));
  }
  assert.doesNotMatch(await screen.textContent(), /داروخانه شبانه‌روزی دکتر رضایی|۱۲۳۴۵|آراد/);
  assert.ok(await reminder.isDisabled());
  assert.equal(await reminder.isChecked(), false);
  await page.getByTestId(`treatment-slot-${created.id}-2`).click();
  assert.match(await page.getByTestId("treatment-progress-counter").textContent(), /۲\s*\/\s*۲/);
  await page.waitForFunction(id => {
    const plan = JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.treatmentPlan;
    return plan?.medications.find(med => med.id === id)?.completedSlotTimesFa[2] && plan.legacyUnreviewedMedications?.length === 3;
  }, created.id);
  const migrated = (await savedSnapshot(page)).treatmentPlan;
  assert.equal(migrated.pharmacyNameFa, "");
  assert.equal(migrated.pharmacistBadgeFa, "");
  assert.equal(migrated.smartRemindersEnabled, false);
  assert.equal(migrated.legacyUnreviewedMedications[0].doseAmountFa, "مقدار قدیمی حفظ‌شده 1");
  await page.screenshot({ path: "web-artifacts/care-plan-legacy-archive.png", fullPage: true });
  await page.reload({ waitUntil: "networkidle" });
  await page.getByTestId(`treatment-med-${created.id}`).waitFor();
  assert.equal((await savedSnapshot(page)).treatmentPlan.legacyUnreviewedMedications.length, 3, "Repeated migration must not duplicate or erase archived entries");
  assert.match(await page.getByTestId("treatment-progress-counter").textContent(), /۲\s*\/\s*۲/);
  await context.close();
  console.log("Care-plan trust browser checks passed: empty draft, honest reminders, explicit instructions/counts, preserved legacy archive, active custom checkoffs.");
}

async function verifyHistoricalCareCardPrintIdentity(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "fa-IR" });
  context.setDefaultTimeout(12_000);
  try {
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    const originalAlias = "qa-care-card-child-A";
    const otherAlias = "qa-care-card-child-B";
    await page.goto(`${origin}/?autostart=1#/my-child`, { waitUntil: "networkidle" });
    await page.getByTestId("my-child-screen").waitFor();
    async function saveProfile(alias, age) {
      await page.locator("#child-alias").fill(alias);
      await page.locator("#child-age-months").fill(String(age));
      await page.getByRole("button", { name: "ذخیره مشخصات کودک", exact: true }).click();
      await page.waitForFunction(({ alias, age }) => {
        const profile = JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.childProfile;
        return profile?.aliasFa === alias && profile.ageMonthsExact === age;
      }, { alias, age });
    }
    await saveProfile(originalAlias, 18);
    await openRoute(page, "care-cards", "care-cards-screen");
    await page.locator("#card-title-input").fill("qa-historical-card");
    await page.getByRole("button", { name: "ساخت و ذخیره کارت", exact: true }).click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.careCards?.some(card => card.titleFa === "qa-historical-card"));
    const card = (await savedSnapshot(page)).careCards.find(entry => entry.titleFa === "qa-historical-card");
    assert.ok(card.summaryLinesFa.some(line => line.includes(originalAlias)));
    await page.getByTestId("followup-trend-IMPROVING").click();
    await page.getByTestId("followup-adherence-TAKEN_AS_DIRECTED").click();
    await page.locator("#care-followup-note").fill("qa-historical-followup");
    await page.getByTestId("care-followup-save-btn").click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.savedCareFollowUps?.some(entry => entry.parentNoteFa === "qa-historical-followup"));
    const followup = (await savedSnapshot(page)).savedCareFollowUps.find(entry => entry.parentNoteFa === "qa-historical-followup");
    assert.ok(followup.handoffSummaryFa.includes(originalAlias));
    await openRoute(page, "my-child", "my-child-screen");
    await saveProfile(otherAlias, 48);
    await openRoute(page, "care-cards", "care-cards-screen");
    const localSummaryNotice = await page.getByTestId("local-care-summary-notice").textContent();
    assert.match(localSummaryNotice, /دستور صادرشده یا تأییدشده داروساز نیستند/);
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { async writeText(text) { window.__manoTestCopiedCareCard = text; } },
      });
    });
    const printButton = page.getByTestId(`care-card-print-${card.id}`);
    await printButton.locator("..").getByRole("button", { name: "کپی", exact: true }).click();
    const copied = await page.evaluate(() => window.__manoTestCopiedCareCard);
    assert.equal(typeof copied, "string", "Copy handler must provide text to the clipboard");
    assert.ok(copied.includes(localSummaryNotice), "Copied care card must retain its local-summary trust boundary");
    assert.ok(copied.includes(card.footerNoteFa));
    assert.ok(copied.includes(originalAlias) && !copied.includes(otherAlias), "Copy must use only saved card data");
    // Capture the actual DOM generated by the print handler without opening an OS print dialog.
    await page.evaluate(() => {
      const printDocument = document.implementation.createHTMLDocument("synthetic print");
      window.open = () => ({
        document: printDocument,
        focus() {},
        print() { window.__manoTestPrintedCareCard = printDocument.body.textContent; },
      });
    });
    await page.getByTestId(`care-card-print-${card.id}`).click();
    const printed = await page.evaluate(() => window.__manoTestPrintedCareCard);
    assert.equal(typeof printed, "string", "Print handler must create a printable document");
    assert.ok(printed.includes(localSummaryNotice), "Printed care card must retain its local-summary trust boundary");
    assert.ok(printed.includes(card.footerNoteFa));
    assert.ok(printed.includes(originalAlias), "Historical card must retain the original child identity");
    assert.ok(!printed.includes(otherAlias), "Historical print must not contain the current profile identity");
    assert.deepEqual((await savedSnapshot(page)).careCards.find(entry => entry.id === card.id), card);
    const history = page.getByTestId("care-followup-history");
    if (await history.getAttribute("data-open") !== "true") await history.getByRole("button", {name:/تاریخچه پیگیری‌های منزل/}).click();
    await page.evaluate(() => { delete window.__manoTestPrintedCareCard; });
    await page.getByTestId(`saved-followup-item-${followup.id}`).getByRole("button",{name:"چاپ / PDF",exact:true}).click();
    const printedFollowup = await page.evaluate(() => window.__manoTestPrintedCareCard);
    assert.equal(typeof printedFollowup,"string","Follow-up print handler must create a document");
    assert.ok(printedFollowup.includes("qa-historical-followup"),"Must print the saved follow-up, not the previous card");
    assert.ok(printedFollowup.includes(originalAlias),"Historical follow-up must retain the original child identity");
    assert.ok(!printedFollowup.includes(otherAlias),"Historical follow-up must not insert the current child's identity");
    assert.deepEqual((await savedSnapshot(page)).savedCareFollowUps.find(entry=>entry.id===followup.id),followup);
  } finally {
    await context.close();
  }
  console.log("Historical care-card and follow-up print identity regressions passed.");
}

async function verifyClinicalPrivacyAndDeletion(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, locale: "fa-IR" });
  context.setDefaultTimeout(12_000);
  context.on("page", tab => tab.on("pageerror", error => errors.push(error.message)));
  const browserAiRequests = [];
  await context.route("**/api/gemini/**", async route => {
    browserAiRequests.push({ url: route.request().url(), method: route.request().method(), body: route.request().postData() });
    await route.abort("blockedbyclient");
  });
  const page = await context.newPage();
  const originalAlias = "qa-only-child-alias-A";
  const originalAllergy = "qa-only-allergy-A";
  await page.goto(`${origin}/?autostart=1#/my-child`, { waitUntil: "networkidle" });
  await page.getByTestId("my-child-screen").waitFor();
  await page.locator("#child-alias").fill(originalAlias);
  await page.locator("#child-age-months").fill("2.7");
  await page.locator("#child-weight").fill("5");
  await page.locator("#child-allergies").fill(originalAllergy);
  await page.getByRole("button", { name: "ذخیره مشخصات کودک", exact: true }).click();
  await waitForSavedAge(page, 2.7);
  assert.equal((await savedSnapshot(page)).childProfile.ageBand, "NEWBORN", "Fractional infant age must determine the newborn age band");
  await openRoute(page, "fever-dose", "fever-dose-screen");
  assert.equal(await page.getByTestId("dose-age-input").inputValue(), "2.7", "Profile age must never round 2.7 months up to three");
  assert.ok(await page.getByTestId("dose-age-input").getAttribute("readonly") !== null, "Profile age must be corrected through the profile rather than silently overridden");
  assert.equal(await page.getByTestId("dose-calculated-result").count(), 0);
  await page.getByTestId("dose-blocked-alert").waitFor();

  // Enter a real competing source, then verify that an inconsistent edit is rejected.
  await openRoute(page, "vaccines", "vaccines-screen");
  await page.getByTestId("vaccine-birthdate-input").fill("2025-05-01");
  await page.getByTestId("vaccine-birthdate-apply-btn").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.vaccineBirthDateEpochMs != null);
  await openRoute(page, "my-child", "my-child-screen");
  await page.locator("#child-age-months").fill("2");
  await page.getByRole("button", { name: "ذخیره مشخصات کودک", exact: true }).click();
  await page.getByTestId("child-age-error").waitFor();
  assert.notEqual((await savedSnapshot(page)).childProfile.ageMonthsExact, 2, "A conflicting profile edit must not be silently accepted");

  // Represent a legacy record that already contains contradictory age sources.
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("mano_kid_v2_store"));
    state.childProfile.ageMonthsExact = 2;
    state.childProfile.ageBand = "TODDLER_1_3Y";
    state.childProfile.birthDateEpochMs = Date.UTC(2025, 4, 1);
    state.vaccineBirthDateEpochMs = state.childProfile.birthDateEpochMs;
    localStorage.setItem("mano_kid_v2_store", JSON.stringify(state));
  });
  await page.reload({ waitUntil: "networkidle" });
  await openRoute(page, "fever-dose", "fever-dose-screen");
  await page.getByTestId("age-profile-conflict").waitFor();
  assert.equal(await page.getByTestId("dose-calculated-result").count(), 0, "Contradictory legacy data must not unlock a home-treatment dose");
  assert.equal(await page.getByTestId("dose-label-confirm-checkbox").count(), 0);
  await openRoute(page, "my-child", "my-child-screen");
  await page.getByTestId("child-clear-birthdate").check();
  await page.getByRole("button", { name: "ذخیره مشخصات کودک", exact: true }).click();
  await page.waitForFunction(() => {
    const state = JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null");
    return state?.childProfile?.ageMonthsExact === 2 && state.vaccineBirthDateEpochMs == null && state.childProfile.birthDateEpochMs == null;
  });

  // Older snapshots may retain an outdated age band; numerical age must still win.
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("mano_kid_v2_store"));
    state.childProfile.ageBand = "TODDLER_1_3Y";
    localStorage.setItem("mano_kid_v2_store", JSON.stringify(state));
  });
  await page.reload({ waitUntil: "networkidle" });
  await openRoute(page, "my-child", "my-child-screen");
  await page.getByTestId("timeline-add-temp-btn").click();
  const tempDialog = page.getByRole("dialog", { name: "ثبت دمای جدید کودک" });
  assert.equal(await page.getByTestId("timeline-temp-input").inputValue(), "", "Temperature must not be fabricated");
  assert.equal(await page.getByTestId("timeline-temp-site-select").inputValue(), "");
  assert.equal(await page.getByTestId("timeline-temp-time-input").inputValue(), "");
  assert.ok(await page.getByTestId("timeline-temp-save-btn").isDisabled(), "An empty temperature form cannot save a measurement");
  assert.equal((await savedSnapshot(page)).feverLogs.length, 0);
  await tempDialog.getByRole("button", { name: "بستن", exact: true }).click();

  await page.getByTestId("timeline-add-dose-btn").click();
  const doseDialog = page.getByRole("dialog", { name: "ثبت نوبت داروی تب‌بر" });
  assert.equal(await page.getByTestId("timeline-dose-form-input").inputValue(), "", "A drug formulation must not be fabricated");
  assert.equal(await page.getByTestId("timeline-dose-amount-input").inputValue(), "", "An administered amount must not be fabricated");
  assert.equal(await page.getByTestId("timeline-dose-unit-select").inputValue(), "");
  assert.equal(await page.getByTestId("timeline-dose-time-input").inputValue(), "");
  assert.ok(await page.getByTestId("timeline-dose-save-btn").isDisabled(), "An empty dose form cannot save an administration");
  assert.equal((await savedSnapshot(page)).doseLogs.length, 0);
  await page.getByTestId("timeline-dose-acetaminophen-btn").click();
  await page.getByTestId("timeline-dose-form-input").fill("شربت آزمایشی ۱۲۰mg/5mL");
  await page.getByTestId("timeline-dose-amount-input").fill("1");
  await page.getByTestId("timeline-dose-unit-select").selectOption("mL");
  await page.getByTestId("timeline-dose-time-input").fill(await recordedTime(page));
  await page.getByTestId("timeline-dose-save-btn").click();
  await doseDialog.waitFor({ state: "hidden" });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.doseLogs.length === 1);

  await page.getByTestId("timeline-add-temp-btn").click();
  await page.getByTestId("timeline-temp-input").fill("38.1");
  await page.getByTestId("timeline-temp-site-select").selectOption("زیر بغل (دیجیتال)");
  await page.getByTestId("timeline-temp-time-input").fill(await recordedTime(page));
  await page.getByTestId("timeline-temp-save-btn").click();
  const urgent = page.getByRole("alertdialog", { name: "هشدار دمای بالا ثبت شد" });
  await urgent.waitFor();
  await page.keyboard.press("Escape");
  assert.ok(await urgent.isVisible(), "Escape must not silently dismiss an urgent medical alert");
  await page.keyboard.press("Control+k");
  assert.ok(await urgent.isVisible());
  assert.equal(await page.locator("#mano-search-dialog").count(), 0, "Global search cannot obscure an urgent alert");
  assert.equal(await page.locator("#mano-tools-dialog").count(), 0);
  assert.match(await urgent.textContent(), /نوزاد زیر ۳ ماه|معاینه فوری/);
  assert.equal(await urgent.getByRole("button", { name: "محاسبه‌گر ایمن تب‌بر بر پایه وزن", exact: true }).count(), 0, "A stale toddler band cannot expose an infant self-treatment action");
  await urgent.getByRole("button", { name: "متوجه شدم", exact: true }).click();
  await page.getByTestId("timeline-add-temp-btn").click();
  assert.equal(await page.getByTestId("timeline-temp-input").inputValue(), "", "A new record must not reuse a previous measured value");
  await tempDialog.getByRole("button", { name: "بستن", exact: true }).click();
  // Use synthetic local records to confirm that compaction never hides earlier events permanently.
  for (let index = 0; index < 4; index += 1) {
    await page.getByTestId("timeline-add-temp-btn").click();
    await page.getByTestId("timeline-temp-input").fill("36.5");
    await page.getByTestId("timeline-temp-site-select").selectOption("زیر بغل (دیجیتال)");
    await page.getByTestId("timeline-temp-time-input").fill(await recordedTime(page));
    await page.getByTestId("timeline-temp-save-btn").click();
    await tempDialog.waitFor({ state: "hidden" });
  }
  const historyCard = page.getByTestId("profile-fever-timeline-section");
  const historyToggle = historyCard.getByTestId("timeline-expand-history");
  const historyRows = historyCard.getByRole("button", { name: "حذف ثبت", exact: true });
  assert.equal(await historyToggle.getAttribute("aria-expanded"), "false");
  assert.equal(await historyRows.count(), 4);
  await historyToggle.click();
  assert.equal(await historyToggle.getAttribute("aria-expanded"), "true");
  assert.equal(await historyRows.count(), 6);
  await historyToggle.click();
  assert.equal(await historyRows.count(), 4);
  console.log("Extended clinical browser checks passed: fractional age, DOB reconciliation, empty timeline forms, exact-age neonatal fever.");

  // Same-origin tabs must both forget saved records and dirty form drafts.
  await openRoute(page, "my-child", "my-child-screen");
  const tabB = await context.newPage();
  await tabB.goto(`${origin}/?autostart=1#/my-child`, { waitUntil: "networkidle" });
  assert.equal(await tabB.locator("#child-alias").inputValue(), originalAlias);
  await tabB.locator("#child-alias").fill("qa-unsaved-child-alias-B");
  await tabB.locator("#child-allergies").fill("qa-unsaved-allergy-B");
  await openChildDisclosure(page, "حریم خصوصی و مدیریت داده‌های این مرورگر");
  await page.getByRole("button", { name: "پاک‌سازی کامل داده‌های محلی", exact: true }).click();
  await page.getByRole("button", { name: "تایید حذف همه‌چیز", exact: true }).click();
  for (const tab of [page, tabB]) {
    await tab.waitForFunction(() => {
      const alias = document.querySelector("#child-alias");
      const allergy = document.querySelector("#child-allergies");
      return alias && allergy && !alias.value.startsWith("qa-") && allergy.value === "";
    });
    assert.equal(await tab.locator("#child-age-months").inputValue(), "", "Deletion must reset visible age drafts in every tab");
  }
  await tabB.getByTestId("open-hub-drawer-btn").click();
  await tabB.getByTestId("theme-toggle-btn").click();
  await tabB.waitForFunction(() => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.theme === "dark");
  const afterTheme = await savedSnapshot(tabB);
  assert.ok(!JSON.stringify(afterTheme).includes("qa-"), "Editing an old tab must not resurrect deleted names, allergies or drafts");
  for (const key of ["feverLogs", "doseLogs", "growthMeasurements", "savedVisitDrafts", "savedSyrupScans", "nutritionPlans", "pharmacistConsultations", "careCards"]) {
    assert.equal(afterTheme[key].length, 0, `Deleted ${key} must stay empty after another tab writes`);
  }
  await tabB.getByRole("button", { name: "بستن منو", exact: true }).click();
  await tabB.close();
  console.log("Cross-tab deletion browser checks passed: saved history and visible drafts cleared, old-tab theme edit cannot restore them.");

  await openRoute(page, "nutrition", "nutrition-screen");
  assert.equal(await page.getByTestId("nutrition-age-input").inputValue(), "", "Nutrition must not infer a fictional age after deletion");
  await page.getByTestId("nutrition-age-required-lock").waitFor();
  assert.equal(await page.getByTestId("nutrition-generate-btn").count(), 0);
  await openRoute(page, "my-child", "my-child-screen");
  await page.locator("#child-alias").fill("qa-only-ai-private-alias");
  await page.locator("#child-age-months").fill("18");
  await page.locator("#child-weight").fill("11");
  await page.locator("#child-allergies").fill("ندارد");
  await page.getByRole("button", { name: "ذخیره مشخصات کودک", exact: true }).click();
  await waitForSavedAge(page, 18);

  const localAiError = /هیچ اطلاعاتی ارسال نشد/;
  await openRoute(page, "nutrition", "nutrition-screen");
  await page.getByTestId("nutrition-generate-btn").click();
  await page.getByText(localAiError).first().waitFor();
  await openRoute(page, "symptoms", "symptom-navigator-screen");
  await page.getByTestId("triage-temp-input").fill("38.1");
  await page.getByTestId("triage-duration-input").fill("12");
  await openChildDisclosure(page, "چک‌لیست پایش ایمنی هوشمند");
  await page.getByTestId("triage-ai-checklist-btn").click();
  await page.getByText(localAiError).first().waitFor();
  await openChildDisclosure(page, "استودیو ساخت پیش‌نویس ویزیت پزشک یا داروساز");
  await page.getByTestId("visit-draft-generate-btn").click();
  assert.equal(await page.getByText(localAiError).count(), 2, "Both safety checklist and visit draft must report local rejection");

  await openRoute(page, "faq", "faq-screen");
  const canonicalQuestion = await page.locator("article button[aria-expanded]").first().innerText();
  const documentedQaToggle = page.getByTestId("faq-documented-qa-toggle");
  assert.equal(await documentedQaToggle.getAttribute("aria-expanded"), "false");
  await documentedQaToggle.click();
  await page.locator("#documented-qa-input").fill(canonicalQuestion);
  await page.getByRole("button", { name: "دریافت پاسخ مستند", exact: true }).click();
  await page.getByText(localAiError).first().waitFor();
  await openRoute(page, "syrup-scanner", "syrup-scanner-screen");
  assert.equal(await page.getByTestId("scanner-manual-fallback-toggle").getAttribute("aria-expanded"), "false");
  assert.ok(await page.getByTestId("scanner-manual-btn").isVisible(), "Manual entry must be directly reachable without expanding presets");
  await page.getByTestId("scanner-manual-btn").click();
  const scannerMg = page.locator("#scanner-mg-input");
  const scannerMl = page.locator("#scanner-perml-input");
  const scannerConfirm = page.getByTestId("scanner-parent-verify-checkbox");
  const scannerForward = page.getByTestId("scanner-forward-calculator-btn");
  assert.equal(await scannerMg.inputValue(), "", "Manual entry must not invent a numerator");
  assert.equal(await scannerMl.inputValue(), "", "Manual entry must not invent a denominator");
  assert.ok(await scannerForward.isDisabled());
  await page.getByTestId("scanner-manual-fallback-toggle").click();
  await page.getByTestId("scanner-preset-cetirizine_syrup_5_5").click();
  await scannerMg.fill("5.05");
  await scannerConfirm.check();
  assert.ok(await scannerForward.isDisabled(), "A near-match concentration must not open the dose calculator");
  await scannerMg.fill("۵");
  await scannerMl.fill("۵");
  assert.equal(await scannerConfirm.isChecked(), false, "Editing the label revokes confirmation");
  await scannerConfirm.check();
  assert.equal(await scannerForward.isDisabled(), false, "An exact localized concentration can enter the separate confirmation screen");
  await scannerMl.fill("۵ ۰");
  await scannerConfirm.check();
  assert.ok(await scannerForward.isDisabled(), "Separated digits are invalid label input");
  await scannerMl.fill("۵");
  await scannerConfirm.check();
  assert.equal(await scannerForward.isDisabled(), false);
  await page.locator('input[type="file"]').setInputFiles({
    name: "synthetic-pixel.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64"),
  });
  await page.getByText(localAiError).first().waitFor();
  assert.equal(await scannerMg.inputValue(), "", "A new photo clears the preceding bottle numerator even when local AI is disabled");
  assert.equal(await scannerMl.inputValue(), "", "A new photo clears the preceding bottle denominator");
  assert.equal(await scannerConfirm.isChecked(), false);
  assert.ok(await scannerForward.isDisabled(), "The new bottle requires fresh label review");
  assert.deepEqual(browserAiRequests, [], "Every browser AI action must reject locally without even attempting a POST or sending child context");
  console.log("Browser AI privacy checks passed: five real UI actions, zero AI network requests or sensitive bodies.");
  await context.close();
}

let browser;
await mkdir(new URL("../web-artifacts/", import.meta.url), { recursive: true });
try {
  await waitForServer();
  const apiResponse = await fetch(`${origin}/api/gemini/visit-draft`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(apiResponse.status, 503, "Clinical AI must be unavailable by default, even with a server token configured");
  const auditResponse = await fetch(`${origin}/api/ai-gateway/audit`);
  assert.ok([401, 403, 503].includes(auditResponse.status), "Anonymous users must not read gateway audit events");
  assert.ok(!(await (await fetch(`${origin}/api/health`)).text()).includes(serverOnlyToken), "Health response must not disclose server credentials");

  browser = await browserType.launch({ headless: true });
  await verifyMagazine(browser, origin);
  await verifyScopedCatalogNavigation(browser, origin);
  await verifyAtlasNarrowViewports(browser, origin);
  await verifyLazyRouteFailureRecovery(browser);
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, locale: "fa-IR" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.goto(`${origin}/?autostart=1`, { waitUntil: "networkidle" });
  await page.getByTestId("home-screen").waitFor({ state: "visible" });
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  assert.ok(await page.getByRole("navigation", { name: "ناوبری موبایل" }).isVisible());
  assert.equal(await page.locator(".shell").count(), 0, "Primary entry must mount React rather than the separate design demo");
  assert.match(await page.getByTestId("home-child-age").textContent(), /ثبت نشده|نامشخص/);
  assert.equal(await page.getByTestId("home-vaccine-next-summary").count(), 0);
  const followUpSafety = page.getByTestId("home-follow-up-safety");
  assert.ok(await followUpSafety.isVisible());
  assert.match(await followUpSafety.textContent(), /علائم خطر فوراً/);
  assert.doesNotMatch(await followUpSafety.textContent(), /۴۸ ساعت/);
  const brokenHomeImages = await page.locator("img").evaluateAll(async images => {
    const results = await Promise.all(images.map(async image => {
      const source = image.getAttribute("src");
      image.loading = "eager";
      try { await image.decode(); return image.naturalWidth > 0 ? null : source; }
      catch { return source; }
    }));
    return results.filter(Boolean);
  });
  assert.deepEqual(brokenHomeImages, [], "The main product's local visual assets must load");

  const mainHtml = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
  const bundleUrls = [...mainHtml.matchAll(/(?:src|href)="([^\"]+\.js)"/g)].map(match => match[1]);
  assert.ok(bundleUrls.length > 0, "Build must contain a bundled React entry");
  for (const bundleUrl of bundleUrls) {
    const code = await (await fetch(`${origin}${bundleUrl}`)).text();
    assert.ok(!code.includes(serverOnlyToken), "Server token must not be bundled into browser JavaScript");
  }

  for (const width of [360, 412]) {
    await page.setViewportSize({ width, height: 820 });
    await assertNoPageOverflow(page, `React home ${width}px`);
    await page.screenshot({ path: `web-artifacts/react-home-${width}.png`, fullPage: true });
  }


  await page.getByTestId("home-cta-fever-guide").click();
  const familyFever = page.getByTestId("family-guide-fever");
  await familyFever.waitFor();
  await familyFever.getByRole("button", { name: "علائم خطر و مراجعهٔ فوری" }).click();
  await page.locator("#mano-offline-emergency-dialog").waitFor();
  await page.keyboard.press("Escape");
  assert.match(await familyFever.textContent(), /دو فرآوردهٔ حاوی استامینوفن/);
  await familyFever.getByTestId("family-guide-fever-dose").click();
  const age = page.getByTestId("dose-age-input");
  const weight = page.getByTestId("dose-weight-input");
  const checkbox = page.getByTestId("dose-label-confirm-checkbox");
  const result = page.getByTestId("dose-calculated-result");
  const calculator = page.getByTestId("fever-dose-screen");
  await age.waitFor({ state: "visible" });
  assert.equal(await age.inputValue(), "", "A missing age must remain empty");
  assert.equal(await weight.inputValue(), "", "A missing measured weight must remain empty");
  assert.equal(await result.count(), 0, "A fresh profile must not receive a numerical dose");
  assert.equal(await checkbox.count(), 0, "Bottle confirmation cannot bypass missing age or weight");
  const calculatorUrl = page.url();
  const preview = calculator.getByTestId("dose-syringe-preview");
  assert.ok(await preview.isVisible());
  const emptySyringe = preview.getByTestId("empty-oral-syringe");
  assert.ok(await emptySyringe.locator("svg").isVisible());
  assert.ok(await emptySyringe.getByTestId("oral-syringe-graduation").count() > 1, "An empty syringe shows non-dose graduation labels");
  assert.equal(await emptySyringe.getByTestId("oral-syringe-liquid").count(), 0);
  const emptyPistonStyle = await emptySyringe.getByTestId("oral-syringe-piston").getAttribute("style");
  assert.match(emptyPistonStyle, /translateX\(0px\)/);
  assert.ok(await preview.evaluate(el => el.previousElementSibling?.tagName === "HEADER"), "Syringe preview is the first section");
  assert.equal(await calculator.getByTestId("dose-save-timeline-btn").count(), 0);
  assert.equal(await calculator.getByTestId("fever-dose-timeline-card").count(), 0);

  await age.fill("18");
  assert.equal(await result.count(), 0, "Age alone must not reveal a dose");
  await weight.fill("11");
  await checkbox.waitFor({ state: "visible" });
  assert.equal(await result.count(), 0, "Valid measurements still require bottle confirmation");
  assert.equal(await page.getByTestId("educational-syringe-scale").count(), 0, "Unconfirmed volume must not reveal a syringe marker");
  await checkbox.check();
  await result.waitFor({ state: "visible" });
  const visualResult = result.getByTestId("dose-visual-result");
  const doseSchematic = visualResult.getByTestId("educational-syringe-scale");
  assert.ok(await doseSchematic.isVisible(), "The confirmed marked syringe must be visible with the numeric result");
  assert.ok(await result.evaluate(el => el.previousElementSibling?.tagName === "HEADER" && !el.closest("details")), "The marked syringe and numeric result are at the top without disclosure");
  assert.ok(await page.getByTestId("oral-volume-units-guide").isVisible());
  assert.equal(await calculator.getByTestId("dose-actual-volume").count(), 0);
  const numericVolume = visualResult.getByTestId("confirmed-dose-volume");
  const shownVolume = await numericVolume.innerText();
  const markerLabel = doseSchematic.locator("svg[aria-label]");
  const shownMarker = await markerLabel.getAttribute("aria-label");
  const piston = doseSchematic.getByTestId("oral-syringe-piston");
  const liquid = doseSchematic.getByTestId("oral-syringe-liquid");
  const pistonStyle = await piston.getAttribute("style");
  const liquidStyle = await liquid.getAttribute("style");
  assert.notEqual(pistonStyle, emptyPistonStyle);
  assert.match(await piston.getAttribute("class"), /mano-syringe-piston-moving/);
  assert.match(await liquid.getAttribute("class"), /mano-syringe-liquid-moving/);
  assert.equal(await emptySyringe.count(), 0);
  await weight.fill("12");
  await result.waitFor({ state: "hidden" });
  assert.equal(await checkbox.isChecked(), false, "Weight changes invalidate confirmation");
  assert.ok(await emptySyringe.isVisible());
  assert.equal(await emptySyringe.getByTestId("oral-syringe-liquid").count(), 0);
  assert.equal(await emptySyringe.getByTestId("oral-syringe-piston").getAttribute("style"), emptyPistonStyle);
  assert.equal(await calculator.getByTestId("educational-syringe-scale").count(), 0);
  await checkbox.check();
  assert.notEqual(await numericVolume.innerText(), shownVolume, "Changing weight updates the confirmed numeric volume");
  assert.notEqual(await markerLabel.getAttribute("aria-label"), shownMarker, "The syringe changes with the confirmed volume");
  assert.notEqual(await piston.getAttribute("style"), pistonStyle);
  assert.notEqual(await liquid.getAttribute("style"), liquidStyle);
  await age.fill("19");
  await result.waitFor({ state: "hidden" });
  assert.equal(await checkbox.isChecked(), false, "Age changes invalidate confirmation");
  await checkbox.check();
  await page.getByTestId("formulation-btn-ibuprofen_syrup_100_5").click();
  assert.equal(await checkbox.isChecked(), false, "Drug and concentration changes invalidate confirmation");
  assert.equal(await calculator.getByTestId("educational-syringe-scale").count(), 0);
  await page.getByTestId("formulation-btn-acetaminophen_syrup_120_5").click();
  await weight.fill("");
  await page.getByTestId("dose-blocked-alert").waitFor({ state: "visible" });
  assert.equal(await checkbox.count(), 0, "Clearing a measurement must restore the missing-data lock");

  await age.fill("2");
  await weight.fill("5");
  assert.match(await page.getByTestId("dose-blocked-alert").textContent(), /۳ ماه|معاینه فوری/);
  assert.equal(await result.count(), 0, "A two-month-old must not receive a home treatment dose");
  assert.equal(await checkbox.count(), 0);

  await age.fill("4");
  await page.getByTestId("formulation-btn-ibuprofen_syrup_100_5").click();
  assert.match(await page.getByTestId("dose-blocked-alert").textContent(), /۶ ماه/);
  assert.equal(await result.count(), 0, "Ibuprofen must stay locked below six months");
  for (const width of [360, 412]) {
    await page.setViewportSize({ width, height: 820 });
    await assertNoPageOverflow(page, `React dose ${width}px`);
  }
  await page.screenshot({ path: "web-artifacts/react-dose-infant-locked.png", fullPage: true });
  await page.getByTestId("dose-profile-timeline-link").click();
  await page.getByTestId("my-child-screen").waitFor();
  const profileTimeline = page.getByTestId("profile-fever-timeline-section");
  assert.ok(await profileTimeline.getByTestId("timeline-add-temp-btn").isVisible());
  await profileTimeline.getByTestId("timeline-add-dose-btn").click();
  const actualDoseDialog = page.getByRole("dialog", { name: "ثبت نوبت داروی تب‌بر" });
  const profileSave = actualDoseDialog.getByTestId("timeline-dose-save-btn");
  const actualTime = actualDoseDialog.getByTestId("timeline-dose-time-input");
  assert.ok(await profileSave.isDisabled(), "No calculation is copied to the actual-administration form");
  await actualDoseDialog.getByTestId("timeline-dose-acetaminophen-btn").click();
  await actualDoseDialog.getByTestId("timeline-dose-form-input").fill("شربت");
  await actualDoseDialog.getByTestId("timeline-dose-amount-input").fill("۲٫۷۵");
  await actualDoseDialog.getByTestId("timeline-dose-unit-select").selectOption("mL");
  await actualDoseDialog.getByTestId("timeline-label-mg").fill("120");
  await actualDoseDialog.getByTestId("timeline-label-ml").fill("5");
  await actualDoseDialog.getByTestId("timeline-label-confirm").check();
  await actualTime.fill("2099-01-01T10:00");
  assert.ok(await profileSave.isDisabled(), "Future administration must be blocked");
  const pastActualTime = await recordedTime(page);
  await actualTime.fill(pastActualTime);
  await profileSave.click();
  await actualDoseDialog.waitFor({ state: "hidden" });
  await profileTimeline.getByText("2.75 mL", { exact: true }).waitFor();
  const expectedAdministeredAt = await page.evaluate(value => new Date(value).getTime(), pastActualTime);
  await page.waitForFunction(expected => JSON.parse(localStorage.getItem("mano_kid_v2_store") || "null")?.doseLogs.some(log => log.volumeMlText === "2.75 mL" && log.timestampMs === expected), expectedAdministeredAt);
  const recorded = (await savedSnapshot(page)).doseLogs.find(log => log.volumeMlText === "2.75 mL");
  assert.ok(recorded.recordedAtMs > recorded.timestampMs);
  assert.equal(recorded.reportedLiquidLabel?.provenance, "caregiver-reported");
  assert.equal(recorded.reportedLiquidLabel?.weightAtDoseKg, undefined);
  await page.goto(calculatorUrl);
  await age.fill("18");
  await weight.fill("11");
  await page.getByTestId("formulation-btn-acetaminophen_syrup_120_5").click();
  await checkbox.check();
  const blockedCopy = page.getByRole("button", { name: /کپی متوقف است/ });
  await blockedCopy.waitFor();
  assert.ok(await blockedCopy.isDisabled());
  assert.equal(await page.getByTestId("educational-syringe-scale").count(), 0, "A recent recorded dose hides the marker");
  assert.equal(await result.locator("bdi").count(), 0);

  await page.getByRole("navigation", { name: "ناوبری موبایل" }).getByRole("button", { name: "خانه", exact: true }).click();
  await page.getByTestId("home-cta-symptoms").click();
  const navigator = page.getByTestId("symptom-navigator-screen");
  for (const [heading, ids] of [
    ["تب", ["fever"]], ["سرفه، تنفس و بینی", ["cough", "wet_cough", "runny_nose"]],
    ["گوارش", ["diarrhea_vomiting", "abdominal_pain", "constipation"]],
    ["پوست و پوشک", ["skin_rash", "diaper_rash"]], ["چشم و گوش", ["eye", "ear"]],
  ]) {
    const group = navigator.getByRole("region", { name: heading, exact: true });
    for (const id of ids) await group.getByTestId(`symptom-flow-btn-${id}`).waitFor();
  }
  assert.equal(await navigator.locator('[data-testid^="symptom-flow-btn-"]').count(), 11);
  assert.equal(await page.getByTestId("triage-temp-input").inputValue(), "", "Triage must not invent a measured temperature");
  assert.equal(await page.getByTestId("triage-duration-input").inputValue(), "", "Triage must not invent symptom duration");
  assert.equal(await page.getByTestId("triage-result-GENERAL_EDUCATIONAL").count(), 0, "Unknown age and measurements must not produce a home-care conclusion");
  await page.getByTestId("triage-temp-input").fill("38.1");
  await page.getByTestId("triage-duration-input").fill("12");
  assert.equal(await page.getByTestId("triage-result-GENERAL_EDUCATIONAL").count(), 0, "Recorded fever without an explicitly selected age must not assume a toddler");
  await page.getByTestId("triage-age-NEWBORN").click();
  await page.getByTestId("triage-result-URGENT_EMERGENCY").waitFor({ state: "visible" });
  assert.match(await page.getByTestId("triage-outcome-panel").textContent(), /فوری|اورژانس/);
  await page.screenshot({ path: "web-artifacts/react-infant-fever-triage.png", fullPage: true });

  await verifyGuestPreviewScreen(browser);
  await verifyHistoricalCareCardPrintIdentity(browser, errors);
  await verifyIronProductDesign(browser);
  await verifyClinicalPrivacyAndDeletion(browser, errors);
  await verifyCarePlanTrust(browser, errors);
  await verifyRetiredAtlasSearch(browser, errors);
  await verifyKeyboardAndTaskNavigation(browser, errors);
  await verifyHomeTileContrast(browser, errors);
  await verifyDesktopFamilyQuickRail(browser, errors);
  await verifyAtlasComparePicker(browser, errors);
  await verifyShortScreenCareDialogs(browser, errors);
  await verifyRemainingFormDialogs(browser, errors);
  await verifyDailyChecklistRollover(browser, errors);
  await verifyEncryptedBackupAndRestore(browser, errors);

  // Keep the previous approved visual demo available, isolated and clearly separate.
  await page.goto(`${origin}/preview/`, { waitUntil: "networkidle" });
  await page.locator(".hero .robot").waitFor({ state: "visible" });
  assert.equal(await page.getByTestId("home-screen").count(), 0);
  assert.equal(await page.locator(".profilename").textContent(), "پرونده کودک");
  await page.locator(".profile").click();
  await page.locator('input[name="name"]').fill("کودک آزمایشی");
  await page.locator('input[name="months"]').fill("2");
  await page.locator('#profile-form button[type="submit"]').click();
  assert.match(await page.locator("#care-screen").textContent(), /کودک آزمایشی/);
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.locator('input[name="name"]').inputValue(), "", "Design demo profile must clear after a reload");
  await page.locator('[data-route="home"]').first().click();
  assert.equal(await page.locator(".profilename").textContent(), "پرونده کودک", "Design demo data must clear after a reload");
  for (const width of [360, 412]) {
    await page.setViewportSize({ width, height: 820 });
    await assertNoPageOverflow(page, `Design demo ${width}px`);
    await page.screenshot({ path: `web-artifacts/design-preview-${width}.png`, fullPage: true });
  }

  assert.deepEqual(errors, [], "Both entrypoints must run without uncaught browser errors");
  await context.close();
  console.log(`Browser checks passed (${browserName}): production React entry, missing-input and infant dose locks, reconfirmation, urgent fever, protected AI/audit APIs, separate design preview, responsive 360/412px.`);
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    server.kill("SIGTERM");
    await once(server, "exit");
  }
}

