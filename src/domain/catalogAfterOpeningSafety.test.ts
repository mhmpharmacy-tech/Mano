import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AtlasReferenceProfileSections } from '../components/AtlasReferenceProfileSections.tsx';
import { readFileSync } from 'node:fs';
import { ATLAS_AFTER_OPENING_UNVERIFIED_FA, ATLAS_FORMULA_PREPARATION_UNVERIFIED_FA, atlasAfterOpeningDisplayNoteFa, atlasTimingDisplayNoteFa, getCatalogReferenceProfile } from './catalogReferenceProfiles.ts';

test('Atlas quarantines remaining 211 known Batch F after-opening templates', () => {
  const { profiles } = JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-reference-profiles.json', import.meta.url), 'utf8')) as {
    profiles: Array<{ afterOpeningNoteFa?: string }>;
  };
  const display = profiles.map(row => atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null));
  assert.equal(display.filter(value => value === ATLAS_AFTER_OPENING_UNVERIFIED_FA).length, 211);
  assert.equal(display.filter((value, i) => value !== null && value === profiles[i].afterOpeningNoteFa).length, 500);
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
  assert.equal(r.storageExact, false);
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
  for (const key of ["base:vitabiotics-osteocare","family:vitabiotics-feroglobin-plus-liquid-200","family:arta-baby-synbiotic-30","base:eurhovital-ferrokids"]) {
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

test('reviewed package storage is scoped and does not become an exact general-storage flag', () => {
  const fort = getCatalogReferenceProfile('family:bsk-kid3-fort-15');
  const ferro = getCatalogReferenceProfile('base:eurhovital-ferrokids');
  assert.match(fort?.afterOpeningNoteFa ?? '', /یک ماه پس از بازکردن/);
  assert.match(ferro?.afterOpeningNoteFa ?? '', /یک ماه پس از بازکردن/);
  assert.equal(ferro?.storageExact, false);
  assert.doesNotMatch(ferro?.afterOpeningNoteFa ?? '', /یخچال|۳ ماه/);
  for (const key of ['family:nan-comfort', 'base:nan-ha-1', 'family:nan-ha-2', 'family:pre-nan-400']) {
    assert.match(getCatalogReferenceProfile(key)?.afterOpeningNoteFa ?? '', /سه هفته.*مهلت برای شیر آماده نیست/, key);
  }
  assert.match(getCatalogReferenceProfile('family:hydroderm-diaper-75')?.reportedPackFa ?? '', /۷۵ گرم/);
});

test('reviewed age for OsteoJuice does not activate a dose or clear FerroKids holds', () => {
  const osteo = getCatalogReferenceProfile('base:eurhovital-osteo-juice');
  const ferro = getCatalogReferenceProfile('base:eurhovital-ferrokids');
  assert.match(osteo?.ageGroupFa ?? '', /۴ سال به بالا/);
  assert.match(osteo?.doseReferenceFa ?? '', /بدون دوز محاسبه‌پذیر/);
  assert.match(ferro?.administrationFa ?? '', /مقدار آهن یکسان نیست/);
  assert.equal(ferro?.storageExact, false);
});

test('all 75 storage records distinguish verified general storage from unresolved in-use evidence', () => {
  const { profiles } = JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-reference-profiles.json', import.meta.url), 'utf8')) as {
    profiles: Array<{ key: string; storageExact: boolean; missingFields: string[]; storageReconciliation20261226?: string }>;
  };
  const contradictory = profiles.filter(row => row.storageExact && row.missingFields.includes('storageExact'));
  assert.equal(contradictory.length, 0);
  const reconciled = profiles.filter(row => ['exact_package_source_required', 'exact_general_storage_verified_in_use_pending', 'manufacturer_storage_and_in_use_verified'].includes(row.storageReconciliation20261226 ?? ''));
  assert.equal(reconciled.length, 75);
  const review = JSON.parse(readFileSync(new URL('../../docs/review/catalog-storage-reconciliation-20261226.json', import.meta.url), 'utf8')) as { records: Array<{ key: string; releaseApproved: boolean }> };
  assert.deepEqual(review.records.map(row => row.key).sort(), reconciled.map(row => row.key).sort());
  const approvedKeys = ["base:alhavi-vitokid","family:afamox-afachemi","family:afaxim-afachemi","family:amorax-dana","family:amorax-dana-125","family:amoxicillin-farabi","family:amoxicillin-kowsar","family:amoxicillin-loghman","family:amoxicillin-loghman-125","family:amoxil-jaber","family:azithromycin-farabi","family:clavicillin-kowsar","family:clavonate-arad","family:coamoxiclav-afachemi-125","family:coamoxiclav-jaber","family:coamoxiclav-tehranchemie-125","family:zadikid-alhavi","family:zimexir-exir","pack:darou-afshan-pedia-ad-plus-k","pack:simorgh-attentalin-120","pack:vitabiotics-immunace-liquid-200"];
  assert.ok(review.records.every(row => row.releaseApproved === approvedKeys.includes(row.key)));
  const pending = reconciled.filter(row => row.storageReconciliation20261226 === 'exact_general_storage_verified_in_use_pending');
  const complete = reconciled.filter(row => row.storageReconciliation20261226 === 'manufacturer_storage_and_in_use_verified');
  assert.deepEqual(pending.map(row => row.key).sort(), ["base:eurhovital-ad-drops","family:acetagrophen-drops-100","family:acetaminophen-hakim","family:adwikid-alhavi","family:amiten-amin","family:cetirizine-abidi-60","family:cetirizine-amin","family:cetirizine-daroupakhsh","family:cetirizine-nixada","family:dextacold-c-amin-60","family:fourcold-tidi-120","family:ibukim-hakim","family:ibuprofen-daroupakhsh","family:ibuprofen-pharmachemi-100","family:ketotifen-abidi","family:ketotifen-alborz","family:minophen-minoo","family:ondansetron-asa","family:ondansetron-exir","family:sasfen-pharmachemi","family:stadin-d-raha-200","family:stadin-dc-raha-200","family:stadin-g-raha-200","family:tidiflu-toliddaru-120","family:tylofen-exir","family:volotil-kharazmi","pack:alltone-allbone-liquid-200","pack:artiman-zingaman-120","pack:colda-maris-plus-20","pack:colda-maris-pro-20","pack:pelaroka-kids-120","pack:salmex-sina-mdi-25-200","pack:vitane-irovit-lipo-forte-30"]);
  assert.deepEqual(complete.map(row => row.key).sort(), approvedKeys.sort());
  for (const row of reconciled) {
    const profile = getCatalogReferenceProfile(row.key);
    assert.ok(profile, row.key);
    if (pending.includes(row) || complete.includes(row)) {
      assert.equal(profile.storageExact, true, row.key);
      assert.ok(!profile.missingFields.includes('storageExact'), row.key);
      if (row.key === 'pack:pelaroka-kids-120') assert.match(profile.storageFa, /کمتر از ۳۰ درجه/, row.key);
      if (row.key === 'family:coamoxiclav-afachemi-125') assert.match(profile.storageFa, /کمتر از ۲۵ درجه/, row.key);
      if (row.key === 'pack:artiman-zingaman-120') {
        assert.match(profile.storageFa, /خنک و خشک/);
        assert.doesNotMatch(profile.storageFa, /درجه|۳۰|30/);
      }
      if (row.key === 'base:eurhovital-ad-drops') assert.match(profile.afterOpeningNoteFa ?? '', /یخچال/, row.key);
      if (pending.includes(row)) assert.match(profile.afterOpeningNoteFa ?? '', /تأیید نشده است/, row.key);
      else {
        const expectedInUse = row.key === 'pack:vitabiotics-immunace-liquid-200' ? /۳ ماه/ : ['family:zadikid-alhavi', 'base:alhavi-vitokid'].includes(row.key) ? /ظرف یک ماه/ : ['pack:darou-afshan-pedia-ad-plus-k', 'pack:simorgh-attentalin-120'].includes(row.key) ? /۳۰ روز/ : (row.key === 'family:afaxim-afachemi' || row.key.startsWith('family:amoxicillin-loghman')) ? /۱۴ روز/ : (row.key === 'family:clavicillin-kowsar' || row.key === 'family:clavonate-arad' || row.key === 'family:zimexir-exir') ? /۱۰ روز/ : /۷ روز/;
        assert.match(profile.afterOpeningNoteFa ?? '', expectedInUse, row.key);
        if (row.key === 'family:clavicillin-kowsar') assert.match(profile.afterOpeningNoteFa ?? '', /۱۰ روز/, row.key);
        if (row.key === 'family:amorax-dana' || row.key === 'family:amorax-dana-125') assert.match(profile.afterOpeningNoteFa ?? '', /۷ روز در دمای اتاق یا ۱۴ روز در یخچال/, row.key);
        if (row.key === 'family:amoxil-jaber') assert.match(profile.afterOpeningNoteFa ?? '', /۱۴ روز/, row.key);
        if (row.key.endsWith('-farabi')) assert.match(profile.afterOpeningNoteFa ?? '', /۲۰ تا ۲۵/, row.key);
        else if (row.key === 'pack:vitabiotics-immunace-liquid-200') assert.match(profile.storageFa, /زیر ۲۵ درجه/, row.key);
        else if (row.key === 'pack:darou-afshan-pedia-ad-plus-k') assert.match(profile.storageFa, /کمتر از ۳۰ درجه/, row.key);
        else if (row.key !== 'pack:simorgh-attentalin-120' && row.key !== 'family:zadikid-alhavi' && row.key !== 'base:alhavi-vitokid') assert.match(profile.afterOpeningNoteFa ?? '', /یخچال/, row.key);
        assert.doesNotMatch(profile.afterOpeningNoteFa ?? '', /تأیید نشده است/, row.key);
      }
      continue;
    }
    assert.equal(profile.storageExact, false, row.key);
    assert.match(profile.storageFa, /بروشور همین بسته تأیید نشده/, row.key);
    assert.equal(profile.afterOpeningNoteFa, profile.storageFa, row.key);
    assert.ok(profile.missingFields.includes('storageExact'), row.key);
  }
  assert.equal(getCatalogReferenceProfile('family:chymublock-kimazi-10')?.storageExact, true);
});
