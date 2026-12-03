import manifest from '../data/clinical-rules/pediatric-pharmacotherapy-kb.json';

export const PHARMACOTHERAPY_UNKNOWN_FA =
  'رکوردی با این نام در پایگاه دانش فعلی یافت نشد؛ نبود رکورد به معنای ایمن یا مجاز بودن مصرف نیست (UNKNOWN / NEEDS_CLINICAL_REVIEW).';

export interface PharmacotherapyEvidenceSource {
  publisher: string;
  url: string;
  section: string;
  retrievedOn: string;
}

export interface PharmacotherapyEntry {
  id: string;
  genericName: string;
  genericNameFa: string;
  brandNameContextFa: string;
  pharmacologicClass: string;
  mechanismOfAction: string;
  indication: string;
  pediatricDosing: string;
  weightBasedDosing: string;
  maximumSingleDose: string;
  maximumDailyDose: string;
  frequency: string;
  duration: string;
  minimumAge: string;
  contraindications: string;
  precautions: string;
  renalAdjustment: string;
  hepaticAdjustment: string;
  drugInteractions: string;
  adverseEffects: string;
  monitoring: string;
  administration: string;
  storage: string;
  counseling: string;
  offLabelStatus: string;
  evidenceSource: PharmacotherapyEvidenceSource;
  evidenceRevision: string;
  clinicalReviewStatus: 'NEEDS_CLINICAL_REVIEW';
}

export interface PharmacotherapyKbManifest {
  schemaVersion: number;
  revision: string;
  mode: 'REVIEW_ONLY';
  publishToFamilyAllowed: false;
  retrievedOn: string;
  reviewers: string[];
  frozenEvidenceHash: null;
  limitationsFa: string[];
  entries: PharmacotherapyEntry[];
}

const REQUIRED_TEXT_FIELDS: (keyof PharmacotherapyEntry)[] = [
  'id',
  'genericName',
  'genericNameFa',
  'brandNameContextFa',
  'pharmacologicClass',
  'mechanismOfAction',
  'indication',
  'pediatricDosing',
  'weightBasedDosing',
  'maximumSingleDose',
  'maximumDailyDose',
  'frequency',
  'duration',
  'minimumAge',
  'contraindications',
  'precautions',
  'renalAdjustment',
  'hepaticAdjustment',
  'drugInteractions',
  'adverseEffects',
  'monitoring',
  'administration',
  'storage',
  'counseling',
  'offLabelStatus',
  'evidenceRevision',
];

function isNonBlank(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validatePharmacotherapyKb(raw: unknown): raw is PharmacotherapyKbManifest {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Partial<PharmacotherapyKbManifest>;
  if (
    r.schemaVersion !== 1 ||
    r.mode !== 'REVIEW_ONLY' ||
    r.publishToFamilyAllowed !== false ||
    !isNonBlank(r.revision) ||
    !isNonBlank(r.retrievedOn) ||
    !Array.isArray(r.reviewers) ||
    r.reviewers.length !== 0 ||
    r.frozenEvidenceHash !== null ||
    !Array.isArray(r.limitationsFa) ||
    r.limitationsFa.length < 4 ||
    !r.limitationsFa.every(isNonBlank) ||
    !Array.isArray(r.entries) ||
    r.entries.length === 0
  ) {
    return false;
  }

  const ids = new Set<string>();
  const generics = new Set<string>();

  for (const entry of r.entries) {
    if (!entry || typeof entry !== 'object') return false;
    if (entry.clinicalReviewStatus !== 'NEEDS_CLINICAL_REVIEW') return false;
    for (const field of REQUIRED_TEXT_FIELDS) {
      if (!isNonBlank(entry[field])) return false;
    }
    const src = entry.evidenceSource;
    if (
      !src ||
      !isNonBlank(src.publisher) ||
      !isNonBlank(src.section) ||
      !isNonBlank(src.retrievedOn) ||
      !isNonBlank(src.url) ||
      !src.url.startsWith('https://')
    ) {
      return false;
    }
    // Never allow unverified paywalled source claims in this automated draft
    if (/uptodate|lexicomp|harriet\s+lane/i.test(src.publisher) || /uptodate|lexicomp/i.test(src.url)) {
      return false;
    }
    if (ids.has(entry.id) || generics.has(entry.genericName.toLowerCase())) return false;
    ids.add(entry.id);
    generics.add(entry.genericName.toLowerCase());
  }

  return true;
}

export function pharmacotherapyKbData(raw: unknown = manifest): PharmacotherapyKbManifest | null {
  return validatePharmacotherapyKb(raw) ? raw : null;
}

const normalizeQuery = (q: string) =>
  q
    .trim()
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\s\u200c]+/g, ' ');

