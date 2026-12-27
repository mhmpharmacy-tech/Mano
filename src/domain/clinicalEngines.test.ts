import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FeverDoseCalculatorScreen } from '../screens/FeverDoseCalculatorScreen.tsx';
import { SymptomNavigatorScreen } from '../screens/SymptomNavigatorScreen.tsx';
import { ManoProvider } from '../state/ManoStore.tsx';

import { parseClinicalDecimal } from './clinicalNumberInput.ts';
import { normalizePersian, scoreMatch, toAsciiDigits, toPersianDigits } from './persianNormalizer.ts';
import { ageBandFromMonths, evaluateTriage } from './triageEngine.ts';
import {
  calculateFeverDose,
  evaluatePriorDoseConflict,
  evaluateWeightNotices,
  isFormulationAllowedForAge,
} from './feverDoseCalculatorEngine.ts';
import {
  LIQUID_FORMULATIONS,
  evaluateLiquidDose,
  parseAgeMonthsFromText,
} from './liquidDoseVisualizerEngine.ts';
import { evaluateWhoGrowth, interpolateLms } from './whoGrowthStandardsEngine.ts';
import {
  gregorianToJalali,
  jalaliToGregorian,
  parseFlexibleDateToEpochMs,
  resolveVaccineSchedule,
} from './vaccinationScheduleEngine.ts';
import { evaluateMedicationOverlap } from './medicationOverlapEngine.ts';
import { reconcileEditableSyrup, reconcileFromAiPayload, matchCalibratedFormulation } from './syrupConcentrationMatcher.ts';
import { buildTimelineSnapshot, evaluateHighFeverAlert } from './feverDoseTimelineEngine.ts';
import type { MedicationMonograph, SymptomFlow } from './models.ts';

const SAMPLE_FEVER_FLOW: SymptomFlow = {
  id: 'fever',
  titleFa: 'تب کودک',
  shortDescFa: 'ارزیابی تب',
  iconKey: 'thermostat',
  heroImageKey: 'fever',
  redFlags: [
    {
      id: 'seizure',
      labelFa: 'تشنج یا لرزش غیرطبیعی',
      detailFa: '',
      isImmediateEmergency: true,
    },
    {
      id: 'poor_feeding',
      labelFa: 'کاهش شدید شیر خوردن',
      detailFa: '',
      isImmediateEmergency: false,
    },
  ],
  educationalStepsFa: ['مایعات فراوان بدهید'],
  escalationCriteriaFa: ['تداوم بیش از ۷۲ ساعت'],
  avoidActionsFa: ['پاشویه با الکل ممنوع'],
  relatedArticleSlug: 'fever-guide',
  relatedMedicationSlugs: ['acetaminophen-pediatric'],
  sourceIds: [],
  reviewStatus: 'VERIFIED',
};

describe('PersianNormalizer & ClinicalNumberInput', () => {
  it('normalizes Arabic characters and Persian digits', () => {
    assert.equal(normalizePersian('كودك\u200cتب‌دار ۱۲'), 'کودک تب دار 12');
    assert.equal(toAsciiDigits('۱۲۳٫۴'), '123٫4');
    assert.equal(toPersianDigits('12.5'), '۱۲٫۵');
    assert.equal(parseClinicalDecimal('۱۲٫۵'), 12.5);
    assert.equal(parseClinicalDecimal('abc'), null);
  });

  it('scores Persian fuzzy search properly', () => {
    const score = scoreMatch('تب كودك', ['راهنمای تب کودک', 'توصیه خانگی']);
    assert.ok(score > 40);
  });
});

