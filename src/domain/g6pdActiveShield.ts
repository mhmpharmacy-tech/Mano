import type { HomeCabinetItem } from './homeMedicineCabinet.ts';

export type G6pdShieldRiskTier =
  | 'HIGH_AVOID'
  | 'HOUSEHOLD_TRIGGER_AVOID'
  | 'CAUTION_REGIMEN_DEPENDENT'
  | 'CPIC_LOW_TO_NO_REVIEW'
  | 'STANDARD_ANTIPYRETIC_USUAL_DOSE'
  | 'UNKNOWN_REQUIRE_REVIEW';

export interface G6pdShieldEntry {
  id: string;
  nameFa: string;
  nameEn: string;
  aliases: string[];
  tier: G6pdShieldRiskTier;
  badgeFa: string;
  guidanceFa: string;
  citationFa: string;
}

export interface G6pdLookupResult {
  query: string;
  matchedEntry: G6pdShieldEntry | null;
  tier: G6pdShieldRiskTier;
  headlineFa: string;
  badgeFa: string;
  guidanceFa: string;
  citationFa: string;
}

export interface G6pdCabinetFlag {
  itemId: string;
  productNameFa: string;
  severity: 'critical' | 'warning';
  titleFa: string;
  bodyFa: string;
}

export const G6PD_SHIELD_STORAGE_KEY = 'mano_g6pd_shield_enabled_v1';

export const G6PD_SHIELD_QUICK_CHIPS_FA = [
  'باقلا',
  'نفتالین',
  'حنا',
  'داپسون',
  'متیلن بلو',
  'نیتروفورانتوئین',
  'کوتریموکسازول',
  'آسپرین',
  'ویتامین C دوز بالا',
  'استامینوفن',
] as const;

export const ACUTE_HEMOLYSIS_RED_FLAGS_FA = [
  'تغییر رنگ ادرار کودک به تیره، قهوه‌ای، چایی یا کولا',
  'زردی ناگهانی سفیدی چشم‌ها یا پوست',
  'رنگ‌پریدگی ناگهانی، بی‌حالی شدید، تنگی نفس یا تپش قلب',
  'درد ناگهانی شکم یا کمر پس از تماس با باقلا، نفتالین، حنا یا داروی جدید',
] as const;

