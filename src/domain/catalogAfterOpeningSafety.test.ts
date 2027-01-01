import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AtlasReferenceProfileSections } from '../components/AtlasReferenceProfileSections.tsx';
import { readFileSync } from 'node:fs';
import { ATLAS_AFTER_OPENING_UNVERIFIED_FA, ATLAS_FORMULA_PREPARATION_UNVERIFIED_FA, atlasAfterOpeningDisplayNoteFa, atlasTimingDisplayNoteFa, getCatalogReferenceProfile } from './catalogReferenceProfiles.ts';

test('Atlas quarantines remaining 328 known Batch F after-opening templates', () => {
  const { profiles } = JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-reference-profiles.json', import.meta.url), 'utf8')) as {
    profiles: Array<{ afterOpeningNoteFa?: string }>;
  };
  const display = profiles.map(row => atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null));
  assert.equal(display.filter(value => value === ATLAS_AFTER_OPENING_UNVERIFIED_FA).length, 328);
  assert.equal(display.filter((value, i) => value !== null && value === profiles[i].afterOpeningNoteFa).length, 383);
  assert.equal(display.filter(value => value === null).length, 21);

  const exactPackage = 'برچسب همین بسته: اطلاعات تأییدشده برای همین بسته.';
  assert.equal(atlasAfterOpeningDisplayNoteFa(exactPackage), exactPackage);
  assert.equal(atlasAfterOpeningDisplayNoteFa(null), null);
});

test('family Atlas product detail shows an exact-package notice instead of the Batch F formula default', () => {
  const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey: 'base:aptamil-1' }));
  assert.match(html, /مدت و شرایط نگهداری پس از بازشدن یا آماده‌سازی برای همین بسته تأیید نشده است/);
  assert.doesNotMatch(html, /۳ تا ۴ هفته|نه یخچال/);
  assert.match(html, /ماندگاری و نکات پس از بازشدن/);
});

test('Atlas neutralizes only the 28 exact Batch F formula preparation timing templates', () => {
  const { profiles } = JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-reference-profiles.json', import.meta.url), 'utf8')) as {
    profiles: Array<{ timingNoteFa?: string }>;
  };
  const rendered = profiles.map(row => atlasTimingDisplayNoteFa(row.timingNoteFa ?? null));
  assert.equal(rendered.filter(value => value === ATLAS_FORMULA_PREPARATION_UNVERIFIED_FA).length, 28);
  assert.equal(rendered.filter((value, i) => value !== null && value === profiles[i].timingNoteFa).length, 683);
  assert.equal(rendered.filter(value => value === null).length, 21);

  const exactPackage = 'اطلاعات آماده‌سازی از برچسب همین بسته.';
  assert.equal(atlasTimingDisplayNoteFa(exactPackage), exactPackage);
  const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey: 'base:aptamil-1' }));
  assert.match(html, /روش آماده‌سازی این بسته هنوز تأیید نشده است/);
  assert.doesNotMatch(html, /آب جوشیده ولرم|پس از یک ساعت/);
});


test('Iranian Sanostol Iron shows one carton composition fact without a generic strength or dose', () => {
  const key = 'base:sanostol-plus-iron';
  const r = getCatalogReferenceProfile(key);
  assert.ok(r);
  assert.equal(r.reportedStrengthFa, null);
  assert.match(r.reportedStrengthDisplayFa ?? '', /۱۰ میلی‌گرم در هر ۵ میلی‌لیتر.*۱۵۵ میلی‌لیتری.*نه دوز مصرف/);
  assert.deepEqual(r.nutrientFacts.map(({ingredientFa,amountText,servingUnit,status}) =>
    [ingredientFa,amountText,servingUnit,status]), [['آهن','10 mg','5 mL','verified_reference']]);
  assert.match(r.doseReferenceFa, /بدون دوز محاسبه‌پذیر/);
  assert.equal(r.storageExact, true);
  assert.match(r.sources[0], /Multi-Sanostol-With-Iron-Syrup/);
  const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey: key }));
  assert.match(html, /۱۰ میلی‌گرم در هر ۵ میلی‌لیتر/);
  assert.doesNotMatch(html, /ظاهراً ۵ mg/);
  for (const sibling of ['base:multi-sanostol', 'base:sanostol-plus-zinc']) {
    assert.doesNotMatch(getCatalogReferenceProfile(sibling)?.reportedStrengthDisplayFa ?? '', /آهن: ۱۰ میلی‌گرم/);
  }
});

test('owner-confirmed Kid3 Forte package projects only the mL label strength', () => {
  const r = getCatalogReferenceProfile('family:bsk-kid3-fort-15');
  assert.ok(r);
  assert.equal(r.reportedStrengthFa, '12,000 IU/mL');
  assert.equal(r.nutrientFacts.length, 1);
  assert.match(r.identityConflictFa ?? '', /۱۲٬۰۰۰.*۱٬۲۰۰/);
  assert.match(r.identityConflictFa ?? '', /تعداد قطره استفاده نکنید/);
  assert.equal(r.nutrientFacts[0].status, 'needs_label_check');
  assert.equal(r.nutrientFacts[0].servingUnit, '1 mL');
  assert.match(r.warningsFa, /نه دوز مصرف/);
  assert.doesNotMatch(JSON.stringify(r), /400 IU\/drop|1200 IU\/mL/);
});

test('conflicting storage never borrows another market or formulation instructions', () => {
  for (const key of ["base:vitabiotics-osteocare","family:vitabiotics-feroglobin-plus-liquid-200","family:arta-baby-synbiotic-30"]) {
    const profile = getCatalogReferenceProfile(key);
    assert.ok(profile, key);
    assert.equal(profile.storageExact, false, key);
    assert.match(profile.storageFa, /بروشور همین بسته تأیید نشده/);
    assert.doesNotMatch(profile.storageFa, /یخچال|۲۵|۳ ماه|۸ هفته/);
  }
  assert.equal(getCatalogReferenceProfile('family:acetaminophen-daroupakhsh-rectal-325')?.storageExact, true);
});

test('held vitamin facts stay unverified without removing unaffected facts', () => {
  const calci = getCatalogReferenceProfile('family:eurhovital-calcikid-200');
  const baby = getCatalogReferenceProfile('base:eurhovital-baby-juice');
  assert.ok(calci && baby);
  assert.equal(calci.reportedStrengthFa, null);
  assert.match(calci.genericOrActiveFa ?? '', /D3/);
  assert.doesNotMatch(calci.genericOrActiveFa ?? '', /D2/);
  assert.ok(calci.nutrientFacts.some(row => row.ingredientFa === 'کلسیم' && row.status === 'verified_reference'));
  assert.ok(calci.nutrientFacts.some(row => row.ingredientFa === 'ویتامین K2' && row.status === 'verified_reference'));
  const vitaminD = calci.nutrientFacts.find(row => row.ingredientFa.startsWith('ویتامین D'));
  assert.ok(vitaminD);
  assert.equal(vitaminD.status, 'needs_label_check');
  assert.equal(vitaminD.servingUnit, null);
  assert.doesNotMatch(baby.compositionItems.join(' '), /۱۳ ویتامین/);
  assert.ok(baby.nutrientFacts.some(row => row.ingredientFa === 'ویتامین A' && row.status === 'verified_reference'));
});

test('reviewed storage remains specific to each formulation', () => {
  const fort = getCatalogReferenceProfile('family:bsk-kid3-fort-15');
  const ferro = getCatalogReferenceProfile('base:eurhovital-ferrokids');
  assert.match(fort?.afterOpeningNoteFa ?? '', /یک ماه پس از بازکردن/);
  assert.match(ferro?.afterOpeningNoteFa ?? '', /یخچال.*۳۰ روز/);
  assert.equal(ferro?.storageExact, true);
  assert.doesNotMatch(ferro?.afterOpeningNoteFa ?? '', /یک ماه|۳ ماه/);
  for (const key of ['family:nan-comfort', 'base:nan-ha-1', 'family:nan-ha-2', 'family:pre-nan-400']) {
    assert.match(getCatalogReferenceProfile(key)?.afterOpeningNoteFa ?? '', /سه هفته.*مهلت برای شیر آماده نیست/, key);
  }
  assert.match(getCatalogReferenceProfile('family:hydroderm-diaper-75')?.reportedPackFa ?? '', /۷۵ گرم/);
});

test('reviewed age for OsteoJuice does not activate a dose or clear the FerroKids dosing hold', () => {
  const osteo = getCatalogReferenceProfile('base:eurhovital-osteo-juice');
  const ferro = getCatalogReferenceProfile('base:eurhovital-ferrokids');
  assert.match(osteo?.ageGroupFa ?? '', /۴ سال به بالا/);
  assert.match(osteo?.doseReferenceFa ?? '', /بدون دوز محاسبه‌پذیر/);
  assert.match(ferro?.administrationFa ?? '', /مقدار آهن یکسان نیست/);
  assert.equal(ferro?.storageExact, true);
});

