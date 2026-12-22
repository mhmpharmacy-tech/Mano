import { clinicalRuleReviewStatus } from './clinicalRuleReview.ts';
import type { ChildProfile } from './models.ts';
import type { FeverDoseTimelineSnapshot } from './feverDoseTimelineEngine.ts';
import { evaluateHighFeverAlert, formatTempC, formatRecordedMassFa, formatRecordedWeightMassFa } from './feverDoseTimelineEngine.ts';
import { formatChildAgeLabelFa, resolveEffectiveChildAgeMonths } from './supplementAgeContext.ts';
import { toPersianDigits } from './persianNormalizer.ts';

export interface PharmacyClinicSummaryInput {
  childProfile: ChildProfile | null | undefined;
  birthDateEpochMs?: number | null;
  timelineSnapshot: FeverDoseTimelineSnapshot;
}

export interface PharmacyClinicSummaryData {
  childAliasFa: string;
  ageLabelFa: string;
  weightLabelFa: string;
  allergiesFa: string;
  pastMedicalHistoryFa?: string;
  currentMedsFa: string;
  latestFeverLabelFa: string;
  peakFeverLabelFa: string | null;
  recentDosesSummaryFa: string[];
  nextSafeDoseLinesFa: string[];
  redFlagNoticeFa: string | null;
  plainTextFa: string;
}

export function buildPharmacyClinicSummary({
  childProfile,
  birthDateEpochMs = null,
  timelineSnapshot,
}: PharmacyClinicSummaryInput): PharmacyClinicSummaryData {
  const childAliasFa = childProfile?.aliasFa?.trim() || 'ثبت‌نشده';
  const ageMonths = resolveEffectiveChildAgeMonths(
    childProfile
      ? {
          ageBand: childProfile.ageBand,
          ageMonthsExact: childProfile.ageMonthsExact,
          birthDateOrAgeFa: childProfile.birthDateOrAgeFa,
          birthDateEpochMs,
        }
      : null,
  );
  const ageLabelFa = ageMonths !== null ? formatChildAgeLabelFa(ageMonths) : 'ثبت‌نشده';

  const rawWeight = childProfile?.weightKgText?.trim() || '';
  const weightLabelFa = rawWeight ? `${toPersianDigits(rawWeight)} کیلوگرم` : 'ثبت‌نشده';

  const allergiesFa = childProfile?.allergiesFa?.trim() || 'موردی ثبت نشده (پیش از تجویز با والد چک شود)';
  const pastMedicalHistoryFa = childProfile?.pastMedicalHistoryFa?.trim() || 'ثبت‌نشده';
  const currentMedsFa = childProfile?.currentMedsFa?.trim() || 'ثبت‌نشده';

  const latestTemp = timelineSnapshot.tempPoints[timelineSnapshot.tempPoints.length - 1] ?? null;
  const latestFeverLabelFa = latestTemp
    ? `${toPersianDigits(formatTempC(latestTemp.tempCelsius))} · ساعت ${toPersianDigits(latestTemp.timeLabelFa)} (${latestTemp.siteFa})`
    : 'تب در ۲۴ ساعت اخیر ثبت نشده';

  const peakFeverLabelFa =
    timelineSnapshot.peakTemp24h !== null
      ? toPersianDigits(formatTempC(timelineSnapshot.peakTemp24h))
      : null;

  const recentDosesSummaryFa = [...timelineSnapshot.dosePoints]
    .reverse()
    .slice(0, 4)
    .map((d) => {
      const caregiver = d.caregiverFa?.trim() ? ` · مراقب: ${d.caregiverFa.trim()}` : '';
      return `${d.medicationNameFa} (${toPersianDigits(d.volumeMlText)}) · ساعت ${toPersianDigits(d.givenAtLabelFa)}${caregiver}`;
    });

  const nextSafeDoseLinesFa: string[] = [];
  for (const st of [timelineSnapshot.acetaminophenStatus, timelineSnapshot.ibuprofenStatus]) {
    if (st.dosesLast24h > 0) {
      nextSafeDoseLinesFa.push(`${st.medFamilyLabelFa}: ${formatRecordedMassFa(st.recordedMass)}`);
      nextSafeDoseLinesFa.push(`${st.medFamilyLabelFa}: ${formatRecordedWeightMassFa(st.recordedWeightMass)}`);
    }
    if (st.nextSafeDoseTimeLabelFa) {
      nextSafeDoseLinesFa.push(
        `${st.medFamilyLabelFa}: پایان حداقل فاصله زمانی ساعت ${toPersianDigits(st.nextSafeDoseTimeLabelFa)} (${toPersianDigits(st.dosesLast24h)} از ${toPersianDigits(st.maxDoses24h)} نوبت ۲۴س)`,
      );
    } else if (st.dosesLast24h > 0) {
      nextSafeDoseLinesFa.push(
        `${st.medFamilyLabelFa}: ${toPersianDigits(st.dosesLast24h)} نوبت در ۲۴س ؛ ${st.statusMessageFa}`,
      );
    }
  }

  const highFeverAlert = evaluateHighFeverAlert(timelineSnapshot, childProfile, birthDateEpochMs);
  const redFlagNoticeFa = highFeverAlert ? highFeverAlert.titleFa : null;

  const lines: string[] = [
    'کارت خلاصه تحویل به داروخانه و مطب — مانو کید',
    `کودک: ${childAliasFa} · سن: ${ageLabelFa} · وزن: ${weightLabelFa}`,
    `حساسیت دارویی: ${allergiesFa}`,
    `سابقه بیماری‌های قبلی: ${pastMedicalHistoryFa}`,
    `داروهای مصرفی فعلی: ${currentMedsFa}`,
    `آخرین تب ۲۴س: ${latestFeverLabelFa}${peakFeverLabelFa ? ` (بیشینه ۲۴س: ${peakFeverLabelFa})` : ''}`,
  ];

  if (recentDosesSummaryFa.length > 0) {
    lines.push('نوبت‌های اخیر تب‌بر:');
    recentDosesSummaryFa.forEach((row) => lines.push(`• ${row}`));
  } else {
    lines.push('نوبت‌های اخیر تب‌بر: موردی در ۲۴ ساعت اخیر ثبت نشده');
  }

  if (nextSafeDoseLinesFa.length > 0) {
    lines.push('بررسی زمان ثبت‌ها؛ مجوز مصرف نیست:');
    nextSafeDoseLinesFa.forEach((row) => lines.push(`• ${row}`));
  }

  if (redFlagNoticeFa) {
    lines.push(`هشدار بالینی فعال: ${redFlagNoticeFa}`);
  }

  lines.push(clinicalRuleReviewStatus().noticeFa);
  lines.push('توضیح: خلاصه داده‌های ثبت‌شده توسط خانواده برای بررسی پزشک یا داروساز.');

  return {
    childAliasFa,
    ageLabelFa,
    weightLabelFa,
    allergiesFa,
    pastMedicalHistoryFa,
    currentMedsFa,
    latestFeverLabelFa,
    peakFeverLabelFa,
    recentDosesSummaryFa,
    nextSafeDoseLinesFa,
    redFlagNoticeFa,
    plainTextFa: lines.join('\n'),
  };
}