describe('TriageEngine clinical safety gates', () => {
  it('starts triage with no invented age, temperature, duration, self-care, or AI option', () => {
    const markup = renderToStaticMarkup(
      createElement(ManoProvider, { children: createElement(SymptomNavigatorScreen, { initialFlowId: 'fever' }) }),
    );
    assert.match(markup, /data-testid="triage-temp-input"[^>]*value=""/);
    assert.match(markup, /data-testid="triage-duration-input"[^>]*value=""/);
    assert.match(markup, /data-testid="triage-result-NEEDS_TIMELY_REVIEW"/);
    // The symptom navigation has an explicit selected state; clinical age must still be unset.
    const pressedButtons = [...markup.matchAll(/<button\b[^>]*aria-pressed="true"[^>]*>/g)].map(match => match[0]);
    const browseSelection = pressedButtons.filter(button => /data-testid="symptom-category-[^"]+"/.test(button));
    assert.equal(browseSelection.length, 1);
    assert.match(browseSelection[0], /data-testid="symptom-category-all"/);
    const clinicalSelection = pressedButtons.filter(button => !browseSelection.includes(button));
    assert.equal(clinicalSelection.length, 1);
    assert.match(clinicalSelection[0], /data-testid="symptom-flow-btn-fever"/);
    assert.doesNotMatch(markup, /<button\b[^>]*data-testid="triage-age-[^"]+"[^>]*aria-pressed="true"/);
    assert.doesNotMatch(markup, /data-testid="triage-result-GENERAL_EDUCATIONAL"/);
    assert.doesNotMatch(markup, /data-testid="triage-ai-checklist-btn"/);
  });

  it('uses exact neonatal age even when a saved broad age band contradicts it', () => {
    const result = evaluateTriage({
      flow: SAMPLE_FEVER_FLOW,
      ageBand: 'TODDLER_1_3Y',
      ageMonthsExact: 2,
      temperatureCelsius: 38,
      durationHours: 2,
      selectedRedFlagIds: new Set(),
    });
    assert.equal(result.outcome, 'URGENT_EMERGENCY');
    assert.equal(result.canShowSelfCare, false);
    assert.equal(result.triggeredRule.id, 'rule_infant_under_3m_fever_38');
    assert.equal(ageBandFromMonths(2), 'NEWBORN');
    assert.equal(ageBandFromMonths(3), 'INFANT_3_12M');
    assert.equal(ageBandFromMonths(12), 'TODDLER_1_3Y');
  });

  it('withholds home care when age or required measurements are missing', () => {
    for (const input of [
      { ageBand: null, temperatureCelsius: 38.2, durationHours: 12 },
      { ageBand: 'TODDLER_1_3Y' as const, temperatureCelsius: null, durationHours: 12 },
      { ageBand: 'TODDLER_1_3Y' as const, temperatureCelsius: 38.2, durationHours: null },
    ]) {
      const result = evaluateTriage({
        flow: SAMPLE_FEVER_FLOW,
        selectedRedFlagIds: new Set(),
        ...input,
      });
      assert.equal(result.outcome, 'NEEDS_TIMELY_REVIEW');
      assert.equal(result.canShowSelfCare, false);
      assert.equal(result.showPharmacistOption, false);
      assert.equal(result.triggeredRule.id, 'rule_incomplete_input');
    }
  });

  it('keeps urgent flags and extreme temperature ahead of incomplete age information', () => {
    const input = {
      flow: SAMPLE_FEVER_FLOW,
      ageBand: null,
      temperatureCelsius: null,
      durationHours: null,
      selectedRedFlagIds: new Set(['seizure']),
    };
    assert.equal(evaluateTriage(input).outcome, 'URGENT_EMERGENCY');
    assert.equal(evaluateTriage({ ...input, temperatureCelsius: 40.5, selectedRedFlagIds: new Set() }).outcome, 'URGENT_EMERGENCY');
  });

  it('forces urgent emergency and hides self-care for NEWBORN (<3m) with fever >= 38.0°C', () => {
    const res = evaluateTriage({
      flow: SAMPLE_FEVER_FLOW,
      ageBand: 'NEWBORN',
      temperatureCelsius: 38.2,
      durationHours: 2,
      selectedRedFlagIds: new Set(),
      ageMonthsExact: 1,
    });
    assert.equal(res.outcome, 'URGENT_EMERGENCY');
    assert.equal(res.canShowSelfCare, false);
    assert.equal(res.showPharmacistOption, false);
    assert.equal(res.triggeredRule.id, 'rule_infant_under_3m_fever_38');
  });

  it('bypasses self-care immediately on checked critical red flag', () => {
    const res = evaluateTriage({
      flow: SAMPLE_FEVER_FLOW,
      ageBand: 'TODDLER_1_3Y',
      temperatureCelsius: 38.5,
      durationHours: 12,
      selectedRedFlagIds: new Set(['seizure']),
    });
    assert.equal(res.outcome, 'URGENT_EMERGENCY');
    assert.equal(res.canShowSelfCare, false);
    assert.equal(res.triggeredRule.id, 'rule_critical_red_flag_bypass');
  });

  it('shows self-care and pharmacist option when non-urgent toddler has mild short fever', () => {
    const res = evaluateTriage({
      flow: SAMPLE_FEVER_FLOW,
      ageBand: 'TODDLER_1_3Y',
      temperatureCelsius: 38.4,
      durationHours: 10,
      selectedRedFlagIds: new Set(),
      ageMonthsExact: 24,
    });
    assert.equal(res.outcome, 'GENERAL_EDUCATIONAL');
    assert.equal(res.canShowSelfCare, true);
    assert.equal(res.showPharmacistOption, true);
  });
});

