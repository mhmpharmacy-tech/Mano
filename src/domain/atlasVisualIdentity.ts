import { normalizePackageSearch } from './packagePhotoSearch.ts';

// Visual matching only. Ignore spacing differences without converting units or doses.
export function atlasVisualIdentityText(value?: string | null): string | undefined {
  if (!value || /نامشخص|نامعلوم|ثبت نشده|تأیید نشده|unknown/i.test(value)) return undefined;
  const normalized = normalizePackageSearch(value).trim();
  if (!normalized || /\d\s+\d/.test(normalized)) return undefined;
  return normalized.replace(/\s/g, '');
}