const supplementNotes: Record<string,string> = {"base:alhavi-vitokid": "یک ماه", "base:eurhovital-ad-drops": "یخچال", "pack:darou-afshan-pedia-ad-plus-k": "۳۰ روز", "pack:vitabiotics-immunace-liquid-200": "سه ماه", "pack:vitane-irovit-lipo-forte-30": "محکم ببندید"};
const batchTwoNotes: Record<string,string> = {
  "family:acetagrophen-drops-100": "نصب قطره‌چکان، یک ماه",
  "family:adwikid-alhavi": "مهلت عددی",
  "family:afaxim-afachemi": "۱۴ روز در یخچال",
  "family:amiten-amin": "مهلت عددی",
  "family:amorax-dana": "۷ روز در دمای اتاق یا ۱۴ روز در یخچال",
  "family:amorax-dana-125": "۷ روز در دمای اتاق یا ۱۴ روز در یخچال",
  "family:amoxil-jaber": "۷ روز در دمای اتاق یا ۱۴ روز در یخچال",
  "family:cetirizine-abidi-60": "مهلت عددی",
  "family:cetirizine-amin": "مهلت عددی",
  "family:cetirizine-nixada": "مهلت عددی",
  "family:coamoxiclav-afachemi-125": "۷ روز در یخچال",
  "family:coamoxiclav-tehranchemie-125": "۷ روز در یخچال",
  "family:dextacold-c-amin-60": "مهلت عددی",
  "family:fourcold-tidi-120": "مهلت عددی"
};
const batchThreeNotes: Record<string,string> = {
  "family:ibuprofen-daroupakhsh": "مهلت عددی",
  "family:ibuprofen-pharmachemi-100": "مهلت عددی",
  "family:ketotifen-abidi": "مهلت عددی",
  "family:ketotifen-alborz": "مهلت عددی",
  "family:ondansetron-asa": "مهلت عددی",
  "family:ondansetron-exir": "در یخچال نگذارید",
  "family:sasfen-pharmachemi": "مهلت عددی",
  "family:tylofen-exir": "مهلت عددی",
  "family:volotil-kharazmi": "مهلت عددی",
  "family:zadikid-alhavi": "ظرف یک ماه",
  "family:zimexir-exir": "۱۰ روز پس از تهیه",
  "pack:bildex-raha-250": "چهار ماه"
};
const approved15: Record<string,[string,string]> = {
  "family:biomil-plus-junior-400": [
    "پودر در جای خشک و خنک نگهداری شود.",
    "پودر خشک تا ۳۰ روز پس از باز کردن قوطی مصرف شود. شیر آماده‌شده را ظرف یک ساعت مصرف کنید."
  ],
  "family:amoxicillin-loghman": [
    "پودر خشک آموکسی‌سیلین لقمان را در دمای زیر ۳۰ درجهٔ سانتی‌گراد و دور از نور نگه دارید.",
    "پس از تهیه در یخچال نگهداری و از یخ‌زدگی محافظت شود. باقیمانده پس از ۱۴ روز از زمان تهیه دور ریخته شود."
  ],
  "family:amoxicillin-loghman-125": [
    "پودر خشک آموکسی‌سیلین لقمان را در دمای زیر ۳۰ درجهٔ سانتی‌گراد و دور از نور و رطوبت نگه دارید.",
    "پس از تهیه در یخچال نگهداری و از یخ‌زدگی محافظت شود. باقیمانده پس از ۱۴ روز از زمان تهیه دور ریخته شود."
  ],
  "family:fexofenadine-amin-120": [
    "در دمای زیر ۳۰ درجه سانتی‌گراد و دور از نور و دسترس کودکان نگهداری شود؛ از یخ‌زدگی محافظت کنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:dilice-4-lotion-60": [
    "دور از نور، رطوبت و دسترس کودکان و در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:argibest-nutribest": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و رطوبت نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:kidssi-appetite": [
    "در جای خشک و خنک، محافظت‌شده از گرما و نور نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:pediabest-colic-mint-30": [
    "به صورت ایستاده، در جای خشک زیر ۲۵ درجهٔ سانتی‌گراد، دور از نور، گرما و دید و دسترس کودکان نگهداری شود؛ یخ نزند.",
    "پس از بازشدن در یخچال نگهداری و ظرف ۳۰ روز مصرف شود."
  ],
  "family:eczacin-atopy-control-50": [
    "در دمای اتاق ۱۵ تا ۲۵ درجه سانتی‌گراد، دور از دسترس کودکان نگهداری شود.",
    "پس از باز کردن، ۱۲ ماه (نماد ظرف باز 12M)."
  ],
  "pack:cinere-baby-moisturizer-75": [
    "در جای خشک و خنک، دور از آفتاب و دسترس کودکان نگهداری شود.",
    "طبق نماد ظرف باز ۱۲M تا ۱۲ ماه پس از بازکردن مصرف شود."
  ],
  "family:sunsafe-kids-spf30": [
    "در دمای ۱۵ تا ۳۰ درجه سانتی‌گراد، دور از نور خورشید و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:bioformula-megakid-200": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دید و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود.",
    "حداکثر تا ۳ ماه پس از بازشدن بطری مصرف شود."
  ],
  "family:buddy-baby-arginine-multi-200": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دسترس کودکان نگهداری شود.",
    "پس از بازکردن بطری در یخچال نگهداری و طی ۳۰ روز مصرف شود."
  ],
  "family:dana-omega3-plus-kids-100": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:vanda-bonizom-plus-150": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، جای خشک و دور از نور مستقیم و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ]
};
const approved23: Record<string,[string|null,string]> = {
  "base:nan-optipro-2": [
    "در جای خشک و خنک نگهداری شود؛ پیش از تاریخ انقضای درج‌شده زیر قوطی مصرف شود.",
    "فقط پودر خشک: هر بار پس از مصرف در قوطی را محکم ببندید؛ پودر تا سه هفته پس از باز کردن قوطی قابل مصرف است."
  ],
  "family:sma-pro-1-400": [
    "در جای خنک و خشک نگهداری شود. تاریخ انقضا زیر قوطی است.",
    "فقط پودر خشک: تا چهار هفته پس از باز کردن قوطی مصرف شود."
  ],
  "family:actolukast-5-chew": [
    "در دمای اتاق، محیط خشک و دور از گرما، دسترس کودکان و حیوانات خانگی نگهداری شود؛ در حمام نگهداری نشود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:airokast-abidi-5-chew": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از نور و رطوبت و دسترس و دید کودکان نگهداری شود؛ داروی تاریخ‌گذشته مصرف نشود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:amoxicillin-farabi": [
    "پودر برای تهیه سوسپانسیون را در محیط خشک، در دمای زیر ۳۰ درجه سانتی‌گراد و دور از نور نگهداری و از یخ‌زدگی محافظت کنید.",
    "پس از آماده‌سازی: ۱۴ روز در یخچال ۲ تا ۸ درجه یا ۷ روز در دمای اتاق ۲۰ تا ۲۵ درجه سانتی‌گراد."
  ],
  "family:ketoconazole-behvazan-shampoo-100": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از دید و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود. پس از انقضای درج‌شده مصرف نکنید.",
    "بعد از هر بار مصرف در بطری را ببندید. برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:healthaid-argitall": [
    "در محل خشک و خنک و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:behestan-l-arginine-strawberry-200": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:hihealth-app-fizz-20": [
    "دور از نور، رطوبت و دسترس کودکان و در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:hihealth-app-fizz-kids-20": [
    "دور از نور، رطوبت و دسترس کودکان و در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:babyland-lavender-shampoo-200": [
    "در دمای مناسب و دور از دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:cerita-kids-anti-dandruff-200": [
    "در جای خشک و خنک، دور از نور مستقیم خورشید و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:firooz-baby-body-lavender-300": [
    "در دمای اتاق و دور از نور مستقیم خورشید و دسترس کودکان نگهداری شود.",
    "طبق نماد ۱۲M روی بطری ۳۰۰ میلی‌لیتری، مهلت پس از باز کردن ۱۲ ماه است."
  ],
  "pack:dineh-gripe-water-120": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "در بطری را محکم ببندید. پس از باز کردن بطری حداکثر تا چهار هفته مصرف شود."
  ],
  "pack:minoo-gripe-mixture-120": [
    "در دمای زیر ۲۵ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:behestan-prospan-menthol-100": [
    "در دمای زیر ۲۵ درجهٔ سانتی‌گراد، دور از دید و دسترس کودکان نگهداری شود.",
    "حداکثر تا شش ماه پس از اولین باز کردن بطری قابل مصرف است."
  ],
  "family:dineh-avipact-120": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "در بطری را محکم ببندید. برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:facedoux-keratosome-urea-10-75": [
    null,
    "مدت مجاز مصرف پس از بازکردن ۶ ماه (نماد ظرف باز 6M)."
  ],
  "pack:facedoux-keratosome-urea-5-75": [
    null,
    "مدت مجاز مصرف پس از بازکردن ۶ ماه (نماد ظرف باز 6M)."
  ],
  "base:vitalogic-osteo-wellchild": [
    "در دمای زیر ۲۵ درجهٔ سانتی‌گراد، در جای خشک و دور از دید و دسترس کودکان نگهداری شود؛ در یخچال نگهداری نشود.",
    "بعد از هر بار مصرف در بطری کاملاً بسته و خارج از یخچال نگهداری شود. برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:hihealth-felip-fort-30": [
    "پیش از آماده‌سازی در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دسترس کودکان نگهداری شود.",
    "پس از باز شدن در بطری، طی یک ماه مصرف شود. پس از آماده‌سازی در دمای ۲ تا ۸ درجهٔ سانتی‌گراد نگهداری و از یخ‌زدگی محافظت شود."
  ],
  "pack:daymond-pediamond-dha-vitamin-d-30": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:simorgh-calmerz-orange-syrup-200": [
    "در جعبه، دور از نور، رطوبت، یخ‌زدگی و دسترس کودکان، در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "پس از هر بار مصرف در بطری بسته شود. برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ]
};
const approved48: Record<string,[string,string]> = {
  "family:ciplex-sina-10": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد نگهداری و از یخ‌زدگی محافظت شود.",
    "پس از هر بار استفاده در بطری را ببندید. یک ماه پس از اولین بازکردن بطری، باقیمانده را دور بریزید."
  ],
  "family:clobiotic-sina-10": [
    "پیش از باز شدن در یخچال، ۲ تا ۸ درجهٔ سانتی‌گراد و در جعبهٔ اصلی نگهداری شود. از یخ‌زدگی محافظت شود.",
    "پس از باز شدن زیر ۳۰ درجهٔ سانتی‌گراد نگهداری کنید. پس از هر بار استفاده در بطری را ببندید و ۲۱ روز پس از اولین بازکردن، باقیمانده را دور بریزید."
  ],
  "family:clobiotic-sina-5": [
    "پیش از باز شدن در یخچال، ۲ تا ۸ درجهٔ سانتی‌گراد و در جعبهٔ اصلی نگهداری شود. از یخ‌زدگی محافظت شود.",
    "پس از باز شدن زیر ۳۰ درجهٔ سانتی‌گراد نگهداری کنید. پس از هر بار استفاده در بطری را ببندید و ۲۱ روز پس از اولین بازکردن، باقیمانده را دور بریزید."
  ],
  "family:ketoftalmic-sina-5": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد نگهداری و از یخ‌زدگی محافظت شود.",
    "پس از هر بار استفاده در بطری را ببندید. یک ماه پس از اولین بازکردن بطری، باقیمانده را دور بریزید."
  ],
  "family:normonix-jaber": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری کنید؛ از یخ‌زدگی محافظت شود.",
    "درپوش پس از مصرف دوباره گذاشته شود."
  ],
  "family:pediabest-appetite": [
    "بطری را ایستاده در جای خشک و خنک، زیر ۲۵ درجهٔ سانتی‌گراد، دور از نور، گرما و دسترس کودکان نگهداری و از یخ‌زدگی محافظت کنید.",
    "پس از باز کردن در یخچال نگهداری و حداکثر طی ۳۰ روز مصرف شود."
  ],
  "family:seagull-babyfirst-shampoo-250g": [
    "در جای خشک و خنک، دور از نور مستقیم آفتاب و دسترس کودکان نگهداری شود.",
    "طبق نماد ۱۲M روی بطری، مهلت پس از باز کردن ۱۲ ماه است."
  ],
  "pack:babyland-aloe-shampoo-200": [
    "در دمای مناسب و دور از دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:babyland-vitamin-e-200": [
    "در دمای مناسب و دور از دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:babyland-wheat-germ-200": [
    "در دمای مناسب و دور از دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:cerita-kids-fortifying-200": [
    "در جای خشک و خنک و دور از نور آفتاب و دسترس کودکان نگهداری شود. پس از تاریخ انقضا استفاده نشود.",
    "طبق نماد ۲۴M، مهلت پس از باز کردن ۲۴ ماه است."
  ],
  "family:colicez-vitane": [
    "در دمای اتاق و کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از دید و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:gripe-mixture-nurse-harveyse": [
    "داخل جعبه در محل خشک و خنک، دور از نور و دسترس کودکان نگهداری شود.",
    "پس از هر بار مصرف در بطری را محکم ببندید و حداکثر تا ۴ هفته پس از اولین بازکردن مصرف کنید."
  ],
  "pack:dayonix-kidssi-colic-strawberry-30": [
    "در جای خشک و خنک، دور از نور و گرما نگهداری شود.",
    "پس از بازکردن در یخچال نگهداری و ظرف ۳۰ روز مصرف شود."
  ],
  "family:behestan-prospan-cherry-100": [
    "در دمای زیر ۲۵ درجهٔ سانتی‌گراد و دور از دید و دسترس کودکان نگهداری شود.",
    "فقط شربت گیلاسی ۱۰۰ میلی‌لیتری: تا ۶ ماه پس از اولین بازکردن در بطری قابل استفاده است."
  ],
  "family:respovit-vitane": [
    "داخل جعبه در جای خشک و خنک با دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور مستقیم و دسترس کودکان نگهداری شود. از یخ‌زدگی محافظت شود.",
    "پس از هر مصرف در بطری را محکم ببندید."
  ],
  "family:zingavish-artiman": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود. از یخ‌زدگی محافظت شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:alhavi-neo-zinc": [
    "دور از نور و دسترس کودکان، دمای کمتر از ۳۰ درجه سانتی‌گراد و محافظت از یخ‌زدگی.",
    "پس از بازکردن ظرف یک ماه مصرف شود؛ پس از هر بار مصرف در بطری محکم بسته شود."
  ],
  "base:dayonix-kidssi-ad": [
    "در محل خشک و خنک، دور از گرما و نور نگهداری شود.",
    "پس از بازکردن در یخچال نگهداری شود و حداکثر تا ۳۰ روز مصرف شود."
  ],
  "base:eurhovital-osteo-juice": [
    "در دمای کمتر از ۲۵ درجه سانتی‌گراد در محل خشک و دور از دسترس کودکان نگهداری شود.",
    "پس از بازکردن در یخچال نگهداری شود."
  ],
  "base:eurhovital-zinc-plus": [
    "در دمای کمتر از ۲۵ درجه سانتی‌گراد، جای خشک و دور از نور مستقیم و دسترس کودکان نگهداری شود.",
    "پس از بازکردن حتماً در یخچال نگهداری شود."
  ],
  "base:hihealth-camvit-ad": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از نور و رطوبت و دید و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود. در بطری محکم بسته شود.",
    "پس از بازکردن حداکثر ۴ هفته مصرف شود؛ در بطری محکم بسته شود."
  ],
  "base:vitaviva-melatonight": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از نور و دسترس کودکان و محافظت‌شده از یخ‌زدگی نگهداری شود.",
    "پس از بازکردن حداکثر تا ۳۰ روز مصرف شود."
  ],
  "family:arian-calcipower-300": [
    "درون جعبه، دور از نور و رطوبت و دسترس کودکان، در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد و با محافظت در برابر یخ‌زدگی نگهداری شود.",
    "پس از مصرف در بطری کاملاً بسته شود."
  ],
  "family:eurhovital-calcikid-200": [
    "در جای خشک، زیر ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "پس از بازشدن در یخچال و طی ۳ ماه مصرف شود."
  ],
  "family:kharazmi-calcicare-200": [
    "در جای خشک و خنک، زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور مستقیم خورشید و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:smartymax-arginine-lysine-150": [
    "در جای خشک و دمای پایین‌تر از ۲۵ درجهٔ سانتی‌گراد، دور از دسترس اطفال نگهداری شود.",
    "پس از هر مصرف در بطری کاملاً بسته شود."
  ],
  "family:vitabiotics-ultra-d3-30": [
    "داخل جعبه، در جای خشک و خنک، دور از نور و دسترس کودکان نگهداری شود.",
    "پس از باز شدن بطری حداکثر تا ۳ ماه مصرف شود؛ درب ظرف کاملاً بسته شود."
  ],
  "family:vitalogic-immune-wellchild-200": [
    "در دمای زیر ۲۵ درجهٔ سانتی‌گراد، جای خشک و دور از نور و دید و دسترس اطفال نگهداری شود.",
    "پس از مصرف در بطری را کاملاً ببندید."
  ],
  "family:vivakids-ferosis-drops-30": [
    "در جای خشک و دمای پایین‌تر از ۲۵ درجهٔ سانتی‌گراد نگهداری شود.",
    "پس از اولین بازشدن در یخچال نگهداری شود."
  ],
  "family:zist-bbcare-15": [
    "بهترین شرایط نگهداری در یخچال، در دمای ۲ تا ۸ درجهٔ سانتی‌گراد است.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:zist-wellgut-eczema-30": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:apovital-immu-aktiv-family-200": [
    "در دمای پایین‌تر از ۲۵ درجهٔ سانتی‌گراد، جای خشک و دور از نور و دسترس کودکان نگهداری شود.",
    "پس از بازشدن در شیشه، حتماً داخل یخچال و ظرف سه ماه مصرف شود."
  ],
  "pack:bio-basics-children-30": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:bio-sleep-melatonin-180": [
    "درون جعبه، دور از نور، در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد و با محافظت در برابر یخ‌زدگی نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:bioformula-ad3-strawberry-15": [
    "در جای خشک و خنک و در ظرف کاملاً دربسته، دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:eurho-vital-argizink-plus-30": [
    "در دمای پایین‌تر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:eurho-vital-b12-folic-c-30": [
    "در جای خشک، زیر ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "پس از بازشدن در یخچال نگهداری شود."
  ],
  "pack:eurho-vital-fokusplus-kids-60": [
    "در دمای پایین‌تر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:eurho-vital-minajuice-200": [
    "در جای خشک، زیر ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "پس از بازشدن در یخچال نگهداری شود."
  ],
  "pack:eurhovital-ad3k2-30": [
    "در جای خشک، در دمای پایین‌تر از ۲۵ درجهٔ سانتی‌گراد و دور از نور و دسترس کودکان نگهداری شود.",
    "پس از بازکردن بطری، در یخچال نگهداری شود."
  ],
  "pack:hakim-multikim-120": [
    "در جای خشک و خنک در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:magnum-zincomax-200": [
    "در جای خشک، زیر ۲۵ درجهٔ سانتی‌گراد، دور از دید و دسترس کودکان و نور نگهداری شود.",
    "پس از هر بار بازشدن در بطری محکم بسته شود؛ ظرف ۳ ماه بعد از بازشدن مصرف شود."
  ],
  "pack:pedia-d3-30": [
    "در جای خشک و خنک و دور از دسترس کودکان نگهداری شود.",
    "پس از مصرف درب فرآورده کاملاً بسته شود."
  ],
  "pack:simorgh-attentalin-120": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "پس از هر بار مصرف درب بطری بسته شود؛ تا ۳۰ روز پس از بازشدن مصرف گردد. متن انگلیسی روی بسته نگهداری در یخچال را ترجیحی معرفی کرده است."
  ],
  "pack:supplex-calcium-300": [
    "دور از نور و دسترس کودکان و در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد نگهداری، و از یخ‌زدگی محافظت شود.",
    "پس از بازشدن درب، در یخچال نگهداری شود."
  ],
  "pack:vitaland-vitamin-c-syrup-200": [
    "در جای خشک و خنک، دور از نور و رطوبت و زیر ۲۵ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:vivatune-osticap-liquid-200": [
    "در محل خشک، دور از نور و دید و دسترس کودکان، در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد نگهداری شود.",
    "پس از بازکردن پلمپ شیشه، در یخچال نگهداری شود."
  ]
};
const approved38: Record<string,[string,string]> = {
  "family:zoviramin-amin-120": [
    "دارو در بسته‌بندی اصلی و دمای زیر ۳۰ درجهٔ سانتی‌گراد و دور از نور و رطوبت نگهداری شود. از یخ‌زدگی محافظت شود.",
    "پس از تهیه: ۳۰ روز؛ سپس دورریز. دمای مستقل محلول تصریح نشده است."
  ],
  "pack:doobis-protein-child-chocolate-300": [
    "دور از نور و در دمای زیر ۲۵ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:karen-enterameal-pediatrics-vanilla-400": [
    "پودر را جای خشک و خنک، زیر ۲۵ درجهٔ سانتی‌گراد و دور از تابش نور نگه دارید.",
    "محتویات قوطی را پس از باز کردن حداکثر تا دو هفته مصرف کنید. قوطی بازشده را در یخچال نگذارید. محلول آماده بلافاصله مصرف شود."
  ],
  "pack:gmp-prokid-capsules-10": [
    "در جای خشک، دور از نور، زیر ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:pediamond-lactoferrin-orange-30": [
    "زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:vivakids-kidybiome-inulin-baby-15": [
    "در محل تاریک و خشک، زیر ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:acetaminophen-kharazmi-susp": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد و دور از نور و دسترس کودکان نگه دارید. از یخ‌زدگی محافظت کنید. پس از انقضا مصرف نکنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:afamox-afachemi": [
    "پودر خشک آفاموکس را در دمای زیر ۳۰ درجهٔ سانتی‌گراد و دور از رطوبت نگه دارید.",
    "پس از تهیه: ۷ روز در دمای اتاق یا ۱۴ روز در یخچال؛ سپس دورریز."
  ],
  "family:amoxicillin-kowsar": [
    "پودر خشک آموکسی‌سیلین کوثر را در دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور مستقیم، رطوبت و دسترس کودکان نگه دارید.",
    "پس از تهیه: در یخچال، دور از یخ‌زدگی؛ پس از ۷ روز دورریز."
  ],
  "family:bromhexine-kharazmi-60": [
    "در بسته‌بندی اصلی و در دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور، یخ‌زدگی و دسترس کودکان نگه دارید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:dicolic-gut-kharazmi": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد و دور از نور و دسترس کودکان نگه دارید. از یخ‌زدگی محافظت کنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:fexofenadine-kharazmi-120": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد نگه دارید و از یخ‌زدگی محافظت کنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:neotadine-abidi-120": [
    "شربت را در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و دور از دسترس و دید کودکان نگه دارید. از یخ‌زدگی محافظت کنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:plamid-gut-kharazmi-15": [
    "در بسته‌بندی اصلی، در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگه دارید. از یخ‌زدگی محافظت کنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:ravizone-raha-nasal-20": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و دور از دید و دسترس کودکان نگه دارید. از یخ‌زدگی محافظت کنید.",
    "بعد از هر بار مصرف درپوش را محکم ببندید. یک ماه پس از بازشدن درپوش ظرف، باقی‌ماندهٔ دارو را دور بریزید."
  ],
  "family:stadex-raha-200": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگه دارید. از یخ‌زدگی محافظت کنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:children-advalgin-abidi-120": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و دور از دسترس و دید کودکان نگه دارید. از یخ‌زدگی محافظت کنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:irox-nappy-cream-10": [
    "در دمای اتاق، دور از نور خورشید و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:irox-nappy-cream-20": [
    "در دمای اتاق، دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:irox-sweet-sleep-hair-body": [
    "در دمای اتاق، دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:irox-baby-moisturizer-50": [
    "در دمای اتاق، دور از نور خورشید و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:abidi-ferro-fort-children": [
    "پیش از بازکردن، بطری را ایستاده و در بسته‌بندی اصلی، دور از نور و در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد نگهداری کنید. دور از دید و دسترس کودکان باشد و یخ نزند.",
    "پس از بازکردن، بطری را ایستاده و در بسته‌بندی اصلی در یخچال بگذارید. از یخ‌زدگی محافظت کنید و پس از گذشت یک ماه از اولین بازکردن، مصرف نکنید."
  ],
  "base:kharazmi-adsol": [
    "در بسته‌بندی اصلی، در محل خشک و خنک با دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از دسترس کودکان و محافظت‌شده از یخ‌زدگی نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:kimiakala-lipiferr-forte": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:bsk-dear-bear-multi-60": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:kasra-vitargin-200": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور، رطوبت، یخ‌زدگی و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:kimazi-lipiferr-drops-30": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "یک ماه پس از بازشدن، باقی‌ماندهٔ بطری را دور بریزید."
  ],
  "pack:bebewink-defense-strawberry-150": [
    "در بسته‌بندی اصلی، به‌صورت ایستاده در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد و دور از دید و دسترس کودکان نگهداری شود.",
    "پس از باز کردن بطری در یخچال نگهداری شود؛ مهلت مصرف از زمان بازشدن یک ماه است."
  ],
  "pack:bsk-clever-kids-200-30": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دید و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:natures-plenty-kids-multi-effervescent-strawberry-20": [
    "در جای خشک و خنک، دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:pediabest-multi-iron-zinc-30": [
    "در جای خشک و خنک، دور از گرما، نور و دسترس کودکان و در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد نگهداری شود.",
    "پس از بازشدن در یخچال نگهداری و حداکثر تا ۳۰ روز مصرف شود."
  ],
  "pack:simorgh-simovit-multivitamin-30": [
    "داخل جعبه، زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "پس از هر بار مصرف در بطری بسته شود. پس از بازشدن تا یک ماه قابل مصرف است؛ نگهداری در یخچال ترجیح دارد."
  ],
  "pack:smarty-max-attention-focus-150": [
    "در جای خشک، زیر ۲۵ درجهٔ سانتی‌گراد و دور از دسترس اطفال نگهداری شود.",
    "پس از مصرف در بطری کاملاً بسته شود. برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:suprabion-calcitra-200": [
    "در جای خشک و خنک، در دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:vanda-hemosom-plus-150": [
    "در بسته‌بندی اصلی، در دمای اتاق و زیر ۲۵ درجهٔ سانتی‌گراد، دور از نور مستقیم، رطوبت و دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:vitarol-kharazmi-d3-30": [
    "در محل خشک و خنک، زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور مستقیم و دسترس کودکان نگهداری شود.",
    "پس از هر بار مصرف در بطری محکم بسته شود. برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:vivakids-calcijoy-200": [
    "در جای خشک و خنک، زیر ۲۵ درجهٔ سانتی‌گراد، دور از نور و دور از دید و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:vivakids-lacinfant-baby-15": [
    "در محل تاریک و خشک، در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ]
};
const batchFourStorage: Record<string,string> = {
  "pack:colda-maris-plus-20": "مدل پلاس",
  "pack:colda-maris-pro-20": "۵ تا ۳۰",
  "pack:joyfast-ofogh-120": "نور، رطوبت و یخ‌زدگی",
  "pack:lorextadin-kharazmi-120": "نور، یخ‌زدگی و دسترس کودکان",
  "pack:salmex-sina-mdi-25-200": "قوطی تحت فشار",
  "pack:artiman-zingaman-120": "خشک و خنک",
  "pack:bioformula-osteokid-chocolate-200": "نور مستقیم خورشید",
  "pack:pelaroka-kids-120": "نور، رطوبت و دسترس کودکان"
};
const syrupKeys = ["family:cetirizine-daroupakhsh", "family:stadin-g-raha-200", "family:stadin-dc-raha-200", "family:stadin-d-raha-200"];
test('original 75 reconciled storage records remain held except explicitly scoped storage decisions', () => {
  const { profiles } = JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-reference-profiles.json', import.meta.url), 'utf8')) as {
    profiles: Array<{ key: string; storageExact: boolean; missingFields: string[]; storageReconciliation20261226?: string }>;
  };
  const contradictory = profiles.filter(row => row.storageExact && row.missingFields.includes('storageExact'));
  assert.equal(contradictory.length, 0);
  const reconciled = profiles.filter(row => row.storageReconciliation20261226 === 'exact_package_source_required');
  assert.equal(reconciled.length, 75);
  const review = JSON.parse(readFileSync(new URL('../../docs/review/catalog-storage-reconciliation-20261226.json', import.meta.url), 'utf8')) as { records: Array<{ key: string; releaseApproved: boolean }> };
  assert.deepEqual(review.records.map(row => row.key).sort(), reconciled.map(row => row.key).sort());
  assert.ok(review.records.every(row => row.releaseApproved === false));
  for (const row of reconciled.filter(row => !["family:ketotifen-kharazmi-60","family:acetaminophen-emad","family:minophen-minoo","family:acetaminophen-soha"].includes(row.key) && row.key !== 'pack:flutizox-jaber-mdi-125-120' && !['family:ketof-behestan','pack:prodentine-kids-icecream-70','family:azithromycin-farabi','family:coamoxiclav-jaber','family:clavonate-arad','family:tidiflu-toliddaru-120'].includes(row.key) && row.key !== 'family:ibukim-hakim' && row.key !== 'pack:alltone-allbone-liquid-200' && row.key !== 'base:alhavi-adokid' && !general359.has(row.key) && row.key !== 'family:clavicillin-kowsar' && !syrupKeys.includes(row.key) && !(row.key in supplementNotes) && !(row.key in batchTwoNotes) && !(row.key in batchThreeNotes) && !(row.key in batchFourStorage) && !(row.key in approved38) && !(row.key in approved48) && !(row.key in approved23) && !(row.key in approved15))) {
    const profile = getCatalogReferenceProfile(row.key);
    assert.ok(profile, row.key);
    assert.equal(profile.storageExact, false, row.key);
    assert.match(profile.storageFa, /بروشور همین بسته تأیید نشده/, row.key);
    assert.equal(profile.afterOpeningNoteFa, profile.storageFa, row.key);
    assert.ok(profile.missingFields.includes('storageExact'), row.key);
  }
  assert.equal(getCatalogReferenceProfile('family:chymublock-kimazi-10')?.storageExact, true);
});

test('OsteoJuice syrup does not present a shared dropper note as verified labeling', () => {
  const key = 'base:eurhovital-osteo-juice';
  const p = getCatalogReferenceProfile(key);
  assert.doesNotMatch(p?.afterOpeningNoteFa ?? '', /سر قطره‌چکان|روز|ماه|هفته/);
  assert.equal(atlasAfterOpeningDisplayNoteFa(p?.afterOpeningNoteFa ?? null), 'پس از بازکردن در یخچال نگهداری شود.');
  const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey: key }));
  assert.match(html, /۴ سال به بالا/);
  assert.match(html, /پس از بازکردن در یخچال نگهداری شود/);
  assert.doesNotMatch(html, /سر قطره‌چکان|مستند بروشوری:/);
  const ferro = getCatalogReferenceProfile('base:eurhovital-ferrokids');
  assert.match(atlasAfterOpeningDisplayNoteFa(ferro?.afterOpeningNoteFa ?? null) ?? '', /یخچال.*۳۰ روز/);
});

test('four Cosar packs expose approved exact reconstitution clocks, not treatment or first-opening intervals', () => {
  const { profiles, counts } = JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-reference-profiles.json', import.meta.url), 'utf8'));
  const clocks = [
    ['pack:iramox-kosar-125', '۷', 7, '۱۲۵ mg/5 mL', '۱۰۰ میلی‌لیتر'],
    ['pack:iramox-bd-kosar-200', '۱۴', 14, '200 mg/5 mL', '۷۰ میلی‌لیتر'],
    ['pack:iramox-bd-kosar-400', '۱۴', 14, '400 mg/5 mL', '۷۰ میلی‌لیتر'],
    ['family:clavicillin-kowsar', '۱۰', 10, '400 mg + 57 mg/5 mL', '100 میلی‌لیتر'],
  ] as const;
  assert.deepEqual(profiles.filter((p: { key: string; storageApproval20261231?: unknown; storageExact: boolean }) => p.storageApproval20261231).map((p: { key: string; storageApproval20261231?: unknown; storageExact: boolean }) => p.key).sort(),
    clocks.map(([key]) => key).sort());
  assert.equal(counts.withExactStorage, profiles.filter((p: { key: string; storageApproval20261231?: unknown; storageExact: boolean }) => p.storageExact).length);
  for (const [key, days, n, strength, pack] of clocks) {
    const raw = profiles.find((p: { key: string; storageApproval20261231?: unknown; storageExact: boolean }) => p.key === key);
    assert.equal(raw.storageApproval20261231.approvalScope, 'exact_package_storage_only', key);
    assert.equal(raw.storageApproval20261231.discardDaysAfterReconstitution, n, key);
    assert.equal(raw.storageApproval20261231.firstOpeningDays, null, key);
    assert.equal(raw.reportedStrengthFa, strength, key);
    assert.equal(raw.reportedPackFa, pack, key);
    for (const field of ['clinicalApproved', 'doseCalculationEligible', 'labelVerified', 'photoApproved']) {
      assert.equal(raw[field], false, key + ':' + field);
    }
    const p = getCatalogReferenceProfile(key);
    assert.ok(p, key);
    assert.equal(p.storageExact, true, key);
    assert.ok(!p.missingFields.includes('storageExact'), key);
    assert.match(p.storageFa, /پودر خشک: زیر ۳۰.*نور مستقیم و رطوبت.*در یخچال.*از یخ‌زدگی/);
    assert.ok(p.storageFa.includes(days + ' روز از آماده‌سازی'), key);
    assert.match(p.afterOpeningNoteFa ?? '', /نه از نخستین بازکردن.*مدت درمان مطابق نسخهٔ پزشک/);
    assert.ok(p.sources.every(source => source.startsWith('https://')), key);
    assert.ok(p.sources.some(source => source.startsWith('https://cosarpharm.com/')), key);
    const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey: key }));
    assert.match(html, /نگهداری و ماندگاری \(مستند\)/);
    assert.ok(html.includes(days + ' روز از آماده‌سازی'), key);
    assert.match(html, /پس از بازشدن یا آماده‌سازی/);
    assert.doesNotMatch(html, /معمولاً ۷ تا ۱۴ روز/);
  }
  const iramox = getCatalogReferenceProfile('family:amoxicillin-kowsar');
  assert.equal(iramox?.storageExact,true);
  assert.match(iramox?.afterOpeningNoteFa ?? '',/پس از تهیه: در یخچال.*۷ روز/);
  assert.ok(iramox?.sources.some(url=>url.includes('AW.LIF_.IRAM_')));
  for (const key of ['family:coamoxiclav-jaber']) {
    assert.equal(getCatalogReferenceProfile(key)?.storageExact, true, key);
    assert.match(getCatalogReferenceProfile(key)?.afterOpeningNoteFa ?? '',/یخچال.*۷ روز/);
  }
});

test('Iran Avandfar 20 mL Rhinop storage is spray-only and supplies no in-use duration', () => {
  for (const key of ['family:rhinop-spray-065', 'family:rhinop-spray-09']) {
    const p = getCatalogReferenceProfile(key);
    assert.ok(p);
    assert.equal(p.storageExact, true);
    assert.ok(!p.missingFields.includes('storageExact'));
    assert.match(p.storageFa, /کمتر از ۳۰.*یخ‌زدگی.*دسترس کودکان/);
    assert.ok(p.sources.some(url => url.startsWith('https://iranavandfarpharma.com/')));
    assert.match(atlasAfterOpeningDisplayNoteFa(p.afterOpeningNoteFa ?? null) ?? '', /مدت جداگانه‌ای ذکر نشده/);
    const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey: key }));
    assert.match(html, /کمتر از ۳۰/);
    assert.match(html, /مدت جداگانه‌ای ذکر نشده/);
  }
  for (const key of ['family:rhinop-drop-065','family:saline-ani-spray-09']) {
    assert.ok(!getCatalogReferenceProfile(key)?.afterOpeningNoteFa?.includes('در بروشور این اسپری'));
  }
});

test('four syrups keep manufacturer storage distinct from opening duration', () => {
  for (const key of syrupKeys) {
    const profile = getCatalogReferenceProfile(key);
    assert.ok(profile);
    assert.equal(profile.storageExact,true);
    assert.match(profile.storageFa,/کمتر از ۳۰.*نور و رطوبت/);
    assert.equal(profile.storageFa.includes('یخ‌زدگی'),key.startsWith('family:stadin-'));
    assert.match(profile.afterOpeningNoteFa ?? '',/مدت جداگانه‌ای ذکر نشده/);
  }
});

test('supplement labels distinguish calendar months, days and refrigeration without duration', () => {
  for (const [key,phrase] of Object.entries(supplementNotes)) {
    const p = getCatalogReferenceProfile(key);
    assert.ok(p);
    assert.equal(p.storageExact,true);
    assert.ok(p.storageFa.includes(key.includes('eurhovital') || key.includes('immunace') ? '۲۵' : '۳۰'),key);
    assert.ok(p.afterOpeningNoteFa?.includes(phrase),key);
    if (key.includes('eurhovital') || key.includes('irovit')) assert.doesNotMatch(p.afterOpeningNoteFa ?? '', /روز|ماه|هفته/);
  }
});

test('seven exact storage records keep first opening and reconstitution distinct', () => {
  const expected = {"family:lactulose-kimazi-120": "محکم ببندید", "pack:kidizol-ddp-90": "۲ تا ۸", "family:majan-kid-350": "چهار هفته", "family:bsk-colief-30": "مهلت عددی", "family:bsk-dear-bear-d3-60": "مهلت عددی", "family:bsk-kid3-15": "مهلت عددی", "pack:bebewink-ad-dha-30": "یک ماه"};
  for (const [key, phrase] of Object.entries(expected)) {
    const p = getCatalogReferenceProfile(key);
    assert.ok(p?.storageExact,key);
    assert.ok((p.storageFa+' '+p.afterOpeningNoteFa).includes(phrase),key);
    assert.equal(p.missingFields.includes('storageExact'),false);
    if (key === 'pack:kidizol-ddp-90') assert.match(p.afterOpeningNoteFa ?? '', /آماده‌سازی.*یخچال.*یک ماه/);
    if (key === 'family:majan-kid-350') assert.match(p.afterOpeningNoteFa ?? '', /پودر.*چهار هفته.*شیر آماده.*دور بریزید/);
  }
});

test('Nestle Iran 400 g HA1, HA2 and Pre-NAN keep the three weeks on dry powder only', () => {
  for (const key of ['base:nan-ha-1','family:nan-ha-2','family:pre-nan-400']) {
    const p = getCatalogReferenceProfile(key);
    assert.ok(p?.storageExact,key);
    assert.match(p.storageFa,/۴۰۰ گرمی.*خشک و خنک/);
    assert.match(p.afterOpeningNoteFa ?? '', /سه هفته.*پیش از انقضای چاپ‌شده.*برای شیر آماده نیست/);
    assert.equal(p.missingFields.includes('storageExact'),false);
  }
});

test('second batch distinguishes first opening, prepared suspensions and no numerical expiry', () => {
  assert.equal(Object.keys(batchTwoNotes).length,14);
  for (const [key,phrase] of Object.entries(batchTwoNotes)) {
    const p=getCatalogReferenceProfile(key);
    assert.ok(p?.storageExact,key);
    assert.ok(!p.missingFields.includes('storageExact'),key);
    assert.ok(p.afterOpeningNoteFa?.includes(phrase),key);
    assert.equal(p.storageFa.includes('۲۵'),key.startsWith('family:coamoxiclav-'),key);
    if (phrase.includes('روز')) {
      assert.match(p.afterOpeningNoteFa ?? '',/از زمان تهیهٔ سوسپانسیون.*یخ‌زدگی.*طول درمان نیست/);
      assert.equal(p.afterOpeningNoteFa?.includes('دمای اتاق'),phrase.includes('دمای اتاق'),key);
    } else if (phrase==='مهلت عددی') assert.doesNotMatch(p.afterOpeningNoteFa ?? '',/روز|ماه|هفته/);
  }
  for(const key of ['family:amoxicillin-loghman','family:amoxicillin-loghman-125']) {
    const pack=getCatalogReferenceProfile(key);
    assert.equal(pack?.storageExact,true);
    assert.match(pack?.afterOpeningNoteFa ?? '', /یخچال.*۱۴ روز از زمان تهیه/);
    assert.equal(pack?.storageFa.includes('رطوبت'),key.endsWith('-125'));
  }
  for(const held of ['family:clavonate-arad']) {
    assert.equal(getCatalogReferenceProfile(held)?.storageExact,false,held);
  }
});

test('third batch isolates Exir refrigeration warning and three package-specific clocks', () => {
  assert.equal(Object.keys(batchThreeNotes).length,12);
  for (const [key,phrase] of Object.entries(batchThreeNotes)) {
    const p=getCatalogReferenceProfile(key);
    assert.ok(p?.storageExact,key);
    assert.ok(!p.missingFields.includes('storageExact'),key);
    assert.ok((p.storageFa+' '+p.afterOpeningNoteFa).includes(phrase),key);
    assert.equal(p.storageFa.includes('در یخچال نگذارید'),key==='family:ondansetron-exir',key);
    if (phrase==='مهلت عددی') assert.doesNotMatch(p.afterOpeningNoteFa ?? '',/روز|ماه|هفته/);
    if (key==='family:zimexir-exir') assert.match(p.afterOpeningNoteFa ?? '',/یخچال.*۱۰ روز پس از تهیه.*طول درمان نیست/);
  }
  assert.equal(getCatalogReferenceProfile('family:tidiflu-toliddaru-120')?.storageExact,true);
});

test('batch four applies only general storage and keeps Plus and Pro separate', () => {
  assert.equal(Object.keys(batchFourStorage).length,8);
  for (const [key,phrase] of Object.entries(batchFourStorage)) {
    const p=getCatalogReferenceProfile(key);
    assert.ok(p?.storageExact,key);
    assert.ok(!p.missingFields.includes('storageExact'),key);
    assert.ok(p.storageFa.includes(phrase),key);
    if(key==='pack:colda-maris-plus-20') assert.match(p.storageFa,/کمتر از ۲۵/);
    if(key==='pack:colda-maris-pro-20') assert.doesNotMatch(p.storageFa,/۲۵/);
    if(key==='pack:artiman-zingaman-120') assert.doesNotMatch(p.storageFa,/[۰-۹0-9]/);
    assert.doesNotMatch(p.afterOpeningNoteFa ?? '',/۷ تا ۱۴|قطره‌چکان/);
  }
  const allbone = getCatalogReferenceProfile('pack:alltone-allbone-liquid-200');
  assert.equal(allbone?.storageExact,true);
  assert.match(allbone?.afterOpeningNoteFa ?? '',/محل خنک/);
  assert.doesNotMatch(allbone?.afterOpeningNoteFa ?? '',/ماه|روز|یخچال/);
});

test('38 pharmacist-reviewed packages: verify both displayed storage fields independently', () => {
  assert.equal(Object.keys(approved38).length,38);
  for(const [key,[storage,note]] of Object.entries(approved38)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
});

test('21 package storage decisions and two PAO-only creams preserve separate clocks', () => {
  assert.equal(Object.keys(approved23).length,23);
  for(const [key,[storage,note]] of Object.entries(approved23)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    assert.equal(row.storageExact,storage!==null,key);
    assert.equal(row.missingFields.includes('storageExact'),storage===null,key);
    if(storage) assert.equal(row.storageFa,storage,key);
    else {
      assert.match(key,/facedoux-keratosome-urea-(5|10)-75$/);
      assert.match(note,/۶ ماه/);
      assert.doesNotMatch(row.storageFa,/درجه/);
    }
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok((!storage || html.includes(storage)) && html.includes(note),key);
  }
});

test('15 package-specific storage decisions; no clock from unrelated products', () => {
  assert.equal(Object.keys(approved15).length,15);
  for(const [key,[storage,note]] of Object.entries(approved15)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
  assert.match(approved15['family:biomil-plus-junior-400'][1], /پودر خشک تا ۳۰ روز.*شیر آماده‌شده را ظرف یک ساعت/);
});

test('nine supplement packages: the 30-day refrigerated interval is exclusive to Alltone', () => {
  const cases: Record<string,[string,string]> = {
  "family:eadeh-sunactin-forte-30": [
    "در جای خشک و خنک با دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور مستقیم، دید و دسترس اطفال و محافظت از یخ‌زدگی نگهداری شود.",
    "پس از هر مصرف در ظرف بسته شود."
  ],
  "family:vitane-calcisure-200": [
    "در جای خشک و خنک زیر ۲۵ درجهٔ سانتی‌گراد، دور از نور مستقیم خورشید و دسترس کودکان و با محافظت از یخ‌زدگی نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:zist-wellgut-multi-kids-30": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:alltone-and-infants-30": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از گرما و نور و با محافظت از یخ‌زدگی نگهداری شود.",
    "پس از بازشدن در یخچال نگهداری و تا ۳۰ روز مصرف شود."
  ],
  "pack:ams-pedia-well-multi-30": [
    "در جای خشک و خنک، دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:bioformula-vitamin-d3-babies-15": [
    "در جای خشک و خنک، در ظرف کاملاً دربسته و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:eurhovital-kids-fizz-cola-20": [
    "در دمای پایین‌تر از ۲۵ درجهٔ سانتی‌گراد، در جای خشک، دور از نور و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:gummy-galaxy-multi-60": [
    "در جای خشک و خنک، در دمای محیط و دور از تابش مستقیم نور خورشید نگهداری شود.",
    "پس از مصرف در قوطی بسته شود."
  ],
  "pack:kharazmi-calcium-200": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و با محافظت از یخ‌زدگی نگهداری شود.",
    "بعد از هر مصرف در بطری محکم بسته شود."
  ]
};
  assert.equal(Object.keys(cases).length,9);
  for (const [key,[storage,note]] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    if (key==='pack:alltone-and-infants-30') assert.match(note,/یخچال.*۳۰ روز/);
    else assert.doesNotMatch(note,/[۰-۹0-9]|یخچال/);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
});

test('32 scoped package decisions keep storage clocks and use directions independent', () => {
  const cases: Record<string,[string,string]> = {
  "family:exidel-aburaihan-cream-30": [
    "در دمای زیر ۳۰ درجه سانتی‌گراد نگهداری شود و از یخ‌زدگی محافظت کنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:flubaan-tehrandaru-30": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از نور، رطوبت و دید و دسترس کودکان نگهداری شود. داروی منقضی مصرف و نگهداری نشود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:guaifenesin-ramo-60": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور مستقیم، رطوبت و دسترس کودکان نگهداری شود. پس از انقضا مصرف نشود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:pedi-cough-dineh": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دسترس کودکان نگهداری شود.",
    "حداکثر ۴ هفته پس از بازشدن قابل استفاده است."
  ],
  "family:pediabest-cough": [
    "در جای خشک و خنک، در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از گرما، نور و دسترس کودکان نگهداری شود و از یخ‌زدگی محافظت گردد.",
    "حداکثر ۳۰ روز مصرف شود و پس از بازشدن در یخچال نگهداری شود."
  ],
  "family:pelargin-kids": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:tussiyan-kids-goldaru": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "تا ۳ ماه پس از بازشدن در بطری قابل استفاده است."
  ],
  "family:firooz-zinc-10-50": [
    "دور از تابش مستقیم آفتاب و در دمای معتدل، دور از دسترس کودکان نگهداری شود.",
    "نشان ظرف باز ۱۲ ماه (12M) روی جعبه درج شده است."
  ],
  "pack:misswake-labubu-mouthwash-pink": [
    "در جای خشک و خنک، در دمای ۲۰ تا ۳۰ درجهٔ سانتی‌گراد و دور از نور مستقیم خورشید نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:firooz-baby-moisturizing-cream": [
    "در دمای اتاق، بین ۱۵ تا ۳۰ درجهٔ سانتی‌گراد، دور از دسترس کودکان نگهداری شود.",
    "طبق نشان ۱۲M روی جعبه، تا ۱۲ ماه پس از باز کردن مصرف شود."
  ],
  "pack:ardene-baby-moisturizing-75": [
    "در دمای ۱۵ تا ۳۰ درجهٔ سانتی‌گراد، دور از تابش نور آفتاب و دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:ardene-healing-soothing-50": [
    "در دمای ۱۵ تا ۳۰ درجهٔ سانتی‌گراد، دور از تابش نور آفتاب و دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:avival-mirabel-roll-on-40": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:eurhovital-baby-juice": [
    "در محل خشک، دمای کمتر از ۲۵ درجه سانتی‌گراد، دور از دسترس کودکان نگهداری شود.",
    "پس از بازکردن در یخچال نگهداری شود. مهلت یک ماه طبق خوانش قبلی داروساز از بستهٔ ۳۰ میلی‌لیتری حفظ می‌شود؛ روی تصویر جدید مهلت عددی دیده نمی‌شود."
  ],
  "base:eurhovital-omega3-plus": [
    "در جای خشک، دمای کمتر از ۲۵ درجه سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "پس از بازکردن در یخچال نگهداری شود و حداکثر تا ۳ ماه مصرف شود."
  ],
  "base:pediabest-sleep": [
    "بطری را ایستاده در محل خشک، دمای کمتر از ۲۵ درجه سانتی‌گراد، دور از نور و گرما و دور از دید و دسترس کودکان نگهداری کنید؛ یخ نزند.",
    "پس از بازکردن در یخچال بگذارید و حداکثر تا ۳۰ روز مصرف کنید."
  ],
  "family:alltone-albone-150": [
    "در دمای حداکثر ۲۵ درجه سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "پس از بازکردن در جای خنک نگهداری و حداکثر تا ۲ ماه مصرف شود."
  ],
  "family:apovital-omega3-150": [
    "در جای خشک با دمای پایین‌تر از ۲۵ درجهٔ سانتی‌گراد و دور از دسترس اطفال نگهداری شود.",
    "بعد از بازشدن بطری در یخچال نگهداری شود و تا ۳ ماه قابل استفاده است."
  ],
  "family:magnum-immumax-200": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دید و دسترس کودکان، با محافظت از یخ‌زدگی نگهداری شود.",
    "پس از مصرف در بطری کاملاً بسته شود."
  ],
  "family:nova-liposomag-omega3-120": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:vitamediq-tallfactor-240": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد، در بسته‌بندی اصلی، دور از نور مستقیم و رطوبت و نیز دید و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:vitane-d-trol-30": [
    "داخل جعبه، جای خشک و خنک با دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان، با محافظت از یخ‌زدگی نگهداری شود.",
    "پس از هر بار استفاده در بطری کاملاً بسته شود."
  ],
  "family:vitane-multi-iron-zinc-30": [
    "در دمای محیط زیر ۳۰ درجهٔ سانتی‌گراد، دور از دید و دسترس کودکان و با محافظت از یخ‌زدگی نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:vivakids-multivitamin-drops-30": [
    "در جای خشک و دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از دید و دسترس کودکان نگهداری شود.",
    "پس از باز نمودن پلمپ شیشه در یخچال نگهداری شود."
  ],
  "family:zist-wellgut-gum-gut-30": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:abian-liqo-multi-strawberry-250": [
    "در جای خشک و دور از نور و دید و دسترس کودکان، در دمای زیر ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "پس از مصرف در بطری کاملاً بسته شود."
  ],
  "pack:abian-liqo-mune-250": [
    "در جای خشک و دور از نور و دید و دسترس کودکان، در دمای زیر ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "پس از مصرف در بطری کاملاً بسته شود."
  ],
  "pack:abian-liqo-royal-jelly-250": [
    "در جای خشک، دور از نور و دید و دسترس کودکان، دمای زیر ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "پس از مصرف در بطری کاملاً بسته شود."
  ],
  "pack:ams-pediawell-d800-30": [
    "در جای خشک و خنک و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:bioformula-zincokid-chocolate-200": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و رطوبت و دید و دسترس کودکان؛ از یخ‌زدگی محافظت شود.",
    "حداکثر تا ۳ ماه پس از بازشدن در بطری مصرف شود."
  ],
  "pack:eurho-vital-gelee-royal-plus-200": [
    "در جای خشک با دمای کمتر از ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "پس از بازشدن در یخچال و حداکثر تا ۳ ماه مصرف شود."
  ],
  "pack:eurho-vital-multiplus-kids-60": [
    "در دمای پایین‌تر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ]
};
  assert.equal(Object.keys(cases).length,32);
  for (const [key,[storage,note]] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
  assert.match(cases['base:eurhovital-baby-juice'][1],/یخچال.*یک ماه.*داروساز/);
  assert.doesNotMatch(cases['family:alltone-albone-150'][1],/یخچال/);
  assert.doesNotMatch(cases['family:vivakids-multivitamin-drops-30'][1],/روز|ماه|هفته/);
});

test('48 package-specific storage decisions preserve both phases and distinct eye-drop volumes', () => {
  assert.equal(Object.keys(approved48).length,48);
  for (const [key,[storage,note]] of Object.entries(approved48)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
  for (const key of ['family:clobiotic-sina-5','family:clobiotic-sina-10']) {
    assert.match(approved48[key][0],/۲ تا ۸/);
    assert.match(approved48[key][1],/زیر ۳۰.*۲۱ روز/);
  }
  assert.equal(getCatalogReferenceProfile('family:ciplex-sina-5')?.storageExact,true);
  assert.match(approved48['pack:simorgh-attentalin-120'][1],/۳۰ روز.*ترجیحی/);
});

test('15 reviewed packages: isolate Omega-3 Max clock and throat spray instructions', () => {
  const cases: Record<string,[string,string]> = {
  "family:afirocin-oint-15": [
    "در دمای زیر ۳۰ درجه سانتی‌گراد نگهداری و از یخ‌زدگی محافظت کنید. دور از دسترس کودکان باشد و درب تیوب بسته بماند.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:cloviraz-razan-120": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد و دور از یخ‌زدگی و دسترس کودکان نگهداری کنید. برای محافظت از نور، بطری را در جعبه اصلی قرار دهید. در صورت تغییر رنگ یا ظاهر فرآورده، مصرف نشود.",
    "پس از هر بار مصرف درب بطری را محکم ببندید و بطری را برای محافظت از نور در جعبه اصلی قرار دهید؛ مهلت عددی پس از باز شدن در برچسب مشاهده نشده است."
  ],
  "pack:colda-maris-throat-carragelose-20": [
    "دور از نور و در دمای ۵ تا ۳۰ درجهٔ سانتی‌گراد، دور از دسترس کودکان نگهداری شود.",
    "تا ۱۲ ماه پس از آغاز استفاده قابل مصرف است و استریل باقی می‌ماند."
  ],
  "base:kinder-l-arginine-plus": [
    "در جای خشک و خنک و دور از گرما نگهداری شود.",
    "پس از بازشدن در یخچال در دمای ۲ تا ۸ درجهٔ سانتی‌گراد نگهداری شود و فقط تا یک ماه قابل مصرف است."
  ],
  "pack:kharazmi-l-arginine-peach-200": [
    "در جای خشک و خنک، زیر ۲۵ درجهٔ سانتی‌گراد، دور از نور مستقیم و دسترس کودکان نگهداری شود.",
    "پس از هر بار مصرف در بطری محکم بسته شود."
  ],
  "pack:vitane-liquid-orange-200": [
    "داخل جعبه در جای خشک و خنک و زیر ۲۵ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری شود. از یخ‌زدگی محافظت شود.",
    "پس از هر بار استفاده در بطری کاملاً بسته شود."
  ],
  "family:elvina-baby-hairbody-250": [
    "در دمای ۴ تا ۲۸ درجهٔ سانتی‌گراد، دور از نور مستقیم آفتاب و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:firooz-glycerin-soap-100": [
    "در جای خشک و خنک و دور از دسترس اطفال نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:ahura-nini-syrup-120": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:pelargin-drops": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:abyan-liqo-zinc": [
    "در جای خشک، دور از نور و دید و دسترس کودکان، در دمای زیر ۳۰ درجه سانتی‌گراد نگهداری شود.",
    "بعد از هر بار مصرف در بطری کاملاً بسته شود؛ شرایط دمای زیر ۳۰ درجه، خشک و دور از نور رعایت گردد."
  ],
  "base:kharazmi-meldox": [
    "در دمای کمتر از ۲۵ درجه سانتی‌گراد، در بسته‌بندی اصلی، دور از نور مستقیم، دسترس کودکان و محافظت از یخ‌زدگی نگهداری شود.",
    "پس از هر بار مصرف در بطری محکم بسته شود."
  ],
  "family:eurhovital-omega3-max-200": [
    "در جای خشک، زیر ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "پس از بازشدن در یخچال نگهداری و طی ۳ ماه مصرف شود."
  ],
  "pack:fisher-kinder-multi-zinc-200": [
    "در جای خشک و خنک و دور از دسترس اطفال نگهداری شود.",
    "پس از بازشدن در بطری در یخچال و حداکثر یک ماه مصرف شود."
  ],
  "pack:natures-plenty-teens-multi-30": [
    "در جای خشک و خنک، دور از نور و رطوبت و دسترس کودکان، در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ]
};
  assert.equal(Object.keys(cases).length,15);
  for(const [key,[storage,note]] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
  assert.match(cases['family:eurhovital-omega3-max-200'][1],/یخچال.*۳ ماه/);
  assert.match(cases['pack:colda-maris-throat-carragelose-20'][1],/۱۲ ماه/);
});

test('Zadiron orange 30 mL: confirm only current carton temperature after opening', () => {
  const key = 'family:zadiron-30';
  const p = getCatalogReferenceProfile(key);
  assert.ok(p);
  assert.equal(p.storageExact,false);
  assert.ok(p.missingFields.includes('storageExact'));
  const note = atlasAfterOpeningDisplayNoteFa(p.afterOpeningNoteFa ?? null) ?? '';
  assert.match(note,/پرتقالی ۳۰ میلی‌لیتری.*پس از بازکردن در دمای زیر ۲۵ درجه/);
  assert.doesNotMatch(note,/یخچال|روز|ماه|هفته/);
  assert.ok(renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key})).includes(note));
});

test('13 pharmacist-approved storage updates: separate powder and feed, preserve package-specific refrigeration', () => {
  const cases: Record<string,[string,string]> = {
  "family:sma-pro-2-400": [
    "قوطی در جای خشک و خنک نگهداری شود. تاریخ انقضا زیر قوطی است.",
    "پودر خشک را تا ۴ هفته پس از بازکردن قوطی مصرف کنید. هر بار فقط یک شیشه آماده کنید؛ بلافاصله مصرف شود و باقی‌ماندهٔ شیر در شیشه نگهداری نشود."
  ],
  "pack:simorgh-mct-oil-120": [
    "در محل خشک و خنک زیر ۲۵ درجه سانتی‌گراد، ترجیحاً در یخچال، دور از نور مستقیم، رطوبت و دسترس کودکان نگهداری شود.",
    "پس از باز کردن درب، حداکثر ظرف یک ماه مصرف شود؛ بهتر است در یخچال نگهداری شود."
  ],
  "family:db-saline-spray": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از حرارت و دسترس کودکان نگهداری کنید و از یخ‌زدگی محافظت کنید.",
    "پس از هر بار مصرف درپوش ظرف را محکم ببندید؛ مهلت عددی پس از باز شدن ذکر نشده است."
  ],
  "family:fexofenadine-shayegan-120": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری شود. از یخ‌زدگی محافظت شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:mometomax-nasal-20": [
    "در جعبه و دمای کمتر از ۳۰ درجه سانتی‌گراد، در وضعیت ایستاده و دور از دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود.",
    "پس از هر بار استفاده درپوش را محکم ببندید؛ دارو تا دو ماه پس از اولین مصرف قابل استفاده است."
  ],
  "pack:barij-baby-colic-120": [
    "دور از نور و دید و دسترس کودکان در دمای ۱۵ تا ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "بلافاصله پس از مصرف در فرآورده محکم بسته شود."
  ],
  "pack:biocol-kids-gst-apple-90": [
    "در جای خشک و خنک و دور از نور نگهداری شود.",
    "بلافاصله پس از بازکردن درب فرآورده، در یخچال نگهداری شود."
  ],
  "base:sanostol-plus-zinc": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:vivakids-zinc-plus": [
    "در جای خنک و خشک، محافظت‌شده از نور و دمای حداکثر ۲۵ درجه سانتی‌گراد و دور از دید و دسترس کودکان نگهداری شود؛ پس از انقضا مصرف نشود.",
    "پس از بازکردن در یخچال نگهداری شود."
  ],
  "family:apovital-multivitamin-tropfen-30": [
    "در جای خشک، زیر ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "پس از بازکردن در یخچال نگهداری شود."
  ],
  "family:eurhovital-argi-plus-200": [
    "در جای خشک، زیر ۲۵ درجهٔ سانتی‌گراد و دور از دسترس کودکان نگهداری شود.",
    "پس از بازشدن داخل یخچال و ظرف ۱ ماه مصرف شود."
  ],
  "family:meyer-kidicare-200": [
    "در جای خشک، زیر ۲۵ درجهٔ سانتی‌گراد، دور از نور و دید و دسترس کودکان و خارج از یخچال نگهداری شود.",
    "پس از هر بار بازکردن در بطری محکم بسته شود؛ تا ۳ ماه بعد از بازشدن مصرف شود؛ در یخچال قرار نگیرد."
  ],
  "pack:hihealth-camvit-fort-30": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دید و دسترس کودکان؛ از یخ‌زدگی محافظت شود.",
    "پس از هر بار مصرف در بطری محکم بسته شود؛ پس از بازکردن حداکثر تا ۴ هفته قابل مصرف است."
  ]
};
  assert.equal(Object.keys(cases).length,13);
  for(const [key,[storage,note]] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
  assert.match(cases['family:sma-pro-2-400'][1],/۴ هفته.*بلافاصله/);
  assert.doesNotMatch(cases['pack:biocol-kids-gst-apple-90'][1],/[0-9۰-۹]/);
  assert.match(cases['family:meyer-kidicare-200'][1],/۳ ماه.*یخچال قرار نگیرد/);
});

test('Sync four previously reviewed BSK labels without changing their web display', () => {
  const cases: Record<string,[string,string]> = {
  "base:bsk-liposofer": [
    "طبق سازنده زیر ۲۵ درجه و دور از نور و رطوبت.",
    "مهلت عددی و شرایط اختصاصی پس از بازکردن روی بسته‌ای که داروساز بررسی کرد ذکر نشده است."
  ],
  "family:bsk-adzofer-30": [
    "طبق سازنده زیر ۲۵ درجه و دور از نور و رطوبت.",
    "مهلت عددی و شرایط اختصاصی پس از بازکردن روی بسته‌ای که داروساز بررسی کرد ذکر نشده است."
  ],
  "family:bsk-klevikids-30": [
    "طبق سازنده زیر ۲۵ درجه، دور از نور، رطوبت و یخ‌زدگی.",
    "طبق خوانش جعبهٔ همین محصول توسط داروساز: تا سه ماه پس از بازکردن."
  ],
  "family:liposofer-multi": [
    "طبق سازنده زیر ۲۵ درجه، دور از نور و رطوبت.",
    "طبق سازنده، همین مدل مولتی ۳۰ میلی‌لیتری تا سه ماه پس از بازکردن، در دمای زیر ۲۵ درجه."
  ]
};
  assert.equal(Object.keys(cases).length,4);
  for(const [key,[storage,note]] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
});

test('Verify 14 approved storage labels without changing treatment fields', () => {
  const cases: Record<string,[string,string]> = {
  "family:asmasol-arang-mdi-200": [
    "در دمای زیر ۳۰ درجه سانتی‌گراد و دور از نور مستقیم خورشید، گرما و دسترس کودکان نگهداری شود؛ در یخچال یا فریزر قرار ندهید. قوطی تحت فشار است؛ حتی اگر خالی است آن را سوراخ نکنید، نشکنید و نسوزانید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:hydrocortisone-jaber-oint-15": [
    "در دمای کمتر از ۳۰ درجهٔ سانتی‌گراد، دور از دسترس کودکان و محافظت‌شده از انجماد نگهداری شود. پس از انقضا مصرف نشود.",
    "پس از هر بار مصرف درب تیوب محکم بسته شود."
  ],
  "family:momenix-jaber-nasal-15": [
    "دور از نور مستقیم آفتاب، در دمای کمتر از ۲۵ درجه سانتی‌گراد و دور از دسترس کودکان نگهداری کنید. از یخ‌زدگی و نگهداری در دمای پایین اجتناب شود. پس از انقضا استفاده نشود.",
    "درپوش پس از هر بار مصرف در جای خود قرار گیرد."
  ],
  "pack:barij-appetizer-elephant-120": [
    "دور از نور، دید و دسترس کودکان، در دمای ۱۵ تا ۳۰ درجهٔ سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:alborzdarou-zinc-sulfate": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:meyer-mim-drops": [
    "در جای خنک و خشک، دور از نور و دسترس کودکان نگهداری شود و در ظرف محکم بسته باشد.",
    "در ظرف محکم بسته نگهداری شود."
  ],
  "base:vivakids-ad-drops": [
    "در محل خشک و دمای کمتر از ۲۵ درجه سانتی‌گراد، دور از دید و دسترس کودکان نگهداری شود.",
    "پس از بازکردن در یخچال نگهداری شود."
  ],
  "base:vivakids-ferosis-liposomal": [
    "در جای خشک و خنک، دمای کمتر از ۲۵ درجه سانتی‌گراد، دور از نور و دید و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:abian-liquo-up-250": [
    "در جای خشک، دور از نور و دید و دسترس کودکان، در دمای زیر ۳۰ درجه سانتی‌گراد نگهداری شود.",
    "بعد از مصرف در بطری کاملاً بسته شود."
  ],
  "family:alhavi-zitokid-15": [
    "در جعبه، دور از نور، در دمای کمتر از ۳۰ درجه سانتی‌گراد و محافظت‌شده از یخ‌زدگی و دور از دسترس کودکان نگهداری شود.",
    "پس از بازکردن در ظرف و قرار دادن قطره‌چکان روی آن، حداکثر یک ماه مصرف شود."
  ],
  "family:vitabiotics-wellbaby-iron-30": [
    "در جای خشک، زیر ۲۵ درجه سانتی‌گراد، دور از نور و دید و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود.",
    "پس از هر بار مصرف در بطری کاملاً بسته شود و حداکثر تا ۳ ماه پس از بازشدن مصرف شود."
  ],
  "family:vitabiotics-wellkid-liposomal-iron-200": [
    "در جای خشک، زیر ۲۵ درجه سانتی‌گراد، دور از نور و دسترس اطفال نگهداری شود. از یخ‌زدگی محافظت شود.",
    "پس از هر بار مصرف در بطری کاملاً بسته شود و حداکثر تا ۳ ماه پس از بازشدن مصرف شود."
  ],
  "pack:sanostol-immuno-orange-155": [
    "در دمای کمتر از ۲۵ درجهٔ سانتی‌گراد، دور از نور و دید و دسترس کودکان نگهداری شود.",
    "پس از بازکردن در بطری، حداکثر طی یک ماه مصرف شود."
  ],
  "pack:simosed-sleep-120": [
    "دور از نور، رطوبت و دسترس کودکان در دمای زیر ۳۰ درجهٔ سانتی‌گراد نگهداری شود؛ نگهداری در یخچال ترجیحی است.",
    "پس از هر بار مصرف در بطری بسته شود و ظرف ۳۰ روز پس از بازشدن مصرف گردد."
  ]
};
  assert.equal(Object.keys(cases).length,14);
  for(const [key,[storage,note]] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
});

test('Verify 10 approved storage labels without changing treatment fields', () => {
  const cases: Record<string,[string,string]> = {
  "pack:norm-life-mct-oil-250": [
    "دور از نور و رطوبت، در دمای بین ۱۵ تا ۳۰ درجه سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "base:eurhovital-ferrokids": [
    "فقط برای قطرهٔ فروکیدز ۳۰ میلی‌لیتری با آهن ۱۵ میلی‌گرم در میلی‌لیتر: در دمای زیر ۲۵ درجه سانتی‌گراد، در جای خشک و دور از دسترس کودکان نگهداری شود.",
    "پس از باز کردن درب بطری در یخچال نگهداری و حداکثر تا ۳۰ روز مصرف شود."
  ],
  "base:eurhovital-kinder-multivitamin": [
    "زیر ۲۵ درجه سانتی‌گراد، دور از نور و دسترس کودکان نگهداری شود.",
    "پس از باز کردن درب بطری، حتماً در یخچال نگهداری شود و طی یک ماه مصرف گردد."
  ],
  "base:sanostol-plus-iron": [
    "در دمای کمتر از ۲۵ درجه سانتی‌گراد، دور از نور و دسترس اطفال و کودکان نگهداری شود.",
    "پس از بازکردن درب بطری حداکثر طی یک ماه مصرف شود."
  ],
  "family:alltone-folimax-30": [
    "در جای خشک و خنک، دور از نور مستقیم و درون جعبه و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:babyeast-zist-takhmir-15": [
    "در دمای کمتر از ۲۵ درجه سانتی‌گراد، دور از رطوبت و نور و دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:artiman-thyme-120": [
    "در دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود.",
    "بعد از هر بار مصرف در بطری را محکم ببندید؛ پس از بازکردن تا یک ماه قابل استفاده است."
  ],
  "family:vione-bubblegum-60": [
    "در جای خشک و خنک، دور از تابش مستقیم نور خورشید و دور از دسترس کودکان نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:firooz-oil-aloe-200": [
    "دور از تابش مستقیم نور خورشید و در دمای اتاق بین ۱۵ تا ۳۰ درجه سانتی‌گراد نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:saponine-sapo-zinc-200": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از دسترس کودکان نگهداری شود و از یخ‌زدگی محافظت شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ]
};
  assert.equal(Object.keys(cases).length,10);
  for(const [key,[storage,note]] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
});

test('Verify 7 approved storage labels without changing treatment fields', () => {
  const cases: Record<string,[string,string]> = {
  "family:asmavit-vitabiotics": [
    "در دمای کمتر از ۲۵ درجه سانتی‌گراد، در جای خشک و دور از نور و دید و دسترس کودکان نگهداری شود.",
    "پس از مصرف درب بطری کاملاً بسته شود؛ خارج از یخچال نگهداری و حداکثر تا سه ماه بعد از اولین بازشدن بطری مصرف شود."
  ],
  "family:supramil-3-400": [
    "قوطی را در جای خشک و خنک، نه در یخچال، نگهداری کنید و پس از هر بار استفاده در آن را محکم ببندید.",
    "محتویات قوطی پس از بازشدن حداکثر تا ۳۰ روز مصرف شود. شیر آماده‌شده ظرف یک ساعت مصرف شود؛ شیر باقی‌مانده پس از تغذیه در شیشه نگهداری نشود."
  ],
  "family:mebendazole-nikan-100": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از نور، رطوبت و دسترس کودکان نگهداری شود. پس از انقضا مصرف نشود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:salbutamol-raha-120": [
    "دور از نور، رطوبت و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود. دمای نگهداری را از روی برچسب همین بطری بررسی کنید.",
    "پس از هر بار مصرف درپوش ظرف محکم بسته شود."
  ],
  "family:adra-baby-gel-250": [
    "در دمای مناسب و دور از دسترس کودکان نگهداری شود. از قرار دادن در معرض تابش مستقیم آفتاب خودداری کنید.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "family:misswake-labubu-50": [
    "فقط مدل آبی توتی‌فروتی: در محل خشک و خنک، دمای ۲۰ تا ۳۰ درجه سانتی‌گراد و دور از تابش مستقیم نور خورشید نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ],
  "pack:misswake-labubu-mouthwash-blue": [
    "فقط مدل آبی توتی‌فروتی: در محل خشک و خنک، دمای ۲۰ تا ۳۰ درجه سانتی‌گراد و دور از تابش مستقیم نور خورشید نگهداری شود.",
    "برای مهلت مصرف پس از بازکردن، برچسب یا بروشور همین بسته را بررسی کنید."
  ]
};
  assert.equal(Object.keys(cases).length,7);
  for(const [key,[storage,note]] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    const partial = key === 'pack:salbutamol-raha-120';
    assert.equal(row.storageExact,!partial,key);
    if (partial) assert.doesNotMatch(storage+note,/[0-9۰-۹]/);
    assert.equal(row.missingFields.includes('storageExact'),partial,key);
    assert.equal(row.storageFa,storage,key);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null),note,key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(storage) && html.includes(note),key);
  }
});

const openedPowder = new Map<string,string>([["base:nan-optipro-3", "۳ هفته"], ["base:bebelac-3", "۴ هفته"], ["base:supramil-1", "۳۰ روز"], ["family:biomil-ar-400", "۳۰ روز"], ["family:aptamil-pdf-400", "۴ هفته"]]);
test('Opened powder: five 400 g label periods never describe prepared feeds',()=>{
  assert.equal(openedPowder.size,5);
  for(const [key,period] of openedPowder){
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.match(row.reportedPackFa ?? '',/^400 (g|گرم)$/);
    assert.match(row.storageFa,/خشک و خنک/);
    assert.equal(row.storageFa.includes('یخچال'),key!=='base:nan-optipro-3');
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(row.storageFa),key);
    assert.ok(html.includes(period+' پس از اولین بازکردن'),key);
    assert.ok(html.includes('این مهلت برای شیر آماده نیست.'),key);
    assert.doesNotMatch(html,/۳ تا ۴ هفته|shared-storage-guidance/);
  }
});
const general359 = new Set([
  "base:aptamil-1",
  "base:aptamil-2",
  "base:aptamil-3",
  "base:bebelac-1",
  "base:bebelac-2",
  "base:bebelac-3",
  "base:guigoz-1",
  "base:nan-optipro-1",
  "base:nan-optipro-3",
  "family:biomil-plus-2-400",
  "family:biomil-plus-3-400",
  "family:guigoz-2-400",
  "family:guigoz-3-400",
  "family:truvital-1-400",
  "pack:hihealth-orix-ors-orange-12",
  "family:biomil-lf-400",
  "family:aptakid-pronutra-3plus-400",
  "family:bebjunior-400",
  "family:cerelac-multigrain-fruit",
  "family:cerelac-rice-milk",
  "family:cerelac-wheat-apple-milk",
  "family:cerelac-wheat-banana-milk",
  "family:cerelac-wheat-date-pieces",
  "family:cerelac-wheat-honey-milk",
  "family:cerelac-wheat-milk",
  "family:majan-almond-135",
  "family:majan-wheat-135",
  "family:truvital-3-400",
  "family:acetaminophen-hakim",
  "family:mupirocin-najo-oint-15",
  "family:pimoderm-tehranchemie-cream-15",
  "family:tacril-tehranchemie-003-30",
  "family:tacril-tehranchemie-01-30",
  "family:matilda-atopic-cleanser",
  "family:matilda-gentle-shampoo",
  "pack:laminin-baby-cleanser-200",
  "pack:artiman-sega-nose-syrup-200",
  "pack:avival-pepazym-15",
  "family:bronchotidi-toliddaru",
  "family:ivoramy-kids-ahura",
  "family:seagull-babyfirst-nappy-lotion-125",
  "family:irox-kids-dental-strawberry",
  "pack:misswake-kids-snowman-50",
  "base:firooz-baby-lotion",
  "base:firooz-nappy-cream-calendula",
  "base:irox-baby-body-lotion",
  "base:seagull-kids-sunscreen-spf30",
  "family:matilda-atopic-200",
  "family:matilda-cradle-cap-50",
  "family:seagull-babyfirst-moisture-100",
  "family:seagull-babyfirst-urea-6-100",
  "pack:facedoux-keratosome-urea-10-75",
  "pack:facedoux-keratosome-urea-5-75",
  "pack:facedoux-pigmasome-face-wash-200",
  "pack:firooz-baby-powder-120",
  "pack:firooz-baby-powder-200",
  "pack:firooz-oil-lavender-200",
  "pack:firooz-oil-vitamin-e-200",
  "pack:hydroderm-cradle-cap-30",
  "pack:nini-love-kids-body-lotion-200",
  "pack:wee-care-honey-argan-200",
  "family:babyskin-kids-sun-35-50",
  "family:elvina-kids-sun-spray-150",
  "family:hydroderm-baby-sun-spray-100",
  "family:matilda-kids-roll-spf50plus",
  "base:amivital-melatonin-25",
  "base:arsham-baby-sleep",
  "base:hegmatan-ad-drops",
  "base:hihealth-zinc-sulfate-drops",
  "base:kharazmi-calcicare",
  "base:vivakids-multivitamin-liquid",
  "family:apovital-calcium-saft-150",
  "family:shayegan-quatrekids-zinc-30",
  "family:vitabiotics-ultra-omega-d-250",
  "family:vitane-kids-plus-drops-30",
  "family:vitane-vitaglobin-drops-30",
  "family:zist-wellgut-d3-15",
  "family:zist-wellgut-one-15",
  "pack:alhavi-trid3-120-white-cap",
  "pack:apovital-new-calciumsoft-200",
  "pack:baby-and-dad-royal-sleep-30",
  "pack:biocol-kids-ctr-orange-150",
  "pack:healthimin-zinc-gluconate-120",
  "pack:intrapharm-folico-15",
  "pack:shayegan-quatrekids-multivitamins-30",
  "pack:vana-bd-vitamin-e-30",
  "pack:vitabiotics-ultra-vitamin-d-30",
  "family:dentikid-barij"
]);
test('Separate six reviewed package labels from 88 general secondary storage notes', () => {
  const labels = new Set([
  "family:trulac-wheat-milk",
  "family:phenolglycerin-kimiagar-10",
  "family:restanex-sina-nasal-20",
  "family:rinosaltin-sina",
  "family:soloride-kharazmi",
  "pack:pediamond-three-amino"
]);
  assert.equal(labels.size,6);
  assert.equal(general359.size,88);
  for (const key of [...labels,...general359]) {
    if(openedPowder.has(key) || key==="base:guigoz-1") { assert.equal(getCatalogReferenceProfile(key)?.storageExact,true,key); continue; }
    if (['family:mupirocin-najo-oint-15','family:irox-kids-dental-strawberry','family:vitane-kids-plus-drops-30'].includes(key)) {
      assert.equal(getCatalogReferenceProfile(key)?.storageExact,true,key);
      continue;
    }
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    assert.equal(row.storageExact,labels.has(key),key);
    assert.equal(row.missingFields.includes('storageExact'),general359.has(key),key);
    if (key === 'family:acetaminophen-hakim') {
      assert.equal(row.storageFa, 'طبق بروشور حکیم برای همین شکل و قدرت، بدون ذکر حجم: زیر ۳۰ درجه، در ظرف دربسته و دور از نور، رطوبت و دسترس کودکان نگهداری کنید. از یخ‌زدگی محافظت کنید و بعد از هر مصرف در بطری را محکم ببندید.');
      assert.equal(row.storageExact, false);
      assert.doesNotMatch(row.afterOpeningNoteFa ?? '', /[۰-۹0-9]|هفته|ماه|روز/);
    } else assert.equal(row.storageFa.startsWith('راهنمای عمومی بر اساس منبع ثانویه'),general359.has(key),key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(row.storageFa),key);
  }
});

test('36 approved notes distinguish exact, archival and secondary scopes', () => {
  const cases: Record<string,string[]> = {
  "family:salbutamol-ghazi-neb-2p5": [
    "فقط محلول استنشاقی ۲٫۵ میلی‌گرم در ۲٫۵ میلی‌لیتر: دور از نور در دمای کمتر از ۲۵ درجه سانتی‌گراد نگهداری شود و از یخ‌زدگی محافظت گردد.",
    "فقط محلول استنشاقی ۲٫۵ میلی‌گرم در ۲٫۵ میلی‌لیتر: فویل فقط هنگام آمادگی برای مصرف اولین آمپول باز شود؛ آمپول‌های بازنشده دوباره در فویل و جعبه قرار گیرند. هر آمپول یک‌بار مصرف است و باقیمانده آمپول پس از مصرف دور ریخته شود."
  ],
  "family:allegrax-omid-100": [
    "دمای کمتر از ۳۰ درجه؛ از یخ‌زدگی محافظت شود؛ بطری برای محافظت از نور درون جعبه نگهداری و درپوش پس از هر مصرف محکم بسته شود. دور از دید و دسترس کودکان."
  ],
  "family:allerband-darudarman-120": [
    "در دمای کمتر از ۳۰ درجه و دور از نور و رطوبت؛ در یخچال قرار ندهید؛ درپوش بطری پس از هر مصرف محکم بسته شود و دور از دید و دسترس کودکان نگهداری گردد."
  ],
  "family:behzinc-behvazan-oint-30": [
    "در دمای کمتر از ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود؛ پس از هر بار مصرف در تیوب محکم بسته شود و دور از دسترس کودکان نگهداری گردد."
  ],
  "family:betamethasone-behsa-oint-15": [
    "در دمای کمتر از ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود؛ پس از هر مصرف درپوش تیوب محکم بسته شود و دور از دسترس کودکان نگهداری گردد."
  ],
  "family:clotrimazole-betamethasone-caspian-15": [
    "در دمای کمتر از ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود؛ پس از هر بار مصرف درپوش تیوب محکم بسته شود و دور از دسترس کودکان نگهداری گردد."
  ],
  "family:clotrimazole-pakdaru-sol-20": [
    "در دمای کمتر از ۳۰ درجه و دور از رطوبت نگهداری، از یخ‌زدگی محافظت، پس از هر مصرف در ظرف محکم بسته شود و دور از دسترس کودکان نگهداری گردد."
  ],
  "family:clotrimazole-parsdaru-cream-15": [
    "در ظرف محکم بسته در دمای کمتر از ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود؛ دور از دسترس کودکان."
  ],
  "family:clotrimazole-tehranchemie-cream-15": [
    "در دمای کمتر از ۳۰ درجه و دور از یخ‌زدگی نگهداری شود؛ پس از هر بار مصرف در تیوب محکم بسته شود و دور از دسترس کودکان قرار گیرد."
  ],
  "family:dex-debet-alhavi-120": [
    "دور از نور و در دمای کمتر از ۳۰ درجه؛ محافظت از یخ‌زدگی؛ درپوش پس از هر بار مصرف محکم بسته و دور از دسترس کودکان نگهداری شود."
  ],
  "family:dextromethorphan-amin-60": [
    "دور از نور و در دمای کمتر از ۳۰ درجه، محافظت از یخ‌زدگی و دور از دسترس کودکان."
  ],
  "family:dextromethorphan-exir-120": [
    "دارو در جعبه، دور از نور و در دمای کمتر از ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود؛ درپوش بعد از مصرف محکم بسته و دور از دسترس کودکان."
  ],
  "family:dimetimax-shahrdaru": [
    "دارو درون جعبه و در دمای کمتر از ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود؛ دور از دسترس کودکان.",
    "پس از بازکردن در فلزی و گذاشتن قطره‌چکان بر بطری، تا یک ماه قابل مصرف است."
  ],
  "family:domperidone-ofogh-200": [
    "فقط مدل وارداتی ۲۰۰ میلی‌لیتری افق دارو: در دمای کمتر از ۲۵ درجه (پنل فارسی)، دور از نور و رطوبت و در جعبه اصلی، دور از دید و دسترس کودکان نگهداری شود.",
    "فقط مدل وارداتی ۲۰۰ میلی‌لیتری افق دارو: پس از باز نمودن در بطری ظرف سه ماه مصرف شود."
  ],
  "family:hydrocortisone-irandarou-oint-15": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از دسترس کودکان و با محافظت از یخ‌زدگی نگهداری شود. درب ظرف محکم بسته بماند."
  ],
  "pack:alltone-allbone-liquid-200": [
    "فقط مدل ۲۰۰ میلی‌لیتری وانیل و موز با K2: در دمای بالاتر از ۲۵ درجهٔ سانتی‌گراد نگهداری نشود و دور از دسترس کودکان قرار گیرد.",
    "فقط مدل ۲۰۰ میلی‌لیتری وانیل و موز با K2: پس از بازکردن، در محل خنک نگهداری شود."
  ],
  "base:pediabest-ad-drops": [
    "فقط در صورت تطابق با برچسب آرشیوی موزی ۳۰ میلی‌لیتری (انقضای نمونه ۲۰۲۲)؛ برچسب بستهٔ فعلی ملاک است. برای بستهٔ موزی ۳۰ میلی‌لیتری با همین برچسب: ایستاده، در جای خشک زیر ۲۵ درجه، دور از نور، گرما و دسترس کودک، محافظت از یخ‌زدگی.",
    "فقط در صورت تطابق با برچسب آرشیوی موزی ۳۰ میلی‌لیتری (انقضای نمونه ۲۰۲۲)؛ برچسب بستهٔ فعلی ملاک است. پس از بازکردن در یخچال نگهداری شود و حداکثر تا ۳۰ روز مصرف شود."
  ],
  "pack:bioprosyn-liposomal-iron-30": [
    "در جای خشک و خنک با دمای ۲۵ درجه سانتی‌گراد و دور از تابش مستقیم آفتاب و دسترس کودکان نگهداری شود."
  ],
  "base:supramil-1": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: پودر در جای خشک و خنک خارج از یخچال نگهداری شود."
  ],
  "family:olantin-sina-5": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در دمای کمتر از ۳۰ درجه سانتی‌گراد و دور از دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود."
  ],
  "family:biomil-ar-400": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: پودر در جای خشک و خنک، خارج از یخچال و در قوطی بسته نگهداری شود."
  ],
  "family:firooz-soap-blueberry": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: صابون را خشک و دور از جریان مستقیم آب نگه دارید."
  ],
  "family:lovesea-kids-hairbody-pink-300": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در جای خنک و دور از تابش مستقیم خورشید نگهداری شود."
  ],
  "family:medipain-baby-syndet-100": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: دمای نگهداری مشخص نیست. دور از دسترس کودکان نگهداری شود."
  ],
  "pack:baby-first-detangling-150": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در محیط خنک و دور از حرارت زیاد نگهداری شود."
  ],
  "pack:babyland-cleansing-water-200": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در جای خشک و خنک و دور از نور مستقیم خورشید نگهداری شود."
  ],
  "pack:eviderm-evikids-head-body-200": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: درپوش شامپو را ببندید و در دمای معتدل نگهداری کنید."
  ],
  "pack:irox-baby-shampoo": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در دمای معتدل، دور از نور مستقیم خورشید و دسترس کودکان نگهداری شود."
  ],
  "family:aras-co-night-60": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در جای خشک و خنک، دور از نور و دسترس کودکان نگهداری شود."
  ],
  "family:matilda-nappy-3in1": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در محل خشک و خنک، دور از نور مستقیم و دسترس کودکان نگهداری شود. درپوش پس از هر بار مصرف محکم بسته شود."
  ],
  "pack:babyland-kids-toothbrush-379": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: پس از مصرف، مسواک را در محل تمیز و خشک نگهداری کنید."
  ],
  "base:seagull-kids-sunscreen-spray-spf50": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در جای خشک و خنک و دور از دسترس کودکان نگهداری شود."
  ],
  "base:sudocrem-125g": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: مرجع بریتانیا شرط ویژه‌ای ذکر نکرده؛ پیشنهاد داروخانه برای این بسته: در دمای کمتر از ۲۵ درجه سانتی‌گراد و دور از دسترس کودکان نگهداری شود."
  ],
  "family:seagull-babyfirst-moisture-lotion-200": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در جای خشک و خنک و دور از دسترس کودکان نگهداری شود."
  ],
  "base:alhavi-adokid": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: برای حجم‌های ۱۵ و ۳۰ میلی‌لیتر: در جعبه، دور از نور و دسترس کودکان، در دمای کمتر از ۳۰ درجه سانتی‌گراد، محافظت‌شده از یخ‌زدگی نگهداری شود."
  ],
  "base:razak-zinc-sulfate-5": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در جای خشک و خنک، دور از نور مستقیم، رطوبت و دسترس کودکان نگهداری شود."
  ]
};
  const exact = new Set([
  "family:salbutamol-ghazi-neb-2p5",
  "family:allegrax-omid-100",
  "family:allerband-darudarman-120",
  "family:behzinc-behvazan-oint-30",
  "family:betamethasone-behsa-oint-15",
  "family:clotrimazole-betamethasone-caspian-15",
  "family:clotrimazole-pakdaru-sol-20",
  "family:clotrimazole-parsdaru-cream-15",
  "family:clotrimazole-tehranchemie-cream-15",
  "family:dex-debet-alhavi-120",
  "family:dextromethorphan-amin-60",
  "family:dextromethorphan-exir-120",
  "family:dimetimax-shahrdaru",
  "family:domperidone-ofogh-200",
  "family:hydrocortisone-irandarou-oint-15",
  "pack:alltone-allbone-liquid-200",
  "pack:bioprosyn-liposomal-iron-30"
]);
  assert.equal(Object.keys(cases).length,36);
  assert.equal(exact.size,17);
  for (const [key,parts] of Object.entries(cases)) {
    if(openedPowder.has(key)) { assert.equal(getCatalogReferenceProfile(key)?.storageExact,true,key); continue; }
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    if (key==='family:olantin-sina-5') {
      assert.equal(row.storageExact,true);
      assert.match(row.afterOpeningNoteFa ?? '',/یک ماه/);
      continue;
    }
    assert.equal(row.storageExact,exact.has(key),key);
    assert.equal(row.missingFields.includes('storageExact'),!exact.has(key),key);
    assert.equal(row.storageFa,parts[0],key);
    if(key==='base:pediabest-ad-drops') {
      assert.equal(parts.length,2);
      for(const part of parts) assert.match(part,/فقط در صورت تطابق با برچسب آرشیوی/);
    }
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    if (key === 'pack:baby-first-detangling-150' || key === 'base:razak-zinc-sulfate-5') {
      // Retain the historical secondary source in data; render the approved edition instead.
      assert.ok(row.packageStorageFa && html.includes(row.packageStorageFa),key);
      assert.ok(!html.includes(parts[0]),key);
      if (key === 'pack:baby-first-detangling-150') assert.match(row.packageStorageFa,/آووکادو و B5.*۶ ماه/);
      else assert.match(row.packageStorageFa,/۵ میلی‌گرم در ۵ میلی‌لیتر.*زیر ۳۰ درجه/);
    } else for(const part of parts) assert.ok(html.includes(part),key);
  }
});

test('40 reviewed records: 30 exact, seven conditional and three general notes', () => {
  const cases: Record<string,string[]> = {
  "family:astalin-rayan-neb-2p5": [
    "فقط با تطابق برچسب همین مدل: در دمای کمتر از ۲۵ درجه سانتی‌گراد، محافظت از نور و رطوبت.",
    "فقط با تطابق برچسب همین مدل: محتوای هر ویال بلافاصله پس از باز شدن مصرف و ویال دور ریخته شود؛ برای هر نوبت ویال جدید."
  ],
  "family:ciplex-sina-5": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد نگهداری و از یخ‌زدگی محافظت شود.",
    "یک ماه پس از باز شدن درپوش ظرف، باقیمانده دارو دور ریخته شود."
  ],
  "family:ciprofloxacin-dana-unitdose-05": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد نگهداری و از نور و یخ‌زدگی محافظت شود.",
    "ویال یک‌بار مصرف است؛ مقدار مصرف‌نشده را دور بریزید."
  ],
  "family:lactulose-alborz": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از نور و محافظت از یخ‌زدگی نگهداری شود."
  ],
  "family:lactulose-asa": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از نور و محافظت از یخ‌زدگی نگهداری شود.",
    "پس از هر بار مصرف درپوش شیشه را محکم ببندید."
  ],
  "family:lactulose-ramo": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد، دور از نور و محافظت از یخ‌زدگی نگهداری شود.",
    "پس از هر بار مصرف درپوش شیشه را محکم ببندید."
  ],
  "family:lactulose-razak": [
    "در دمای زیر ۳۰ درجه سانتی‌گراد نگهداری و از نور و یخ‌زدگی محافظت شود."
  ],
  "family:lactulose-yarateb": [
    "فقط مدل وارداتی H2 Pharma فرانسه ۶۶٫۵٪، ۲۰۰ میلی‌لیتر. فقط با تطابق برچسب همین مدل: قبل از باز شدن در دمای حداکثر ۲۵ درجه سانتی‌گراد نگهداری شود."
  ],
  "family:nystatin-emad": [
    "پودر خشک در دمای کمتر از ۳۰ درجه سانتی‌گراد و دور از نور نگهداری شود.",
    "سوسپانسیون آماده‌شده در یخچال تا ۷ روز پایدار است؛ از یخ‌زدگی محافظت شود."
  ],
  "family:olantin-sina-5": [
    "درون جعبه در دمای کمتر از ۳۰ درجه سانتی‌گراد نگهداری و از یخ‌زدگی محافظت شود.",
    "یک ماه پس از باز شدن درپوش ظرف، باقیمانده را دور بریزید."
  ],
  "family:sinatears-sina-10": [
    "در دمای کمتر از ۳۰ درجه سانتی‌گراد نگهداری و از یخ‌زدگی محافظت شود؛ در ظرف محکم بسته باشد.",
    "یک ماه بعد از باز شدن درپوش، باقی‌مانده دور ریخته شود."
  ],
  "family:catosin-plus-sina-mdi-25-125": [
    "در دمای کمتر از ۳۰ درجه؛ محافظت از یخ‌زدگی، نور مستقیم آفتاب و گرما. دور از دسترس کودکان نگهداری شود؛ ظرف تحت فشار حتی پس از تخلیه سوراخ، شکسته یا سوزانده نشود. طبق سینادارو به یخچال نیاز ندارد؛ مهلت یک ماه پس از اولین مصرف طبق خوانش بروشور همین مدل توسط داروساز.",
    "طبق خوانش بروشور همین مدل توسط داروساز: تا یک ماه پس از اولین مصرف."
  ],
  "family:ketoconazole-daroupakhsh-cream-30": [
    "در دمای کمتر از ۳۰ درجه و دور از نور نگهداری، از یخ‌زدگی محافظت و پس از مصرف درپوش تیوب محکم بسته شود."
  ],
  "family:kingazole-rayan-400": [
    "فقط با تطابق برچسب همین مدل: در جای خشک و خنک و دور از نور و دسترس کودکان نگهداری شود."
  ],
  "family:loratadine-nixada-60": [
    "در دمای کمتر از ۳۰ درجه و دور از نور، محافظت از یخ‌زدگی؛ درپوش شیشه پس از مصرف محکم بسته و دور از دید و دسترس کودکان نگهداری شود."
  ],
  "family:mahbaflu-30": [
    "در دمای کمتر از ۳۰ درجه و دور از نور و رطوبت و دور از دید و دسترس کودکان نگهداری شود."
  ],
  "family:mebendazole-mehr-100": [
    "دور از نور و رطوبت در دمای زیر ۳۰ درجه و دور از دسترس کودکان نگهداری شود."
  ],
  "family:megacort-nasal-15": [
    "در دمای کمتر از ۳۰ درجه و دور از نور و یخ‌زدگی، دور از دسترس کودکان؛ پس از هر بار مصرف ایستاده نگهداری شود."
  ],
  "family:metoclopramide-daroupakhsh-15": [
    "در دمای کمتر از ۲۵ درجه، دور از نور و محافظت از یخ‌زدگی؛ پس از مصرف درپوش شیشه محکم بسته و دور از دسترس کودکان نگهداری شود.",
    "پس از بازکردن در ظرف و قراردادن قطره‌چکان بر روی آن تا ۱۵ روز قابل مصرف است."
  ],
  "family:metromax-tehranchemie": [
    "فقط با تطابق برچسب همین مدل: در دمای کمتر از ۳۰ درجه و دور از نور و محافظت از یخ‌زدگی؛ دور از دسترس کودکان."
  ],
  "family:mixacort-sina-5": [
    "پیش از بازشدن در یخچال ۲ تا ۸ درجه؛ از نور و یخ‌زدگی محافظت شود و دور از دسترس کودکان نگهداری شود.",
    "پس از بازشدن در دمای کمتر از ۳۰ درجه نگهداری و پس از یک ماه باقیمانده دور ریخته شود."
  ],
  "family:motilomid-omid-100": [
    "در جعبه برای محافظت از نور، دمای کمتر از ۳۰ درجه، محافظت از یخ‌زدگی؛ درپوش پس از هر مصرف محکم بسته و دور از دید و دسترس کودکان نگهداری شود.",
    "پس از بازشدن بطری تا سه ماه قابل مصرف است."
  ],
  "family:mupirocin-daroupakhsh-oint-15": [
    "در دمای کمتر از ۳۰ درجه، دور از نور، محافظت از یخ‌زدگی و دور از دسترس کودکان؛ درپوش تیوب پس از هر مصرف محکم بسته شود."
  ],
  "family:mupirocin-najo-oint-15": [
    "در دمای کمتر از ۳۰ درجه و محافظت از یخ‌زدگی؛ پس از هر مصرف درپوش تیوب محکم بسته و دور از دسترس کودکان نگهداری شود."
  ],
  "family:rasip-raha": [
    "فقط با تطابق برچسب همین مدل: در دمای کمتر از ۳۰ درجه، دور از نور و رطوبت و محفوظ از یخ‌زدگی، دور از دسترس کودکان نگهداری شود."
  ],
  "family:rhinop-drop-065": [
    "در دمای کمتر از ۳۰ درجه و محافظت از یخ‌زدگی؛ پس از هر بار مصرف درپوش ظرف محکم بسته و دور از دید و دسترس کودکان نگهداری شود."
  ],
  "family:saline-amin-drop": [
    "در دمای کمتر از ۳۰ درجه و محافظت از یخ‌زدگی؛ درپوش پس از مصرف محکم بسته و دور از دسترس کودکان نگهداری شود.",
    "طبق پنل انگلیسی باقیمانده ۳۰ روز بعد از بازشدن دور ریخته شود (پنل فارسی یک ماه)."
  ],
  "family:saline-ani-spray-065": [
    "در دمای کمتر از ۳۰ درجه و دور از نور و یخ‌زدگی؛ درپوش پس از هر مصرف محکم بسته و دور از دید و دسترس کودکان نگهداری شود."
  ],
  "family:saline-ani-spray-09": [
    "در دمای کمتر از ۳۰ درجه و دور از نور و یخ‌زدگی؛ درپوش پس از هر مصرف محکم بسته و دور از دید و دسترس کودکان نگهداری شود."
  ],
  "family:seroflo-koushan-mdi-25-125": [
    "در دمای کمتر از ۳۰ درجه و دور از یخ‌زدگی نگهداری شود؛ دور از چشم و دسترس کودکان."
  ],
  "family:simethicone-amin": [
    "در دمای کمتر از ۳۰ درجه، دور از نور و محفوظ از یخ‌زدگی و دور از دسترس کودکان.",
    "پس از بازکردن درب ظرف و قراردادن قطره‌چکان بر روی آن، تا یک ماه قابل مصرف است."
  ],
  "family:starix-pars-mdi-200": [
    "فقط با تطابق برچسب همین مدل: در دمای کمتر از ۳۰ درجه در محل خشک و دور از نور و آفتاب و گرما؛ محفظه فشرده را سوراخ یا نسوزانید، حتی اگر ظاهراً خالی باشد؛ دور از دسترس کودکان."
  ],
  "family:triamcinolone-irandarou-oint-15": [
    "در ظرف محکم بسته، دمای کمتر از ۳۰ درجه و محافظت از یخ‌زدگی."
  ],
  "family:trimizan-behvazan-oint-15": [
    "در دمای کمتر از ۳۰ درجه و محافظت از یخ‌زدگی؛ پس از مصرف درپوش تیوب محکم بسته و دور از دسترس کودکان نگهداری شود."
  ],
  "family:irox-kids-dental-strawberry": [
    "در دمای اتاق، دور از تابش نور خورشید و دور از دسترس کودکان نگهداری شود.",
    "حداکثر شش ماه از بازکردن (نماد ظرف باز 6M)."
  ],
  "family:hihealth-felip-30": [
    "فقط فلیپ معمولی ۷ میلی‌گرم در میلی‌لیتر. دور از دسترس کودکان نگهداری شود. دمای نگهداری پیش از آماده‌سازی در این پنل ذکر نشده است.",
    "پس از باز شدن درب، طی مدت یک ماه مصرف شود. پس از آماده‌سازی در دمای ۲ تا ۸ درجه سانتی‌گراد نگهداری و از یخ‌زدگی جلوگیری شود."
  ],
  "family:vitane-kids-plus-drops-30": [
    "در دمای اتاق کمتر از ۳۰ درجه سانتی‌گراد نگهداری شود؛ از یخ‌زدگی جلوگیری و دور از دید و دسترس کودکان قرار داده شود."
  ],
  "family:flixotide-armad-mdi-125": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: صرفاً مرجع بازار فرانسه، نه تأیید بستهٔ ایران: در دمای حداکثر ۳۰ درجه نگهداری شود. ظرف تحت فشار از گرمای زیاد، دمای بالاتر از ۵۰ درجه و آفتاب مستقیم دور بماند؛ حتی در حالت خالی سوراخ یا در آتش انداخته نشود. دور از دید و دسترس کودکان."
  ],
  "pack:sivand-calendula-vitamin-e-baby-soap": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: فقط برای قالب ۹۰ گرمی ویتامین E و کالاندولا: در مکان خشک و خنک و دور از نور مستقیم نگهداری شود."
  ],
  "family:ardene-nappy": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: فقط مدل ۱۰۰ میلی‌لیتری: در محیط خشک و خنک و دور از نور مستقیم و گرمای زیاد نگهداری شود."
  ]
};
  const exact = new Set([
  "family:ciplex-sina-5",
  "family:ciprofloxacin-dana-unitdose-05",
  "family:lactulose-alborz",
  "family:lactulose-asa",
  "family:lactulose-ramo",
  "family:lactulose-razak",
  "family:nystatin-emad",
  "family:olantin-sina-5",
  "family:sinatears-sina-10",
  "family:catosin-plus-sina-mdi-25-125",
  "family:ketoconazole-daroupakhsh-cream-30",
  "family:loratadine-nixada-60",
  "family:mahbaflu-30",
  "family:mebendazole-mehr-100",
  "family:megacort-nasal-15",
  "family:metoclopramide-daroupakhsh-15",
  "family:mixacort-sina-5",
  "family:motilomid-omid-100",
  "family:mupirocin-daroupakhsh-oint-15",
  "family:mupirocin-najo-oint-15",
  "family:rhinop-drop-065",
  "family:saline-amin-drop",
  "family:saline-ani-spray-065",
  "family:saline-ani-spray-09",
  "family:seroflo-koushan-mdi-25-125",
  "family:simethicone-amin",
  "family:triamcinolone-irandarou-oint-15",
  "family:trimizan-behvazan-oint-15",
  "family:irox-kids-dental-strawberry",
  "family:vitane-kids-plus-drops-30"
]);
  assert.equal(Object.keys(cases).length,40);
  assert.equal(exact.size,30);
  for (const [key,parts] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    assert.equal(row.storageExact,exact.has(key),key);
    assert.equal(row.missingFields.includes('storageExact'),!exact.has(key),key);
    assert.equal(row.storageFa,parts[0],key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    for(const part of parts) assert.ok(html.includes(part),key);
  }
});

