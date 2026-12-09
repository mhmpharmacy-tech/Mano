import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClinicVisitSheet,
  buildFeverTrendSvg,
} from './clinicVisitSheetBuilder.ts';
import {
  recommendCheckpointWindow,
  summarizeWindowCheckpoints,
} from './developmentalCheckpoints.ts';
import {
  VERIFICATION_REGISTER_METRICS,
  buildVerificationAuditDigestFa,
  filterMedicationVerificationAudit,
} from './medicationVerificationAudit.ts';
import { buildPharmacyClinicSummary, type PharmacyClinicSummaryData } from './pharmacyClinicSummary.ts';
import type { ChildProfile, TimelineDosePoint, TimelineTempPoint } from './models.ts';

function sampleSummary(alias = 'مهدیار'): PharmacyClinicSummaryData {
  return {
    childAliasFa: alias,
    ageLabelFa: '۲ سال و ۶ ماه',
    weightLabelFa: '۱۳ کیلوگرم',
    allergiesFa: 'ندارد',
    currentMedsFa: 'ثبت‌نشده',
    latestFeverLabelFa: '۳۸٫۴ درجه · ۱۴:۰۰ (زیر بغل)',
    peakFeverLabelFa: '۳۸٫۹ درجه',
    recentDosesSummaryFa: ['استامینوفن ۱۰۰ (۴٫۵ میلی‌لیتر)'],
    nextSafeDoseLinesFa: [],
    redFlagNoticeFa: null,
    plainTextFa: 'خلاصه پایه کودک برای بررسی پزشک',
  };
}

test('buildFeverTrendSvg renders vector temperature chart with thresholds and handles empty input', () => {
  assert.equal(buildFeverTrendSvg([], 24), '');

  const nowMs = Date.UTC(2026, 11, 8, 12, 0, 0);
  const points: TimelineTempPoint[] = [
    {
      id: 't1',
      tempCelsius: 37.6,
      timestampMs: nowMs - 8 * 3_600_000,
      timeLabelFa: '۰۴:۰۰',
      siteFa: 'زیر بغل',
      caregiverFa: 'مادر',
      noteFa: '',
    },
    {
      id: 't2',
      tempCelsius: 39.2,
      timestampMs: nowMs - 2 * 3_600_000,
      timeLabelFa: '۱۰:۰۰',
      siteFa: 'زیر بغل',
      caregiverFa: 'مادر',
      noteFa: '',
    },
  ];

  const svg = buildFeverTrendSvg(points, 72);
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('<polyline'));
  assert.ok(svg.includes('۳۸°'));
  assert.ok(svg.includes('۳۹°'));
  assert.ok(svg.includes('نمودار روند تب ۷۲ ساعت اخیر'));
});

