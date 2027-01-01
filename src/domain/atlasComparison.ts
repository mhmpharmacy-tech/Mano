import { atlasPackForDisplay } from './atlasReportedFacts.ts';
import { normalizePackageSearch } from './packagePhotoSearch.ts';

export type AtlasIdentity = {
  active?: string | null;
  form?: string | null;
  strength?: string | null;
  pack?: string | null;
  manufacturer?: string | null;
};
export type AtlasField = keyof AtlasIdentity;
export type AtlasDifference = 'same_text' | 'different_text' | 'unknown';

export const ATLAS_IDENTITY_FIELDS: ReadonlyArray<{ key: AtlasField; label: string }> = [
  { key: 'active', label: 'ماده مؤثره / ترکیب ثبت‌شده' },
  { key: 'form', label: 'شکل فرآورده' },
  { key: 'strength', label: 'غلظت' },
  { key: 'pack', label: 'حجم یا اندازه بسته' },
  { key: 'manufacturer', label: 'شرکت' },
];

export function compareAtlasField(a?: string | null, b?: string | null): AtlasDifference {
  const left = normalizePackageSearch(a ?? '');
  const right = normalizePackageSearch(b ?? '');
  if (!left || !right || /^(unknown|نامشخص|نامعلوم|تأیید نشده|تایید نشده|[-–—])$/.test(left) || /^(unknown|نامشخص|نامعلوم|تأیید نشده|تایید نشده|[-–—])$/.test(right)) return 'unknown';
  return left === right ? 'same_text' : 'different_text';
}

// Only a standalone integer volume. Do not normalize concentration or multi-pack expressions.
function comparisonValue(key: AtlasField, value?: string | null) {
  return key === 'pack' ? value?.trim().replace(/^([0-9۰-۹٠-٩]+)\s*(?:ml|میلی[\s\u200c]*لیتر)$/i, '$1 mL') : value;
}

export function compareAtlasIdentities(a: AtlasIdentity, b: AtlasIdentity) {
  return ATLAS_IDENTITY_FIELDS.map(({ key, label }) => ({
    key, label, left: a[key], right: b[key],
    status: compareAtlasField(comparisonValue(key, a[key]), comparisonValue(key, b[key])),
  }));
}

export const MAX_ATLAS_COMPARE_PRODUCTS = 4;

export type AtlasSelection = { key: string; group: string; packageIdentificationOnly?: boolean };

export function toggleAtlasSelection<T extends AtlasSelection>(
  selected: readonly T[], candidate: T, group?: string,
): readonly T[] {
  if (selected.some(item => item.key === candidate.key)) return selected.filter(item => item.key !== candidate.key);
  if (candidate.packageIdentificationOnly || selected.length >= MAX_ATLAS_COMPARE_PRODUCTS ||
      (group && candidate.group !== group) || selected.some(item => item.group !== candidate.group)) return selected;
  return [...selected, candidate];
}

export function summarizeAtlasComparison(identities: readonly AtlasIdentity[]) {
  return ATLAS_IDENTITY_FIELDS.map(field => {
    const values = identities.map(identity => identity[field.key]);
    const known = values.filter(value => compareAtlasField(value, value) === 'same_text');
    return {
      ...field,
      values,
      differs: known.some(value => compareAtlasField(comparisonValue(field.key, known[0]), comparisonValue(field.key, value)) === 'different_text'),
      incomplete: known.length < values.length,
    };
  });
}

export function atlasComparisonTip(group: string, identity: AtlasIdentity) {
  if (group === 'formula' || group === 'special_formula' || group === 'special_nutrition')
    return 'مرحله و دستور آماده‌سازی همین بسته را چک کنید. شیرخشک تخصصی را بدون نظر پزشک عوض نکنید.';
  if (group === 'medicine' || group === 'cough' || group === 'colic_support') {
    if (compareAtlasField(identity.strength, identity.strength) === 'unknown')
      return 'غلظت ثبت نشده؛ بسته را به داروساز نشان دهید و بر اساس این مقایسه جایگزین نکنید.';
    return 'نام ماده، شکل و غلظت روی بسته را با نسخه یا دستور داروساز تطبیق دهید.';
  }
  if (['supplement', 'appetite_growth'].includes(group))
    return 'مقدار هر ترکیب را در واحد یکسان و روی همان برچسب چک کنید؛ حجم بیشتر یعنی مقدار مصرف بیشتر نیست.';
  if (group === 'oral_rehydration')
    return 'حجم آب و مهلت نگهداری محلول را فقط از دستور همان بسته بردارید.';
  if (group === 'feeding_device' || group === 'care_device')
    return 'اندازه و سازگاری مدل را با وسیله‌ای که دارید بررسی کنید.';
  if (group === 'oral_care' || group === 'teething')
    return 'گروه سنی و هشدارهای همین مدل را روی بسته بررسی کنید.';
  if (group === 'food') return 'مرحلهٔ سنی و فهرست مواد حساسیت‌زا را روی بسته بررسی کنید.';
  return 'ترکیبات و موارد احتیاط همین بسته را بررسی کنید؛ مشخصات مدل دیگر به این محصول تعمیم ندارد.';
}

export function reviewedComparisonIdentity(product: {key:string; reportedIdentity?:AtlasIdentity | null}, reviews: Parameters<typeof atlasPackForDisplay>[2]): AtlasIdentity {
  const identity = product.reportedIdentity ?? {};
  const pack = atlasPackForDisplay(product.key, identity.pack?.trim() || null, reviews);
  return pack ? {...identity, pack} : identity;
}

/** Remove only the obsolete unknown-size suffix when the exact review and displayed size agree. */
export function comparisonName(product: Parameters<typeof reviewedComparisonIdentity>[0] & {name:string}, reviews: Parameters<typeof atlasPackForDisplay>[2]) {
  const size = atlasPackForDisplay(product.key, null, reviews);
  return size && size === reviewedComparisonIdentity(product, reviews).pack
    ? product.name.replace(/؛ حجم بسته نامعلوم$/, '؛ ' + size)
    : product.name;
}