export const G6PD_SHIELD_ENTRIES: G6pdShieldEntry[] = [
  {
    id: 'dapsone',
    nameFa: 'داپسون',
    nameEn: 'Dapsone',
    aliases: ['داپسون', 'dapsone'],
    tier: 'HIGH_AVOID',
    badgeFa: 'اجتناب اکید — پرخطر',
    guidanceFa:
      'در گایدلاین CPIC 2023 در رده پرخطر (High Risk / Strong) قرار دارد و در کودک مبتلا به فاویسم باید اکیداً از آن اجتناب شود.',
    citationFa: 'CPIC 2023 (Clin Pharmacol Ther. 2023;113:973–985 · doi:10.1002/cpt.2735)',
  },
  {
    id: 'methylene_blue',
    nameFa: 'متیلن بلو',
    nameEn: 'Methylene Blue',
    aliases: ['متیلن بلو', 'methylene blue', 'methylthioninium'],
    tier: 'HIGH_AVOID',
    badgeFa: 'اجتناب اکید — پرخطر',
    guidanceFa:
      'داروی پرخطر همولیتیک در کمبود G6PD (CPIC High Risk). در صورت نیاز به درمان متهموگلوبینمی، پزشک باید از جایگزین مناسب استفاده کند.',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735)',
  },
  {
    id: 'rasburicase',
    nameFa: 'راسبوریکاز',
    nameEn: 'Rasburicase',
    aliases: ['راسبوریکاز', 'rasburicase'],
    tier: 'HIGH_AVOID',
    badgeFa: 'اجتناب اکید — پرخطر',
    guidanceFa:
      'منع مصرف قطعی در کمبود G6PD به علت خطر همولیز شدید و متهموگلوبینمی (CPIC High / Strong).',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735) · FDA Boxed Warning',
  },
  {
    id: 'tafenoquine',
    nameFa: 'تافنوکین',
    nameEn: 'Tafenoquine',
    aliases: ['تافنوکین', 'tafenoquine'],
    tier: 'HIGH_AVOID',
    badgeFa: 'اجتناب اکید — پرخطر',
    guidanceFa:
      'منع مصرف قطعی در کمبود G6PD به علت همولیز حاد شدید (CPIC High / Strong).',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735)',
  },
  {
    id: 'pegloticase',
    nameFa: 'پگلوتیکاز',
    nameEn: 'Pegloticase',
    aliases: ['پگلوتیکاز', 'pegloticase'],
    tier: 'HIGH_AVOID',
    badgeFa: 'اجتناب اکید — پرخطر',
    guidanceFa: 'منع مصرف در کمبود G6PD (CPIC High / Strong).',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735)',
  },
  {
    id: 'toluidine_blue',
    nameFa: 'تولوئیدین بلو',
    nameEn: 'Toluidine Blue',
    aliases: ['تولوئیدین بلو', 'toluidine blue'],
    tier: 'HIGH_AVOID',
    badgeFa: 'اجتناب اکید — پرخطر',
    guidanceFa: 'در رده پرخطر CPIC 2023 است و باید در فاویسم اجتناب شود.',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735)',
  },
  {
    id: 'fava_beans',
    nameFa: 'باقلا (تازه، پخته، خشک یا گرده)',
    nameEn: 'Fava Beans (Broad Beans)',
    aliases: ['باقلا', 'باقالی', 'باقالا', 'باقلاپلو', 'fava', 'broad bean'],
    tier: 'HOUSEHOLD_TRIGGER_AVOID',
    badgeFa: 'محرک خانگی ممنوع',
    guidanceFa:
      'شایع‌ترین عامل حمله همولیز در کودکان ایرانی مبتلا به فاویسم. مصرف باقلا (تازه، پخته یا منجمد)، تماس با گرده مزرعه و مصرف آن توسط مادر شیرده باید اکیداً اجتناب شود.',
    citationFa: 'WHO G6PD Clinical Guidance · AAP / UpToDate Pediatrics',
  },
  {
    id: 'naphthalene',
    nameFa: 'نفتالین (قرص ضدبید لباس)',
    nameEn: 'Naphthalene Mothballs',
    aliases: ['نفتالین', 'قرص نفتالین', 'ضد بید', 'naphthalene', 'mothball'],
    tier: 'HOUSEHOLD_TRIGGER_AVOID',
    badgeFa: 'محرک خانگی ممنوع',
    guidanceFa:
      'استنشاق بخار یا تماس پوستی لباس‌های نگهداری‌شده با نفتالین می‌تواند باعث حمله همولیز شدید در نوزاد و کودک مبتلا به فاویسم شود. هرگز در منزل استفاده نکنید.',
    citationFa: 'AAP Pediatrics · WHO G6PD Prevention',
  },
  {
    id: 'henna',
    nameFa: 'حنا (تماس پوستی در نوزاد و کودک)',
    nameEn: 'Henna (Lawsonia inermis)',
    aliases: ['حنا', 'حنای هندی', 'henna'],
    tier: 'HOUSEHOLD_TRIGGER_AVOID',
    badgeFa: 'محرک خانگی ممنوع',
    guidanceFa:
      'جذب پوستی ماده لوسون موجود در حنا می‌تواند در نوزادان و کودکان مبتلا به فاویسم باعث همولیز حاد و زردی شدید شود. از گذاشتن حنا روی پوست کودک خودداری کنید.',
    citationFa: 'UpToDate · Pediatric Hematology Case Reviews',
  },
  {
    id: 'nitrofurantoin',
    nameFa: 'نیتروفورانتوئین',
    nameEn: 'Nitrofurantoin',
    aliases: ['نیتروفورانتوئین', 'نیتروفورانتوین', 'فورادانتین', 'nitrofurantoin', 'furadantin'],
    tier: 'CAUTION_REGIMEN_DEPENDENT',
    badgeFa: 'احتیاط جدی — بررسی پزشک',
    guidanceFa:
      'در CPIC 2023 ریسک متوسط (Medium) دارد و در بسیاری از راهنماهای اطفال در کودک مبتلا به فاویسم جایگزین ایمن‌تر برای عفونت ادراری ترجیح داده می‌شود. بدون تأیید پزشک مصرف نشود.',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735) · FDA Label',
  },
  {
    id: 'primaquine',
    nameFa: 'پریماکین',
    nameEn: 'Primaquine',
    aliases: ['پریماکین', 'primaquine'],
    tier: 'CAUTION_REGIMEN_DEPENDENT',
    badgeFa: 'وابسته به رژیم — ریسک همولیز',
    guidanceFa:
      'ریسک همولیز در پریماکین وابسته به دوز و رژیم درمانی است و فقط تحت نظارت تخصصی پزشک و تعیین سطح آنزیم قابل بررسی است.',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735) · WHO Malaria Guidelines',
  },
  {
    id: 'aspirin',
    nameFa: 'آسپرین و سالیسیلات‌ها',
    nameEn: 'Aspirin / Salicylates',
    aliases: ['آسپرین', 'اسپرین', 'سالیسیلات', 'asa', 'aspirin', 'salicylate'],
    tier: 'CAUTION_REGIMEN_DEPENDENT',
    badgeFa: 'ممنوع در تب کودکان + احتیاط فاویسم',
    guidanceFa:
      'آسپرین در دوز بالا ریسک همولیز در فاویسم دارد و علاوه بر آن در کودکان و نوجوانان مبتلا به تب/عفونت ویروسی به دلیل خطر سندرم ری (Reye) ممنوع است.',
    citationFa: 'CPIC 2023 · AAP Reye Syndrome Warning',
  },
  {
    id: 'nalidixic_acid',
    nameFa: 'نالیدیکسیک اسید',
    nameEn: 'Nalidixic Acid',
    aliases: ['نالیدیکسیک اسید', 'نالیدیکسیک', 'nalidixic'],
    tier: 'CAUTION_REGIMEN_DEPENDENT',
    badgeFa: 'احتیاط جدی — اجتناب در اطفال',
    guidanceFa:
      'در منابع کلاسیک داروشناسی با خطر همولیز در فاویسم گزارش شده و در اطفال جایگزین‌های ایمن‌تر دارد. بدون تأیید پزشک مصرف نشود.',
    citationFa: 'UpToDate · Medscape Pediatric G6PD Reference',
  },
  {
    id: 'vitamin_c_high_dose',
    nameFa: 'ویتامین C دوز بالا (مگادوز)',
    nameEn: 'High-Dose Ascorbic Acid (Vitamin C)',
    aliases: ['ویتامین c', 'ویتامین سی', 'اسکوربیک اسید', 'vitamin c', 'ascorbic'],
    tier: 'CAUTION_REGIMEN_DEPENDENT',
    badgeFa: 'پرهیز از دوز بالا (مگادوز)',
    guidanceFa:
      'مقادیر غذایی معمولی مشکلی ایجاد نمی‌کند، اما دوزهای بسیار بالای مکمل یا تزریقی ویتامین C می‌تواند در فاویسم باعث استرس اکسیداتیو و همولیز شود.',
    citationFa: 'UpToDate G6PD Management · NIH ODS',
  },
  {
    id: 'sulfamethoxazole',
    nameFa: 'سولفامتوکسازول / کوتریموکسازول',
    nameEn: 'Sulfamethoxazole / Co-trimoxazole',
    aliases: ['سولفامتوکسازول', 'کوتریموکسازول', 'باکتریم', 'سپترین', 'sulfamethoxazole', 'cotrimoxazole', 'co-trimoxazole', 'bactrim'],
    tier: 'CPIC_LOW_TO_NO_REVIEW',
    badgeFa: 'CPIC کم‌ریسک · احتیاط در ایران',
    guidanceFa:
      'در CPIC 2023 در رده کم‌ریسک (Low-to-No) بازطبقه‌بندی شده است؛ با این حال در برچسب‌های FDA و رویه بسیاری از پزشکان اطفال ایران همچنان با احتیاط بررسی می‌شود. فقط با نظر پزشک معالج و پایش علائم مصرف شود.',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735) · FDA Label',
  },
  {
    id: 'ciprofloxacin',
    nameFa: 'سیپروفلوکساسین',
    nameEn: 'Ciprofloxacin',
    aliases: ['سیپروفلوکساسین', 'سیپرو', 'ciprofloxacin'],
    tier: 'CPIC_LOW_TO_NO_REVIEW',
    badgeFa: 'CPIC کم‌ریسک · نیازمند نسخه پزشک',
    guidanceFa:
      'در CPIC 2023 ریسک همولیز کم تا ناچیز دارد، اما کینولون‌ها در اطفال محدودیت مصرف اختصاصی دارند و فقط با تجویز پزشک مجازند.',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735)',
  },
  {
    id: 'chloramphenicol',
    nameFa: 'کلرامفنیکل',
    nameEn: 'Chloramphenicol',
    aliases: ['کلرامفنیکل', 'chloramphenicol'],
    tier: 'CPIC_LOW_TO_NO_REVIEW',
    badgeFa: 'CPIC کم‌ریسک · نیازمند نظر پزشک',
    guidanceFa:
      'در CPIC 2023 ریسک همولیز کم تا ناچیز طبقه‌بندی شده، اما به علت عوارض خونی اختصاصی صرفاً با تجویز پزشک مصرف می‌شود.',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735)',
  },
  {
    id: 'chloroquine',
    nameFa: 'کلروکین / هیدروکسی‌کلروکین',
    nameEn: 'Chloroquine / Hydroxychloroquine',
    aliases: ['کلروکین', 'هیدروکسی کلروکین', 'chloroquine', 'hydroxychloroquine'],
    tier: 'CPIC_LOW_TO_NO_REVIEW',
    badgeFa: 'CPIC کم‌ریسک · نیازمند نظر پزشک',
    guidanceFa:
      'در دوزهای استاندارد در CPIC 2023 ریسک کم تا ناچیز دارد، اما مصرف آن در کودک فقط تحت نظر پزشک مجاز است.',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735)',
  },
  {
    id: 'acetaminophen',
    nameFa: 'استامینوفن (در دوز استاندارد اطفال)',
    nameEn: 'Acetaminophen (Paracetamol)',
    aliases: ['استامینوفن', 'پاراستامول', 'پانادول', 'acetaminophen', 'paracetamol'],
    tier: 'STANDARD_ANTIPYRETIC_USUAL_DOSE',
    badgeFa: 'معمولاً قابل مصرف در دوز استاندارد',
    guidanceFa:
      'در دوز درمانی استاندارد بر اساس وزن کودک معمولاً در فاویسم قابل تحمل است؛ اما از دوز بیش‌ازحد (Overdose) و شربت‌های ترکیبی سرماخوردگی جداگانه پرهیز کنید و هنگام عفونت، علائم همولیز را زیر نظر داشته باشید.',
    citationFa: 'AAP Pediatric Fever Care · UpToDate G6PD',
  },
  {
    id: 'ibuprofen',
    nameFa: 'ایبوپروفن (بالای ۶ ماه در دوز استاندارد)',
    nameEn: 'Ibuprofen',
    aliases: ['ایبوپروفن', 'بروفن', 'ادویل', 'ibuprofen', 'brufen'],
    tier: 'STANDARD_ANTIPYRETIC_USUAL_DOSE',
    badgeFa: 'معمولاً قابل مصرف در دوز استاندارد',
    guidanceFa:
      'در کودکان بالای ۶ ماه بدون کم‌آبی و در دوز استاندارد وزنی معمولاً در فاویسم قابل مصرف است؛ در صورت کم‌آبی شدید یا سابقه حساسیت با پزشک مشورت کنید.',
    citationFa: 'AAP Pediatric Fever Care · UpToDate G6PD',
  },
];

