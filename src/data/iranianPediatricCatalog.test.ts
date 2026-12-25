import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  IRANIAN_COMPARE_CATEGORIES,
  IRANIAN_GUIDE_CATALOGS,
  getIranianCatalogForGuideId,
} from './iranianPediatricCatalog.ts';
import {
  RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS,
  SUPPLEMENTS_AND_HYGIENE_GUIDES,
} from './supplementsHygiene.ts';
import { HYGIENE_TOPIC_FILTERS } from '../domain/supplementTimingCatalog.ts';

test('all Iranian pediatric catalog variants have strictly unique IDs and zero duplicate SKUs', () => {
  const allVariants = Object.values(IRANIAN_GUIDE_CATALOGS).flatMap((cat) => cat.variants);
  const ids = allVariants.map((v) => v.id);
  const uniqueIds = new Set(ids);

  assert.equal(ids.length, uniqueIds.size, 'Duplicate variant IDs detected in IRANIAN_GUIDE_CATALOGS');

  // Verify no duplicate names across the entire catalog
  const names = allVariants.map((v) => v.nameFa.trim());
  assert.equal(names.length, new Set(names).size, 'Duplicate Persian product names detected');

  // Verify zero ParaKid (held antipyretic) leakage into hygiene catalog
  const hygieneVariants = Object.entries(IRANIAN_GUIDE_CATALOGS)
    .filter(([key]) => key.startsWith('hyg_'))
    .flatMap(([, cat]) => cat.variants);
  for (const v of hygieneVariants) {
    assert.ok(
      !/parakid|پاراکید/i.test(`${v.id} ${v.nameFa} ${v.searchAliases}`),
      `Antipyretic ParaKid must not be added to hygiene catalog: ${v.id}`,
    );
  }

  // Verify existing SKUs were not duplicated
  assert.equal(hygieneVariants.filter((v) => v.id === 'hyg_firooz_shampoo').length, 1);
  assert.equal(hygieneVariants.filter((v) => v.id === 'hyg_irox_diaper').length, 1);
  assert.equal(hygieneVariants.filter((v) => v.id === 'hyg_firooz_bottle_wash').length, 1);
  assert.equal(hygieneVariants.filter((v) => v.id === 'hyg_firooz_toothpaste').length, 1);
});

test('all 3 new pediatric hygiene guides and 19 extended Iranian SKUs resolve cleanly', () => {
  const newGuideIds = [
    'hyg_sun_eczema_scalp',
    'hyg_anti_lice',
    'hyg_feeding_baby_gear',
  ];
  const newRecIds = [
    'rec_sun_eczema_scalp',
    'rec_anti_lice',
    'rec_feeding_baby_gear',
  ];

  for (const id of [...newGuideIds, ...newRecIds]) {
    const catalog = getIranianCatalogForGuideId(id);
    assert.ok(catalog, `Missing catalog resolution for ${id}`);
    assert.ok(catalog.variants.length >= 2, `Expected >=2 Iranian variants for ${id}`);
  }

  // Verify all guide IDs and recommended IDs are unique
  const guideIds = SUPPLEMENTS_AND_HYGIENE_GUIDES.map((g) => g.id);
  assert.equal(guideIds.length, new Set(guideIds).size);
  const recIds = RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS.map((r) => r.id);
  assert.equal(recIds.length, new Set(recIds).size);

  // Every Hygiene topic filter (except 'all') matches an actual hygiene guide
  const hygieneGuideSet = new Set(
    SUPPLEMENTS_AND_HYGIENE_GUIDES.filter((g) => g.tab === 'hygiene').map((g) => g.id),
  );
  assert.equal(HYGIENE_TOPIC_FILTERS.length, 9);
  for (const filter of HYGIENE_TOPIC_FILTERS) {
    if (filter.id !== 'all') {
      assert.ok(hygieneGuideSet.has(filter.id), `Filter ${filter.id} has no matching guide`);
    }
  }

  // Key new Iranian SKUs present
  const allIds = new Set(Object.values(IRANIAN_GUIDE_CATALOGS).flatMap((c) => c.variants.map((v) => v.id)));
  const requiredNewSkus = [
    'hyg_babyfirst_sunscreen',
    'hyg_irox_atopix',
    'hyg_irox_antidandruff',
    'hyg_prime_ls_antilice',
    'hyg_sivand_antilice',
    'hyg_babyland_brush_0_2',
    'hyg_babyland_brush_2_5',
    'hyg_doctors_brush_protector',
    'hyg_babyland_anticolic_bottle',
    'hyg_babyland_pacifier',
    'hyg_babyland_nipple_toy_care',
    'hyg_instaheal_soducram',
    'hyg_sivand_cz_cream',
    'hyg_irox_vaseline_zinc',
    'hyg_sivand_syndet',
    'hyg_irox_sweet_sleep',
    'hyg_olivex_baby_shampoo',
    'hyg_firooz_lotion_oil',
    'hyg_firooz_detangler',
  ];
  for (const sku of requiredNewSkus) {
    assert.ok(allIds.has(sku), `Missing expected Iranian SKU: ${sku}`);
  }
});