export function searchPharmacotherapyKb(
  query: string,
  raw: unknown = manifest,
): PharmacotherapyEntry[] {
  const data = pharmacotherapyKbData(raw);
  if (!data) return [];
  const q = normalizeQuery(query);
  if (!q) return data.entries;
  return data.entries.filter((entry) => {
    const haystack = normalizeQuery(
      `${entry.id} ${entry.genericName} ${entry.genericNameFa} ${entry.pharmacologicClass}`,
    );
    return haystack.includes(q);
  });
}

export function findPharmacotherapyEntryById(
  id: string,
  raw: unknown = manifest,
): PharmacotherapyEntry | null {
  const data = pharmacotherapyKbData(raw);
  if (!data || !id.trim()) return null;
  return data.entries.find((e) => e.id === id.trim()) ?? null;
}

export function buildPharmacotherapyReviewSheetText(
  id: string,
  raw: unknown = manifest,
): string | null {
  const data = pharmacotherapyKbData(raw);
  const entry = data ? findPharmacotherapyEntryById(id, data) : null;
  if (!data || !entry) return null;
  return [
    `برگه بازبینی تخصصی فارماکوتراپی اطفال — وضعیت: ${entry.clinicalReviewStatus}`,
    `نسخه پایگاه دانش: ${data.revision} | انتشار برای خانواده: غیرمجاز (REVIEW_ONLY)`,
    `نام ژنریک: ${entry.genericName} (${entry.genericNameFa})`,
    `زمینه فرآورده ایران: ${entry.brandNameContextFa}`,
    `دسته دارویی: ${entry.pharmacologicClass}`,
    `مکانیسم اثر: ${entry.mechanismOfAction}`,
    `اندیکاسیون: ${entry.indication}`,
    `دوزینگ اطفال: ${entry.pediatricDosing}`,
    `دوز وزنی: ${entry.weightBasedDosing}`,
    `حداکثر تک‌دوز: ${entry.maximumSingleDose} | حداکثر روزانه: ${entry.maximumDailyDose}`,
    `فاصله مصرف: ${entry.frequency} | طول دوره: ${entry.duration}`,
    `حداقل سن: ${entry.minimumAge}`,
    `موارد منع مصرف: ${entry.contraindications}`,
    `احتیاط‌ها: ${entry.precautions}`,
    `تعدیل کلیوی: ${entry.renalAdjustment}`,
    `تعدیل کبدی: ${entry.hepaticAdjustment}`,
    `تداخلات دارویی: ${entry.drugInteractions}`,
    `عوارض جانبی: ${entry.adverseEffects}`,
    `پایش: ${entry.monitoring}`,
    `نحوه مصرف: ${entry.administration}`,
    `نگهداری: ${entry.storage}`,
    `مشاوره داروساز: ${entry.counseling}`,
    `وضعیت Off-label: ${entry.offLabelStatus}`,
    `منبع بازبینی‌شده: ${entry.evidenceSource.publisher} — ${entry.evidenceSource.section} (${entry.evidenceSource.url} | ${entry.evidenceSource.retrievedOn})`,
  ].join('\n');
}
