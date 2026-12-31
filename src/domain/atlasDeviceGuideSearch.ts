import { normalizePackageSearch } from './packagePhotoSearch.ts';

const thermometry = { id: 'thermometry', labelFa: 'راهنمای انتخاب دماسنج و تب‌سنجی' } as const;
const oralSyringe = { id: 'oral_syringe_liquid', labelFa: 'راهنمای اندازه‌گیری با سرنگ مدرج خوراکی' } as const;

// Navigation only. These terms do not identify a product or assert equivalence.
export function atlasDeviceGuideSearch(query: string) {
  const name = normalizePackageSearch(query).replace(/\s/g, '');
  if (/^(?:تبسنج(?:دیجیتال)?|دماسنج(?:دیجیتال)?|ترمومتر|thermometer)$/.test(name)) return thermometry;
  if (/^(?:سرنگ|سرنگخوراکی|سرنگمدرج|سرنگمدرجخوراکی|سرنگخوراکیمدرج|oralsyringe)$/.test(name)) return oralSyringe;
  return undefined;
}

export function atlasDeviceBrowseGuides(category: string | undefined, query: string, visualCount: number) {
  return category === 'care_device' && !query.trim() && visualCount === 0
    ? [thermometry, oralSyringe] as const
    : [] as const;
}