test('Storage review: 2 volume-unspecified leaflets and 13 general notes retain exact package holds', () => {
  const cases: Record<string,string[]> = {
  "family:ibukim-hakim": [
    "طبق بروشور حکیم برای همین شکل و قدرت، بدون ذکر حجم: در دمای کمتر از ۳۰ درجه و دور از نور، محفوظ از یخ‌زدگی و دور از دسترس کودکان."
  ],
  "family:metoclopramide-hakim-15": [
    "طبق بروشور حکیم برای همین شکل و قدرت، بدون ذکر حجم: در جعبه، دور از نور و رطوبت، در دمای کمتر از ۳۰ درجه و محفوظ از یخ‌زدگی."
  ],
  "base:bebelac-ar": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: پودر خشک در جای خشک و خنک نگهداری شود."
  ],
  "base:bebelac-lf": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: پودر خشک در جای خشک و خنک نگهداری شود."
  ],
  "base:supramil-2": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: پودر خشک در جای خشک و خنک و خارج از یخچال نگهداری شود."
  ],
  "base:irox-sweet-sleep-shampoo": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: فقط شامپوی موی سوییت اسلیپ ۲۰۰ گرمی: در دمای اتاق و دور از دسترس کودکان نگهداری شود."
  ],
  "family:aptamil-ha2-400": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: پودر خشک در جای خشک و خنک نگهداری شود."
  ],
  "family:aptamil-pdf-400": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: پودر خشک در جای خشک و خنک و دور از دسترس کودکان نگهداری شود."
  ],
  "family:cerelac-nutribiscuit": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: فقط برای مدل گندمی ۸۰ گرمی: در جای خشک و خنک و دور از نور خورشید نگهداری شود."
  ],
  "family:cerelac-wheat-date-milk": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: پودر خشک در جای خشک و خنک نگهداری شود."
  ],
  "family:fluticomax-nasal-200": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: فقط راهنمای عمومی اسپری ۲۰ میلی‌لیتری؛ تعداد پاف تأیید نشده. درون جعبه، زیر ۳۰ درجه سانتی‌گراد، از یخ‌زدگی محافظت شود؛ پس از هر بار مصرف درپوش محکم بسته شود. دور از دسترس کودکان."
  ],
  "family:pimoderm-tehranchemie-cream-30": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در جای خشک و خنک و دور از گرما و تابش مستقیم نور و دور از دسترس کودکان نگهداری شود."
  ],
  "family:misswake-kitty-50": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در جای خشک و خنک، دور از نور مستقیم و دسترس کودکان نگهداری شود."
  ],
  "pack:frice-kids-gel": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: دور از نور مستقیم خورشید و در دمای معتدل، دور از دسترس کودکان نگهداری شود."
  ],
  "pack:facedoux-hydrasome-hand-75": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: دور از دسترس کودکان نگهداری شود. دمای اختصاصی و مهلت پس از بازکردن مشخص نیست."
  ]
};
  assert.equal(Object.keys(cases).length,15);
  for (const [key,[text]] of Object.entries(cases)) {
    if(openedPowder.has(key)) { assert.equal(getCatalogReferenceProfile(key)?.storageExact,true,key); continue; }
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    assert.equal(row.storageExact,false,key);
    assert.ok(row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,text,key);
    const manufacturer = key==='family:ibukim-hakim' || key==='family:metoclopramide-hakim-15';
    assert.ok(text.startsWith(manufacturer ? 'طبق بروشور حکیم برای همین شکل و قدرت، بدون ذکر حجم' : 'راهنمای عمومی بر اساس منبع ثانویه'),key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(text),key);
  }
});