describe('FeverDoseCalculatorEngine & LiquidDoseVisualizerEngine', () => {
  it('keeps a fresh calculator blank and locked until actual age and weight are supplied', () => {
    const markup = renderToStaticMarkup(
      createElement(ManoProvider, { children: createElement(FeverDoseCalculatorScreen) }),
    );
    assert.match(markup, /data-testid="dose-age-input"[^>]*value=""/);
    assert.match(markup, /data-testid="dose-weight-input"[^>]*value=""/);
    assert.match(markup, /data-testid="dose-blocked-alert"/);
    assert.doesNotMatch(
      markup,
      /data-testid="(?:dose-label-confirm-checkbox|dose-calculated-result|dose-save-timeline-btn)"/,
    );
  });

  it('does not calculate with missing or invalid measurements or for a two-month-old infant', () => {
    const formulation = LIQUID_FORMULATIONS.ACETAMINOPHEN_SYRUP_120_5;
    for (const [age, weight] of [
      [null, null], [null, 11], [18, null], [18, Number.NaN],
      [18, 0], [18, 2.9], [18, 40.1], [-1, 11], [145, 11], [2, 5],
    ]) {
      const result = evaluateLiquidDose(formulation, age, weight);
      assert.equal(result.isBlocked, true, `age=${age}, weight=${weight}`);
      assert.equal(result.recommendedMl, 0);
    }
  });

  it('blocks home fever dosing under 3 months', () => {
    const res = calculateFeverDose('UNDER_3_MONTHS', LIQUID_FORMULATIONS.ACETAMINOPHEN_DROPS_100, 5.0);
    assert.equal(res.isBlocked, true);
    assert.equal(res.recommendedMl, 0);
  });

  it('locks ibuprofen under 6 months while permitting acetaminophen 3–6m', () => {
    assert.equal(isFormulationAllowedForAge('THREE_TO_SIX_MONTHS', LIQUID_FORMULATIONS.IBUPROFEN_SYRUP_100_5), false);
    assert.equal(isFormulationAllowedForAge('THREE_TO_SIX_MONTHS', LIQUID_FORMULATIONS.ACETAMINOPHEN_DROPS_100), true);
    const ibu = calculateFeverDose('THREE_TO_SIX_MONTHS', LIQUID_FORMULATIONS.IBUPROFEN_SYRUP_100_5, 7.0);
    assert.equal(ibu.isBlocked, true);
  });

  it('calculates safe Acetaminophen 120/5 dose for 11kg toddler over 6 months', () => {
    const res = calculateFeverDose('OVER_6_MONTHS', LIQUID_FORMULATIONS.ACETAMINOPHEN_SYRUP_120_5, 11.0);
    assert.equal(res.isBlocked, false);
    // 11 * 12.5 = 137.5 mg -> /24 = 5.73 mL -> snaps to 5.5 mL (or 6.0 within 110–165mg range)
    assert.ok(res.recommendedMl >= 5.0 && res.recommendedMl <= 6.5);
    assert.equal(res.maxDosesPer24h, 5);
  });

  it('detects prior acetaminophen dose under 4h as hard conflict and high weight drops warning', () => {
    const conflict = evaluatePriorDoseConflict(
      LIQUID_FORMULATIONS.ACETAMINOPHEN_SYRUP_120_5,
      'ACETAMINOPHEN_UNDER_4H',
    );
    assert.equal(conflict.isHardConflict, true);
    const notice = evaluateWeightNotices('OVER_6_MONTHS', 14.0, LIQUID_FORMULATIONS.ACETAMINOPHEN_DROPS_100);
    assert.equal(notice.showDropsToSyrupSuggestion, true);
  });

  it('evaluates Cetirizine age bands and parses Persian age strings', () => {
    const child4y = evaluateLiquidDose(LIQUID_FORMULATIONS.CETIRIZINE_SYRUP_5_5, 48, 16);
    assert.equal(child4y.isBlocked, false);
    assert.equal(child4y.recommendedMl, 2.5);
    const child7y = evaluateLiquidDose(LIQUID_FORMULATIONS.CETIRIZINE_SYRUP_5_5, 84, 24);
    assert.equal(child7y.recommendedMl, 5.0);
    assert.equal(parseAgeMonthsFromText('۲ سال و ۳ ماه'), 27);
  });
});

