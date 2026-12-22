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

export function compareAtlasIdentities(a: AtlasIdentity, b: AtlasIdentity) {
  return ATLAS_IDENTITY_FIELDS.map(({ key, label }) => ({
    key, label, left: a[key], right: b[key],
    status: compareAtlasField(a[key], b[key]),
  }));
}
