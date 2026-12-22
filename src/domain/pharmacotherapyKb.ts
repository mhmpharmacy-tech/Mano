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

export const MEDSCAPE_REFERENCE_URLS: Readonly<Record<string, string>> = {
  acetaminophen: 'https://reference.medscape.com/drug/tylenol-acetaminophen-343346',
  ibuprofen: 'https://reference.medscape.com/drug/advil-motrin-ibuprofen-343289',
  cetirizine: 'https://reference.medscape.com/drug/zyrtec-cetirizine-343384',
  ketotifen: 'https://reference.medscape.com/drug/zaditor-alaway-ketotifen-ophthalmic-343652',
  diphenhydramine: 'https://reference.medscape.com/drug/benadryl-diphenhydramine-343392',
  ondansetron: 'https://reference.medscape.com/drug/zofran-ondansetron-342052',
  oseltamivir: 'https://reference.medscape.com/drug/tamiflu-oseltamivir-342616',
  famotidine: 'https://reference.medscape.com/drug/pepcid-famotidine-341989',
  nystatin: 'https://reference.medscape.com/drug/mycostatin-nilstat-nystatin-342594',
  metronidazole: 'https://reference.medscape.com/drug/flagyl-metronidazole-342566',
  dicyclomine: 'https://reference.medscape.com/drug/bentyl-dicyclomine-341990',
  'hyoscine-butylbromide': 'https://reference.medscape.com/drug/scopolamine-342062',
  amoxicillin: 'https://reference.medscape.com/drug/amoxil-amoxicillin-342473',
  'amoxicillin-clavulanate': 'https://reference.medscape.com/drug/augmentin-amoxicillin-clavulanate-342474',
  azithromycin: 'https://reference.medscape.com/drug/zithromax-zmax-azithromycin-342523',
  cefixime: 'https://reference.medscape.com/drug/suprax-cefixime-342505',
  'salbutamol-inhaled': 'https://reference.medscape.com/drug/proventil-hfa-ventolin-hfa-albuterol-343426',
  'prednisolone-oral': 'https://reference.medscape.com/drug/prednisolone-342745',
  'peg-3350': 'https://reference.medscape.com/drug/miralax-polyethylene-glycol-3350-342018',
  'clotrimazole-topical': 'https://reference.medscape.com/drug/lotrimin-af-clotrimazole-topical-343490',
  cephalexin: 'https://reference.medscape.com/drug/keflex-cephalexin-342490',
  'budesonide-inhaled': 'https://reference.medscape.com/drug/pulmicort-flexhaler-budesonide-inhaled-343412',
  'fluticasone-propionate-inhaled': 'https://reference.medscape.com/drug/flovent-hfa-flovent-diskus-fluticasone-inhaled-343415',
  montelukast: 'https://reference.medscape.com/drug/singulair-montelukast-343440',
  desloratadine: 'https://reference.medscape.com/drug/clarinex-desloratadine-343387',
  loratadine: 'https://reference.medscape.com/drug/claritin-loratadine-343400',
  'mupirocin-topical': 'https://reference.medscape.com/drug/bactroban-centany-mupirocin-343471',
  'hydrocortisone-topical': 'https://reference.medscape.com/drug/cortizone-10-hydrocortisone-topical-343523',
  'zinc-sulfate-oral': 'https://reference.medscape.com/drug/zinc-344452',
  'ors-low-osmolarity': 'https://reference.medscape.com/drug/electrolytes-oral-pedialyte-344432',
};