test('buildClinicVisitSheet filters 24h vs 72h, toggles sections, escapes HTML, and includes developmental alert', () => {
  const nowMs = Date.UTC(2026, 11, 8, 12, 0, 0);
  const tempPoints: TimelineTempPoint[] = [
    {
      id: 't_old_48h',
      tempCelsius: 39.4,
      timestampMs: nowMs - 48 * 3_600_000,
      timeLabelFa: 'دوهفتگی/۴۸س',
      siteFa: 'زیر بغل <script>alert(2)</script>',
      caregiverFa: 'پدر',
      noteFa: '',
    },
    {
      id: 't_recent_6h',
      tempCelsius: 38.1,
      timestampMs: nowMs - 6 * 3_600_000,
      timeLabelFa: '۰۶:۰۰',
      siteFa: 'زیر بغل',
      caregiverFa: 'مادر',
      noteFa: '',
    },
  ];

  const dosePoints: TimelineDosePoint[] = [
    {
      id: 'd_old_50h',
      medicationSlug: 'acetaminophen',
      medicationNameFa: 'استامینوفن قدیمی',
      dosageFormFa: 'شربت',
      volumeMlText: '۵ سی‌سی',
      timestampMs: nowMs - 50 * 3_600_000,
      givenAtLabelFa: '۱۰:۰۰',
      caregiverFa: 'پدر',
      noteFa: '',
    },
    {
      id: 'd_recent_5h',
      medicationSlug: 'acetaminophen',
      medicationNameFa: 'استامینوفن جدید',
      dosageFormFa: 'شربت',
      volumeMlText: '۵ سی‌سی',
      timestampMs: nowMs - 5 * 3_600_000,
      givenAtLabelFa: '۰۷:۰۰',
      caregiverFa: 'مادر',
      noteFa: '',
    },
  ];

  const win24 = recommendCheckpointWindow(24);
  const devSummary = summarizeWindowCheckpoints(win24, {
    statuses: {
      [win24.items[0].id]: 'OBSERVED',
      [win24.items[1].id]: 'DISCUSS_WITH_DOCTOR',
    },
    regressionConcern: true,
    parentNotesFa: 'یادداشت <script>xss</script>',
  });

  const bundle24 = buildClinicVisitSheet({
    summary: sampleSummary('آراد <script>bad()</script>'),
    suspensions: [],
    cabinetItems: [],
    latestOrs: null,
    nowMs,
    tempPoints,
    dosePoints,
    developmentalSummary: devSummary,
    options: {
      timeWindowHours: 24,
      includeFeverAndDoses: true,
      includeDevelopmentalChecklist: true,
    },
  });

  assert.equal(bundle24.windowHours, 24);
  assert.ok(bundle24.feverCurveSvg.includes('<svg'));
  assert.ok(bundle24.printableHtmlFa.includes('استامینوفن جدید'));
  assert.equal(bundle24.printableHtmlFa.includes('استامینوفن قدیمی'), false);
  assert.equal(bundle24.fullPlainTextFa.includes('استامینوفن قدیمی'), false);
  assert.ok(bundle24.printableHtmlFa.includes('افت مهارت تکاملی'));
  assert.equal(bundle24.printableHtmlFa.includes('<script>bad()</script>'), false);
  assert.equal(bundle24.printableHtmlFa.includes('<script>xss</script>'), false);

  const bundle72 = buildClinicVisitSheet({
    summary: sampleSummary(),
    suspensions: [],
    cabinetItems: [],
    latestOrs: null,
    nowMs,
    tempPoints,
    dosePoints,
    developmentalSummary: devSummary,
    options: {
      timeWindowHours: 72,
      includeFeverAndDoses: true,
      includeDevelopmentalChecklist: false,
    },
  });

  assert.equal(bundle72.windowHours, 72);
  assert.ok(bundle72.fullPlainTextFa.includes('استامینوفن قدیمی'));
  assert.ok(bundle72.printableHtmlFa.includes('۳۹.۴') || bundle72.printableHtmlFa.includes('۳۹٫۴'));
  assert.equal(bundle72.developmentalSummaryLinesFa.length, 0);
  assert.equal(bundle72.printableHtmlFa.includes('چک‌لیست تکامل سنی پیش از ویزیت'), false);

  const bundleNoFever = buildClinicVisitSheet({
    summary: sampleSummary(),
    suspensions: [],
    cabinetItems: [],
    latestOrs: null,
    nowMs,
    tempPoints,
    dosePoints,
    options: { includeFeverAndDoses: false },
  });
  assert.equal(bundleNoFever.feverCurveSvg, '');
  assert.equal(bundleNoFever.printableHtmlFa.includes('تب و تب‌برهای'), false);
});