export function normalizeG6pdText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\s]+/g, ' ');
}

export function evaluateG6pdQuery(rawQuery: string): G6pdLookupResult {
  const clean = rawQuery.trim();
  const norm = normalizeG6pdText(clean);
  if (!norm) {
    return {
      query: '',
      matchedEntry: null,
      tier: 'UNKNOWN_REQUIRE_REVIEW',
      headlineFa: 'نام دارو یا محرک خانگی را برای بررسی فاویسم وارد کنید',
      badgeFa: 'آماده بررسی',
      guidanceFa:
        'می‌توانید نام دارو (مثل کوتریموکسازول، نیتروفورانتوئین، آسپرین، استامینوفن) یا محرک خانگی (باقلا، نفتالین، حنا) را جست‌وجو کنید.',
      citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735) · WHO / AAP',
    };
  }

  // Match a reviewed name, not an arbitrary fragment or a combination.
  // A single recognized dosage-form prefix may describe an otherwise exact name.
  const withoutForm = norm.replace(/^(?:قرص|کپسول|شربت|قطره|سوسپانسیون|tablet|capsule|syrup|drops|suspension) /u, '');
  const matches = G6PD_SHIELD_ENTRIES.filter((entry) =>
    [entry.nameFa, entry.nameEn, ...entry.aliases].some((candidate) => {
      const canonical = normalizeG6pdText(candidate);
      return canonical === norm || canonical === withoutForm;
    }),
  );
  const match = matches.length === 1 ? matches[0] : null;

  if (match) {
    return {
      query: clean,
      matchedEntry: match,
      tier: match.tier,
      headlineFa: `${match.nameFa} (${match.nameEn})`,
      badgeFa: match.badgeFa,
      guidanceFa: match.guidanceFa,
      citationFa: match.citationFa,
    };
  }

  // Strict fail-closed UNKNOWN_REQUIRE_REVIEW
  return {
    query: clean,
    matchedEntry: null,
    tier: 'UNKNOWN_REQUIRE_REVIEW',
    headlineFa: `«${clean}» در فهرست ثبت‌شده یافت نشد — نیازمند بررسی داروساز`,
    badgeFa: 'نامشخص — تأیید لازم است',
    guidanceFa:
      'نبودن این نام در جدول به معنی بی‌خطر بودن آن در فاویسم نیست. بسیاری از داروهای ترکیبی، گیاهی یا نام‌های تجاری نیازمند تطبیق ماده مؤثره با داروساز یا پزشک معالج هستند.',
    citationFa: 'MANO Fail-Closed Safety Rule · CPIC 2023 Limitations',
  };
}

