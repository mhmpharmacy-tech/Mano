import centralRegistry from '../data/catalog-review/central-asset-registry.json';
import photoReview from '../../docs/product-photo-review.json';

export type DosageFormFilterId =
  | 'all'
  | 'drops'
  | 'syrup_suspension'
  | 'sachet_powder'
  | 'topical'
  | 'formula';

export interface DosageFormFilterSpec {
  id: DosageFormFilterId;
  labelFa: string;
}

export const DOSAGE_FORM_FILTERS: readonly DosageFormFilterSpec[] = [
  { id: 'all', labelFa: 'همه شکل‌ها' },
  { id: 'drops', labelFa: 'قطره' },
  { id: 'syrup_suspension', labelFa: 'شربت / سوسپانسیون' },
  { id: 'sachet_powder', labelFa: 'ساشه / پودر' },
  { id: 'topical', labelFa: 'کرم / پماد / شامپو' },
  { id: 'formula', labelFa: 'شیرخشک' },
];

export type MedicationClinicalCategoryId =
  | 'all'
  | 'fever_pain'
  | 'hydration_gi'
  | 'respiratory_allergy'
  | 'antibiotics'
  | 'vitamins_supplements'
  | 'topical_skin';

export interface MedicationClinicalCategorySpec {
  id: MedicationClinicalCategoryId;
  labelFa: string;
}

export const MEDICATION_CLINICAL_CATEGORIES: readonly MedicationClinicalCategorySpec[] = [
  { id: 'all', labelFa: 'همه گروه‌ها' },
  { id: 'fever_pain', labelFa: 'تب و درد' },
  { id: 'hydration_gi', labelFa: 'گوارش و کم‌آبی' },
  { id: 'respiratory_allergy', labelFa: 'تنفس و حساسیت' },
  { id: 'antibiotics', labelFa: 'آنتی‌بیوتیک‌ها' },
  { id: 'vitamins_supplements', labelFa: 'ویتامین و مکمل' },
  { id: 'topical_skin', labelFa: 'پوست و موضعی' },
];

export function resolveMedicationClinicalCategory(
  categoryFa: string,
  slug: string,
): Exclude<MedicationClinicalCategoryId, 'all'> {
  const s = slug.toLowerCase();
  const c = categoryFa;
  if (s.includes('antibiotic') || c.includes('آنتی‌بیوتیک')) return 'antibiotics';
  if (s.includes('vitamin') || s.includes('iron') || c.includes('مکمل')) return 'vitamins_supplements';
  if (s.includes('topical') || c.includes('پوست')) return 'topical_skin';
  if (s.includes('ors') || s.includes('simethicone') || c.includes('گوارش')) return 'hydration_gi';
  if (s.includes('cough') || s.includes('cetirizine') || s.includes('saline') || c.includes('تنفس')) {
    return 'respiratory_allergy';
  }
  return 'fever_pain';
}

export type AssetProvenanceKind =
  | 'VERIFIED_PACKAGING'
  | 'EDUCATIONAL_ILLUSTRATION'
  | 'PENDING_VERIFICATION';

export interface AssetProvenanceBadge {
  kind: AssetProvenanceKind;
  labelFa: string;
  detailFa: string;
  assetId: string | null;
}

export interface VariantDifferentiatorBadge {
  code: string;
  labelFa: string;
  caution: boolean;
}

interface RegistryAsset {
  productId: string;
  displayNameFa?: string;
  category?: string;
  webPath?: string | null;
  androidAssetPath?: string | null;
  sha256?: string | null;
  imageOrigin?: string;
  confidenceTier?: string;
  sourceReference?: string;
  representativeMapping?: {
    isRepresentative?: boolean;
    sharedWithProductIds?: string[];
    disclosureFa?: string | null;
  };
  displayAllowed?: boolean;
}

const REGISTRY_ASSETS: readonly RegistryAsset[] =
  (centralRegistry as { assets?: RegistryAsset[] }).assets ?? [];

const PRODUCT_ID_ALIASES: Record<string, string> = {
  supp_iron_sideral: 'var_iron_sideral',
  supp_iron_ferrofort: 'abidi-ferro-fort-children',
  var_iron_ferrofort: 'abidi-ferro-fort-children',
  supp_iron_pediabest: 'var_iron_pediabest',
  supp_iron_liposofer: 'var_iron_liposofer',
  supp_prob_pedilact: 'var_prob_pedilact',
  var_prob_biogaia: 'biogaia-protectis-baby',
  formula_bebelac_3: 'bebelac-3',
  formula_supramil_2: 'supramil-2',
};