test('Three cross-volume notes remain general and identify the source bottle', () => {
  const cases: Record<string,string[]> = {
  "family:bromhexine-kharazmi-120": [
    "راهنمای عمومی از بستهٔ ۶۰ میلی‌لیتری همین شرکت با همان ماده، شکل و قدرت؛ برچسب بطری در دست شما ملاک است. در بسته‌بندی اصلی و در دمای زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور، یخ‌زدگی و دسترس کودکان نگه دارید."
  ],
  "family:dex-debet-alhavi-60": [
    "راهنمای عمومی از بستهٔ ۱۲۰ میلی‌لیتری همین شرکت با همان ماده، شکل و قدرت؛ برچسب بطری در دست شما ملاک است. دور از نور و در دمای کمتر از ۳۰ درجه؛ محافظت از یخ‌زدگی؛ درپوش پس از هر بار مصرف محکم بسته و دور از دسترس کودکان نگهداری شود."
  ],
  "family:dextromethorphan-exir-60": [
    "راهنمای عمومی از بستهٔ ۱۲۰ میلی‌لیتری همین شرکت با همان ماده، شکل و قدرت؛ برچسب بطری در دست شما ملاک است. دارو در جعبه، دور از نور و در دمای کمتر از ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود؛ درپوش بعد از مصرف محکم بسته و دور از دسترس کودکان."
  ]
};
  for (const [key,[text]] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    assert.equal(row.storageExact,false,key);
    assert.ok(row.missingFields.includes('storageExact'),key);
    assert.equal(row.storageFa,text,key);
    assert.ok(text.startsWith('راهنمای عمومی از بستهٔ '+(key.endsWith('-120')?'۶۰':'۱۲۰')+' میلی‌لیتری'));
    assert.ok(renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key})).includes(text),key);
  }
});