export function getMedscapeReferenceUrl(drugId: string): string | null {
  return MEDSCAPE_REFERENCE_URLS[drugId.trim()] ?? null;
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
  'نبود هشدار در این بررسی‌گر محدود ۳۰ دارویی به‌معنای نبود تداخل دارویی، تداخل با مکمل‌ها/فرآورده‌های ترکیبی یا ایمن بودن نسخه نیست؛ ارزیابی جامع بر عهده داروساز و پزشک است.';

const SEDATING_OR_ANTICHOLINERGIC_IDS = new Set([
  'diphenhydramine',
  'cetirizine',
  'ketotifen',
  'dicyclomine',
  'hyoscine-butylbromide',
]);

const NON_SEDATING_ANTIHISTAMINE_IDS = new Set([
  'cetirizine',
  'loratadine',
  'desloratadine',
]);

const BETA_LACTAM_IDS = new Set([
  'amoxicillin',
  'amoxicillin-clavulanate',
  'cefixime',
  'cephalexin',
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

  const betaLactams = uniqueIds.filter((id) => BETA_LACTAM_IDS.has(id));
  const onlyAmoxPair =
    betaLactams.length === 2 && set.has('amoxicillin') && set.has('amoxicillin-clavulanate');
  if (betaLactams.length >= 2 && !onlyAmoxPair) {
    alerts.push({
      code: 'DUAL_BETA_LACTAM',
      severity: 'MODERATE',
      involvedIds: betaLactams,
      titleFa: 'هم‌زمانی چند آنتی‌بیوتیک بتالاکتام خوراکی',
      detailFa:
        'مصرف هم‌زمان بیش از یک آنتی‌بیوتیک بتالاکتام (آموکسی‌سیلین/کوآموکسی‌کلاو/سفیکسیم/سفالکسین) معمولاً غیرضروری و نیازمند بازبینی فوری نسخه توسط پزشک و داروساز است.',
    });
  }

  if (set.has('budesonide-inhaled') && set.has('fluticasone-propionate-inhaled')) {
    alerts.push({
      code: 'DUAL_INHALED_CORTICOSTEROID',
      severity: 'HIGH',
      involvedIds: ['budesonide-inhaled', 'fluticasone-propionate-inhaled'],
      titleFa: 'هم‌پوشانی دو کورتون استنشاقی (بودزوناید + فلوتیکازون)',
      detailFa:
        'تجویز هم‌زمان دو کورتیکواستروئید استنشاقی مجزا خطر برفک دهان، سرکوب محور آدرنال و اثر بر سرعت رشد قدی کودک را بالا می‌برد؛ نسخه را با پزشک بررسی کنید.',
    });
  }

  const nonSedatingAh = uniqueIds.filter((id) => NON_SEDATING_ANTIHISTAMINE_IDS.has(id));
  if (nonSedatingAh.length >= 2) {
    const parentMetabolitePair = set.has('loratadine') && set.has('desloratadine');
    alerts.push({
      code: 'DUPLICATE_NONSEDATING_ANTIHISTAMINE',
      severity: 'HIGH',
      involvedIds: nonSedatingAh,
      titleFa: parentMetabolitePair
        ? 'تکرار مستقیم لوراتادین و دسلوراتادین (داروی مادر و متابولیت فعال)'
        : 'هم‌پوشانی دو آنتی‌هیستامین نسل دوم (ستریزین / لوراتادین / دسلوراتادین)',
      detailFa:
        'دسلوراتادین متابولیت فعال لوراتادین است و مصرف هم‌زمان بیش از یک آنتی‌هیستامین H1 نسل دوم تکرار درمانی غیرضروری محسوب می‌شود.',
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

  if (set.has('montelukast')) {
    alerts.push({
      code: 'MONTELUKAST_NEUROPSYCHIATRIC_COUNSELING',
      severity: 'MODERATE',
      involvedIds: ['montelukast'],
      titleFa: 'یادآور مشاوره اجباری هشدار جعبه سیاه مونته‌لوکاست',
      detailFa:
        'پیش از تحویل مونته‌لوکاست، به والدین درباره پایش کابوس شبانه، بدخوابی، بی‌قراری، پرخاشگری یا تغییر خلق کودک اطلاع‌رسانی شود (FDA Boxed Warning).',
    });
  }

  return {
    selectedIds: uniqueIds,
    alerts,
    disclaimerFa: REGIMEN_CHECK_DISCLAIMER_FA,
  };
}

export type ClinicalSignOffDecision = 'APPROVED_BY_CLINICIAN' | 'CHANGES_REQUESTED';

export interface ClinicalSignOffRecord {
  id: string;
  drugId: string;
  kbRevision: string;
  contentFingerprint: string;
  reviewerNameFa: string;
  reviewerRoleFa: string;
  reviewerLicenseId: string;
  decision: ClinicalSignOffDecision;
  reviewNoteFa: string;
  signedAtIso: string;
  signedAtLabelFa: string;
}

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function sha256HexSync(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  const rotr = (v: number, n: number) => (v >>> n) | (v << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let i = 0; i < 64; i++) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
}

export function computePharmacotherapyEntryFingerprint(entry: PharmacotherapyEntry): string {
  // Versioned UTF-8 byte-length framing: identical across web and Android,
  // unambiguous even if clinical fields contain separators or Persian text.
  const fields = [
    entry.id,
    entry.genericName,
    entry.genericNameFa,
    entry.brandNameContextFa,
    entry.pharmacologicClass,
    entry.mechanismOfAction,
    entry.indication,
    entry.pediatricDosing,
    entry.weightBasedDosing,
    entry.maximumSingleDose,
    entry.maximumDailyDose,
    entry.frequency,
    entry.duration,
    entry.minimumAge,
    entry.contraindications,
    entry.precautions,
    entry.renalAdjustment,
    entry.hepaticAdjustment,
    entry.drugInteractions,
    entry.adverseEffects,
    entry.monitoring,
    entry.administration,
    entry.storage,
    entry.counseling,
    entry.offLabelStatus,
    entry.evidenceSource.publisher,
    entry.evidenceSource.url,
    entry.evidenceSource.section,
    entry.evidenceSource.retrievedOn,
    entry.evidenceRevision,
    entry.clinicalReviewStatus,
  ];
  const canonical = 'mano-pharmacotherapy-v2:' + fields.map(value => new TextEncoder().encode(value).length + ':' + value).join('');
  return sha256HexSync(canonical);
}

export function isClinicalSignOffCurrent(
  record: ClinicalSignOffRecord | undefined,
  entry: PharmacotherapyEntry,
  kbRevision: string,
): boolean {
  if (!record) return false;
  return (
    record.drugId === entry.id &&
    record.kbRevision === kbRevision &&
    record.contentFingerprint === computePharmacotherapyEntryFingerprint(entry)
  );
}

export function buildClinicalSignOffAuditText(
  entry: PharmacotherapyEntry,
  record: ClinicalSignOffRecord,
  kbRevision: string,
): string {
  const current = isClinicalSignOffCurrent(record, entry, kbRevision);
  return [
    'برگه ممیزی امضای بازبینی بالینی — مانو کید (مخصوص تیم داروسازی و حاکمیت بالینی)',
    `دارو: ${entry.genericNameFa} (${entry.genericName}) [${entry.id}]`,
    `نسخه پایگاه دانش: ${record.kbRevision} | وضعیت اعتبار امضا: ${current ? 'معتبر برای همین نسخه' : 'منقضی (محتوا تغییر کرده و نیازمند بازبینی مجدد است)'}`,
    `تصمیم بازبین: ${record.decision === 'APPROVED_BY_CLINICIAN' ? 'تأیید بالینی برای ارتقا به مرحله بعدی حاکمیت' : 'نیازمند اصلاح پیش از تأیید'}`,
    `بازبین: ${record.reviewerNameFa} (${record.reviewerRoleFa})${record.reviewerLicenseId ? ` · کد نظام: ${record.reviewerLicenseId}` : ''}`,
    `تاریخ ثبت امضا: ${record.signedAtLabelFa} (${record.signedAtIso})`,
    `اثرانگشت SHA-256 محتوا: ${record.contentFingerprint}`,
    `یادداشت بالینی بازبین: ${record.reviewNoteFa || '—'}`,
    'یادداشت ایمنی: این امضا جهت قفل و ممیزی نسخه ثبت شده و به‌تنهایی باعث انتشار خودکار برای خانواده نمی‌شود.',
  ].join('\n');
}

