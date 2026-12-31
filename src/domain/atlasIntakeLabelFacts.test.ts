import { test } from 'node:test';
import assert from 'node:assert/strict';
import facts from '../data/catalog-review/owner-intake-label-facts.json';
import { atlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';

test('product-specific label notes do not apply outside their exact package key', () => {
  assert.equal(facts.scope, 'label_facts_only_not_clinical_approval');
  assert.equal(new Set(facts.items.map(f => f.key)).size, facts.items.length);
  for (const row of facts.items) {
    assert.ok(atlasOwnerPackageEntry(row.key));
    assert.match(row.sourceUrl, /^https:\/\//);
  }
  const get = (key: string) => facts.items.find(row => row.key === 'pack:' + key)!;
  assert.match(get('vitabiotics-wellbaby-multivitamin-liquid-150').storageFa!, /۸ تا ۱۰ هفته/);
  assert.match(get('vitabiotics-wellkid-multivitamin-liquid-150').storageFa!, /۶ هفته/);
  assert.match(get('bioformula-osteokid-chocolate-200').reviewHoldFa!, /یکسان نیستند/);
  assert.equal(get('biocol-kids-ctr-orange-150').compositionFa.length, 0);
  assert.equal(get('neo-peques-probiotic-eight-vials').storageFa, null);
  assert.ok(get('avival-mirabel-roll-on-40').visibleWarningsFa.some(warning => warning.includes('موضعی')));
  assert.equal(atlasOwnerPackageEntry('pack:eurho-vital-argizink-plus-30')?.market, 'foreign');
});

test('latest split keeps salt, package, and preparation boundaries distinct', () => {
  const by = new Map(facts.items.map(f => [f.key, f]));
  assert.match(by.get('pack:behestan-zinc-gluconate-orange-120')!.compositionFa[0], /روی عنصری.*هر ۵ میلی/);
  assert.match(by.get('pack:vitane-liquid-orange-200')!.compositionFa[2], /نه آهن عنصری/);
  assert.match(by.get('pack:natures-plenty-kids-multi-effervescent-strawberry-20')!.reviewHoldFa!, /اختلاف/);
  const orix = atlasOwnerPackageEntry('pack:hihealth-orix-ors-orange-12');
  assert.equal(orix?.group, 'oral_rehydration');
  assert.equal(orix?.pack, '۱۲ عدد');
  assert.ok(orix?.photo?.path.endsWith('hihealth-orix-ors-orange-12.webp'));
  assert.match(by.get('pack:hihealth-orix-ors-orange-12')!.reviewHoldFa!, /مقدار آب.*منتشر نمی‌شود/);
  assert.equal(by.get('pack:hihealth-orix-ors-orange-12')!.handlingFa, null);
  assert.match(by.get('pack:barij-appetizer-elephant-120')!.visibleWarningsFa[0], /زیر ۱۲ ماه/);
});

test('additional source-backed facts separate concentrations and international packages from dosing', () => {
  const by = new Map(facts.items.map(f => [f.key, f]));
  const simovit = by.get('pack:simorgh-simovit-multivitamin-30')!;
  assert.match(simovit.compositionBasisFa!, /هر ۱ میلی‌لیتر.*نه مقدار مصرف/);
  assert.match(simovit.storageFa!, /حداکثر یک ماه، ترجیحاً در یخچال/);
  assert.match(simovit.distinctionFa!, /A\+D/);
  assert.match(simovit.visibleWarningsFa[0], /متابی‌سولفیت/);
  assert.equal(simovit.labelPopulationFa, null);
  const colicaid = by.get('pack:meyer-colicaid-30')!;
  assert.match(colicaid.labelScopeFa, /تأیید بسته‌بندی ایران نیست/);
  assert.equal(colicaid.storageFa, null);
  assert.equal(colicaid.handlingFa, null);
  assert.equal(colicaid.labelPopulationFa, null);
  const folico = by.get('pack:intrapharm-folico-15')!;
  assert.match(folico.reviewHoldFa!, /سن و مقدار مصرف.*تأیید نشده/);
  assert.match(folico.compositionBasisFa!, /هر ۱ میلی‌لیتر.*نه مقدار مصرف/);
  assert.match(folico.compositionFa[0], /۴۰۰ میکروگرم/);
  assert.match(by.get('pack:ams-pedia-well-multi-30')!.storageFa!, /پس از بازکردن در یخچال/);
});

test('Bebewink leaflet quantities are a table, not a dose or an allergen-free claim', () => {
  const ad = facts.items.find(row => row.key === 'pack:bebewink-ad-dha-30')!;
  assert.match(ad.sourceUrl, /ADDHA-Leaflet-Abidi\.pdf$/);
  assert.match(ad.compositionBasisFa!, /هر ۱ میلی‌لیتر.*نه مقدار مصرف/);
  assert.match(ad.compositionFa[0], /DHA: ۱۰۰ میلی‌گرم.*D3: ۴۰۰ واحد/);
  assert.match(ad.allergensFa!, /آلرژن ماهی.*مشخص نیست/);
  assert.equal(ad.labelPopulationFa, null);
});

test('the Royal variant visibly identifies honey without extending pediatric eligibility', () => {
  const row = facts.items.find(item => item.key === 'pack:abian-liqo-royal-jelly-250')!;
  assert.ok(row.visibleWarningsFa.some(warning => /عسل.*زیر ۱۲ ماه/.test(warning)));
  assert.equal(row.labelPopulationFa, null);
});


test('new label checks preserve strength basis and preparation holds', () => {
  const by = new Map(facts.items.map(f => [f.key, f]));
  const viva = by.get('pack:vivakids-kidybiome-inulin-baby-15')!;
  assert.match(viva.compositionFa[1], /الزاماً مقدار اینولین خالص نیست/);
  assert.equal(viva.handlingFa, null);
  const hemo = by.get('pack:vanda-hemosom-plus-150')!;
  assert.equal(hemo.compositionBasisFa, null);
  assert.equal(hemo.labelPopulationFa, null);
  const orix = by.get('pack:hihealth-orix-ors-orange-12')!;
  assert.match(orix.labelScopeFa, /۱۲ قرص جوشان/);
  assert.equal(orix.handlingFa, null);
});

test('Folico retains the printed DFE unit and lactoferrin does not assert milk absence', () => {
  const by = new Map(facts.items.map(f => [f.key, f]));
  const folico = by.get('pack:intrapharm-folico-15')!;
  assert.match(folico.compositionFa[0], /۴۰۰ میکروگرم DFE/);
  assert.match(folico.reviewHoldFa!, /مقدار وزنی اسید فولیک.*تأیید نمی‌شود/);
  const lf = by.get('pack:pediamond-lactoferrin-orange-30')!;
  assert.match(lf.compositionBasisFa!, /هر ۲ میلی‌لیتر.*نه مقدار مصرف/);
  assert.match(lf.allergensFa!, /آلرژن شیر.*مشخص نیست/);
  assert.equal(lf.labelPopulationFa, null);
});

test('local packaging facts do not promote conflicting formula or dosing', () => {
  const by = new Map(facts.items.map(f => [f.key, f]));
  const pedia = by.get('pack:ams-pedia-well-multi-30')!;
  assert.match(pedia.reviewHoldFa!, /اختلاف.*جدول کمی/);
  assert.equal(pedia.compositionBasisFa, null);
  const ctr = by.get('pack:biocol-kids-ctr-orange-150')!;
  assert.equal(ctr.compositionBasisFa, null);
  assert.equal(ctr.compositionFa.length, 0);
  assert.equal(by.get('pack:ahura-nini-syrup-120')!.handlingFa, null);
  assert.equal(by.get('pack:smarty-max-attention-focus-150')!.labelPopulationFa, null);
});

test('approved atopic notes remain exact-pack, with no imported age or opening interval', () => {
  const keys = ["pack:elvina-atopic-emollient-cream-100ml","pack:elvina-atopic-emollient-balm-30ml","pack:elvina-atopic-cleansing-cream-gel-200ml","pack:matilda-baby-atopic-emollient-50ml","pack:dermagor-atopicalm-visage-8h-40ml","pack:dermagor-atopicalm-corps-250ml"];
  const by = new Map(facts.items.map(f => [f.key, f]));
  for (const key of keys) {
    const row = by.get(key);
    assert.ok(row);
    assert.equal(atlasOwnerPackageEntry(key)?.ingredients, null);
    if (!key.includes('visage')) {
      assert.match(row.storageFa!, /زیر ۳۰/);
      assert.match(row.storageFa!, /درج نشده/);
    }
  }
  assert.equal(by.get('pack:elvina-atopic-emollient-cream-100ml')!.labelPopulationFa, null);
  assert.equal(by.get('pack:elvina-atopic-emollient-balm-30ml')!.labelPopulationFa, null);
  assert.match(by.get('pack:elvina-atopic-cleansing-cream-gel-200ml')!.labelPopulationFa!, /بدو تولد/);
  assert.equal(by.get('pack:matilda-baby-atopic-emollient-50ml')!.compositionFa.length, 0);
  assert.equal(by.get('pack:dermagor-atopicalm-visage-8h-40ml')!.storageFa, null);
  assert.equal(by.get('pack:dermagor-atopicalm-visage-8h-40ml')!.labelPopulationFa, null);
  assert.match(by.get('pack:dermagor-atopicalm-corps-250ml')!.labelPopulationFa!, /۳ سالگی/);
});

test('manufacturer fluoride wording is restricted to Irox Vanilla without invented age or ppm', () => {
  const row = facts.items.find(item => item.key === 'pack:irox-milk-tooth-gel-vanilla-80g-0508003')!;
  assert.match(row.labelScopeFa, /0508003.*فاقد فلوراید/);
  assert.deepEqual(row.compositionFa, ['فلوراید: فاقد فلوراید، طبق اعلام سازنده برای همین مدل.']);
  assert.equal(row.compositionBasisFa, null);
  assert.equal(row.labelPopulationFa, null);
  assert.equal(row.storageFa, null);
  assert.equal(row.handlingFa, null);
});

test('Goldaru Golgripe composition and opening duration stay limited to the Iranian 120 mL carton', () => {
  const key = 'pack:goldaru-golgripe-120';
  const row = facts.items.find(item => item.key === key)!;
  const item = atlasOwnerPackageEntry(key);
  assert.equal(item?.pack, '۱۲۰ میلی‌لیتر');
  assert.match(item?.brand ?? '', /گل دارو/);
  assert.match(row.compositionBasisFa!, /هر ۵ میلی‌لیتر.*نه مقدار مصرف/);
  assert.match(row.compositionFa[0], /شوید.*۲٫۳ میلی‌گرم/);
  assert.match(row.compositionFa[1], /۵۲٫۵ میلی‌گرم/);
  assert.match(row.compositionFa[2], /استانداردسازی.*جداگانه نیست/);
  assert.match(row.storageFa!, /۱۴ روز پس از اولین بازکردن/);
  assert.doesNotMatch(row.storageFa!, /یخچال|۲۵ درجه/);
  assert.equal(row.labelPopulationFa, null);
  assert.equal(row.handlingFa, null);
  assert.match(row.distinctionFa!, /هاروی ۱۴۵ میلی‌لیتری.*تعمیم داده نمی‌شود/);
});
