import supplementDisplay from '../data/clinical-rules/supplement-counseling-display.json';
import rawProfiles from '../data/clinical-rules/catalog-reference-profiles.json';
import ownerConfirmedPacks from '../data/clinical-rules/catalog-owner-confirmed-packs.json';

import reviewedDisplay from '../data/catalog-review/20261225-reviewed-profile-display.json';

type ReviewedDisplay = Partial<Pick<CatalogReferenceProfile, 'indicationSummaryFa' | 'administrationFa' | 'warningsFa' | 'doseReferenceFa' |
  'name' | 'reportedPackFa' | 'reportedPackDisplayFa' | 'excipientNoteFa' |
  'ageGroupFa' | 'storageFa' | 'afterOpeningNoteFa'>> & { source?: string; vitaminD3TypeOnly?: true };
const reviewedFor = reviewedDisplay as Record<string, ReviewedDisplay | undefined>;

const PUBLIC_PROFILE_STRENGTH_HOLDS = new Set(['base:sanostol-plus-iron']);
const STORAGE_LABEL_HOLDS = new Set(["base:vitabiotics-osteocare","family:vitabiotics-feroglobin-plus-liquid-200","family:arta-baby-synbiotic-30","base:eurhovital-ferrokids"]);
const STORAGE_LABEL_PENDING_FA = 'شرایط نگهداری این عرضه، از جمله بعد از بازکردن، از بروشور همین بسته تأیید نشده است.';
const sanostolIronCartonSource = 'https://mosbatesabz.com/wp-content/uploads/2019/01/Multi-Sanostol-With-Iron-Syrup-150-Ml.jpg';
const sanostolIronCartonFactFa = 'آهن: ۱۰ میلی‌گرم در هر ۵ میلی‌لیتر، طبق جدول جعبهٔ ایرانی ۱۵۵ میلی‌لیتری. این مقدار ترکیب شربت است، نه دوز مصرف.';
const PROFILE_STRENGTH_PENDING_FA = 'مقدار و مبنای اندازه‌گیری این بسته هنوز تأیید نشده است.';

export type LabelScriptPriority =
  | 'persian_primary'
  | 'non_persian_reference'
  | 'needs_script_check';

export interface AtlasNutrientFact {
  ingredientFa: string;
  amountText: string;
  servingUnit: string | null;
  status: 'verified_reference' | 'needs_label_check';
  amountDisplayFa?: string | null;
  servingUnitDisplayFa?: string | null;
}

export interface SupplementCounselingDisplay {
  topic: string;
  indicationFa: string;
  timingFa: string;
  toothFa: string;
  doseNoteFa: string;
  sources: string[];
}
const supplementGuidance = supplementDisplay.entries as Record<string, SupplementCounselingDisplay>;

