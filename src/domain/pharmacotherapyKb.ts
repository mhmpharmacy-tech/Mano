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

export type RegimenAlertSeverity = 'HIGH' | 'MODERATE';

export interface PharmacotherapyRegimenAlert {
  code: string;
  severity: RegimenAlertSeverity;
  involvedIds: readonly string[];
  titleFa: string;
  detailFa: string;
}

export interface PharmacotherapyRegimenCheckResult {
  selectedIds: readonly string[];
  alerts: readonly PharmacotherapyRegimenAlert[];
  disclaimerFa: string;
}

export const REGIMEN_CHECK_DISCLAIMER_FA =
  'نبود هشدار در این بررسی‌گر محدود ۲۰ دارویی به‌معنای نبود تداخل دارویی، تداخل با مکمل‌ها/فرآورده‌های ترکیبی یا ایمن بودن نسخه نیست؛ ارزیابی جامع بر عهده داروساز و پزشک است.';

const SEDATING_OR_ANTICHOLINERGIC_IDS = new Set([
  'diphenhydramine',
  'cetirizine',
  'ketotifen',
  'dicyclomine',
  'hyoscine-butylbromide',
]);

export function evaluatePharmacotherapyRegimenAlerts(
  selectedDrugIds: readonly string[],
): PharmacotherapyRegimenCheckResult {
  const uniqueIds = Array.from(new Set(selectedDrugIds.map((id) => id.trim()).filter(Boolean)));
  const set = new Set(uniqueIds);
  const alerts: PharmacotherapyRegimenAlert[] = [];

  if (set.has('amoxicillin') && set.has('amoxicillin-clavulanate')) {
    alerts.push({
      code: 'DUPLICATE_AMOXICILLIN',
      severity: 'HIGH',
      involvedIds: ['amoxicillin', 'amoxicillin-clavulanate'],
      titleFa: 'هم‌پوشانی مستقیم آموکسی‌سیلین و کوآموکسی‌کلاو',
      detailFa:
        'کوآموکسی‌کلاو حاوی آموکسی‌سیلین است؛ تجویز هم‌زمان هر دو باعث دوبرابر شدن ماده مؤثره آموکسی‌سیلین و خطای نسخه‌پیچی می‌شود.',
    });
  }

  if (set.has('cefixime') && (set.has('amoxicillin') || set.has('amoxicillin-clavulanate'))) {
    const partner = set.has('amoxicillin-clavulanate') ? 'amoxicillin-clavulanate' : 'amoxicillin';
    alerts.push({
      code: 'DUAL_BETA_LACTAM',
      severity: 'MODERATE',
      involvedIds: ['cefixime', partner],
      titleFa: 'هم‌زمانی دو آنتی‌بیوتیک بتالاکتام (سفیکسیم + آموکسی‌سیلین/کوآموکسی‌کلاو)',
      detailFa:
        'مصرف هم‌زمان دو آنتی‌بیوتیک بتالاکتام خوراکی معمولاً غیرضروری و نیازمند بازبینی فوری اندیکاسیون و نسخه توسط پزشک/داروساز است.',
    });
  }

  if (set.has('ondansetron') && set.has('azithromycin')) {
    alerts.push({
      code: 'QT_PROLONGATION_PAIR',
      severity: 'HIGH',
      involvedIds: ['ondansetron', 'azithromycin'],
      titleFa: 'خطر تجمعی طولانی‌شدن فاصله QT قلبی (اندانسترون + آزیترومایسین)',
      detailFa:
        'هر دو دارو می‌توانند فاصله QT را طولانی کنند؛ به‌ویژه در کودکان مبتلا به استفراغ/اسهال با احتمال کاهش پتاسیم یا منیزیم نیازمند ارزیابی دقیق پزشک است.',
    });
  }

  const sedatingOverlap = uniqueIds.filter((id) => SEDATING_OR_ANTICHOLINERGIC_IDS.has(id));
  if (sedatingOverlap.length >= 2) {
    alerts.push({
      code: 'ANTICHOLINERGIC_SEDATIVE_STACK',
      severity: 'HIGH',
      involvedIds: sedatingOverlap,
      titleFa: 'تجمع اثر خواب‌آوری و/یا آنتی‌کولینرژیک',
      detailFa:
        'هم‌زمانی بیش از یک آنتی‌هیستامین یا ضداسپاسم می‌تواند خواب‌آلودگی شدید، بی‌قراری پارادوکس، خشکی دهان، تاکی‌کاردی و در خردسالان خطر تنفسی ایجاد کند.',
    });
  }

  if (set.has('prednisolone-oral') && set.has('ibuprofen')) {
    alerts.push({
      code: 'STEROID_NSAID_GI_RISK',
      severity: 'MODERATE',
      involvedIds: ['prednisolone-oral', 'ibuprofen'],
      titleFa: 'افزایش خطر تحریک گوارشی (پردنیزولون خوراکی + ایبوپروفن)',
      detailFa:
        'مصرف هم‌زمان کورتیکواستروئید سیستمیک با NSAID خطر تحریک یا خونریزی گوارشی را بالا می‌برد؛ در صورت نیاز تب‌بر جایگزین با پزشک بررسی شود.',
    });
  }

  if (
    set.has('salbutamol-inhaled') &&
    (set.has('hyoscine-butylbromide') || set.has('dicyclomine'))
  ) {
    const anti = set.has('dicyclomine') ? 'dicyclomine' : 'hyoscine-butylbromide';
    alerts.push({
      code: 'TACHYCARDIA_STACK',
      severity: 'MODERATE',
      involvedIds: ['salbutamol-inhaled', anti],
      titleFa: 'احتمال تشدید تپش قلب (سالبوتامول + آنتی‌کولینرژیک)',
      detailFa:
        'هم‌زمانی بتاآگونیست استنشاقی و داروی آنتی‌کولینرژیک می‌تواند ضربان قلب کودک را به‌طور تجمعی افزایش دهد.',
    });
  }

  if (set.has('dicyclomine')) {
    alerts.push({
      code: 'DICYCLOMINE_INFANT_HAZARD',
      severity: 'HIGH',
      involvedIds: ['dicyclomine'],
      titleFa: 'هشدار مطلق سنی دی‌سیکلومین در شیرخواران زیر ۶ ماه',
      detailFa:
        'دی‌سیکلومین در شیرخواران زیر ۶ ماه به‌طور مطلق منع مصرف دارد (گزارش آپنه، تشنج و مرگ در بروشور FDA).',
    });
  }

  return {
    selectedIds: uniqueIds,
    alerts,
    disclaimerFa: REGIMEN_CHECK_DISCLAIMER_FA,
  };
}

