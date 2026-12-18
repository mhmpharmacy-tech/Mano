import type { FormulaSubFilter } from './catalogIntakeReview.ts';
import { resolveClinicalAge } from './clinicalAge.ts';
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

  if (
    (variantId === 'var_iron_feroglobin' ||
      variantId === 'var_zinc_sanostol' ||
      variantId === 'var_multi_sanostol' ||
      variantId === 'var_multi_sanostol_plus_zinc' ||
      variantId === 'var_multi_eurhovital_kinder') &&
    ageMonths < 12
  ) {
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

  if (variantId === 'var_prob_yomogi_caps' && ageMonths < 72) {
    return {
      status: 'caution',
      badgeFa: 'زیر ۶ سال: بلع کپسول درسته ممنوع (خطر خفگی) — فقط با دستور پزشک',
    };
  }

  if (
    (variantId === 'var_omega3_syrup' || variantId === 'var_omega3_eurhovital') &&
    ageMonths < 24
  ) {
    return {
      status: 'caution',
      badgeFa:
        variantId === 'var_omega3_eurhovital'
          ? 'زیر ۲ سال: روغن کبد ماهی (دارای ویتامین A+D) تنها با نظر پزشک'
          : 'زیر ۲ سال: مصرف شربت امگا-۳ تنها با نظر پزشک کودک',
    };
  }

  if (
    (variantId === 'var_prob_kidilact_sachet' ||
      variantId === 'var_prob_prokid_kidilact_sachet' ||
      variantId === 'var_prob_kidilact_zinc' ||
      variantId === 'var_prob_kidiguard_k12' ||
      variantId === 'var_prob_prokid_sachets' ||
      variantId === 'var_prob_kidiflora_sachets') &&
    ageMonths < 12
  ) {
    return {
      status: 'caution',
      badgeFa: 'شیرخوار زیر ۱ سال: قطره پدی‌لاکت، بایوگایا یا پروکید معمولاً ساده‌تر از ساشه است',
    };
  }

  if (variantId === 'var_zinc_razak_10mg_syrup') {
    return {
      status: 'caution',
      badgeFa: 'دوز ۱۰ mg در ۵ mL (دو برابر شربت ۵ میلی‌گرمی) — مصرف دقیق فقط با دستور پزشک',
    };
  }

  if (
    (variantId === 'var_zinc_syrup' ||
      variantId === 'var_zinc_sulfate_syrup' ||
      variantId === 'var_zinc_alborz_5mg_syrup' ||
      variantId === 'var_zinc_neozinc_syrup' ||
      variantId === 'var_zinc_liqozinc_syrup' ||
      variantId === 'var_zinc_vivakids_plus' ||
      variantId === 'var_zinc_sandrous_syrup') &&
    ageMonths < 6
  ) {
    return {
      status: 'caution',
      badgeFa: 'زیر ۶ ماه: مصرف شربت زینک تنها با تجویز پزشک',
    };
  }

  if (
    (variantId === 'var_iron_irofix_syrup' ||
      variantId === 'var_iron_vitaglobin_tonic' ||
      variantId === 'var_iron_vivakids_ferosis' ||
      variantId === 'var_multi_vivakids_liquid' ||
      variantId === 'var_multi_fefol_kids_immunity' ||
      variantId === 'var_zinc_vivakids_plus' ||
      variantId === 'var_zinc_sandrous_syrup') &&
    ageMonths < 12
  ) {
    return {
      status: 'caution',
      badgeFa: 'زیر ۱ سال: مصرف این شربت تنها با تأیید پزشک و بررسی دقیق برچسب جعبه',
    };
  }

  const cereals = ['var_food_cerelac_rice','var_food_cerelac_almond','var_food_truevital_rice_milk','var_food_cerelac_wheat_honey'];
  if (variantId === 'var_food_cerelac_wheat_honey' && ageMonths < 12) {
    return { status:'avoid_under_12m', badgeFa:'زیر ۱۲ ماه: فرآورده حاوی عسل مجاز نیست' };
  }
  if (cereals.includes(variantId) && ageMonths < 6) {
    return {status:'caution',badgeFa:'زیر ۶ ماه: غذای کمکی برای مصرف معمول مناسب نیست؛ با پزشک بررسی شود'};
  }
  if (['var_food_gainup_pediatric','var_food_pediasure_complete'].includes(variantId) && ageMonths < 12) {
    return {status:'avoid_under_12m',badgeFa:'زیر یک سال: این مکمل غذایی جایگزین شیر شیرخوار نیست'};
  }
  if (variantId === 'var_food_gainup_pediatric' && ageMonths < 24) {
    return {status:'caution',badgeFa:'زیر ۲ سال: تنها پس از ارزیابی پزشک و بررسی برچسب'};
  }
  if (['var_form_bebelac_ar','var_form_nan_ha_1','var_form_bebelac_lf'].includes(variantId)) {
    return {status:'caution',badgeFa:'فرآورده تخصصی: انتخاب فقط با نظر پزشک و تطبیق برچسب'};
  }
  if (['var_form_aptamil_1','var_form_nan_optipro_1','var_form_biomil_plus_1'].includes(variantId) && ageMonths >= 6) {
    return {status:'caution',badgeFa:'مرحله ۱: محدوده سنی روی بسته و برنامه تغذیه را بررسی کنید؛ تغییر خودسرانه ندهید'};
  }
  if (['var_form_aptamil_2','var_form_supramil_2'].includes(variantId) && (ageMonths < 6 || ageMonths >= 12)) {
    return {status:'caution',badgeFa:'مرحله ۲: سن خارج از محدوده ثبت‌شده است؛ برچسب و نظر پزشک را بررسی کنید'};
  }
  // An absent rule is not evidence that the actual product is safe or appropriate.
  return null;
}