test('20 reviewed storage notes keep matching-label limitations and separate clocks', () => {
  const cases: Record<string,string[]> = {
  "family:azithromycin-farabi": [
    "پودر خشک را در دمای زیر ۳۰ درجه، دور از نور و رطوبت نگه دارید.",
    "پس از آماده‌سازی، سوسپانسیون تا ۷ روز در دمای اتاق قابل استفاده است. از یخ‌زدگی محافظت شود."
  ],
  "family:clavonate-arad": [
    "فقط کلاوونات BID فورت آتابای ترکیه با همین برچسب: پودر خشک زیر ۲۵ درجه، در محل خشک و با درِ بسته نگهداری شود.",
    "فقط برای بستهٔ ۱۰۰ میلی‌لیتری آتابای با همین برچسب: پس از آماده‌سازی در یخچال ۲ تا ۸ درجه نگهداری و از یخ‌زدگی محافظت شود. روی این بسته بازهٔ ۷ تا ۱۰ روز ذکر شده؛ زمان دقیق دورریز را با داروساز و بروشور همین چاپ تطبیق دهید."
  ],
  "family:coamoxiclav-jaber": [
    "پودر خشک دور از نور و رطوبت و در دمای زیر ۲۵ درجه نگهداری شود.",
    "سوسپانسیون آماده را در یخچال نگه دارید و از یخ‌زدگی محافظت کنید. پس از ۷ روز باقی‌مانده را دور بریزید."
  ],
  "family:combiprasal-pars-neb-2p5": [
    "فقط مدل اسپانیایی آلدویونیون با همین برچسب: حداکثر در ۲۵ درجه، داخل جعبه و دور از نور نگهداری شود. از یخ‌زدگی محافظت شود.",
    "فقط مدل اسپانیایی ۲۰ ویال ۲٫۵ میلی‌لیتری: هر ویال را بلافاصله پیش از مصرف باز کنید. باقیمانده را دور بریزید."
  ],
  "family:apo-fluticasone-osveh-nasal-120": [
    "فقط برای مدل کانادایی آپوتکس ۵۰ میکروگرم، ۱۲۰ پاف: در دمای اتاق، ۱۵ تا ۳۰ درجه نگهداری شود."
  ],
  "family:bromhexine-ramo-60": [
    "زیر ۳۰ درجه، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود. پس از هر مصرف درپوش شیشه را محکم ببندید."
  ],
  "family:ciprosonate-sina-otic": [
    "فقط قطرهٔ گوشی سیپروزونیت ۱۰ میلی‌لیتری سینادارو: ظرف را ایستاده، زیر ۳۰ درجه و دور از نور و دسترس کودکان نگه دارید. از یخ‌زدگی محافظت شود.",
    "فقط قطرهٔ گوشی ۱۰ میلی‌لیتری: یک ماه پس از بازکردن، باقیمانده را دور بریزید."
  ],
  "family:desloratadine-asa-60": [
    "زیر ۳۰ درجه و دور از نور و دسترس کودکان نگهداری شود. از یخ‌زدگی محافظت و درپوش پس از هر مصرف محکم بسته شود."
  ],
  "family:dimetin-toliddaru": [
    "زیر ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود. بطری را داخل جعبه نگه دارید."
  ],
  "family:guaifenesin-amin-60": [
    "در دمای کمتر از ۳۰ درجه، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود."
  ],
  "family:hydrocortisone-irandarou-cream-15": [
    "در دمای کمتر از ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود. درپوش محکم بسته و دور از دسترس کودکان باشد."
  ],
  "family:hydrocortisone-toliddaru-cream-15": [
    "داخل جعبه، دور از نور و دسترس کودکان، در دمای زیر ۳۰ درجه نگهداری و از یخ‌زدگی محافظت شود. پس از هر مصرف درپوش تیوب را محکم ببندید."
  ],
  "family:loratadine-tehranchemie-60": [
    "در دمای کمتر از ۳۰ درجه، دور از نور و با محافظت از یخ‌زدگی نگهداری شود."
  ],
  "family:mahbaflu-75": [
    "دور از نور و رطوبت، در دمای زیر ۳۰ درجه و دور از دسترس کودکان نگهداری شود."
  ],
  "family:metoclopramide-amin-15": [
    "در دمای کمتر از ۳۰ درجه، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود. درپوش پس از هر بار مصرف محکم بسته شود.",
    "از زمان بازکردن ظرف و قرار دادن قطره‌چکان، یک ماه قابل مصرف است."
  ],
  "family:metoclopramide-behsa-15": [
    "درون جعبه، زیر ۳۰ درجه، دور از نور، رطوبت و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود. پس از هر بار مصرف درپوش را محکم ببندید.",
    "از زمان بازکردن شیشه و نصب قطره‌چکان، ۳۰ روز قابل مصرف است."
  ],
  "family:otisept-sina-10": [
    "زیر ۳۰ درجه، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود.",
    "یک ماه پس از بازکردن، باقیمانده را دور بریزید."
  ],
  "family:phenolglycerin-hannan-10": [
    "در دمای زیر ۳۰ درجه، دور از نور، رطوبت و دسترس کودکان نگهداری شود. پس از هر مصرف درپوش را محکم ببندید."
  ],
  "family:tidiflu-toliddaru-120": [
    "زیر ۳۰ درجه، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود. درپوش بعد از مصرف محکم بسته شود.",
    "برای مهلت پس از بازکردن، برچسب همین بطری را بررسی کنید."
  ],
  "family:zinc-sobhan-oint-30": [
    "در دمای کمتر از ۳۰ درجه و دور از دسترس کودکان نگهداری و از یخ‌زدگی محافظت شود."
  ]
};
  const limited = new Set([
  "family:clavonate-arad",
  "family:combiprasal-pars-neb-2p5",
  "family:apo-fluticasone-osveh-nasal-120",
  "family:ciprosonate-sina-otic",
  "family:phenolglycerin-hannan-10"
]);
  assert.equal(Object.keys(cases).length,20);
  assert.equal(limited.size,5);
  for (const [key,parts] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    assert.equal(row.storageExact,!limited.has(key),key);
    assert.equal(row.missingFields.includes('storageExact'),limited.has(key),key);
    assert.equal(row.storageFa,parts[0],key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    for(const part of parts) assert.ok(html.includes(part),key);
  }
  assert.match(cases['family:azithromycin-farabi'][1], /۷ روز در دمای اتاق/);
  assert.match(cases['family:clavonate-arad'][1], /۷ تا ۱۰ روز/);
  assert.equal(cases['family:phenolglycerin-hannan-10'].length,1);
});

test('Eight storage records: only Dana has Iranian package evidence, Pulmicort clock applies to foil only', () => {
  const cases: Record<string,string[]> = {
  "pack:dana-omega3-plus-acde-60": [
    "در جای خشک و خنک، زیر ۲۵ درجه و دور از دسترس کودکان نگهداری شود."
  ],
  "family:pulmicort-cobel-neb-025": [
    "فقط طبق بروشور سوئدی همین مدل: ویال‌ها ایستاده، داخل پاکت فویلی بسته، دور از نور و در دمای حداکثر ۳۰ درجه نگهداری شوند.",
    "طبق بروشور سوئدی، ویال‌های بازنشدهٔ داخل پاکت را ظرف سه ماه از بازکردن فویل مصرف کنید. برچسب همین بسته ملاک است. این مهلت برای ویال بازشده نیست."
  ],
  "family:pulmicort-cobel-neb-05": [
    "فقط طبق بروشور سوئدی همین مدل: ویال‌ها ایستاده، داخل پاکت فویلی بسته، دور از نور و در دمای حداکثر ۳۰ درجه نگهداری شوند.",
    "طبق بروشور سوئدی، ویال‌های بازنشدهٔ داخل پاکت را ظرف سه ماه از بازکردن فویل مصرف کنید. برچسب همین بسته ملاک است. این مهلت برای ویال بازشده نیست."
  ],
  "family:tamiflu-roche-75": [
    "طبق مرجع اروپایی، کپسول تامی‌فلو در دمای حداکثر ۲۵ درجه نگهداری شود. برچسب بستهٔ در دست شما ملاک است."
  ],
  "family:tamiflu-rojin-30": [
    "طبق مرجع اروپایی، کپسول تامی‌فلو در دمای حداکثر ۲۵ درجه نگهداری شود. برچسب بستهٔ در دست شما ملاک است."
  ],
  "pack:vitabiotics-wellbaby-multivitamin-liquid-150": [
    "فقط مدل ۱۵۰ میلی‌لیتری بریتانیا: زیر ۲۵ درجه، در محل خشک، با درِ بسته و دور از دید و دسترس کودکان نگهداری شود.",
    "فقط مطابق برچسب بریتانیا: پس از بازکردن در یخچال نگهداری و ظرف ۸ تا ۱۰ هفته مصرف شود."
  ],
  "pack:vitabiotics-wellkid-multivitamin-liquid-150": [
    "فقط مدل ۱۵۰ میلی‌لیتری بریتانیا: زیر ۲۵ درجه، در محل خشک، با درِ بسته و دور از دید و دسترس کودکان نگهداری شود.",
    "فقط مطابق برچسب بریتانیا: پس از بازکردن در یخچال نگهداری و ظرف ۶ هفته مصرف شود."
  ],
  "pack:dr-browns-options-plus-narrow-120": [
    "پس از شست‌وشو و پیش از جمع‌کردن و نگهداری، بگذارید تمام قطعات در هوا کاملاً خشک شوند."
  ]
};
  assert.equal(Object.keys(cases).length,8);
  for (const [key,parts] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    const exact=key==='pack:dana-omega3-plus-acde-60';
    assert.equal(row.storageExact,exact,key);
    assert.equal(row.missingFields.includes('storageExact'),!exact,key);
    assert.equal(row.storageFa,parts[0],key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    for(const part of parts) assert.ok(html.includes(part),key);
    if(key.startsWith('family:pulmicort-cobel-neb-')) {
      assert.match(row.afterOpeningNoteFa ?? '',/بازنشده.*سه ماه.*فویل.*ویال بازشده نیست/);
    }
  }
});

test('Storage review: three Iranian packages, seven foreign references and nine general notes remain distinct', () => {
  const cases: Record<string,string[]> = {
  "pack:arvand-premilatic-20-tablets-60": [
    "در دمای کمتر از ۳۰ درجه و دور از دید و دسترس کودکان نگهداری شود؛ در صورت آسیب یا دستکاری بسته مصرف نشود."
  ],
  "pack:gmp-prodigest-30": [
    "در جای خشک، دور از نور و دسترس کودکان، در دمای محیط کمتر از ۲۵ درجه سانتی‌گراد نگهداری شود. سازنده نگهداری در دمای محیط را مجاز دانسته است."
  ],
  "pack:gmp-proflor-pouya-10": [
    "در جای خشک، دور از نور و در دمای کمتر از ۲۵ درجه سانتی‌گراد نگهداری شود."
  ],
  "base:biomil-2": [
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط نمونهٔ فاسکا بلژیک ۴۰۰ گرمی؛ برچسب همین محصول ملاک است. پودر قوطی در جای خشک و خنک، خارج از یخچال نگهداری شود؛ پس از هر بار استفاده در قوطی محکم بسته شود.",
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط نمونهٔ فاسکا بلژیک ۴۰۰ گرمی: محتویات قوطی پودر حداکثر ۳۰ روز پس از نخستین بازشدن استفاده شود."
  ],
  "base:biomil-plus-1": [
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط نمونهٔ فاسکا بلژیک ۴۰۰ گرمی؛ برچسب همین محصول ملاک است. پودر قوطی در جای خشک و خنک، خارج از یخچال نگهداری شود؛ پس از هر بار استفاده در قوطی محکم بسته شود.",
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط نمونهٔ فاسکا بلژیک ۴۰۰ گرمی: محتویات قوطی پودر حداکثر ۳۰ روز پس از نخستین بازشدن استفاده شود."
  ],
  "base:biomil-soy": [
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط نمونهٔ فاسکا بلژیک ۴۰۰ گرمی؛ برچسب همین محصول ملاک است. پودر قوطی در جای خشک و خنک، خارج از یخچال نگهداری شود؛ پس از هر بار استفاده در قوطی محکم بسته شود.",
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط نمونهٔ فاسکا بلژیک ۴۰۰ گرمی: محتویات قوطی پودر حداکثر ۳۰ روز پس از نخستین بازشدن استفاده شود."
  ],
  "pack:nutricia-nutrinidrink-vanilla-400": [
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط مدل وانیلی ۴۰۰ گرمی یونان: پودر در محل خشک و خنک و خارج از یخچال نگهداری شود.",
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط مدل یونانی نوتریشیا ۴۰۰ گرمی: پودر ظرف یک ماه پس از بازشدن مصرف شود."
  ],
  "pack:neo-peques-probiotic-eight-vials": [
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط مدل اسپانیایی ۸ ویال ۱۰ میلی‌لیتری؛ برچسب همین محصول ملاک است. ویال‌های بازنشده در دمای حداکثر ۳۰ درجه سانتی‌گراد، بی‌نیاز از یخچال نگهداری شوند."
  ],
  "family:ketof-behestan": [
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. طبق برچسب بازار رومانی، در بسته اصلی و دمای کمتر از ۲۵ درجه نگهداری شود.",
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. طبق برچسب بازار رومانی، بعد از بازکردن بطری تا ۴ هفته در بسته اصلی و دمای کمتر از ۲۵ درجه."
  ],
  "pack:drasanvi-sananitos-appetite-150": [
    "مرجع خارجی؛ نه تأیید بستهٔ ایران. فقط برای مدل خارجی ۱۵۰ میلی‌لیتری: در جای خنک و خشک و دور از دسترس کودکان خردسال نگهداری شود."
  ],
  "family:stemcell-kids-hairbody-250": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: فقط شامپو سر و بدن ۲۵۰ میلی‌لیتری: در محل خنک و دور از دسترس کودکان نگهداری شود."
  ],
  "pack:irox-creamy-baby-body-wash": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در دمای اتاق، در محل خشک و خنک، دور از نور مستقیم، حرارت زیاد و دسترس کودکان نگهداری شود. بعد از هر مصرف درپوش را ببندید."
  ],
  "pack:irox-kids-anti-dandruff-200": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در دمای اتاق، دور از گرمای زیاد و نور مستقیم خورشید نگهداری شود."
  ],
  "pack:meyer-colicaid-30": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: فقط مدل مایر هند ۳۰ میلی‌لیتری: در دمای اتاق و دور از تابش آفتاب، رطوبت و گرما نگهداری شود."
  ],
  "family:hydroderm-diaper-75": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: فقط برای کرم ۷۵ گرمی: در دمای اتاق، دور از نور مستقیم خورشید و دسترس کودکان نگهداری شود."
  ],
  "family:irox-kids-dental-banana": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در دمای اتاق نگهداری شود."
  ],
  "pack:prodentine-kids-icecream-70": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: در دمای ۱۵ تا ۳۰ درجه سانتی‌گراد، دور از تابش آفتاب و دسترس اطفال نگهداری شود."
  ],
  "family:hydroderm-kids-spf30": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: فقط کرم ۵۰ میلی‌لیتری، نه ۵۰ گرمی: در جای خشک و خنک نگهداری شود."
  ],
  "pack:holland-barrett-healthy-kids-vitamin-d3-30": [
    "راهنمای عمومی بر اساس منبع ثانویه؛ برچسب همین بسته ملاک است: طبق اطلاعات ثانویه داروخانه بلغارستان: در بسته اصلی، جای خشک و دارای تهویه، دمای ۱۵ تا ۳۰ درجه سانتی‌گراد، دور از گرما، نور و دسترس کودکان نگهداری شود."
  ]
};
  const exactKeys = new Set(["pack:arvand-premilatic-20-tablets-60", "pack:gmp-prodigest-30", "pack:gmp-proflor-pouya-10"]);
  assert.equal(Object.keys(cases).length,19);
  assert.equal(Object.values(cases).filter(parts=>parts.length===2).length,5);
  for (const [key,parts] of Object.entries(cases)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row,key);
    const exact=exactKeys.has(key);
    assert.equal(row.storageExact,exact,key);
    assert.equal(row.missingFields.includes('storageExact'),!exact,key);
    assert.equal(row.storageFa,parts[0],key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    if (row.foreignLabelOnly) {
      assert.match(html,/برای شرایط اختصاصی نگهداری با داروساز مشورت کنید/);
      for(const part of parts) assert.ok(!html.includes(part),key);
    } else for(const part of parts) assert.ok(html.includes(part),key);
    if(parts.length===2) assert.equal(row.afterOpeningNoteFa,parts[1],key);
  }
});