export function auditCabinetForG6pd(
  items: HomeCabinetItem[],
  g6pdShieldEnabled: boolean,
): G6pdCabinetFlag[] {
  if (!g6pdShieldEnabled) return [];
  const flags: G6pdCabinetFlag[] = [];

  for (const item of items) {
    const lookup = evaluateG6pdQuery(item.productNameFa);
    if (
      lookup.matchedEntry &&
      (lookup.tier === 'HIGH_AVOID' || lookup.tier === 'HOUSEHOLD_TRIGGER_AVOID')
    ) {
      flags.push({
        itemId: item.id,
        productNameFa: item.productNameFa,
        severity: 'critical',
        titleFa: `هشدار فاویسم (اجتناب اکید): ${item.productNameFa}`,
        bodyFa: lookup.guidanceFa,
      });
      continue;
    }

    if (
      lookup.matchedEntry &&
      (lookup.tier === 'CAUTION_REGIMEN_DEPENDENT' || lookup.tier === 'CPIC_LOW_TO_NO_REVIEW')
    ) {
      flags.push({
        itemId: item.id,
        productNameFa: item.productNameFa,
        severity: 'warning',
        titleFa: `هشدار بررسی فاویسم: ${item.productNameFa}`,
        bodyFa: lookup.guidanceFa,
      });
      continue;
    }

    if (item.ingredientGroup === 'cold_combination') {
      flags.push({
        itemId: item.id,
        productNameFa: item.productNameFa,
        severity: 'warning',
        titleFa: `بررسی فاویسم برای شربت ترکیبی: ${item.productNameFa}`,
        bodyFa:
          'شربت‌های ترکیبی سرماخوردگی چند ماده مؤثره دارند؛ در کودک مبتلا به فاویسم پیش از مصرف، برچسب تمام اجزا را با داروساز بررسی کنید.',
      });
    } else if (lookup.tier === 'UNKNOWN_REQUIRE_REVIEW') {
      flags.push({
        itemId: item.id,
        productNameFa: item.productNameFa,
        severity: 'warning',
        titleFa: `فاویسم: نام فرآورده هنوز تطبیق نشده است: ${item.productNameFa}`,
        bodyFa: 'از روی نام ثبت‌شده نمی‌توان وضعیت این فرآورده را تعیین کرد. برچسب و همهٔ مواد مؤثره را با داروساز تطبیق دهید.',
      });
    }
  }

  return flags;
}

