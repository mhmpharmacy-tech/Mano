import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildClinicalVisitSheet,
  classifyAllergies,
  containsG6pdSignal,
} from './clinicalVisitSheetEngine.ts';
import { buildTimelineSnapshot } from './feverDoseTimelineEngine.ts';
import type { ChildProfile } from './models.ts';

const NOW = new Date('2026-12-20T15:00:00').getTime();

function makeProfile(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'c1',
    aliasFa: 'آراد',
    ageBand: 'TODDLER_1_3Y',
    ageMonthsExact: 18,
    sex: 'boy',
    birthDateOrAgeFa: '۱۸ ماه',
    weightKgText: '11.2',
    allergiesFa: 'پنی‌سیلین، تخم‌مرغ',
    currentMedsFa: 'قطره ویتامین D',
    updatedAtLabelFa: 'امروز',
    ...overrides,
  };
}

test('G6PD auto-detection locks confirmed_deficient when allergy/meds text mentions favism', () => {
  assert.equal(containsG6pdSignal('حساسیت به باقلا و فاویسم'), true);
  assert.equal(containsG6pdSignal('G6PD deficiency'), true);
  assert.equal(containsG6pdSignal('بدون مورد خاص'), false);

  const sheet = buildClinicalVisitSheet({
    profile: makeProfile({ allergiesFa: 'فاویسم (کمبود G6PD)' }),
    g6pdStatus: 'none_reported',
    timelineSnapshot: buildTimelineSnapshot([], [], NOW),
    nowMs: NOW,
  });
  assert.equal(sheet.g6pdStatusEffective, 'confirmed_deficient');
  assert.equal(sheet.g6pdAutoDetectedFromText, true);
  assert.equal(sheet.g6pdBadge.tone, 'critical_danger');
  assert.equal(sheet.printableDocument.badgeFa, 'هشدار G6PD فعال');
});

test('allergy classification distinguishes unknown, none reported, and itemized list', () => {
  assert.deepEqual(classifyAllergies(''), { status: 'unknown_verify', items: [] });
  assert.deepEqual(classifyAllergies('ندارد'), { status: 'none_reported', items: [] });
  assert.deepEqual(classifyAllergies('پنی‌سیلین، بادام زمینی'), {
    status: 'reported',
    items: ['پنی‌سیلین', 'بادام زمینی'],
  });
});

test('visit sheet aggregates red flag, doses, labs, scans, and avoids 115 mentions', () => {
  const snapshot = buildTimelineSnapshot(
    [
      {
        id: 't1',
        tempCelsius: 39.4,
        timestampMs: NOW - 20 * 60_000,
        timeLabelFa: '14:40',
        siteFa: 'زیر بغل',
        caregiverFa: 'مادر',
        noteFa: '',
      },
    ],
    [
      {
        id: 'd1',
        timestampMs: NOW - 60 * 60_000,
        givenAtLabelFa: '14:00',
        medicationSlug: 'acetaminophen',
        medicationNameFa: 'شربت استامینوفن',
        dosageFormFa: '120 mg / 5 mL',
        volumeMlText: '4.5 mL',
        noteFa: '',
      },
    ],
    NOW,
  );
  const sheet = buildClinicalVisitSheet({
    profile: makeProfile(),
    g6pdStatus: 'unknown',
    timelineSnapshot: snapshot,
    recentVisitDrafts: [
      { id: 'v1', titleFa: 'سوال از پزشک', draftTextFa: 'آیا نیاز به آزمایش ادرار است؟', createdAtLabelFa: 'امروز' },
    ],
    nowMs: NOW,
  });
  assert.ok(sheet.activeRedFlagTitleFa?.includes('تب بالا'));
  assert.equal(sheet.recentDoseLinesFa.length, 1);
  assert.equal(sheet.consultationNoteLinesFa.length, 1);
  assert.ok(!sheet.plainTextFa.includes('۱۱۵'));
  assert.ok(!sheet.plainTextFa.includes('115'));
});

test('visit sheet picks newest growth and head circumference from newest-first array', () => {
  const sheet = buildClinicalVisitSheet({
    profile: makeProfile({ weightKgText: '' }),
    g6pdStatus: 'unknown',
    timelineSnapshot: buildTimelineSnapshot([], [], NOW),
    growthMeasurements: [
      {
        id: 'hc-new',
        metricId: 'head_circumference_for_age',
        sex: 'boy',
        ageMonths: 12,
        measuredValue: 46.1,
        zScore: 0.0,
        percentile: 50,
        bandLabelFa: 'محدوده معمول (میانه)',
        recordedAtLabelFa: 'امروز',
      },
      {
        id: 'w-new',
        metricId: 'weight_for_age',
        sex: 'boy',
        ageMonths: 12,
        measuredValue: 9.8,
        zScore: 0.2,
        percentile: 58,
        bandLabelFa: 'محدوده معمول (میانه)',
        recordedAtLabelFa: 'امروز',
      },
      {
        id: 'w-old',
        metricId: 'weight_for_age',
        sex: 'boy',
        ageMonths: 6,
        measuredValue: 7.4,
        zScore: -0.4,
        percentile: 34,
        bandLabelFa: 'محدوده معمول (میانه)',
        recordedAtLabelFa: '۶ ماه پیش',
      },
    ],
    nowMs: NOW,
  });

  assert.ok(sheet.weightDisplayFa.includes('۹٫۸'));
  assert.ok(sheet.headCircumferenceDisplayFa.includes('۴۶٫۱'));
  assert.equal(sheet.growthSummaryLinesFa.length, 3);
  assert.ok(sheet.growthSummaryLinesFa[0].includes('دور سر'));
  assert.ok(sheet.plainTextFa.includes('۴۶٫۱'));
});

