import type { FeverDoseTimelineSnapshot } from './feverDoseTimelineEngine.ts';
import type { AgeBandId } from './models.ts';
import { toPersianDigits } from './persianNormalizer.ts';

export interface HomeCarePriorityEvaluation {
  isActiveFeverMode: boolean;
  badgeFa: string;
  reasonFa: string;
  latestTempCelsius: number | null;
  hasActiveDoseWindow: boolean;
}

export function evaluateHomeCarePriority(
  snapshot: FeverDoseTimelineSnapshot,
  nowMs = Date.now(),
): HomeCarePriorityEvaluation {
  const latestTemp = snapshot.latestTempCelsius;
  const hasHighTemp = latestTemp !== null && latestTemp >= 38.0;

  const acetActive =
    snapshot.acetaminophenStatus.dosesLast24h > 0 &&
    snapshot.acetaminophenStatus.minutesRemainingSafeInterval > 0;
  const ibuActive =
    snapshot.ibuprofenStatus.dosesLast24h > 0 &&
    snapshot.ibuprofenStatus.minutesRemainingSafeInterval > 0;
  const hasActiveDoseWindow = acetActive || ibuActive;

  // Also check raw dose timestamps just in case caller builds snapshot without ticking nowMs
  const latestDose = [...snapshot.dosePoints].sort((a, b) => b.timestampMs - a.timestampMs)[0];
  const recentDoseFallback = latestDose !== undefined && nowMs - latestDose.timestampMs <= 4 * 3600 * 1000;

  if (hasHighTemp) {
    return {
      isActiveFeverMode: true,
      badgeFa: 'حالت پیگیری فعال تب',
      reasonFa: `آخرین دمای ثبت‌شده ${toPersianDigits(latestTemp.toFixed(1))}°C است؛ ابزارهای خط زمانی، محاسبه دوز و بررسی علائم بالاتر نمایش داده شده‌اند.`,
      latestTempCelsius: latestTemp,
      hasActiveDoseWindow: hasActiveDoseWindow || recentDoseFallback,
    };
  }

  if (hasActiveDoseWindow) {
    const mins = Math.max(
      snapshot.acetaminophenStatus.minutesRemainingSafeInterval,
      snapshot.ibuprofenStatus.minutesRemainingSafeInterval,
    );
    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;
    const dur =
      hrs > 0
        ? `${toPersianDigits(String(hrs))} ساعت${remM > 0 ? ` و ${toPersianDigits(String(remM))} دقیقه` : ''}`
        : `${toPersianDigits(String(remM))} دقیقه`;
    return {
      isActiveFeverMode: true,
      badgeFa: 'پنجره فعال داروی تب‌بر',
      reasonFa: `حدود ${dur} تا پایان حداقل فاصله آخرین تب‌بر ثبت‌شده باقی مانده است؛ شمارشگر و خط زمانی در اولویت اول قرار گرفته‌اند.`,
      latestTempCelsius: latestTemp,
      hasActiveDoseWindow: true,
    };
  }

  return {
    isActiveFeverMode: false,
    badgeFa: 'پایش روتین کودک',
    reasonFa: 'تب فعال یا فاصله دارویی باز در ۲۴ ساعت اخیر ثبت نشده است.',
    latestTempCelsius: latestTemp,
    hasActiveDoseWindow: false,
  };
}

export function ageBandFromExactMonths(ageMonths: number): AgeBandId {
  if (ageMonths < 3) return 'NEWBORN';
  if (ageMonths < 12) return 'INFANT_3_12M';
  if (ageMonths < 36) return 'TODDLER_1_3Y';
  if (ageMonths < 72) return 'PRESCHOOL_3_6Y';
  return 'SCHOOL_6_12Y';
}

/**
 * Conservative navigational filter for Product Atlas ("متناسب با سن کودک من").
 * Does NOT assert clinical safety or dosing suitability — only filters products
 * carrying explicit stage/age markers that align with the child's age in months.
 */
export function matchesConservativeAtlasAgeCue(
  searchableText: string,
  ageMonths: number | null,
): boolean {
  if (ageMonths === null || !Number.isFinite(ageMonths) || ageMonths < 0) return true;
  const t = searchableText.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک');

  // Infant formula stages (0–6m = 1, 6–12m = 2, 12m+ = 3)
  const isStage1 = /(?:شماره|مرحله|stage|step)\s*[1۱]\b|شروع از تولد|۰\s*تا\s*۶|0\s*[-–to]+\s*6\s*m/.test(t);
  const isStage2 = /(?:شماره|مرحله|stage|step)\s*[2۲]\b|۶\s*تا\s*۱۲|6\s*[-–to]+\s*12\s*m/.test(t);
  const isStage3 = /(?:شماره|مرحله|stage|step)\s*[3۳]\b|بالای\s*۱\s*سال|۱۲\s*ماه\+|12\s*m\+/.test(t);

  if (isStage1 && ageMonths >= 6) return false;
  if (isStage2 && (ageMonths < 6 || ageMonths >= 12)) return false;
  if (isStage3 && ageMonths < 12) return false;

  // Explicit over-age warnings / lower-bound labels
  if (/بالای\s*۲\s*سال|2\+\s*years|زیر\s*۲\s*سال\s*ممنوع/.test(t) && ageMonths < 24) return false;
  if (/بالای\s*۶\s*ماه|از\s*۶\s*ماه|6\+\s*months/.test(t) && ageMonths < 6) return false;
  if (/بالای\s*۱\s*سال|از\s*۱\s*سال|1\+\s*year|بالای\s*۱۲\s*ماه/.test(t) && ageMonths < 12) return false;
  if (/نوزاد|0\s*-\s*6|۰\s*تا\s*۶\s*ماه/.test(t) && ageMonths >= 12) return false;

  // Require at least one positive age/infant/child cue when no stage marker matched,
  // so unverified adult/ambiguous items are not passively implied safe for infants.
  if (isStage1 || isStage2 || isStage3) return true;
  if (/بالای\s*۲\s*سال|2\+\s*years/.test(t) && ageMonths >= 24) return true;
  if (/بالای\s*۶\s*ماه|از\s*۶\s*ماه|6\+\s*months/.test(t) && ageMonths >= 6) return true;
  if (/بالای\s*۱\s*سال|از\s*۱\s*سال|1\+\s*year|بالای\s*۱۲\s*ماه/.test(t) && ageMonths >= 12) return true;
  if (/نوزاد|0\s*-\s*6|۰\s*تا\s*۶\s*ماه/.test(t) && ageMonths < 12) return true;

  // If product has no explicit age cue, keep it hidden from strict age-matched view
  // so we never falsely imply unverified products are age-matched.
  return false;
}