test('127 review: only the 75 shared notes appear in the atlas, never the 74 pharmacist references', () => {
  const read = (file:string) => JSON.parse(readFileSync(new URL('../data/clinical-rules/'+file+'.json',import.meta.url),'utf8')) as {
    audience:string; entries:Record<string,{text:string;scope:string;sources:string[]}>;
  };
  const shared=read('storage-guidance-shared');
  const staff=read('storage-references-pharmacist');
  const secondary=Object.entries(staff.entries).filter(([,n])=>n.scope==='secondary_pack_review');
  assert.deepEqual(secondary.map(([k])=>k).sort(),["base:aptamil-1","base:bebelac-1","base:nan-optipro-1","family:biomil-plus-2-400","family:guigoz-2-400","family:guigoz-3-400"]);
  for (const [k,n] of secondary) {
    assert.equal(new Set(n.sources).size,2);
    assert.ok(n.text.includes('منبع ثانویه، نیازمند تطبیق با قوطی'));
    assert.ok(n.text.includes('اولین بازکردن ۳ هفته'),k);
  }
  assert.equal(shared.audience,'shared');
  assert.equal(staff.audience,'pharmacist');
  assert.equal(Object.keys(shared.entries).length,75);
  assert.equal(Object.keys(staff.entries).length,74);
  assert.equal(staff.entries["family:coral-calcium-d-citrate-180"].scope,"foreign");
  assert.ok(!Object.hasOwn(shared.entries,"family:coral-calcium-d-citrate-180"));
  assert.equal(new Set([...Object.keys(shared.entries),...Object.keys(staff.entries)]).size,142);
  const readings=Object.entries(staff.entries).filter(([,n])=>n.scope==='pharmacist_label_reading');
  assert.deepEqual(readings.map(([k])=>k).sort(),["base:aptamil-2","base:aptamil-3","base:bebelac-2","base:bebelac-ar","base:bebelac-comfort","base:bebelac-lf","base:biomil-2","base:biomil-plus-1","base:biomil-soy","base:supramil-2","family:alfamino-400-recall-review","family:aptamil-ha2-400","family:bebelac-ha-400","family:bebelac-premature-400","family:biomil-lf-400","family:biomil-plus-3-400","family:pre-aptamil-400","family:truvital-1-400","family:truvital-2-400","family:truvital-ar","pack:nutricia-nutrinidrink-vanilla-400"]);
  assert.match(staff.entries['family:alfamino-400-recall-review'].text,/مجوز مصرف یا عرضه نیست/);
  assert.match(staff.entries['family:aptamil-fms'].text,/۲۰۰ گرمی پس از اولین بازکردن ۳ هفته/);
  assert.match(staff.entries['family:aptamil-ha1-400'].text,/۴۰۰ گرمی پس از اولین بازکردن ۳ هفته/);
  for(const [key,note] of readings) {
    assert.ok(note.text.includes('اولین بازکردن ۳ هفته'));
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(!html.includes(note.text),key);
    assert.ok(!html.includes('خوانش برچسب توسط داروساز'),key);
  }
  for(const [key,note] of [...Object.entries(shared.entries),...Object.entries(staff.entries).filter(([,n])=>!['pharmacist_label_reading','prepared_suspension_review'].includes(n.scope))]){
    const visible=Object.hasOwn(shared.entries,key);
    assert.equal(['foreign','secondary_pack_review','local_manufacturer'].includes(note.scope),!visible);
    assert.ok(note.sources.length && note.sources.every(s=>s.startsWith('https://')));
    assert.equal(getCatalogReferenceProfile(key)?.storageExact,note.scope==="local_manufacturer",key);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.equal(html.includes('shared-storage-guidance'),visible,key);
    assert.equal(html.includes(note.text),visible,key);
  }
});