describe('WhoGrowthStandardsEngine', () => {
  it('computes P50 near WHO newborn boy median (~3.35kg) and handles 24m length/height split', () => {
    const res = evaluateWhoGrowth('weight_for_age', 'boy', 0, 3.3464);
    assert.ok(res);
    assert.ok(Math.abs(res.percentile - 50.0) < 0.5);
    assert.equal(res.needsPediatricReview, false);

    const len23_5 = interpolateLms('height_for_age', 'boy', 23.5);
    const ht24 = interpolateLms('height_for_age', 'boy', 24.0);
    assert.ok(len23_5.m > ht24.m - 0.5); // 24m length table is slightly higher than standing height
  });

  it('evaluates WHO 0–24m head circumference-for-age and rejects ages above 24 months', () => {
    const boy0 = evaluateWhoGrowth('head_circumference_for_age', 'boy', 0, 34.4618);
    assert.ok(boy0);
    assert.ok(Math.abs(boy0.percentile - 50.0) < 0.2);

    const boy12 = evaluateWhoGrowth('head_circumference_for_age', 'boy', 12, 46.0661);
    assert.ok(boy12);
    assert.equal(boy12.zScore, 0);

    const girl0 = evaluateWhoGrowth('head_circumference_for_age', 'girl', 0, 33.8787);
    assert.ok(girl0);
    assert.ok(Math.abs(girl0.percentile - 50.0) < 0.2);

    const girl24 = evaluateWhoGrowth('head_circumference_for_age', 'girl', 24, 47.1822);
    assert.ok(girl24);
    assert.equal(girl24.zScore, 0);

    // Strictly capped at 24 months
    assert.equal(evaluateWhoGrowth('head_circumference_for_age', 'boy', 24.5, 48.5), null);
    assert.equal(evaluateWhoGrowth('head_circumference_for_age', 'girl', 36, 49.0), null);
    // Out-of-range measurements rejected
    assert.equal(evaluateWhoGrowth('head_circumference_for_age', 'boy', 6, 20.0), null);
    assert.equal(evaluateWhoGrowth('head_circumference_for_age', 'boy', 6, 60.0), null);
  });
});

describe('VaccinationScheduleEngine', () => {
  it('does not announce a vaccine deadline without a birth date or explicit due date', () => {
    const now = Date.UTC(2026, 10, 27);
    const unknown = resolveVaccineSchedule([], null, { enabled: true, leadDaysBefore: 3 }, now);
    assert.equal(unknown.nextUpcoming, null);
    assert.equal(unknown.dueSoonCount, 0);
    assert.equal(unknown.overdueCount, 0);
    assert.deepEqual(unknown.dueForReminder, []);

    const customDue = now + 2 * 86_400_000;
    const explicit = resolveVaccineSchedule([
      { vaccineId: unknown.items[0].definition.id, customDueDateEpochMs: customDue, updatedAtMs: now },
    ], null, { enabled: true, leadDaysBefore: 3 }, now);
    assert.equal(explicit.nextUpcoming?.definition.id, unknown.items[0].definition.id);
    assert.equal(explicit.nextUpcoming?.status, 'DUE_SOON');
  });

  it('round-trips Jalali and Gregorian dates and computes overdue/due status', () => {
    const [gy, gm, gd] = jalaliToGregorian(1404, 2, 15);
    const [jy, jm, jd] = gregorianToJalali(gy, gm, gd);
    assert.deepEqual([jy, jm, jd], [1404, 2, 15]);

    const birthMs = parseFlexibleDateToEpochMs('1404/01/01');
    assert.ok(birthMs !== null);
    const sixtyFiveDaysLater = birthMs + 65 * 86_400_000;
    const summary = resolveVaccineSchedule([], birthMs, { enabled: true, leadDaysBefore: 3 }, sixtyFiveDaysLater);
    const twoMonth = summary.items.find((i) => i.definition.id === '2m_pentavalent_opv_rota');
    assert.equal(twoMonth?.status, 'OVERDUE');
  });
});