test('every photoPath referenced in hygiene guides and catalogs exists on disk under public/', () => {
  const paths = new Set<string>();
  for (const catalog of Object.values(IRANIAN_GUIDE_CATALOGS)) {
    for (const v of catalog.variants) {
      if (v.photoPath) paths.add(v.photoPath);
    }
  }
  for (const g of SUPPLEMENTS_AND_HYGIENE_GUIDES) {
    if (g.photoPath) paths.add(g.photoPath);
  }
  for (const r of RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS) {
    if (r.photoPath) paths.add(r.photoPath);
  }

  for (const rel of paths) {
    const clean = rel.replace(/^\/+/, '');
    const full = join(process.cwd(), 'public', clean);
    assert.ok(existsSync(full), `Referenced image file missing on disk: ${full}`);
  }
});

test('clinical safety guardrails are preserved across new hygiene entries and compare categories', () => {
  const antiLice = getIranianCatalogForGuideId('hyg_anti_lice')!;
  const prime = antiLice.variants.find((v) => v.id === 'hyg_prime_ls_antilice')!;
  assert.ok(prime.storageOrSafetyNoteFa.includes('قابل اشتعال'), 'Dimethicone flammability warning must be present');
  assert.ok(prime.timingFa.includes('۷ تا ۱۰'), 'Mandatory 7-10 day repeat must be present');

  const sunEczema = getIranianCatalogForGuideId('hyg_sun_eczema_scalp')!;
  const sunscreen = sunEczema.variants.find((v) => v.id === 'hyg_babyfirst_sunscreen')!;
  assert.ok(sunscreen.storageOrSafetyNoteFa.includes('زیر ۶ ماه'), 'Under-6m shade-first guidance must be present');

  const feeding = getIranianCatalogForGuideId('hyg_feeding_baby_gear')!;
  const pacifier = feeding.variants.find((v) => v.id === 'hyg_babyland_pacifier')!;
  assert.ok(pacifier.storageOrSafetyNoteFa.includes('عسل'), 'No honey on pacifier safety warning must be present');
  const careKit = feeding.variants.find((v) => v.id === 'hyg_babyland_nipple_toy_care')!;
  assert.ok(careKit.storageOrSafetyNoteFa.includes('مجرای داخلی گوش'), 'Cotton bud ear canal warning must be present');

  // Compare categories have unique IDs and include the 3 new hygiene categories
  const cmpIds = IRANIAN_COMPARE_CATEGORIES.map((c) => c.id);
  assert.equal(cmpIds.length, new Set(cmpIds).size);
  assert.ok(cmpIds.includes('cmp_sun_eczema'));
  assert.ok(cmpIds.includes('cmp_anti_lice'));
  assert.ok(cmpIds.includes('cmp_feeding_gear'));
});


test('conflicting hygiene packshots remain unavailable until exact identity is verified', () => {
  const variants = Object.values(IRANIAN_GUIDE_CATALOGS).flatMap((catalog) => catalog.variants);
  for (const id of ["hyg_sivand_cz_cream","hyg_irox_vaseline_zinc","hyg_sivand_syndet"]) {
    const variant = variants.find((item) => item.id === id);
    assert.ok(variant, `Missing held product ${id}`);
    assert.equal(variant.photoPath, '', `Unverified image for ${id}`);
  }
});


test('Babyland code 379 is scoped to ages 3–5 while retaining the existing catalog ID', () => {
  const variant = Object.values(IRANIAN_GUIDE_CATALOGS).flatMap(c => c.variants).find(v => v.id === 'hyg_babyland_brush_2_5');
  assert.ok(variant);
  assert.equal(variant.ageRangeFa, '۳ تا ۵ سال');
  assert.ok(variant.brandMakerFa.includes('کد ۳۷۹'));
  assert.ok(!variant.nameFa.includes('+۶'));
});


