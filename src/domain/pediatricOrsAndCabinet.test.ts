import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePediatricDehydration } from './pediatricOrsEngine.ts';
import {
  auditHomeMedicineCabinet,
  createHomeCabinetItem,
} from './homeMedicineCabinet.ts';
import { createTrackedSuspensionBottle } from './suspensionDiscardTracker.ts';
import { buildClinicVisitSheet } from './clinicVisitSheetBuilder.ts';
import type { PharmacyClinicSummaryData } from './pharmacyClinicSummary.ts';

test('evaluatePediatricDehydration classifies WHO Plan A, Plan B, and Urgent Red Flag accurately', () => {
  // Plan A (No dehydration)
  const planA = evaluatePediatricDehydration({
    weightKg: 12,
    ageUnder2Years: true,
    wetDiapersLast8Hours: 2,
    vomitingEpisodes24h: 0,
    diarrheaEpisodes24h: 2,
    selectedSigns: [],
  });
  assert.equal(planA.tier, 'NO_DEHYDRATION');
  assert.equal(planA.planCode, 'WHO_PLAN_A');
  assert.match(planA.perEpisodeReplacementFa, /۵۰ تا ۱۰۰/);

  // Plan B (Mild-to-moderate, 12 kg -> 600..900 mL over 4h)
  const planB = evaluatePediatricDehydration({
    weightKg: 12,
    ageUnder2Years: false,
    wetDiapersLast8Hours: 1,
    vomitingEpisodes24h: 3,
    diarrheaEpisodes24h: 4,
    selectedSigns: ['no_tears_dry_mouth'],
  });
  assert.equal(planB.tier, 'MILD_MODERATE');
  assert.equal(planB.planCode, 'WHO_PLAN_B');
  assert.equal(planB.fourHourMinMl, 600);
  assert.equal(planB.fourHourMaxMl, 900);
  assert.ok(planB.syringeSipMlEvery5Min !== null && planB.syringeSipMlEvery5Min >= 5);

  // Severe Red Flag (lethargy or zero wet diapers + sunken eyes)
  const urgent = evaluatePediatricDehydration({
    weightKg: 8,
    ageUnder2Years: true,
    wetDiapersLast8Hours: 0,
    vomitingEpisodes24h: 4,
    diarrheaEpisodes24h: 5,
    selectedSigns: ['sunken_eyes_or_fontanelle'],
  });
  assert.equal(urgent.tier, 'SEVERE_RED_FLAG');
  assert.equal(urgent.planCode, 'ER_URGENT');
  assert.ok(urgent.redFlagReasonsFa.length > 0);
});