describe('MedicationOverlapEngine & SyrupConcentrationMatcher', () => {
  it('flags hidden acetaminophen overlap in cold syrups as danger', () => {
    const m1 = { slug: 'acetaminophen-pediatric', nameFa: 'استامینوفن' } as MedicationMonograph;
    const m2 = { slug: 'otc-cough-cold-caution', nameFa: 'شربت سرماخوردگی' } as MedicationMonograph;
    const overlap = evaluateMedicationOverlap(m1, m2);
    assert.equal(overlap.severity, 'danger');
  });

  it('rejects auto-fill when OCR mg/mL disagrees with mgAmount/perMlAmount', () => {
    const rec = reconcileFromAiPayload({
      detectedDrugNameFa: 'شربت استامینوفن',
      activeIngredientKey: 'ACETAMINOPHEN',
      dosageForm: 'SYRUP',
      mgAmount: 120,
      perMlAmount: 5,
      mgPerMl: 100, // inconsistent!
      matchedFormulationId: 'acetaminophen_syrup_120_5',
      confidenceLevel: 'HIGH',
      concentrationDisplayFa: '120 mg / 5 mL',
      safetyNoteFa: '',
      isPediatricFeverOrAllergyLiquid: true,
    });
    assert.equal(rec.confidence, 'LOW');
    assert.equal(rec.canAutoFillSyringe, false);
    assert.equal(rec.matchedFormulation, null);
    assert.equal(rec.dosePreview, null);
    assert.equal(rec.mgAmount, 0);
  });

  it('matches calibrated acetaminophen drops and warns on high concentration', () => {
    const rec = reconcileEditableSyrup({
      drugNameFa: 'قطره استامینوفن',
      ingredientKey: 'ACETAMINOPHEN',
      dosageForm: 'DROPS',
      mgAmount: 100,
      perMlAmount: 1,
      confidence: 'HIGH',
      childProfile: {
        id: 'c1',
        aliasFa: 'آوا',
        ageBand: 'INFANT_3_12M',
        ageMonthsExact: 8,
        birthDateOrAgeFa: '۸ ماه',
        weightKgText: '8.0',
        allergiesFa: '',
        updatedAtLabelFa: 'امروز',
      },
    });
    assert.equal(rec.matchedFormulation?.key, 'ACETAMINOPHEN_DROPS_100');
    assert.equal(rec.warningSeverity, 'danger');
    assert.equal(rec.canAutoFillSyringe, true);
  });
});