export interface CatalogReferenceProfile {
  supplementCounseling?: SupplementCounselingDisplay | null;
  key: string;
  name: string;
  nameEn: string | null;
  group: string;
  sourceCategory: string;
  catalogScope: string;
  genericOrActiveFa: string | null;
  genericOrActiveDisplayFa: string | null;
  classNameFa: string;
  dosageFormFa: string | null;
  reportedStrengthFa: string | null;
  reportedStrengthDisplayFa: string | null;
  reportedPackFa: string | null;
  reportedPackDisplayFa: string | null;
  labelScriptPriority: LabelScriptPriority;
  labelScriptNoteFa: string | null;
  manufacturerFa: string | null;
  authorizationHolderFa: string | null;
  brandOriginNoteFa: string | null;
  compositionItems: string[];
  nutrientFacts: AtlasNutrientFact[];
  excipientNoteFa: string | null;
  indicationSummaryFa: string;
  ageGroupFa: string;
  administrationFa: string;
  timingNoteFa: string | null;
  doseReferenceFa: string;
  interactionsFa: string;
  warningsFa: string;
  redFlagsFa: string | null;
  storageFa: string;
  afterOpeningNoteFa: string | null;
  packageStorageFa?: string | null;
  foreignLabelOnly?: boolean;
  storageExact: boolean;
  recallNoticeFa: string | null;
  g6pdRiskFa: string | null;
  identityConflictFa: string | null;
  missingFields: string[];
  completenessScore: number;
  completenessTier: 'high' | 'medium' | 'basic_reference';
  sources: string[];
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function isSafeHttpsSource(url: string): boolean {
  return (
    url.startsWith('https://') &&
    !url.includes('vertexaisearch') &&
    !url.includes('grounding-api-redirect')
  );
}

function parseLabelScriptPriority(value: unknown): LabelScriptPriority {
  if (value === 'persian_primary' || value === 'non_persian_reference') {
    return value;
  }
  return 'needs_script_check';
}

function parseNutrientFacts(value: unknown): AtlasNutrientFact[] {
  if (!Array.isArray(value)) return [];
  const rows: AtlasNutrientFact[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const ingredientFa = asNonEmptyString(obj.ingredientFa);
    if (!ingredientFa) continue;
    rows.push({
      ingredientFa,
      amountText: asNonEmptyString(obj.amountText) ?? 'نامشخص — برچسب بررسی شود',
      servingUnit: asNonEmptyString(obj.servingUnit),
      status: obj.status === 'verified_reference' ? 'verified_reference' : 'needs_label_check',
      amountDisplayFa: asNonEmptyString(obj.amountDisplayFa),
      servingUnitDisplayFa: asNonEmptyString(obj.servingUnitDisplayFa),
    });
  }
  return rows;
}

const kid3FortConflictFa = 'طبق خوانش داروساز، روی جعبهٔ ۱۵ میلی‌لیتری ۱۲٬۰۰۰ واحد در هر ۱ میلی‌لیتر درج شده؛ جدول آنلاین سازنده برای همین نام ۱٬۲۰۰ واحد در هر ۱ میلی‌لیتر نوشته است. از عدد سایت یا یک تبدیل فرضی برای تعیین مقدار مصرف یا تعداد قطره استفاده نکنید.';

let cachedMap: Map<string, CatalogReferenceProfile> | null = null;

function buildProfileMap(): Map<string, CatalogReferenceProfile> {
  const map = new Map<string, CatalogReferenceProfile>();
  const root = rawProfiles as unknown as Record<string, unknown>;
  if (
    root.schemaVersion !== 1 ||
    root.profileModel !== 'darooyab_darukade_reference_v1' ||
    root.clinicalApprovalGranted !== false ||
    root.labelVerificationGranted !== false ||
    !Array.isArray(root.profiles)
  ) {
    return map;
  }

  for (const entry of root.profiles) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    // Enforce immutable safety gates matching the Android parser.
    if (
      obj.clinicalApproved !== false ||
      obj.labelVerified !== false ||
      obj.photoApproved !== false ||
      obj.doseCalculationEligible !== false ||
      obj.irc !== null
    ) {
      continue;
    }
    const key = asNonEmptyString(obj.key);
    if (!key) continue;
    const reviewed = reviewedFor[key];
    const packNote = obj.packageStorageReview20270101 as Record<string,unknown> | undefined;
    const packageStorageFa = packNote?.scope === 'matching_edition_only' && packNote.key === key &&
      packNote.pack === obj.reportedPackFa && packNote.strength === obj.reportedStrengthFa
      ? asNonEmptyString(packNote.text) : null;
    const priorPackMatches = ownerConfirmedPacks.entries.some(row => row.key === key &&
      row.status === 'resolved_prior_review' && row.pack === (reviewed?.reportedPackFa ?? asNonEmptyString(obj.reportedPackFa)));
    const confirmedPack = ownerConfirmedPacks.entries.find(row => row.key === key && row.status === 'resolved_owner_confirmed');
    const calciKid = key === 'family:eurhovital-calcikid-200';
    const babyJuice = key === 'base:eurhovital-baby-juice';
    const calciKidNote = reviewed?.vitaminD3TypeOnly ? 'نوع D3 طبق خوانش همین بسته تأیید شده است؛ مقدار و مبنای آن هنوز تأیید نشده‌اند.' : 'نوع و مقدار ویتامین D برای این بسته تأیید نشده‌اند.';
    const babyJuiceNote = 'فهرست کامل ویتامین‌ها و وجود ویتامین K باید روی همین جعبه بررسی شود.';
    const heldComposition = calciKid ? (reviewed?.vitaminD3TypeOnly ? 'کلسیم، ویتامین D3 و ویتامین K2' : 'کلسیم، ویتامین D (نوع نامشخص) و ویتامین K2') : babyJuice ? 'مولتی‌ویتامین حاوی ویتامین‌های A و D؛ فهرست کامل طبق جعبه' : null;
    const strengthHeld = PUBLIC_PROFILE_STRENGTH_HOLDS.has(key);
    // Keep the generic strength gated; only this exact carton label is displayable.
    const exactIranSanostolIron = strengthHeld && obj.reportedPackFa === '155 mL';
    // Contradictory archive metadata cannot be presented as verified storage.
    const storageHeld = (STORAGE_LABEL_HOLDS.has(key) && !(key === 'base:eurhovital-ferrokids' &&
      obj.reportedPackFa === '30 mL' && obj.storageExact === true &&
      asNonEmptyString(obj.storageFa)?.includes('آهن ۱۵ میلی‌گرم در میلی‌لیتر') &&
      asNonEmptyString(obj.afterOpeningNoteFa)?.includes('۳۰ روز'))) ||
      (obj.storageExact === true && asStringArray(obj.missingFields).includes('storageExact'));
    const ownerConfirmedFort = key === 'family:bsk-kid3-fort-15';
    const scoreRaw = typeof obj.completenessScore === 'number' ? obj.completenessScore : 0;
    const score = Math.max(0, Math.min(100, Math.round(scoreRaw)));
    const tier =
      obj.completenessTier === 'high' || obj.completenessTier === 'medium'
        ? obj.completenessTier
        : 'basic_reference';

    map.set(key, {
      key,
      supplementCounseling: obj.group === 'supplement' ? (supplementGuidance[key] ?? null) : null,
      name: reviewed?.name ?? (ownerConfirmedFort ? "قطره کید۳ فورت BSK — ۱۵ میلی‌لیتر" : (asNonEmptyString(obj.name) ?? key)),
      nameEn: asNonEmptyString(obj.nameEn),
      group: asNonEmptyString(obj.group) ?? '',
      sourceCategory: asNonEmptyString(obj.sourceCategory) ?? '',
      catalogScope: asNonEmptyString(obj.catalogScope) ?? 'active',
      genericOrActiveFa: heldComposition ?? asNonEmptyString(obj.genericOrActiveFa),
      genericOrActiveDisplayFa: heldComposition ?? asNonEmptyString(obj.genericOrActiveDisplayFa),
      classNameFa: asNonEmptyString(obj.classNameFa) ?? 'نامشخص',
      dosageFormFa: asNonEmptyString(obj.dosageFormFa),
      reportedStrengthFa: ownerConfirmedFort ? "12,000 IU/mL" : (strengthHeld || calciKid) ? null : asNonEmptyString(obj.reportedStrengthFa),
      reportedStrengthDisplayFa: ownerConfirmedFort ? "۱۲٬۰۰۰ واحد بین‌المللی در هر ۱ میلی‌لیتر (طبق جعبهٔ تأییدشده)" : calciKid ? calciKidNote : exactIranSanostolIron ? sanostolIronCartonFactFa : strengthHeld ? PROFILE_STRENGTH_PENDING_FA : asNonEmptyString(obj.reportedStrengthDisplayFa),
      reportedPackFa: confirmedPack?.pack ?? reviewed?.reportedPackFa ?? asNonEmptyString(obj.reportedPackFa),
      reportedPackDisplayFa: confirmedPack?.pack ?? reviewed?.reportedPackDisplayFa ?? asNonEmptyString(obj.reportedPackDisplayFa),
      labelScriptPriority: parseLabelScriptPriority(obj.labelScriptPriority),
      labelScriptNoteFa: asNonEmptyString(obj.labelScriptNoteFa),
      manufacturerFa: asNonEmptyString(obj.manufacturerFa),
      authorizationHolderFa: asNonEmptyString(obj.authorizationHolderFa),
      brandOriginNoteFa: asNonEmptyString(obj.brandOriginNoteFa),
      compositionItems: ownerConfirmedFort ? ["ویتامین D3؛ ۱۲٬۰۰۰ واحد بین‌المللی در هر ۱ میلی‌لیتر (طبق جعبهٔ تأییدشده)"] : asStringArray(obj.compositionItems).map(row =>
        calciKid && row.startsWith('ویتامین D') ? calciKidNote : babyJuice && row.includes('گروه B') ? babyJuiceNote : row),
      nutrientFacts: ownerConfirmedFort ? [{ ingredientFa: 'ویتامین D3', amountText: '12000 IU', servingUnit: '1 mL', amountDisplayFa: '۱۲٬۰۰۰ واحد بین‌المللی', servingUnitDisplayFa: 'هر ۱ میلی‌لیتر', status: 'needs_label_check' }] : exactIranSanostolIron ? [{ingredientFa: 'آهن', amountText: '10 mg', servingUnit: '5 mL', amountDisplayFa: '۱۰ میلی‌گرم (mg)', servingUnitDisplayFa: 'هر ۵ میلی‌لیتر (5 mL)', status: 'verified_reference'}] : parseNutrientFacts(obj.nutrientFacts).map(row => strengthHeld || (calciKid && row.ingredientFa.startsWith('ویتامین D')) || (babyJuice && row.ingredientFa.includes('گروه B')) ? {
        ...row, ingredientFa: calciKid ? (reviewed?.vitaminD3TypeOnly ? 'ویتامین D3' : 'ویتامین D (نوع نامشخص)') : babyJuice ? 'فهرست کامل ویتامین‌ها' : row.ingredientFa,
        amountText: calciKid ? calciKidNote : babyJuice ? babyJuiceNote : PROFILE_STRENGTH_PENDING_FA, servingUnit: null,
        amountDisplayFa: null, servingUnitDisplayFa: null, status: 'needs_label_check' as const,
      } : row),
      excipientNoteFa: reviewed?.excipientNoteFa ?? asNonEmptyString(obj.excipientNoteFa),
      indicationSummaryFa: reviewed?.indicationSummaryFa ?? (exactIranSanostolIron ? 'این مدل مکمل مولتی‌ویتامین همراه آهن است و جایگزین درمان کم‌خونی فقر آهن نیست.' : ownerConfirmedFort ? "مکمل ویتامین D3 با غلظت درج‌شده روی بسته؛ دستور مصرف فردی از این مقدار به‌دست نمی‌آید." : (asNonEmptyString(obj.indicationSummaryFa) ?? 'نامشخص')),
      ageGroupFa: reviewed?.ageGroupFa ?? asNonEmptyString(obj.ageGroupFa) ?? 'نامشخص',
      administrationFa: reviewed?.administrationFa ?? asNonEmptyString(obj.administrationFa) ?? 'نامشخص',
      timingNoteFa: asNonEmptyString(obj.timingNoteFa),
      doseReferenceFa: reviewed?.doseReferenceFa ?? asNonEmptyString(obj.doseReferenceFa) ?? 'نامشخص',
      interactionsFa: asNonEmptyString(obj.interactionsFa) ?? 'نامشخص',
      warningsFa: reviewed?.warningsFa ?? (exactIranSanostolIron ? 'از وزن نمک آهن برای محاسبهٔ دوز استفاده نکنید. پیش از مصرف هم‌زمان با مکمل‌های دیگر، مجموع آهن و ویتامین‌های A و D را با داروساز بررسی کنید. در صورت شک به مصرف اتفاقی بیش از مقدار تجویزشده، فوراً ارزیابی سم‌شناسی لازم است.' : ownerConfirmedFort ? `${kid3FortConflictFa} این اعداد غلظت‌اند، نه دوز مصرف. دریافت هم‌زمان ویتامین D از سایر مکمل‌ها باید بررسی شود.` : (asNonEmptyString(obj.warningsFa) ?? 'نامشخص')),
      redFlagsFa: asNonEmptyString(obj.redFlagsFa),
      storageFa: reviewed?.storageFa ?? (storageHeld ? STORAGE_LABEL_PENDING_FA : ownerConfirmedFort ? "طبق صفحهٔ سازنده، زیر ۲۵ درجه و دور از نور، رطوبت و یخ‌زدگی؛ مهلت اختصاصی پس از بازکردن در همان صفحه اعلام نشده است." : (asNonEmptyString(obj.storageFa) ?? 'نامشخص')),
      afterOpeningNoteFa: reviewed?.afterOpeningNoteFa ?? (storageHeld ? STORAGE_LABEL_PENDING_FA : ownerConfirmedFort ? 'مهلت اختصاصی پس از بازکردن تأیید نشده است.' : asNonEmptyString(obj.afterOpeningNoteFa)),
      packageStorageFa,
      foreignLabelOnly: (obj.storageReview147 as { scope?: unknown } | null)?.scope === 'foreign_label_only',
      storageExact: !storageHeld && obj.storageExact === true,
      recallNoticeFa: asNonEmptyString(obj.recallNoticeFa),
      g6pdRiskFa: asNonEmptyString(obj.g6pdRiskFa),
      identityConflictFa: ownerConfirmedFort ? kid3FortConflictFa : exactIranSanostolIron ? 'این مقدار فقط برای بستهٔ ایرانی ۱۵۵ میلی‌لیتری با همین جدول تأیید شده و به طرح‌ها یا حجم‌های دیگر تعمیم ندارد.' : asNonEmptyString(obj.identityConflictFa),
      missingFields: (confirmedPack || priorPackMatches) ? asStringArray(obj.missingFields).filter(field => field !== 'pack') : asStringArray(obj.missingFields),
      completenessScore: score,
      completenessTier: tier,
      sources: [...new Set([...(exactIranSanostolIron ? [sanostolIronCartonSource] : []), ...(reviewed?.source ? [reviewed.source] : []), ...asStringArray(obj.sources)])].filter(isSafeHttpsSource),
    });
  }
  return map;
}

