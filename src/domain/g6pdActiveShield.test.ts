import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACUTE_HEMOLYSIS_RED_FLAGS_FA,
  auditCabinetForG6pd,
  evaluateG6pdQuery,
} from './g6pdActiveShield.ts';
import { createHomeCabinetItem } from './homeMedicineCabinet.ts';
import { buildClinicVisitSheet } from './clinicVisitSheetBuilder.ts';
import type { PharmacyClinicSummaryData } from './pharmacyClinicSummary.ts';

test('evaluateG6pdQuery classifies CPIC high-risk drugs, household triggers, caution, and fail-closed unknown', () => {
  assert.equal(evaluateG6pdQuery('داپسون').tier, 'HIGH_AVOID');
  assert.equal(evaluateG6pdQuery('Methylene Blue').tier, 'HIGH_AVOID');
  assert.equal(evaluateG6pdQuery('باقلا').tier, 'HOUSEHOLD_TRIGGER_AVOID');
  assert.equal(evaluateG6pdQuery('نفتالین').tier, 'HOUSEHOLD_TRIGGER_AVOID');
  assert.equal(evaluateG6pdQuery('حنا').tier, 'HOUSEHOLD_TRIGGER_AVOID');
  assert.equal(evaluateG6pdQuery('نیتروفورانتوئین').tier, 'CAUTION_REGIMEN_DEPENDENT');
  assert.equal(evaluateG6pdQuery('آسپرین').tier, 'CAUTION_REGIMEN_DEPENDENT');
  assert.equal(evaluateG6pdQuery('کوتریموکسازول').tier, 'CPIC_LOW_TO_NO_REVIEW');
  assert.equal(evaluateG6pdQuery('استامینوفن').tier, 'STANDARD_ANTIPYRETIC_USUAL_DOSE');

  // Fail-closed unknown medication must never be marked safe
  const unknown = evaluateG6pdQuery('شربت ناشناخته تستی');
  assert.equal(unknown.tier, 'UNKNOWN_REQUIRE_REVIEW');
  assert.match(unknown.guidanceFa, /به معنی بی‌خطر بودن آن در فاویسم نیست/);
  assert.equal(ACUTE_HEMOLYSIS_RED_FLAGS_FA.length, 4);
});

test('unreviewed fragments, brands and combinations cannot inherit a G6PD result', () => {
  for (const q of ['para', 'ras', 'Asacol', 'sulfasalazine', 'acetaminophen + unknown',
    'acetaminophen / ibuprofen', 'dapsone + ibuprofen', 'شربت کوتریموکسازول فارابی']) {
    const result = evaluateG6pdQuery(q);
    assert.equal(result.matchedEntry, null, q);
    assert.equal(result.tier, 'UNKNOWN_REQUIRE_REVIEW', q);
  }
  assert.equal(evaluateG6pdQuery('قرص داپسون').tier, 'HIGH_AVOID');
  assert.equal(evaluateG6pdQuery('شربت کوتریموکسازول').tier, 'CPIC_LOW_TO_NO_REVIEW');
});

test('auditCabinetForG6pd scans cabinet bottles only when G6PD shield is enabled', () => {
  const items = [
    createHomeCabinetItem({
      id: 'i1',
      productNameFa: 'شربت کوتریموکسازول',
      ingredientGroup: 'other',
      expiryJalaliYear: 1407,
      expiryJalaliMonth: 6,
      isOpened: false,
      labelConfirmed: true,
    })!,
    createHomeCabinetItem({
      id: 'i2',
      productNameFa: 'شربت سرماخوردگی کودکان',
      ingredientGroup: 'cold_combination',
      expiryJalaliYear: 1407,
      expiryJalaliMonth: 6,
      isOpened: false,
      labelConfirmed: true,
    })!,
    createHomeCabinetItem({
      id: 'i3',
      productNameFa: 'قرص داپسون',
      ingredientGroup: 'other',
      expiryJalaliYear: 1407,
      expiryJalaliMonth: 6,
      isOpened: false,
      labelConfirmed: true,
    })!,
  ];

  // Disabled -> zero flags
  assert.equal(auditCabinetForG6pd(items, false).length, 0);

  // Enabled -> catches critical dapsone + warning co-trimoxazole & cold combination
  const flags = auditCabinetForG6pd(items, true);
  assert.equal(flags.length, 3);
  assert.equal(flags.filter((f) => f.severity === 'critical').length, 1);
  assert.ok(flags.some((f) => f.itemId === 'i3' && f.severity === 'critical'));
  const unknown = {...items[0], id: 'unknown', productNameFa: 'acetaminophen + unknown'};
  const unknownFlag = auditCabinetForG6pd([unknown], true)[0];
  assert.equal(unknownFlag.severity, 'warning');
  assert.match(unknownFlag.titleFa, /هنوز تطبیق نشده/);
  assert.deepEqual(auditCabinetForG6pd([unknown], false), []);
});

test('buildClinicVisitSheet includes prominent G6PD alert in plain text and HTML when enabled', () => {
  const baseSummary: PharmacyClinicSummaryData = {
    childAliasFa: 'آراد',
    ageLabelFa: '۳ سال',
    weightLabelFa: '۱۴ کیلوگرم',
    allergiesFa: 'ندارد',
    currentMedsFa: 'ثبت‌نشده',
    latestFeverLabelFa: '۳۸ درجه',
    peakFeverLabelFa: null,
    recentDosesSummaryFa: [],
    nextSafeDoseLinesFa: [],
    redFlagNoticeFa: null,
    plainTextFa: 'خلاصه پایه',
  };

  const withoutShield = buildClinicVisitSheet({
    summary: baseSummary,
    suspensions: [],
    cabinetItems: [],
    latestOrs: null,
    g6pdShieldEnabled: false,
  });
  assert.equal(withoutShield.g6pdWarningFa, null);

  const withShield = buildClinicVisitSheet({
    summary: baseSummary,
    suspensions: [],
    cabinetItems: [],
    latestOrs: null,
    g6pdShieldEnabled: true,
  });
  assert.ok(withShield.g6pdWarningFa);
  assert.ok(withShield.fullPlainTextFa.includes('G6PD'));
  assert.ok(withShield.printableHtmlFa.includes('هشدار حیاتی فاویسم (G6PD)'));
});