export function classifyDosageForms(haystack: string): DosageFormFilterId[] {
  const text = haystack.toLowerCase();
  const forms = new Set<DosageFormFilterId>();

  if (/قطره|drop|قطره‌چکان/.test(text)) {
    forms.add('drops');
  }
  if (/شربت|سوسپانسیون|syrup|suspension|محلول خوراکی|oral solution/.test(text)) {
    forms.add('syrup_suspension');
  }
  if (/ساشه|پودر|sachet|powder|ors|پلی‌اتیلن/.test(text)) {
    forms.add('sachet_powder');
  }
  if (/کرم|پماد|ژل|شامپو|لوسیون|شوینده|خمیردندان|موضعی|cream|ointment|shampoo|lotion|wash/.test(text)) {
    forms.add('topical');
  }
  if (/شیرخشک|formula|ببلاک|آپتامیل|نان|سوپرامیل|گیگوز|بیومیل|اپتامیل/.test(text)) {
    forms.add('formula');
  }

  return Array.from(forms);
}

export function matchesDosageFormFilter(
  haystack: string,
  filter: DosageFormFilterId,
): boolean {
  if (filter === 'all') return true;
  return classifyDosageForms(haystack).includes(filter);
}

export function extractVariantDifferentiators(haystack: string): VariantDifferentiatorBadge[] {
  const text = haystack;
  const lower = haystack.toLowerCase();
  const badges: VariantDifferentiatorBadge[] = [];
  const seen = new Set<string>();

  const push = (code: string, labelFa: string, caution: boolean) => {
    if (seen.has(code)) return;
    seen.add(code);
    badges.push({ code, labelFa, caution });
  };

  if (/\bforte\b|فورت/.test(lower)) {
    push('forte', 'مدل Forte (غلظت متفاوت از ساده)', true);
  }
  if (/\bplus\b|پلاس/.test(lower)) {
    push('plus', 'مدل Plus (ترکیب تکمیلی)', true);
  }
  if (/بدون قند|sugar[\s-]?free|فاقد قند/.test(lower)) {
    push('sugar_free', 'بدون قند', false);
  }
  if (/قطره|drop/.test(lower)) {
    push('form_drops', 'شکل: قطره', false);
  }
  if (/سوسپانسیون|suspension/.test(lower)) {
    push('form_suspension', 'شکل: سوسپانسیون', false);
  } else if (/شربت|syrup/.test(lower)) {
    push('form_syrup', 'شکل: شربت', false);
  }
  if (/ساشه|sachet/.test(lower)) {
    push('form_sachet', 'شکل: ساشه', false);
  }
  if (/مرحله\s*[۱1]|stage\s*1|\b1\b.*شیرخشک|ببلاک\s*[۱1]|آپتامیل\s*[۱1]|نان\s*[۱1]/.test(lower)) {
    push('stage_1', 'مرحله ۱ (شروع)', true);
  }
  if (/مرحله\s*[۲2]|stage\s*2|سوپرامیل\s*[۲2]|ببلاک\s*[۲2]|آپتامیل\s*[۲2]|نان\s*[۲2]/.test(lower)) {
    push('stage_2', 'مرحله ۲ (پیگیری)', true);
  }
  if (/مرحله\s*[۳3]|stage\s*3|ببلاک\s*[۳3]|آپتامیل\s*[۳3]|نان\s*[۳3]/.test(lower)) {
    push('stage_3', 'مرحله ۳ (رشد)', true);
  }
  if (/\b(ar|anti[\s-]?reflux)\b|ضد\s*رفلاکس/.test(lower)) {
    push('formula_ar', 'فرمول تخصصی AR', true);
  }
  if (/\b(lf|lactose[\s-]?free)\b|بدون لاکتوز/.test(lower)) {
    push('formula_lf', 'فرمول تخصصی LF (بدون لاکتوز)', true);
  }
  if (/\bha\b|هایپوآلرژنیک|هیدرولیز/.test(lower)) {
    push('formula_ha', 'فرمول تخصصی HA', true);
  }
  if (/pepti|پپتی/.test(lower)) {
    push('formula_pepti', 'فرمول تخصصی Pepti', true);
  }
  if (/comfort|کامفورت/.test(lower)) {
    push('formula_comfort', 'فرمول تخصصی Comfort', true);
  }

  const concMatches = text.match(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|µg|iu|g)\s*\/\s*(?:\d+(?:\.\d+)?\s*)?(?:ml|mL|میلی‌لیتر)\b/gi);
  if (concMatches && concMatches.length > 0) {
    const distinct = Array.from(new Set(concMatches.map((m) => m.replace(/\s+/g, ' ').trim()))).slice(0, 2);
    distinct.forEach((conc, idx) => {
      push(`conc_${idx}`, `غلظت گزارش‌شده: ${conc}`, true);
    });
  }

  return badges;
}