test('Ready-to-eat Majan and 100 mL Cicavest match the pictured presentations; FMS is staff only', () => {
  for (const key of ['family:majan-rice-135','family:majan-wheat-honey-135']) {
    assert.equal(getCatalogReferenceProfile(key)?.dosageFormFa,'فرنی آمادهٔ مصرف');
  }
  const cream=getCatalogReferenceProfile('family:proderma-cicavest');
  assert.equal(cream?.reportedPackFa,'100 میلی‌لیتر');
  assert.equal(cream?.reportedPackDisplayFa,'۱۰۰ میلی‌لیتر (mL)');
  const fms=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:'family:aptamil-fms'}));
  assert.ok(!fms.includes('فقط مرجع خارجی برای مدل ۲۰۰ گرمی'));
});

test('Generic carton and dropper defaults are not package-specific leaflet evidence', () => {
  for (const key of ['family:majan-rice-135','family:sina-icough-kids-60']) {
    const row = getCatalogReferenceProfile(key);
    assert.ok(row);
    assert.equal(atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa), ATLAS_AFTER_OPENING_UNVERIFIED_FA);
  }
});

test('Iran recall notices show every printed lot left to right on the correct profile',()=>{
  const lots={"family:alfamino-400-recall-review": ["51480017Y2", "51550017Y1", "51560017Y1", "51990017Y1", "52040017Y2", "52050017Y1", "52060017Y1", "52090017Y1"], "base:nan-ha-1": ["52680017A1", "52690017A1"]};
  for(const [key,codes] of Object.entries(lots)){
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    for(const code of codes) assert.match(html,new RegExp('<bdi dir="ltr"[^>]*>'+code+'</bdi>'));
    assert.ok(html.includes('مجوز مصرف یا عرضه نیست'));
  }
  assert.equal(getCatalogReferenceProfile('family:nan-ha-2')?.recallNoticeFa,null);
});

