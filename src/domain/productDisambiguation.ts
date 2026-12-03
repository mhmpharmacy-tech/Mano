import centralRegistry from '../data/catalog-review/central-asset-registry.json';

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

interface RegistryEntry {
  assetId: string;
  status: string;
  assetKind: string;
  localWebPath: string | null;
  sha256: string | null;
  productIds: string[];
  notesFa?: string;
}

const REGISTRY_ENTRIES: readonly RegistryEntry[] =
  (centralRegistry as { entries?: RegistryEntry[] }).entries ?? [];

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
  const byProductId = REGISTRY_ENTRIES.find((entry) => entry.productIds.includes(productIdOrSlug));
  const byPath = photoPath
    ? REGISTRY_ENTRIES.find((entry) => entry.localWebPath === photoPath)
    : undefined;
  const entry = byProductId ?? byPath;

  if (entry) {
    const hasValidSha = typeof entry.sha256 === 'string' && /^[a-f0-9]{64}$/.test(entry.sha256);
    if (entry.status === 'active' && hasValidSha && entry.assetKind === 'packaging_photo') {
      return {
        kind: 'VERIFIED_PACKAGING',
        labelFa: 'بسته‌بندی اصلی تأییدشده',
        detailFa: 'تطبیق‌شده در ثبت مرکزی تصاویر با اثرانگشت SHA-256 — نام و غلظت بطری خود را جداگانه بررسی کنید.',
        assetId: entry.assetId,
      };
    }
    if (entry.status === 'pending' || entry.status === 'rejected') {
      return {
        kind: 'PENDING_VERIFICATION',
        labelFa: 'در انتظار تأیید تصویر',
        detailFa: entry.notesFa || 'تصویر بسته‌بندی اصلی هنوز تأیید نشده است؛ به متن نام و غلظت بسنده کنید.',
        assetId: entry.assetId,
      };
    }
  }

  if (photoPath && /^\/assets\/images\/(img_med_|img_supp_|img_hyg_|mano_)/.test(photoPath)) {
    return {
      kind: 'EDUCATIONAL_ILLUSTRATION',
      labelFa: 'تصویر آموزشی',
      detailFa: 'تصویر آموزشی جهت آشنایی با دسته محصول است و جایگزین تطبیق برچسب بسته‌بندی واقعی نیست.',
      assetId: null,
    };
  }

  return {
    kind: 'PENDING_VERIFICATION',
    labelFa: 'در انتظار تأیید تصویر',
    detailFa: 'مرجع تصویری بسته‌بندی اصلی این محصول هنوز ثبت یا تأیید نشده است.',
    assetId: null,
  };
}