export function getCatalogReferenceProfile(key: string): CatalogReferenceProfile | null {
  if (!cachedMap) {
    cachedMap = buildProfileMap();
  }
  return cachedMap.get(key) ?? null;
}

export function persianLabelSortRank(priority: LabelScriptPriority): number {
  if (priority === 'persian_primary') return 0;
  if (priority === 'needs_script_check') return 1;
  return 2;
}

const BATCH_F_UNVERIFIED_AFTER_OPENING_TEMPLATES = new Set([
  "پس از بازشدن در دمای مجاز و دور از دسترس کودک نگه دارید، از تماس سر قطره‌چکان با دهان پرهیز کنید و مهلت مصرف پس از بازشدن روی بروشور بررسی شود.",
  "در بسته‌بندی اصلی، دور از رطوبت، نور مستقیم و دسترس کودک نگهداری شود و پیش از مصرف تاریخ انقضا و ظاهر فرآورده کنترل گردد.",
  "دمای یخچال/اتاق بسته به سویه و فرم روی بسته متفاوت است؛ در جای خشک، با درِ کاملاً بسته و دور از رطوبت نگه دارید و تاریخ پس از بازشدن را روی جعبه ثبت کنید.",
  "به نماد PAO (ماه مجاز مصرف پس از بازشدن، مانند 6M یا 12M) روی بسته توجه کنید و در صورت تغییر بو، رنگ یا دوفازشدن استفاده نکنید.",
  "درِ قوطی را محکم ببندید و در جای خشک و خنک (نه یخچال) نگه دارید؛ مهلت مصرف پس از بازشدن (معمولاً ۳ تا ۴ هفته) روی قوطی کنترل شود.",
  "مهلت مصرف و نیاز به یخچال پس از آماده‌سازی سوسپانسیون کوتاه است (معمولاً ۷ تا ۱۴ روز طبق بروشور)؛ تاریخ بازشدن را حتماً روی بطری بنویسید.",
]);

