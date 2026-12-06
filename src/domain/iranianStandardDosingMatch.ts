import { LIQUID_FORMULATIONS, type LiquidFormulation } from './liquidDoseVisualizerEngine.ts';
import { catalogIdentityConflict } from './catalogStorageBrandReview.ts';
import { unifiedProductReview, validateUnifiedProductReview, type UnifiedProduct } from './unifiedProductReview.ts';
import catalogRegistry from '../data/clinical-rules/catalog-storage-brand-review.json';

export interface IranianStandardDosingMatch {
  id: string;
  titleFa: string;
  concentrationFa: string;
  dosingRuleFa: string;
  ageLimitFa: string;
  intervalFa: string;
  safetyNoteFa: string;
  requiresPharmacistApproval: true;
  calibratedFormulation: LiquidFormulation | null;
}

function norm(value: string | null | undefined): string {
  return (value ?? '')
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Matches catalog products whose concentration and active ingredient correspond directly
 * to standard Iranian pediatric dosing protocols (calibrated MANO liquid formulations or
 * Iran MOH routine single-ingredient Vitamin D3 / elemental iron drops).
 *
 * Strictly returns null for:
 * - any product with an unresolved identity/formulation conflict
 * - any multi-ingredient combination product (contains '+')
 * - any product missing an explicit strength or with sourceStatus === 'conflict'
 */
export function iranianStandardDosingMatch(
  p: Pick<UnifiedProduct, 'key' | 'group' | 'sourceStatus' | 'reportedIdentity' | 'clinicalApproved' | 'labelVerified'>,
): IranianStandardDosingMatch | null {
  // A reported concentration is not an authorization. The current immutable catalog is
  // review-only; even a caller forging approval booleans cannot unlock a product.
  if (p.clinicalApproved !== true || p.labelVerified !== true || !validateUnifiedProductReview()) return null;
  const canonical = unifiedProductReview.items.find(row => row.key === p.key);
  if (!canonical || canonical.clinicalApproved !== true || canonical.labelVerified !== true ||
      canonical.group !== p.group || canonical.sourceStatus !== p.sourceStatus ||
      JSON.stringify(canonical.reportedIdentity) !== JSON.stringify(p.reportedIdentity)) return null;
  if (catalogRegistry.schemaVersion !== 1 || catalogRegistry.mode !== 'review_only' ||
      !catalogRegistry.identityConflicts.length ||
      new Set(catalogRegistry.identityConflicts.map(c => c.key)).size !== catalogRegistry.identityConflicts.length ||
      catalogRegistry.identityConflicts.some(c => !catalogIdentityConflict(c.key))) return null;
  if (!['medicine', 'supplement'].includes(p.group)) return null;
  if (p.sourceStatus === 'conflict' || p.sourceStatus === 'pending') return null;
  if (catalogIdentityConflict(p.key)) return null;

  const active = norm(p.reportedIdentity?.active);
  const strength = norm(p.reportedIdentity?.strength);
  const form = norm(p.reportedIdentity?.form);

  if (!active || !strength || !form) return null;
  // Never auto-enable standard single-ingredient dosing for combination products
  if (active.includes('+') || active.includes(' و ') || active.includes('،')) return null;

  // 1. Acetaminophen standard Iranian pediatric formulations
  if (active === 'استامینوفن') {
    if (/^100\s*mg\s*\/\s*(?:1\s*)?ml$/.test(strength) && form === 'قطره خوراکی') {
      const f = LIQUID_FORMULATIONS.ACETAMINOPHEN_DROPS_100;
      return {
        id: f.id,
        titleFa: f.titleFa,
        concentrationFa: f.concentrationLabelFa,
        dosingRuleFa: '۱۰ تا ۱۵ میلی‌گرم بر کیلوگرم در هر نوبت (حداکثر ۵۰۰ میلی‌گرم در هر نوبت)',
        ageLimitFa: 'مصرف خانگی از ۳ ماهگی به بالا؛ تب در شیرخوار زیر ۳ ماه نیازمند ارزیابی فوری پزشک است.',
        intervalFa: f.intervalFa,
        safetyNoteFa: f.safetyTipFa,
        requiresPharmacistApproval: true,
        calibratedFormulation: f,
      };
    }
    if (/^120\s*mg\s*\/\s*5\s*ml$/.test(strength) && (form === 'سوسپانسیون خوراکی' || form === 'محلول خوراکی' || form === 'شربت خوراکی')) {
      const f = LIQUID_FORMULATIONS.ACETAMINOPHEN_SYRUP_120_5;
      return {
        id: f.id,
        titleFa: f.titleFa,
        concentrationFa: f.concentrationLabelFa,
        dosingRuleFa: '۱۰ تا ۱۵ میلی‌گرم بر کیلوگرم در هر نوبت (بر اساس وزن کودک در ماشین‌حساب دوز مانو)',
        ageLimitFa: 'مصرف خانگی از ۳ ماهگی به بالا؛ تب زیر ۳ ماه فوریت پزشکی است.',
        intervalFa: f.intervalFa,
        safetyNoteFa: f.safetyTipFa,
        requiresPharmacistApproval: true,
        calibratedFormulation: f,
      };
    }
    if (/^160\s*mg\s*\/\s*5\s*ml$/.test(strength) && (form === 'سوسپانسیون خوراکی' || form === 'محلول خوراکی' || form === 'شربت خوراکی')) {
      const f = LIQUID_FORMULATIONS.ACETAMINOPHEN_SYRUP_160_5;
      return {
        id: f.id,
        titleFa: f.titleFa,
        concentrationFa: f.concentrationLabelFa,
        dosingRuleFa: '۱۰ تا ۱۵ میلی‌گرم بر کیلوگرم در هر نوبت (بر اساس وزن کودک در ماشین‌حساب دوز مانو)',
        ageLimitFa: 'مصرف خانگی از ۳ ماهگی به بالا؛ تب زیر ۳ ماه فوریت پزشکی است.',
        intervalFa: f.intervalFa,
        safetyNoteFa: f.safetyTipFa,
        requiresPharmacistApproval: true,
        calibratedFormulation: f,
      };
    }
  }

  // 2. Ibuprofen standard Iranian pediatric suspension (100 mg / 5 mL)
  if (active === 'ایبوپروفن') {
    if (/^100\s*mg\s*\/\s*5\s*ml$/.test(strength) && (form === 'سوسپانسیون خوراکی' || form === 'شربت خوراکی')) {
      const f = LIQUID_FORMULATIONS.IBUPROFEN_SYRUP_100_5;
      return {
        id: f.id,
        titleFa: f.titleFa,
        concentrationFa: f.concentrationLabelFa,
        dosingRuleFa: '۵ تا ۱۰ میلی‌گرم بر کیلوگرم در هر نوبت (حداکثر ۴۰۰ میلی‌گرم در هر نوبت)',
        ageLimitFa: 'فقط از ۶ ماهگی به بالا؛ زیر ۶ ماه یا در کم‌آبی و استفراغ شدید ممنوع است.',
        intervalFa: f.intervalFa,
        safetyNoteFa: f.safetyTipFa,
        requiresPharmacistApproval: true,
        calibratedFormulation: f,
      };
    }
  }

  // 3. Cetirizine standard Iranian pediatric syrup (1 mg/mL = 5 mg/5 mL)
  if (active === 'ستیریزین' || active === 'سیتیریزین') {
    if ((/^1\s*mg\s*\/\s*ml$/.test(strength) || /^5\s*mg\s*\/\s*5\s*ml$/.test(strength)) && (form === 'شربت خوراکی' || form === 'محلول خوراکی')) {
      const f = LIQUID_FORMULATIONS.CETIRIZINE_SYRUP_5_5;
      return {
        id: f.id,
        titleFa: f.titleFa,
        concentrationFa: '۱ میلی‌گرم در هر ۱ mL (۵ میلی‌گرم در ۵ mL)',
        dosingRuleFa: '۲ تا ۵ سال: ۲.۵ میلی‌لیتر روزانه؛ ۶ سال به بالا: ۵ تا ۱۰ میلی‌لیتر روزانه (یک نوبت در ۲۴ ساعت)',
        ageLimitFa: 'مصرف روتین خانگی از ۲ سالگی به بالا؛ زیر ۲ سال تنها با دستور پزشک.',
        intervalFa: f.intervalFa,
        safetyNoteFa: f.safetyTipFa,
        requiresPharmacistApproval: true,
        calibratedFormulation: f,
      };
    }
  }

  // 4. Single-ingredient Vitamin D3 drops with explicit standard Iranian concentration
  if (active === 'ویتامین d3' && form === 'قطره خوراکی') {
    if (/^400\s*iu\s*\/\s*ml$/.test(strength)) {
      return {
        id: 'iran_vitd3_400_ml',
        titleFa: 'قطره ویتامین D3 استاندارد ایران (۴۰۰ IU/mL)',
        concentrationFa: '۴۰۰ واحد بین‌المللی در هر ۱ میلی‌لیتر',
        dosingRuleFa: 'دوز پیشگیری روتین ایران (زیر ۱ سال): ۴۰۰ واحد روزانه معادل ۱ میلی‌لیتر کامل با قطره‌چکان مدرج همین بسته.',
        ageLimitFa: 'از روز ۳ تا ۵ تولد طبق برنامه کشوری؛ بیش از سقف سنی مصرف نشود و با قطره A+D هم‌زمان نشود.',
        intervalFa: 'یک نوبت در روز همراه شیر یا غذا',
        safetyNoteFa: 'عدد روی شیشه را مطابقت دهید که ۴۰۰ IU/mL است (نه ۴۰۰ IU در هر قطره).',
        requiresPharmacistApproval: true,
        calibratedFormulation: null,
      };
    }
    if (/^400\s*iu\s*\/\s*drop$/.test(strength)) {
      return {
        id: 'iran_vitd3_400_drop',
        titleFa: 'قطره ویتامین D3 غلیظ (۴۰۰ IU در هر قطره)',
        concentrationFa: '۴۰۰ واحد بین‌المللی در هر ۱ قطره',
        dosingRuleFa: 'دوز پیشگیری روتین (زیر ۱ سال): دقیقاً ۱ قطره در روز (۴۰۰ واحد). هرگز ۱ میلی‌لیتر کامل داده نشود!',
        ageLimitFa: 'از بدو تولد با رعایت دقیق تعداد قطره؛ هم‌زمان با قطره A+D یا مولتی‌ویتامین حاوی D مصرف نشود.',
        intervalFa: 'یک نوبت در روز',
        safetyNoteFa: 'هشدار غلظت بالا: هر ۱ قطره معادل کل نیاز روزانه شیرخوار است.',
        requiresPharmacistApproval: true,
        calibratedFormulation: null,
      };
    }
    if (/^1000\s*iu\s*\/\s*ml$/.test(strength)) {
      return {
        id: 'iran_vitd3_1000_ml',
        titleFa: 'قطره ویتامین D3 (۱۰۰۰ IU/mL)',
        concentrationFa: '۱۰۰۰ واحد بین‌المللی در هر ۱ میلی‌لیتر',
        dosingRuleFa: 'دوز پیشگیری روتین ۴۰۰ واحد معادل ۰.۴ میلی‌لیتر در روز (با سرنگ/قطره‌چکان مدرج دقیق).',
        ageLimitFa: 'تطبیق دقیق خط ۰.۴ mL روی قطره‌چکان الزامی است؛ هم‌زمان با قطره A+D مصرف نشود.',
        intervalFa: 'یک نوبت در روز',
        safetyNoteFa: 'این فرآورده ۲.۵ برابر غلیظ‌تر از قطره استاندارد ۴۰۰ IU/mL است؛ با ۱ mL کامل اشتباه گرفته نشود.',
        requiresPharmacistApproval: true,
        calibratedFormulation: null,
      };
    }
  }

  // 5. Single-ingredient Iron drops with explicit 15 mg/mL (standard Iranian MOH prophylaxis concentration)
  if (active === 'آهن المنتال' && form === 'قطره خوراکی') {
    if (/^15\s*mg\s*\/\s*(?:1\s*)?ml$/.test(strength)) {
      return {
        id: 'iran_iron_15_ml',
        titleFa: 'قطره آهن استاندارد ایران (۱۵ mg/mL آهن المنتال)',
        concentrationFa: '۱۵ میلی‌گرم آهن المنتال در هر ۱ میلی‌لیتر',
        dosingRuleFa: 'دوز پیشگیری روتین کشوری (۶ تا ۲۴ ماهگی در شیرخوار ترم): ۱۵ میلی‌گرم آهن المنتال در روز معادل ۱ میلی‌لیتر.',
        ageLimitFa: 'شروع روتین از پایان ۶ ماهگی تا ۲۴ ماهگی؛ در نوزاد نارس یا درمان کم‌خونی دوز با نظر پزشک تعیین می‌شود.',
        intervalFa: 'یک نوبت در روز (دور از لبنیات و چای)',
        safetyNoteFa: 'دور از دسترس کودک نگهداری شود؛ عدد ۱۵ mg/mL روی شیشه بررسی شود.',
        requiresPharmacistApproval: true,
        calibratedFormulation: null,
      };
    }
  }

  return null;
}
