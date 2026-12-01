import type { FormulaSubFilter } from './catalogIntakeReview.ts';
import { ageBandFromMonths, resolveClinicalAge } from './clinicalAge.ts';
import type { AgeBandId, ChildProfile } from './models.ts';
import { toPersianDigits } from './persianNormalizer.ts';

export type CareAgeBracket = '0_6m' | '6_24m' | '2_6y';

export interface VariantAgeSuitability {
  status: 'suitable' | 'caution' | 'avoid_under_12m';
  badgeFa: string;
}

export function fallbackMonthsFromAgeBand(ageBand: AgeBandId | null | undefined): number | null {
  switch (ageBand) {
    case 'NEWBORN':
      return 1;
    case 'INFANT_3_12M':
      return 6;
    case 'TODDLER_1_3Y':
      return 24;
    case 'PRESCHOOL_3_6Y':
      return 48;
    case 'SCHOOL_6_12Y':
      return 72;
    default:
      return null;
  }
}

export function resolveEffectiveChildAgeMonths(
  profile: Pick<ChildProfile, 'ageBand' | 'ageMonthsExact' | 'birthDateEpochMs' | 'birthDateOrAgeFa'> | null | undefined,
  externalBirthDateEpochMs?: number | null,
): number | null {
  const exact = resolveClinicalAge(profile, externalBirthDateEpochMs);
  if (exact.status === 'known' && exact.ageMonths !== null) {
    return exact.ageMonths;
  }
  return fallbackMonthsFromAgeBand(profile?.ageBand);
}

export function formatChildAgeLabelFa(ageMonths: number | null): string {
  if (ageMonths === null || !Number.isFinite(ageMonths) || ageMonths < 0) return 'نامشخص';
  const rounded = Math.floor(ageMonths);
  if (rounded < 12) return `${toPersianDigits(rounded)} ماهگی`;
  const years = Math.floor(rounded / 12);
  const rem = rounded % 12;
  if (rem === 0) return `${toPersianDigits(years)} سالگی`;
  return `${toPersianDigits(years)} سال و ${toPersianDigits(rem)} ماه`;
}

export function careBracketFromAgeMonths(ageMonths: number | null): CareAgeBracket | null {
  if (ageMonths === null || !Number.isFinite(ageMonths) || ageMonths < 0) return null;
  if (ageMonths < 6) return '0_6m';
  if (ageMonths < 24) return '6_24m';
  return '2_6y';
}

export function careBracketLabelFa(bracket: CareAgeBracket): string {
  switch (bracket) {
    case '0_6m':
      return '۰ تا ۶ ماه';
    case '6_24m':
      return '۶ تا ۲۴ ماه';
    case '2_6y':
      return '۲ تا ۶ سال';
  }
}

export function formulaSubFilterFromAgeMonths(ageMonths: number | null): FormulaSubFilter | null {
  if (ageMonths === null || !Number.isFinite(ageMonths) || ageMonths < 0) return null;
  if (ageMonths < 6) return 'STAGE_1_0_6M';
  if (ageMonths < 12) return 'STAGE_2_6_12M';
  return 'STAGE_3_12M_PLUS';
}

export function evaluateVariantAgeSuitability(
  variantId: string,
  ageMonths: number | null,
): VariantAgeSuitability | null {
  if (ageMonths === null || !Number.isFinite(ageMonths) || ageMonths < 0) return null;

  if ((variantId === 'var_iron_feroglobin' || variantId === 'var_zinc_sanostol') && ageMonths < 12) {
    return {
      status: 'avoid_under_12m',
      badgeFa:
        variantId === 'var_iron_feroglobin'
          ? 'هشدار زیر ۱ سال: حاوی عسل — برای کودک زیر ۱۲ ماه مجاز نیست'
          : 'هشدار سنی: ویژه بالای ۱ سال — برای زیر ۱۲ ماه مناسب نیست',
    };
  }

  if (variantId.startsWith('var_iron_') && ageMonths < 6) {
    return {
      status: 'caution',
      badgeFa: 'زیر ۶ ماه: شروع آهن تنها با نظر پزشک (به‌ویژه نوزاد نارس)',
    };
  }

  if (variantId === 'var_omega3_syrup' && ageMonths < 24) {
    return {
      status: 'caution',
      badgeFa: 'زیر ۲ سال: مصرف شربت امگا-۳ تنها با نظر پزشک کودک',
    };
  }

  if (variantId === 'var_prob_kidilact_sachet' && ageMonths < 12) {
    return {
      status: 'caution',
      badgeFa: 'شیرخوار زیر ۱ سال: قطره پدی‌لاکت یا پروکید معمولاً ساده‌تر از ساشه است',
    };
  }

  if (variantId === 'var_zinc_syrup' && ageMonths < 6) {
    return {
      status: 'caution',
      badgeFa: 'زیر ۶ ماه: مصرف شربت زینک تنها با تجویز پزشک',
    };
  }

  if (ageBandFromMonths(ageMonths) !== null) {
    return {
      status: 'suitable',
      badgeFa: 'متناسب با محدوده سنی پرونده کودک (برچسب را چک کنید)',
    };
  }

  return null;
}