export const ATLAS_AFTER_OPENING_UNVERIFIED_FA =
  'مدت و شرایط نگهداری پس از بازشدن یا آماده‌سازی برای همین بسته تأیید نشده است. برچسب یا بروشور همین بسته را بررسی کنید.';

// Match only known Batch F defaults, not separately sourced product instructions.
export function atlasAfterOpeningDisplayNoteFa(note: string | null): string | null {
  if (note === null) return null;
  const prefix = ['مستند بروشوری: ', 'راهنمای عمومی دسته: '].find(value => note.startsWith(value));
  return prefix && BATCH_F_UNVERIFIED_AFTER_OPENING_TEMPLATES.has(note.slice(prefix.length))
    ? ATLAS_AFTER_OPENING_UNVERIFIED_FA
    : note;
}

const BATCH_F_FORMULA_TIMING_TEMPLATE = "پیمانه را کاملاً هم‌سطح بردارید و ابتدا آب جوشیده ولرم و سپس پودر را اضافه کنید. هر وعده تازه آماده شود و باقی‌مانده شیر پس از یک ساعت دور ریخته شود.";

export const ATLAS_FORMULA_PREPARATION_UNVERIFIED_FA = "روش آماده‌سازی این بسته هنوز تأیید نشده است. نسبت آب به پودر، دمای آب و مهلت مصرف را از راهنمای همین بسته بررسی کنید.";

export function atlasTimingDisplayNoteFa(note: string | null): string | null {
  return note === BATCH_F_FORMULA_TIMING_TEMPLATE ? ATLAS_FORMULA_PREPARATION_UNVERIFIED_FA : note;
}

// These storage details are displayed in the pharmacist workspace only.
export const PHARMACIST_ONLY_STORAGE_KEYS = new Set([
  "family:cetirizine-daroupakhsh",
  "family:stadin-g-raha-200",
  "family:stadin-dc-raha-200",
  "family:stadin-d-raha-200",
]);
export const isPharmacistOnlyStorage = (key: string) => PHARMACIST_ONLY_STORAGE_KEYS.has(key);