test('V8 hygiene identities remain separate and only the reviewed Atopix archive photo is restored',()=>{
 const variants=Object.values(IRANIAN_GUIDE_CATALOGS).flatMap(c=>c.variants);
 for(const id of ["hyg_sivand_cz_cream","hyg_sivand_syndet","hyg_irox_vaseline_zinc","hyg_irox_atopix","hyg_firooz_plain_oil_200","hyg_babyland_bottle_cleanser_500","hyg_babyland_toy_cleanser_500","hyg_firooz_lotion_oil","hyg_babyland_nipple_toy_care"]){
  const matches=variants.filter(v=>v.id===id);assert.equal(matches.length,1,id);assert.equal(matches[0].photoPath,id==='hyg_irox_atopix'?'/assets/images/products/irox-atopix-75g-archive.webp':'',id);
 }
 for(const id of ["hyg_firooz_plain_oil_200","hyg_babyland_bottle_cleanser_500","hyg_babyland_toy_cleanser_500"])assert.equal(variants.find(v=>v.id===id)!.ingredients.length,0);
});

test('Irox 20% Pre-Nappy comparator uses the Iranian manufacturer net weight, not volume', () => {
  const candidates = Object.values(IRANIAN_GUIDE_CATALOGS).flatMap(category => category.variants);
  const matches = candidates.filter(v => v.id === 'hyg_irox_pre_nappy_20');
  assert.equal(matches.length, 1);
  const variant = matches[0];
  assert.match(variant.nameFa, /۹۰ گرم/);
  assert.match(variant.dosageFormFa, /۹۰ گرم/);
  assert.match(variant.searchAliases ?? '', /90g/);
  assert.doesNotMatch(JSON.stringify(variant), /۹۰ میلی|90\s*ml|۹۰\s*mL/u);
  assert.match(variant.ingredients[0]?.amountPerDoseFa ?? '', /۲۰٪/);
  assert.match(variant.ageRangeFa, /بازهٔ سنی عددی.*ذکر نشده/);
  assert.ok(candidates.some(v => v.id === 'hyg_irox_diaper'));
});


test('Babyland 378 separates the product age range from first-tooth brushing guidance', () => {
  const all = Object.values(IRANIAN_GUIDE_CATALOGS).flatMap((entry) => entry.variants);
  const baby = all.find((row) => row.id === 'hyg_babyland_brush_0_2');
  assert.ok(baby);
  assert.equal(baby.ageRangeFa, '۰ تا ۲ سال (ردهٔ مسواک)');
  assert.match(baby.howToUseFa ?? '', /با رویش اولین دندان شیری، نه در یک سن ثابت/);
  assert.equal(all.find((row) => row.id === 'hyg_babyland_brush_2_5')?.ageRangeFa, '۳ تا ۵ سال');
});


test('nasal saline guide does not equate a named pack with general spray or drop advice', () => {
  const guide = IRANIAN_GUIDE_CATALOGS.hyg_nose_eye_ear;
  assert.equal(IRANIAN_COMPARE_CATEGORIES.find(row => row.id === 'cmp_saline')?.labelFa, 'سالین بینی');
  assert.deepEqual(guide.variants.map(row => row.id), ['hyg_saline_drops', 'hyg_saline_spray']);
  for (const row of guide.variants) {
    assert.equal(row.ageRangeFa, 'به دستور همان فرآورده بستگی دارد');
    assert.match(row.howToUseFa ?? '', /دستور مصرف همان بسته/);
    assert.equal(row.ingredients[0]?.amountPerDoseFa, 'طبق برچسب محصول');
  }
  assert.doesNotMatch(JSON.stringify(guide), /رینوسالتین|نوزالین|سپتومار|سینادارو|فاقد مواد نگهدارنده|۰٫۹٪|از بدو تولد|۳۰ روز|۱ پاف/);
});


test('skin comparators do not imply a verified age or free-from composition', () => {
  const all = Object.values(IRANIAN_GUIDE_CATALOGS).flatMap(row => row.variants);
  const hydro = all.find(row => row.id === 'hyg_hydroderm_diaper');
  const matilda = all.find(row => row.id === 'hyg_matilda_atopic_cleansing');
  assert.ok(hydro && matilda);
  assert.equal(hydro.ageRangeFa, 'حداقل سن روی بستهٔ فعلی تأیید نشده است');
  assert.doesNotMatch(JSON.stringify(hydro), /فاقد لانولین|Bioecolia|بدو تولد/);
  assert.equal(matilda.ageRangeFa, 'حداقل سن روی بستهٔ فعلی تأیید نشده است');
  assert.match(matilda.dosageFormFa, /آبکشی‌شدنی/);
  assert.doesNotMatch(JSON.stringify(matilda), /۲ تا ۳ بار در هفته|ظرف ۳ دقیقه/);
});