describe('FeverDoseTimelineEngine high-fever alerts', () => {
  it('triggers urgent high fever alert at 38.0°C for NEWBORN (<3m)', () => {
    const now = Date.now();
    const snapshot = buildTimelineSnapshot(
      [
        {
          id: 't1',
          tempCelsius: 38.1,
          timestampMs: now - 10 * 60_000,
          timeLabelFa: '14:10',
          siteFa: 'زیربغلی',
          caregiverFa: 'مادر',
          noteFa: '',
        },
      ],
      [],
      now,
    );
    const alert = evaluateHighFeverAlert(snapshot, {
      id: 'nb',
      aliasFa: 'نی‌نی',
      ageBand: 'NEWBORN',
      ageMonthsExact: 2,
      birthDateOrAgeFa: '۲ ماه',
      weightKgText: '4.5',
      allergiesFa: '',
      updatedAtLabelFa: 'امروز',
    });
    assert.ok(alert !== null);
    assert.ok(alert.titleFa.includes('زیر ۳ ماه'));
  });

  it('reports interval end only without overlapping doses', () => {
    const now = new Date(2026, 10, 27, 14, 0, 0).getTime();
    const acetOneHourAgo = now - 60 * 60_000;
    const ibuThreeHoursAgo = now - 3 * 60 * 60_000;
    const ibuSevenHoursAgo = now - 7 * 60 * 60_000;

    const snapshotActive = buildTimelineSnapshot(
      [],
      [
        {
          id: 'd_acet_1',
          medicationSlug: 'acetaminophen',
          medicationNameFa: 'استامینوفن کودکان',
          dosageFormFa: 'شربت ۱۲۰mg/5mL',
          volumeMlText: '۵ mL',
          timestampMs: acetOneHourAgo,
          givenAtLabelFa: '13:00',
          caregiverFa: 'مادر',
          noteFa: '',
        },
        {
          id: 'd_ibu_old',
          medicationSlug: 'ibuprofen',
          medicationNameFa: 'ایبوپروفن کودکان',
          dosageFormFa: 'سوسپانسیون ۱۰۰mg/5mL',
          volumeMlText: '۴ mL',
          timestampMs: ibuSevenHoursAgo,
          givenAtLabelFa: '07:00',
          caregiverFa: 'مادر',
          noteFa: '',
        },
        {
          id: 'd_ibu_overlap',
          medicationSlug: 'ibuprofen',
          medicationNameFa: 'ایبوپروفن کودکان',
          dosageFormFa: 'سوسپانسیون ۱۰۰mg/5mL',
          volumeMlText: '۴ mL',
          timestampMs: ibuThreeHoursAgo,
          givenAtLabelFa: '11:00',
          caregiverFa: 'پدر',
          noteFa: '',
        },
      ],
      now,
    );

    assert.equal(snapshotActive.acetaminophenStatus.minutesRemainingSafeInterval, 180);
    assert.equal(snapshotActive.acetaminophenStatus.nextSafeDoseTimeLabelFa, '17:00');
    assert.equal(snapshotActive.acetaminophenStatus.lastCaregiverFa, 'مادر');
    assert.ok(snapshotActive.acetaminophenStatus.duplicateCaregiverWarningFa?.includes('مادر'));
    assert.ok(snapshotActive.acetaminophenStatus.duplicateCaregiverWarningFa?.includes('17:00'));

    assert.equal(snapshotActive.ibuprofenStatus.minutesRemainingSafeInterval, 180);
    assert.equal(snapshotActive.ibuprofenStatus.nextSafeDoseTimeLabelFa, null);
    assert.equal(snapshotActive.ibuprofenStatus.severity, 'danger');
    assert.ok(snapshotActive.ibuprofenStatus.duplicateCaregiverWarningFa?.includes('کمتر از 6 ساعت'));
  });
});

it('legacy fever calculator rejects invalid weights rather than clamping them', () => {
  for (const weight of [0, -1, 2.9, 40.1, NaN, Infinity, -Infinity]) {
    const result = calculateFeverDose('OVER_6_MONTHS', LIQUID_FORMULATIONS.ACETAMINOPHEN_SYRUP_120_5, weight);
    assert.equal(result.isBlocked, true);
    assert.equal(result.recommendedMl, 0);
    assert.equal(result.recommendedMg, 0);
  }
  const badAge = calculateFeverDose('INVALID' as Parameters<typeof calculateFeverDose>[0], LIQUID_FORMULATIONS.ACETAMINOPHEN_SYRUP_120_5, 10);
  assert.equal(badAge.isBlocked, true);
  assert.equal(badAge.recommendedMl, 0);
});

  it('rejects near-match concentrations and unsupported forms', () => {
    assert.equal(matchCalibratedFormulation('CETIRIZINE', 'SYRUP', 1.01), null);
    assert.equal(matchCalibratedFormulation('ACETAMINOPHEN', 'SYRUP', 24.1), null);
    assert.equal(matchCalibratedFormulation('ACETAMINOPHEN', 'UNKNOWN', 24), null);
    assert.equal(matchCalibratedFormulation('ACETAMINOPHEN', 'DROPS', 24), null);
    assert.equal(matchCalibratedFormulation('CETIRIZINE', 'SYRUP', 1)?.id, 'cetirizine_syrup_5_5');
  });