export function resolveAssetProvenance(
  productIdOrSlug: string,
  photoPath?: string | null,
): AssetProvenanceBadge {
  const canonicalId = PRODUCT_ID_ALIASES[productIdOrSlug] ?? productIdOrSlug;
  const byProductId = REGISTRY_ASSETS.find(
    (entry) =>
      entry.productId === canonicalId ||
      entry.productId === productIdOrSlug ||
      (entry.representativeMapping?.sharedWithProductIds?.includes(canonicalId) ?? false),
  );
  const byPath = photoPath
    ? REGISTRY_ASSETS.find((entry) => entry.webPath === photoPath)
    : undefined;
  const entry = byProductId;
  // A later watermark finding overrides historical packaging approval, including aliases and shared paths.
  const flaggedReview = photoReview.records.find((record) => {
    const audit = (record as typeof record & { watermarkAudit?: { status?: string } }).watermarkAudit;
    return audit?.status === 'retail-watermark-flagged' &&
      (record.id === canonicalId || record.id === entry?.productId || Boolean(photoPath && record.localPath === photoPath));
  });
  if (flaggedReview) {
    return { kind: 'PENDING_VERIFICATION', labelFa: 'بدون تصویر بسته', detailFa: 'تصویر قبلی به دلیل وجود واترمارک فروشگاهی نمایش داده نمی‌شود؛ مشخصات را از روی برچسب بسته بخوانید.', assetId: flaggedReview.id };
  }
  const historicalRejection = photoReview.records.find((record) => {
    const history = (record as typeof record & {
      historicalRejectedAsset?: { status?: string; detectedWatermark?: string };
    }).historicalRejectedAsset;
    return (record.id === canonicalId || record.id === productIdOrSlug) &&
      history?.status === 'rejected-watermark-quarantined' &&
      Boolean(photoPath && entry?.webPath && photoPath !== entry.webPath);
  });
  if (historicalRejection) {
    const history = (historicalRejection as typeof historicalRejection & {
      historicalRejectedAsset?: { detectedWatermark?: string };
    }).historicalRejectedAsset;
    const watermark = history?.detectedWatermark || 'واترمارک فروشگاهی';
    return {
      kind: 'PENDING_VERIFICATION',
      labelFa: 'بدون تصویر بسته',
      detailFa: `تصویر تاریخی به دلیل واترمارک ${watermark} رد و قرنطینه شده است؛ از تصویر جایگزین تأییدشده استفاده کنید.`,
      assetId: historicalRejection.id,
    };
  }
  if (photoPath && ((byPath && !entry) || (entry?.webPath && entry.webPath !== photoPath))) {
    return { kind: 'PENDING_VERIFICATION', labelFa: 'بدون تصویر بسته', detailFa: 'تصویر با مشخصات این محصول هماهنگ نیست؛ نام و غلظت را از روی جعبه بررسی کنید.', assetId: null };
  }

  if (entry) {
    const hasValidSha = typeof entry.sha256 === 'string' && /^[a-f0-9]{64}$/.test(entry.sha256);
    if (
      entry.displayAllowed === true &&
      Boolean(photoPath && entry.webPath === photoPath) &&
      hasValidSha &&
      entry.imageOrigin === 'original_packaging' &&
      entry.confidenceTier === 'approved_original'
    ) {
      return {
        kind: 'VERIFIED_PACKAGING',
        labelFa: 'بسته‌بندی اصلی تأییدشده',
        detailFa: 'تصویر بسته‌بندی اصلی بررسی و تأیید شده است — نام و غلظت بطری خود را جداگانه بررسی کنید.',
        assetId: entry.productId,
      };
    }
    if (
      entry.displayAllowed === true &&
      entry.imageOrigin === 'educational_medical_illustration'
    ) {
      return {
        kind: 'EDUCATIONAL_ILLUSTRATION',
        labelFa: 'تصویر آموزشی',
        detailFa:
          entry.representativeMapping?.disclosureFa ||
          'تصویر آموزشی جهت آشنایی با دسته محصول است و جایگزین تطبیق برچسب بسته‌بندی واقعی نیست.',
        assetId: entry.productId,
      };
    }
    if (entry.displayAllowed === false || entry.confidenceTier === 'review_candidate') {
      return {
        kind: 'PENDING_VERIFICATION',
        labelFa: 'بدون تصویر بسته',
        detailFa:
          entry.representativeMapping?.disclosureFa ||
          'تصویر اختصاصی این بسته هنوز ثبت نشده است؛ به متن نام و غلظت روی جعبه بسنده کنید.',
        assetId: entry.productId,
      };
    }
  }

  if (
    photoPath &&
    /^\/assets\/images\/(img_med_|img_supp_|img_hyg_|img_prod_|img_guide_|mano_)/.test(photoPath)
  ) {
    return {
      kind: 'EDUCATIONAL_ILLUSTRATION',
      labelFa: 'تصویر آموزشی',
      detailFa: 'تصویر آموزشی جهت آشنایی با دسته محصول است و جایگزین تطبیق برچسب بسته‌بندی واقعی نیست.',
      assetId: null,
    };
  }

  return {
    kind: 'PENDING_VERIFICATION',
    labelFa: 'بدون تصویر بسته',
    detailFa: 'تصویر اختصاصی بسته‌بندی این محصول هنوز ثبت نشده است؛ برچسب واقعی بسته را بررسی کنید.',
    assetId: null,
  };
}
