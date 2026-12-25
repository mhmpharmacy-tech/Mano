import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FORMULA_UNIVERSAL_SAFETY_RULES_FA,
  PEDIATRIC_SUSPENSION_GUIDES,
  VERIFIED_INFANT_FORMULA_MATRIX,
  recommendFormulaGroupByAgeMonths,
} from '../data/pediatricSuspensionsAndFormulas.ts';
import {
  OFFLINE_EMERGENCY_PROTOCOLS,
  buildEmergencyChildSummaryTextFa,
} from '../data/offlineEmergencyGuide.ts';
import { buildTimelineSnapshot } from '../domain/feverDoseTimelineEngine.ts';

test('PEDIATRIC_SUSPENSION_GUIDES covers core Iranian pediatric suspensions and fridge shelf-life rules', () => {
  assert.equal(PEDIATRIC_SUSPENSION_GUIDES.length, 6);

  const ids = new Set(PEDIATRIC_SUSPENSION_GUIDES.map((g) => g.id));
  for (const expected of [
    'susp_amoxicillin',
    'susp_co_amoxiclav',
    'susp_azithromycin',
    'susp_cefixime',
    'susp_antipyretics',
    'susp_cetirizine_ketotifen',
  ]) {
    assert.ok(ids.has(expected), `Missing suspension guide: ${expected}`);
  }

  const coAmox = PEDIATRIC_SUSPENSION_GUIDES.find((g) => g.id === 'susp_co_amoxiclav');
  assert.ok(coAmox);
  assert.ok(coAmox.concentrationsFa.length >= 4, 'Co-Amoxiclav must list 156/228/312/457 strengths');
  assert.ok(coAmox.openedShelfLifeFa.includes('۷ روز') && coAmox.openedShelfLifeFa.includes('۱۰ روز') && coAmox.openedShelfLifeFa.includes('یخچال'));
  assert.ok(coAmox.concentrationsFa.every(s=>s.includes('+')));
  assert.ok(coAmox.concentrationsFa.every(s=>!s.includes('هر ۱۲ ساعت')));

  const azithro = PEDIATRIC_SUSPENSION_GUIDES.find((g) => g.id === 'susp_azithromycin');
  assert.ok(azithro);
  assert.ok(azithro.openedShelfLifeFa.includes('دمای اتاق'));

  const cetirizine = PEDIATRIC_SUSPENSION_GUIDES.find((g) => g.id === 'susp_cetirizine_ketotifen');
  assert.ok(cetirizine);
  assert.ok(cetirizine.concentrationAlertFa.includes('۱۰'));
});

test('VERIFIED_INFANT_FORMULA_MATRIX distinguishes 0-6m, 6-12m, 12m+, AR/Comfort and HA/LF/Soy', () => {
  assert.equal(VERIFIED_INFANT_FORMULA_MATRIX.length, 5);
  assert.equal(FORMULA_UNIVERSAL_SAFETY_RULES_FA.length >= 4, true);

  assert.equal(recommendFormulaGroupByAgeMonths(2), 'stage_1_0_6m');
  assert.equal(recommendFormulaGroupByAgeMonths(8), 'stage_2_6_12m');
  assert.equal(recommendFormulaGroupByAgeMonths(15), 'stage_3_12m_plus');
  assert.equal(recommendFormulaGroupByAgeMonths(null), null);

  const specialtyAllergy = VERIFIED_INFANT_FORMULA_MATRIX.find((f) => f.id === 'specialty_allergy_lf_soy');
  assert.ok(specialtyAllergy?.requiresClinicianOrder);
});

test('OFFLINE_EMERGENCY_PROTOCOLS provides 4 deterministic offline protocols and child emergency summary', () => {
  assert.equal(OFFLINE_EMERGENCY_PROTOCOLS.length, 4);

  const choking = OFFLINE_EMERGENCY_PROTOCOLS.find((p) => p.id === 'emg_choking_age_split');
  assert.ok(choking);
  const infant = choking.immediateDoFa.find((line) => line.includes('زیر ۱ سال'));
  const child = choking.immediateDoFa.find((line) => line.includes('یک‌ساله یا بزرگ‌تر'));
  for (const instruction of [infant, child]) {
    assert.ok(instruction);
    assert.match(instruction, /فوراً با ۱۱۵ تماس بگیرید/);
    assert.match(instruction, /اپراتور/);
  }
  assert.doesNotMatch(choking.immediateDoFa.join(' '), /دو انگشت|هایملیخ/);
  const seizure = OFFLINE_EMERGENCY_PROTOCOLS.find((p) => p.titleFa.includes('تشنج'));
  assert.ok(seizure);
  assert.ok(seizure.immediateDoFa.some((line) => /اولین تشنج.*فوراً با ۱۱۵ تماس بگیرید.*منتظر ۵ دقیقه نمانید/.test(line)));
  assert.ok(choking.neverDoFa.some((line) => line.includes('کور')));

  const snapshot = buildTimelineSnapshot([], [], Date.now());
  const text = buildEmergencyChildSummaryTextFa({
    childProfile: {
      id: 'demo_child',
      aliasFa: 'آراد',
      ageBand: 'TODDLER_1_3Y',
      ageMonthsExact: 18,
      birthDateOrAgeFa: '۱۸ ماه',
      weightKgText: '9.5',
      allergiesFa: 'ندارد',
      currentMedsFa: 'قطره ویتامین D',
      updatedAtLabelFa: 'امروز',
    },
    birthDateEpochMs: null,
    timelineSnapshot: snapshot,
  });

  assert.ok(!text.includes('۱۱۵'));
  assert.ok(text.includes('اورژانس'));
  assert.ok(text.includes('آراد'));
  assert.ok(text.includes('۹٫۵') || text.includes('۹.۵') || text.includes('9.5'));
});

test('formula safety guidance distinguishes public-health recommendations from exact labels', () => {
  const guidance = FORMULA_UNIVERSAL_SAFETY_RULES_FA.join(' ');
  assert.doesNotMatch(guidance,/۴۰ درجه|سرپُر|۳ تا ۴ هفته/);
  assert.match(guidance,/استریل نیست/);
  assert.match(guidance,/۷۰ درجه/);
  assert.match(guidance,/زیر ۲ ماه، نارس یا دارای ضعف ایمنی/);
  assert.match(guidance,/۲ ساعت پس از تهیه و ۱ ساعت پس از شروع تغذیه/);
  assert.match(guidance,/۲۴ ساعت/);
  assert.match(guidance,/ابتدا حجم دقیق آب/);
  for(const g of VERIFIED_INFANT_FORMULA_MATRIX) assert.doesNotMatch(g.preparationRuleFa,/۴۰°C|هر ۳۰ mL|۳–۴ هفته/);
});

test('antibiotic reconstitution and stability are product-specific rather than guessed from generic drug',()=>{
  for(const id of ['susp_amoxicillin','susp_co_amoxiclav','susp_azithromycin','susp_cefixime']){
    const g=PEDIATRIC_SUSPENSION_GUIDES.find(x=>x.id===id)!;
    assert.match(g.reconstitutionFa,/حجم نهایی بطری برابر حجم آب افزودنی نیست/);
    assert.match(g.openedShelfLifeFa,/برچسب/);
    assert.doesNotMatch(g.reconstitutionFa,/تا خط نشانه/);
  }
  assert.match(PEDIATRIC_SUSPENSION_GUIDES.find(g=>g.id==='susp_amoxicillin')!.openedShelfLifeFa,/یخچال ترجیحی، نه الزامی/);
});