test('MANO-306 keeps food, device and reconstitution instructions form-specific', () => {
  for (const k of ['majan-rice-135', 'majan-wheat-honey-135', 'majan-grains-date']) {
    const row = getCatalogReferenceProfile('family:' + k)!;
    assert.doesNotMatch(row.storageFa + row.administrationFa, /پودر|مقدار مایع|پیمانه/);
    assert.equal(row.storageExact, false);
  }
  const brush = getCatalogReferenceProfile('pack:rejoy-reborn-toothbrush-202')!;
  assert.match(brush.storageFa, /خشک شود/);
  assert.doesNotMatch(brush.storageFa, /حرف M/);
  for (const k of ['amoxicillin-tehranchemie-125', 'cefixime-tehranchemie']) {
    const row = getCatalogReferenceProfile('family:' + k)!;
    assert.match(row.administrationFa, /حجم نهایی بطری مقدار آب لازم نیست/);
    assert.equal(row.storageExact, false);
  }
  assert.match(getCatalogReferenceProfile('family:alfamino-400-recall-review')!.administrationFa, /^پیش از بازکردن.*فراخوان/);
});

test('Jaber Nistat: 12 mL is final volume, not water to add; only prepared suspension has a seven-day clock',()=>{
  const key='family:nystat-jaber';
  const row=getCatalogReferenceProfile(key);
  assert.ok(row?.storageExact);
  assert.ok(!row.missingFields.includes('storageExact'));
  assert.equal(row.reportedPackFa,'12 mL');
  assert.match(row.storageFa,/پودر خشک.*کمتر از ۳۰.*دور از نور/);
  assert.match(row.administrationFa,/دو مرحله تا خط نشانه.*۱۲ میلی‌لیتر حجم نهایی است، نه مقدار آب/);
  const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
  assert.match(html,/پس از آماده‌سازی، سوسپانسیون تا ۷ روز در یخچال.*یخ‌زدگی/);
  assert.doesNotMatch(html,/shared-storage-guidance|حجم بسته نامعلوم|۷ تا ۱۴ روز/);
});

test('Three weeks for opened powder only: actual pack weights override historical key suffixes, not warnings',()=>{
  const sizes: Record<string,string> = {"family:similac-total-comfort-1-400": "۳۶۰", "family:similac-total-comfort-2-400": "۳۶۰", "family:similac-neosure-400": "۳۷۰", "family:pediasure-fsmp-400": "۴۰۰", "base:guigoz-1": "۴۰۰"};
  for (const [key,weight] of Object.entries(sizes)) {
    const row=getCatalogReferenceProfile(key);
    assert.ok(row?.storageExact,key);
    assert.ok(!row.missingFields.includes('storageExact'),key);
    assert.ok(row.storageFa.includes(weight+' گرمی'),key);
    assert.equal(row.storageFa.includes('یخچال'),key!=='base:guigoz-1');
    if(key.startsWith('family:similac-')) assert.ok(row.identityConflictFa,key);
    if(key==='family:pediasure-fsmp-400') assert.match(row.storageFa,/وانیلی/);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(html.includes(row.storageFa),key);
    assert.ok(html.includes(weight+' گرمی را حداکثر تا ۳ هفته پس از اولین بازکردن'),key);
    assert.ok(html.includes('این مهلت برای شیر آماده نیست.'),key);
    assert.doesNotMatch(html,/shared-storage-guidance|۳ تا ۴ هفته/);
  }
});

test('four pharmacist storage records stay out of public atlas rendering', () => {
  const staff = JSON.parse(readFileSync(new URL('../data/clinical-rules/storage-references-pharmacist.json', import.meta.url), 'utf8'));
  for (const key of ["family:cetirizine-daroupakhsh","family:stadin-g-raha-200","family:stadin-dc-raha-200","family:stadin-d-raha-200"]) {
    const profile = getCatalogReferenceProfile(key)!;
    assert.equal(staff.entries[key].scope, 'local_manufacturer');
    assert.ok(staff.entries[key].text.includes(profile.storageFa));
    const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey: key }));
    assert.ok(!html.includes(profile.storageFa), key);
    assert.ok(!html.includes(profile.afterOpeningNoteFa!), key);
    assert.ok(html.includes('برای شرایط اختصاصی نگهداری با داروساز مشورت کنید.'), key);
  }
});

test('six pharmacist readings cover only prepared suspension and never appear on family cards',()=>{
  const staff=JSON.parse(readFileSync(new URL('../data/clinical-rules/storage-references-pharmacist.json',import.meta.url),'utf8'));
  for(const key of ["family:cefixime-tehranchemie","family:cefixigen-behestan","family:azithromycin-toliddaru","family:amoxicillin-tehranchemie-125","family:coamoxiclav-shafa-125","pack:pepsomid-omid-50"]){
    const row=staff.entries[key];
    assert.equal(row.scope,'prepared_suspension_review');
    assert.match(row.text,/پس از آماده‌سازی فقط در یخچال/);
    assert.doesNotMatch(row.text,/[۰-۹0-9]/);
    assert.ok(!getCatalogReferenceProfile(key)?.storageExact);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey:key}));
    assert.ok(!html.includes(row.text),key);
  }
});

test('Pimoderm 1% tube opening interval is scoped to both label weights; Irox variants remain distinct',()=>{
  for(const [size,fa] of [['15','۱۵'],['30','۳۰']]){
    const productKey='family:pimoderm-tehranchemie-cream-'+size;
    const row=getCatalogReferenceProfile(productKey);
    assert.equal(row?.reportedPackFa,size+' گرم');
    assert.equal(row?.storageExact,false);
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey}));
    assert.ok(html.includes('تیوب '+fa+' گرمی: مهلت مصرف پس از اولین بازکردن تیوب ۲۱ روز'));
    assert.ok(html.includes('طول دورهٔ درمان نیست'));
  }
  assert.match(getCatalogReferenceProfile('base:irox-sweet-sleep-shampoo')?.identityConflictFa ?? '',/سر و بدن/);
  assert.equal(getCatalogReferenceProfile('base:irox-sweet-sleep-hair-body')?.reportedPackFa,'200 g');
});

test('Baby Line hair/body pack is 500 mL without certifying storage or dosage',()=>{
  const row=getCatalogReferenceProfile('family:babyline-hair-body-shampoo');
  assert.equal(row?.reportedPackFa,'500 mL');
  assert.equal(row?.storageExact,false);
  const raw=JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-reference-profiles.json',import.meta.url),'utf8'));
  assert.equal(raw.profiles.find((p:{key:string})=>p.key==='family:babyline-hair-body-shampoo').doseCalculationEligible,false);
  assert.ok(!row?.missingFields.includes('pack'));
});

test('Iranian cereal packs distinguish net weight, sachet count and serving',()=>{
  for(const id of ['cerelac-almond-puree','cerelac-wheat-milk','tru-vital-rice-milk']){
    const key='family:'+id;
    const row=getCatalogReferenceProfile(key);
    assert.equal(row?.reportedPackFa,id==='tru-vital-rice-milk'?'۵ ساشهٔ ۵۰ گرمی':'400 g');
    assert.ok(!row?.missingFields.includes('pack'));
    assert.equal(row?.storageExact,false);
    if(id==='tru-vital-rice-milk')assert.match(row?.indicationSummaryFa ?? '',/۲۵۰ گرم.*مقدار مصرف نیست/);
  }
});

test('Two exact ophthalmic bottle intervals; no derived foil deadline or lactulose temperature',()=>{
  for(const productKey of ['family:ketozifen-behvazan-5','family:ketson-toliddaru-5','family:lactulose-exir','family:lactulose-shahrdaru','family:budecort-koushan-neb-05']){
    const row=getCatalogReferenceProfile(productKey);
    assert.ok(row && !row.storageExact && row.missingFields.includes('storageExact'));
    const note=atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa) ?? '';
    const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey}));
    assert.ok(html.includes(note),productKey);
    if(productKey.startsWith('family:ket')){
      assert.equal(row.reportedPackFa,'5 میلی‌لیتر');
      assert.match(note,/۲۸ روز .۴ هفته. پس از اولین بازکردن بطری/);
    }else{
      assert.doesNotMatch(note,/[۰-۹0-9]/);
      assert.match(note,productKey.includes('budecort')?/ویال‌های هنوز بسته.*پاکت فویلی مهلتی ذکر نشده/:/فقط دمای نگهداری.*مهلت جداگانه‌ای/);
    }
  }
});

test('Scoped Majan guidance, VitoKid 30 carton and owner readings remain product specific',()=>{
  const render=(productKey:string)=>renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey}));
  for(const id of ['rice-135','wheat-135','wheat-honey-135','almond-135','grains-date']){
    const html=render('family:majan-'+id);
    assert.match(html,/راهنمای عمومی سازنده.*یخچال.*۲ ساعت.*قاشق کودک/);
    assert.doesNotMatch(html,/۲۴ ساعت/);
  }
  assert.match(render('pack:vitokid-alhavi-multivitamin-30'),/۳۰ میلی‌لیتری.*کمتر از ۳۰ درجه.*یخ‌زدگی/);
  for(const id of ['003','01'])assert.match(render('family:tacril-tehranchemie-'+id+'-30'),/بازکردن تیوب ۲۱ روز/);
  assert.match(render('family:zist-wellgut-one-15'),/ول‌گات وان ۱۵ میلی‌لیتری.*یخچال.*۳۰ روز/);
  assert.doesNotMatch(render('family:zist-wellgut-d3-15'),/فقط ول‌گات وان/);
});

test('Salbutrex maker storage applies only to Jaber 100 and Irox regular baby shampoo is a weight',()=>{
 const productKey='family:salbutamol-jaber-mdi-200';
 const row=getCatalogReferenceProfile(productKey);
 assert.ok(row?.storageExact);
 assert.equal(row.reportedPackFa,'200 دوز');
 assert.equal(row.reportedStrengthFa,'100 µg/dose');
 assert.match(row.name,/سالبوترکس/);
 const html=renderToStaticMarkup(createElement(AtlasReferenceProfileSections,{productKey}));
 assert.match(html,/زیر ۳۰ درجه.*رطوبت زیاد.*یخ‌زدگی.*تحت فشار/);
 assert.doesNotMatch(html,/shared-storage-guidance/);
 const shampoo=getCatalogReferenceProfile('pack:irox-baby-shampoo');
 assert.equal(shampoo?.reportedPackFa,'۲۰۰ گرم');
 assert.equal(shampoo?.storageExact,false);
});

test('Jaber Flutizox 125 storage is scoped to the 120-puff pack, not a discard interval', () => {
  const productKey = 'pack:flutizox-jaber-mdi-125-120';
  const row = getCatalogReferenceProfile(productKey);
  assert.ok(row?.storageExact);
  assert.equal(row.reportedPackFa, '۱۲۰ پاف');
  assert.ok(!row.missingFields.includes('storageExact'));
  assert.equal(row.storageFa, 'زیر ۳۰ درجه، دور از رطوبت زیاد، سرما، یخ‌زدگی و دسترس کودکان. به مخزن تحت فشار ضربه نزنید و حتی پس از خالی شدن آن را در آتش نیندازید.');
  assert.doesNotMatch(row.afterOpeningNoteFa ?? '', /[0-9۰-۹]|هفته|ماه|روز/);
  const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey }));
  assert.match(html, /زیر ۳۰ درجه.*رطوبت زیاد.*یخ‌زدگی.*تحت فشار.*آتش/);
});

test('Minoo solution and Soha and Emad suspensions keep separate verified storage directions', () => {
  for (const [productKey, expected] of [["family:acetaminophen-emad","زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت کنید. پیش از هر مصرف شیشه را خوب تکان دهید و بعد از مصرف در آن را محکم ببندید."],["family:minophen-minoo","زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری کنید و از یخ‌زدگی محافظت کنید. بعد از هر مصرف در شیشه را محکم ببندید."],["family:acetaminophen-soha","زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری کنید و از یخ‌زدگی محافظت کنید. قبل از مصرف خوب تکان دهید."]] as const) {
    const row = getCatalogReferenceProfile(productKey);
    assert.ok(row?.storageExact);
    assert.equal(row.storageFa, expected);
    assert.ok(!row.missingFields.includes('storageExact'));
    assert.doesNotMatch(row.afterOpeningNoteFa ?? '', /[۰-۹0-9]|هفته|ماه|روز/);
    const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey }));
    assert.ok(html.includes(expected));
    assert.doesNotMatch(html, /shared-storage-guidance/);
  }
});

test('Kharazmi Pritifen 60 mL uses the local label without inferring an opening interval', () => {
  const productKey = 'family:ketotifen-kharazmi-60';
  const row = getCatalogReferenceProfile(productKey);
  assert.ok(row?.storageExact);
  assert.equal(row.reportedPackFa, '60 میلی‌لیتر');
  assert.equal(row.storageFa, 'زیر ۳۰ درجهٔ سانتی‌گراد، دور از نور و دسترس کودکان نگهداری و از یخ‌زدگی محافظت کنید.');
  assert.ok(!row.missingFields.includes('storageExact'));
  assert.doesNotMatch(row.afterOpeningNoteFa ?? '', /[۰-۹0-9]|هفته|ماه|روز/);
  const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey }));
  assert.ok(html.includes(row.storageFa));
});

test('Tolid Daru Tutti Frutti directions require explicit label selection', () => {
  const productKey = 'family:azithromycin-toliddaru';
  const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey }));
  assert.match(html, /<details data-testid="tutti-frutti-label"/);
  assert.doesNotMatch(html, /<details[^>]*open[^>]*data-testid="tutti-frutti-label"|<details data-testid="tutti-frutti-label"[^>]*open/);
  assert.ok(html.includes('ترجیحاً در یخچال'));
  assert.ok(html.includes('پس از ۱۰ روز دور بریزید'));
  assert.ok(html.includes('نه طول دورهٔ درمان'));
  assert.ok(!getCatalogReferenceProfile(productKey)?.storageExact);
  const other = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey:'family:azithromycin-farabi' }));
  assert.ok(!other.includes('tutti-frutti-label'));
});

test('owner-confirmed Iranian package sizes override stale reference gaps without clinical clearance', () => {
  for (const [key, pack] of [
    ['family:truvital-ar', '400 گرم'],
    ['base:aptamil-pepti-2', '400 گرم'],
    ['family:nystatin-kimazi', '12 میلی‌لیتر'],
  ] as const) {
    const profile = getCatalogReferenceProfile(key);
    assert.ok(profile, key);
    assert.equal(profile.reportedPackFa, pack, key);
    assert.equal(profile.reportedPackDisplayFa, pack, key);
    assert.ok(!profile.missingFields.includes('pack'), key);
  }
});

test('previously reviewed matching packs retain their original labels without stale gaps', () => {
  for (const [key, pack] of [
    ['pack:darou-afshan-pedia-ad-plus-k', '30 میلی‌لیتر'],
    ['family:majan-grains-date', '135 گرم'],
    ['family:proderma-cicavest', '100 میلی‌لیتر'],
  ] as const) {
    const profile = getCatalogReferenceProfile(key);
    assert.ok(profile, key);
    assert.equal(profile.reportedPackFa, pack, key);
    assert.ok(!profile.missingFields.includes('pack'), key);
  }
});

test('Kimazi 12 mL is finished volume; discard clock starts at preparation', () => {
  const productKey = 'family:nystatin-kimazi';
  const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey }));
  assert.match(html, /دو مرحله تا خط نشانه/);
  assert.match(html, /۱۲ میلی‌لیتر حجم نهایی سوسپانسیون است، نه مقدار آب/);
  assert.match(html, /یخچال.*یخ‌زدگی/);
  assert.match(html, /۷ روز پس از تهیه/);
  assert.doesNotMatch(html, /۷ تا ۱۴ روز|مهلت پس از تهیه مشخص نشده/);
});