export type G6pdSavedMedicationAuditSeverity =
  | 'critical'
  | 'caution'
  | 'unknown'
  | 'info'
  | 'standard';

export interface G6pdSavedMedicationAuditItem {
  id: string;
  medicationLabelFa: string;
  sourceLabelFa: string;
  tier: G6pdShieldRiskTier;
  severity: G6pdSavedMedicationAuditSeverity;
  badgeFa: string;
  guidanceFa: string;
}

const PROFILE_G6PD_HINT_KEYWORDS = [
  'فاویسم',
  'فاویزم',
  'g6pd',
  'g-6-pd',
  'favism',
  'باقلا',
  'گلوکز ۶ فسفات',
  'گلوکز 6 فسفات',
];

const IGNORED_MED_TOKENS = new Set([
  '',
  '-',
  '—',
  'ندارد',
  'نداریم',
  'خیر',
  'هیچ',
  'هیچکدام',
  'هیچ‌کدام',
  'ثبت نشده',
  'ثبت‌نشده',
  'نامشخص',
  'none',
  'no',
  'n/a',
  'na',
]);

export function detectG6pdProfileHint(
  allergiesFa?: string | null,
  currentMedsFa?: string | null,
): boolean {
  const combined = normalizeG6pdText(`${allergiesFa ?? ''} ${currentMedsFa ?? ''}`);
  if (!combined) return false;
  return PROFILE_G6PD_HINT_KEYWORDS.some((kw) => combined.includes(normalizeG6pdText(kw)));
}