test('medicationVerificationAudit enforces role-gated REVIEW_ONLY holds and accurate register metrics', () => {
  assert.equal(VERIFICATION_REGISTER_METRICS.familyMonographsCount, 10);
  assert.equal(VERIFICATION_REGISTER_METRICS.pharmacistKbCount, 30);
  assert.equal(VERIFICATION_REGISTER_METRICS.iranianDossiersCount, 33);
  assert.equal(VERIFICATION_REGISTER_METRICS.provisionalStorageCount, 30);
  assert.equal(VERIFICATION_REGISTER_METRICS.reconstitutionLeafletsPending, 26);
  assert.equal(VERIFICATION_REGISTER_METRICS.reconstitutionTotalSkus, 37);
  assert.equal(VERIFICATION_REGISTER_METRICS.quarantinedWatermarkPhotos, 2);
  assert.equal(VERIFICATION_REGISTER_METRICS.blockedFormulaAssets, 3);

  const all = filterMedicationVerificationAudit('ALL');
  assert.ok(all.length >= 10);

  const holds = filterMedicationVerificationAudit('CONFLICT_HOLD');
  assert.ok(holds.some((item) => item.id === 'audit_fefol_kids_iron_conflict'));
  assert.ok(holds.some((item) => item.id === 'audit_asmavit_identity'));
  assert.ok(holds.some((item) => item.id === 'audit_al110_vs_nan_lf'));
  assert.ok(holds.some((item) => item.id === 'audit_cef_coamox_storage'));
  assert.ok(holds.every((item) => item.publishToFamilyAllowed === false));

  const leafletPending = filterMedicationVerificationAudit('IRAN_LEAFLET_PENDING');
  assert.ok(leafletPending.some((item) => item.id === 'audit_herbal_cough_leaflets'));
  assert.ok(leafletPending.every((item) => item.publishToFamilyAllowed === false));

  const quarantine = filterMedicationVerificationAudit('PHOTO_QUARANTINE');
  assert.equal(quarantine.length, 2);
  assert.ok(quarantine.every((item) => item.publishToFamilyAllowed === false));

  const digest = buildVerificationAuditDigestFa();
  assert.ok(digest.includes('محدود به داروساز'));
  assert.ok(digest.includes('Fefol Kids'));
  assert.ok(digest.includes('26/37'));
});

test('buildPharmacyClinicSummary and buildClinicVisitSheet include and escape pastMedicalHistoryFa', () => {
  const profile: ChildProfile = {
    id: 'child_1',
    aliasFa: 'مهراد',
    ageBand: 'TODDLER_1_3Y',
    ageMonthsExact: 18,
    sex: 'boy',
    birthDateOrAgeFa: '',
    birthDateEpochMs: null,
    weightKgText: '11.5',
    allergiesFa: 'پنی‌سیلین، ایبوپروفن (NSAID)',
    pastMedicalHistoryFa: 'تشنج تب‌دار قبلی <script>xss()</script>',
    currentMedsFa: 'قطره آهن سیدرال',
    updatedAtLabelFa: 'الان',
  };
  const summary = buildPharmacyClinicSummary({
    childProfile: profile,
    birthDateEpochMs: null,
    timelineSnapshot: {
      tempPoints: [],
      dosePoints: [],
      peakTemp24h: null,
      acetaminophenStatus: {
        medFamilyLabelFa: 'استامینوفن',
        dosesLast24h: 0,
        maxDoses24h: 4,
        nextSafeDoseTimeLabelFa: null,
        statusMessageFa: '',
        recordedMass: { status: 'none', mg: null, labelFa: '' },
        recordedWeightMass: { status: 'none', mgPerKg: null, labelFa: '' },
      },
      ibuprofenStatus: {
        medFamilyLabelFa: 'ایبوپروفن',
        dosesLast24h: 0,
        maxDoses24h: 3,
        nextSafeDoseTimeLabelFa: null,
        statusMessageFa: '',
        recordedMass: { status: 'none', mg: null, labelFa: '' },
        recordedWeightMass: { status: 'none', mgPerKg: null, labelFa: '' },
      },
    },
  });

  assert.ok(summary.pastMedicalHistoryFa?.includes('تشنج تب‌دار قبلی'));
  assert.ok(summary.plainTextFa.includes('سابقه بیماری‌های قبلی: تشنج تب‌دار قبلی'));

  const sheet = buildClinicVisitSheet({
    summary,
    suspensions: [],
    cabinetItems: [],
    latestOrs: null,
    options: { includeFeverAndDoses: false, includeDevelopmentalChecklist: false },
  });
  assert.ok(sheet.fullPlainTextFa.includes('سابقه بیماری‌های قبلی: تشنج تب‌دار قبلی'));
  assert.ok(sheet.printableHtmlFa.includes('سابقه بیماری‌های قبلی'));
  assert.equal(sheet.printableHtmlFa.includes('<script>xss()</script>'), false);
});