test('homeMedicineCabinet detects expired boxes, PAO expiry, and critical/hidden ingredient overlaps', () => {
  const nowMs = new Date(2026, 11, 4, 12, 0, 0).getTime(); // 1405/09/13

  // Unconfirmed label must be rejected
  assert.equal(
    createHomeCabinetItem({
      productNameFa: 'استامینوفن',
      ingredientGroup: 'acetaminophen',
      expiryJalaliYear: 1406,
      expiryJalaliMonth: 6,
      isOpened: false,
      labelConfirmed: false,
    }),
    null,
  );

  const acet1 = createHomeCabinetItem({
    id: 'a1',
    productNameFa: 'شربت استامینوفن ۱۲۰/۵',
    ingredientGroup: 'acetaminophen',
    expiryJalaliYear: 1407,
    expiryJalaliMonth: 6,
    isOpened: true,
    openedAtEpochMs: nowMs - 10 * 86_400_000,
    paoDaysAfterOpening: 90,
    labelConfirmed: true,
  })!;

  const coldCombo = createHomeCabinetItem({
    id: 'c1',
    productNameFa: 'شربت سرماخوردگی ترکیبی',
    ingredientGroup: 'cold_combination',
    expiryJalaliYear: 1407,
    expiryJalaliMonth: 6,
    isOpened: false,
    labelConfirmed: true,
  })!;

  const vitD = createHomeCabinetItem({
    id: 'd1',
    productNameFa: 'قطره ویتامین D3',
    ingredientGroup: 'vitamin_d3',
    expiryJalaliYear: 1407,
    expiryJalaliMonth: 1,
    isOpened: false,
    labelConfirmed: true,
  })!;

  const multi = createHomeCabinetItem({
    id: 'm1',
    productNameFa: 'مولتی‌ویتامین کودک',
    ingredientGroup: 'multivitamin',
    expiryJalaliYear: 1407,
    expiryJalaliMonth: 1,
    isOpened: false,
    labelConfirmed: true,
  })!;

  const expiredBox = createHomeCabinetItem({
    id: 'e1',
    productNameFa: 'شربت منقضی قدیمی',
    ingredientGroup: 'ibuprofen',
    expiryJalaliYear: 1405,
    expiryJalaliMonth: 6, // 1405/06 < 1405/09 -> expired!
    isOpened: false,
    labelConfirmed: true,
  })!;

  const expiredPao = createHomeCabinetItem({
    id: 'p1',
    productNameFa: 'قطره بازشده قدیمی',
    ingredientGroup: 'topical_or_saline',
    expiryJalaliYear: 1408,
    expiryJalaliMonth: 1,
    isOpened: true,
    openedAtEpochMs: nowMs - 40 * 86_400_000,
    paoDaysAfterOpening: 30,
    labelConfirmed: true,
  })!;

  const audit = auditHomeMedicineCabinet(
    [acet1, coldCombo, vitD, multi, expiredBox, expiredPao],
    nowMs,
  );
  assert.equal(audit.expiredCount, 2);
  assert.equal(audit.criticalOverlapCount, 1);
  assert.ok(audit.overlaps.some((o) => o.id === 'overlap_acetaminophen'));
  assert.ok(audit.overlaps.some((o) => o.id === 'overlap_vitamin_d3'));
});

test('buildClinicVisitSheet aggregates suspensions, cabinet overlaps, ORS, and strictly escapes HTML', () => {
  const nowMs = new Date(2026, 11, 4, 12, 0, 0).getTime();
  const baseSummary: PharmacyClinicSummaryData = {
    childAliasFa: 'علی <script>alert(1)</script>',
    ageLabelFa: '۲ سال',
    weightLabelFa: '۱۲ کیلوگرم',
    allergiesFa: 'ندارد',
    currentMedsFa: 'ثبت‌نشده',
    latestFeverLabelFa: '۳۸.۵ درجه',
    peakFeverLabelFa: '۳۸.۸ درجه',
    recentDosesSummaryFa: ['استامینوفن (۵ سی‌سی)'],
    nextSafeDoseLinesFa: [],
    redFlagNoticeFa: null,
    plainTextFa: 'خلاصه پایه کودک',
  };

  const susp = createTrackedSuspensionBottle({
    id: 's1',
    drugNameFa: 'کوآموکسی‌کلاو ۳۱۲',
    mixedAtEpochMs: nowMs - 2 * 86_400_000,
    shelfLifeDays: 7,
    storageMode: 'fridge',
    leafletConfirmed: true,
    checklistCompleted: true,
  })!;

  const ors = evaluatePediatricDehydration(
    {
      weightKg: 12,
      ageUnder2Years: false,
      wetDiapersLast8Hours: 1,
      vomitingEpisodes24h: 3,
      diarrheaEpisodes24h: 4,
      selectedSigns: [],
    },
    nowMs,
  );

  const sheet = buildClinicVisitSheet({
    summary: baseSummary,
    suspensions: [susp],
    cabinetItems: [],
    latestOrs: ors,
    nowMs,
  });

  assert.equal(sheet.generatedJalaliFa, '۱۳ آذر ۱۴۰۵');
  assert.equal(sheet.suspensionLinesFa.length, 1);
  assert.ok(sheet.fullPlainTextFa.includes('کوآموکسی‌کلاو ۳۱۲'));
  assert.ok(sheet.fullPlainTextFa.includes('ارزیابی کم‌آبی و ORS امروز'));
  assert.equal(sheet.printableHtmlFa.includes('<script>alert(1)</script>'), false);
  assert.ok(sheet.printableHtmlFa.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});