function severityOrder(severity: G6pdSavedMedicationAuditSeverity): number {
  switch (severity) {
    case 'critical':
      return 0;
    case 'caution':
      return 1;
    case 'unknown':
      return 2;
    case 'info':
      return 3;
    case 'standard':
      return 4;
  }
}

export function auditSavedMedicationsForG6pd(params: {
  cabinetItems: HomeCabinetItem[];
  treatmentMedNamesFa: string[];
  currentMedsFa?: string | null;
}): G6pdSavedMedicationAuditItem[] {
  const seen = new Set<string>();
  const results: G6pdSavedMedicationAuditItem[] = [];

  const addCandidate = (
    id: string,
    labelFa: string,
    sourceLabelFa: string,
    isColdCombo = false,
  ) => {
    const clean = labelFa.trim();
    const norm = normalizeG6pdText(clean);
    if (!norm || IGNORED_MED_TOKENS.has(norm) || seen.has(norm)) return;
    seen.add(norm);

    const lookup = evaluateG6pdQuery(clean);
    if (lookup.matchedEntry) {
      const severity: G6pdSavedMedicationAuditSeverity =
        lookup.tier === 'HIGH_AVOID' || lookup.tier === 'HOUSEHOLD_TRIGGER_AVOID'
          ? 'critical'
          : lookup.tier === 'CAUTION_REGIMEN_DEPENDENT'
            ? 'caution'
            : lookup.tier === 'CPIC_LOW_TO_NO_REVIEW'
              ? 'info'
              : 'standard';
      results.push({
        id,
        medicationLabelFa: clean,
        sourceLabelFa,
        tier: lookup.tier,
        severity,
        badgeFa: lookup.badgeFa,
        guidanceFa: lookup.guidanceFa,
      });
      return;
    }

    if (isColdCombo) {
      results.push({
        id,
        medicationLabelFa: clean,
        sourceLabelFa,
        tier: 'CAUTION_REGIMEN_DEPENDENT',
        severity: 'caution',
        badgeFa: 'شربت ترکیبی — بررسی برچسب',
        guidanceFa:
          'شربت‌های ترکیبی سرماخوردگی چند ماده مؤثره دارند؛ در کودک مبتلا به فاویسم پیش از مصرف، تمام اجزا را با داروساز بررسی کنید.',
      });
      return;
    }

    results.push({
      id,
      medicationLabelFa: clean,
      sourceLabelFa,
      tier: 'UNKNOWN_REQUIRE_REVIEW',
      severity: 'unknown',
      badgeFa: 'نامشخص — تأیید داروساز',
      guidanceFa: lookup.guidanceFa,
    });
  };

  params.cabinetItems.forEach((item) => {
    addCandidate(
      `cab_${item.id}`,
      item.productNameFa,
      'کمد داروی خانگی',
      item.ingredientGroup === 'cold_combination',
    );
  });

  params.treatmentMedNamesFa.forEach((name, idx) => {
    addCandidate(`plan_${idx}`, name, 'برنامه درمانی');
  });

  const rawProfileMeds = params.currentMedsFa ?? '';
  rawProfileMeds
    .split(/[،,;؛/+\n]+/)
    .map((token) => token.trim())
    .filter(Boolean)
    .forEach((token, idx) => {
      addCandidate(`profile_${idx}`, token, 'پرونده کودک');
    });

  return results.sort((a, b) => severityOrder(a.severity) - severityOrder(b.severity));
}

export function loadG6pdShieldEnabled(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(G6PD_SHIELD_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveG6pdShieldEnabled(enabled: boolean): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(G6PD_SHIELD_STORAGE_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('mano-g6pd-shield-changed', { detail: { enabled } }));
  } catch {
    // Ignore storage quota errors safely.
  }
}
