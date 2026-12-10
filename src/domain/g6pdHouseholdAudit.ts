import { toPersianDigits } from './persianNormalizer.ts';

export type G6pdHouseholdCategory =
  | 'food_legume'
  | 'household_chemical'
  | 'cosmetic_topical'
  | 'herbal_traditional';

export type G6pdHouseholdRiskLevel =
  | 'STRICT_AVOID'
  | 'CAUTION_VERIFY'
  | 'USUALLY_TOLERATED'
  | 'UNKNOWN_REQUIRE_REVIEW';

export interface G6pdHouseholdTriggerEntry {
  id: string;
  category: G6pdHouseholdCategory;
  nameFa: string;
  nameEn: string;
  aliases: string[];
  riskLevel: G6pdHouseholdRiskLevel;
  badgeFa: string;
  guidanceFa: string;
  saferAlternativeFa: string;
  citationFa: string;
}

export interface G6pdHouseholdScanResult {
  query: string;
  matchedEntries: G6pdHouseholdTriggerEntry[];
  riskLevel: G6pdHouseholdRiskLevel;
  headlineFa: string;
  badgeFa: string;
  guidanceFa: string;
  saferAlternativeFa: string;
  citationFa: string;
}

export type HomeAuditItemState = 'unaudited' | 'cleared' | 'trigger_present';

export interface HomeAuditChecklistItem {
  id: string;
  category: G6pdHouseholdCategory;
  roomLabelFa: string;
  titleFa: string;
  detailFa: string;
}

export type HomeReadinessStatus =
  | 'ACTION_REQUIRED'
  | 'READY'
  | 'IN_PROGRESS'
  | 'UNAUDITED';

export interface HomeReadinessSummary {
  totalCount: number;
  clearedCount: number;
  presentTriggerCount: number;
  unauditedCount: number;
  status: HomeReadinessStatus;
  heroBadgeLabelFa: string;
  modalHeadlineFa: string;
  progressPercent: number;
}

export const G6PD_HOUSEHOLD_AUDIT_STORAGE_KEY = 'mano_g6pd_household_audit_v1';
export const G6PD_HOUSEHOLD_AUDIT_EVENT = 'mano-g6pd-household-audit-changed';

export const G6PD_HOUSEHOLD_CATEGORIES: readonly {
  id: G6pdHouseholdCategory;
  labelFa: string;
}[] = [
  { id: 'food_legume', labelFa: 'خوراکی و حبوبات' },
  { id: 'household_chemical', labelFa: 'مواد شیمیایی منزل' },
  { id: 'cosmetic_topical', labelFa: 'آرایشی و پوستی' },
  { id: 'herbal_traditional', labelFa: 'گیاهی و عطاری' },
] as const;

export const G6PD_HOUSEHOLD_QUICK_CHIPS_FA = [
  'باقلا و باقلاپلو',
  'فلافل / آرد باقلا',
  'نفتالین',
  'حنا',
  'منتول / ویکس',
  'عدس و نخود',
  'تونیک کینین',
  'دمنوش عطاری',
] as const;

export const G6PD_HOUSEHOLD_ENTRIES: G6pdHouseholdTriggerEntry[] = [
  {
    id: 'fava_beans',
    category: 'food_legume',
    nameFa: 'باقلا (تازه، پخته، خشک، باقلاپلو و گرده)',
    nameEn: 'Fava Beans (Vicia faba)',
    aliases: ['باقلا', 'باقالی', 'باقالا', 'باقلاپلو', 'باقالاپلو', 'باقلا قاتق', 'fava', 'broad bean', 'vicia faba'],
    riskLevel: 'STRICT_AVOID',
    badgeFa: 'اجتناب اکید — محرک اصلی',
    guidanceFa:
      'باقلا (تازه، پخته، خشک، منجمد یا گرده مزرعه) شایع‌ترین عامل حمله همولیز حاد در کودکان ایرانی مبتلا به فاویسم است. مصرف باقلا توسط مادر شیرده نیز می‌تواند باعث همولیز در نوزاد شود.',
    saferAlternativeFa:
      'حذف کامل باقلا از آشپزخانه و فریزر؛ استفاده از عدس، لوبیا یا نخود در صورت نبود حساسیت غذایی جداگانه.',
    citationFa: 'WHO G6PD Clinical Guidance · AAP / UpToDate Pediatrics',
  },
  {
    id: 'fava_flour_falafel',
    category: 'food_legume',
    nameFa: 'فلافل، سس‌ها و محصولات حاوی آرد باقلا',
    nameEn: 'Falafel & Foods Containing Fava Bean Flour',
    aliases: ['فلافل', 'آرد باقلا', 'پروتئین باقلا', 'پودر فلافل', 'falafel', 'fava flour', 'broad bean flour'],
    riskLevel: 'CAUTION_VERIFY',
    badgeFa: 'بررسی دقیق برچسب مواد',
    guidanceFa:
      'برخی فلافل‌های آماده، اسنک‌ها، نان‌های بدون گلوتن و محصولات پروتئینی گیاهی حاوی آرد یا پروتئین باقلا هستند. بدون اطمینان کامل از نبودن باقلا در ترکیبات مصرف نشود.',
    saferAlternativeFa:
      'تهیه خانگی فلافل صرفاً با نخود خالص و مطالعه برچسب محصولات بسته‌بندی پیش از خرید.',
    citationFa: 'UpToDate Pediatric G6PD Prevention · Clinical Nutrition Guidance',
  },
  {
    id: 'quinine_tonic',
    category: 'food_legume',
    nameFa: 'نوشیدنی تونیک حاوی کینین (Tonic Water)',
    nameEn: 'Quinine-Containing Tonic Water',
    aliases: ['تونیک', 'کینین', 'آب تونیک', 'tonic', 'tonic water', 'quinine', 'bitter lemon'],
    riskLevel: 'CAUTION_VERIFY',
    badgeFa: 'احتیاط — پرهیز در کودک',
    guidanceFa:
      'نوشیدنی‌های تونیک و برخی نوشابه‌های تلخ حاوی کینین هستند که در منابع کلاسیک فاویسم با احتیاط بررسی می‌شود و اصولاً برای کودکان توصیه نمی‌شوند.',
    saferAlternativeFa: 'آب ساده، دوغ کم‌نمک خانگی یا آبمیوه طبیعی رقیق‌شده مناسب سن کودک.',
    citationFa: 'WHO / UpToDate G6PD Dietary Precautions',
  },
  {
    id: 'vitamin_c_megadose_drink',
    category: 'food_legume',
    nameFa: 'نوشیدنی یا قرص جوشان با مگادوز ویتامین C',
    nameEn: 'High-Dose Ascorbic Acid / Effervescent Vitamin C',
    aliases: ['ویتامین c', 'ویتامین سی', 'قرص جوشان', 'اسکوربیک اسید', 'vitamin c', 'ascorbic', 'megadose'],
    riskLevel: 'CAUTION_VERIFY',
    badgeFa: 'پرهیز از دوز بالا (مگادوز)',
    guidanceFa:
      'ویتامین C موجود در میوه‌ها و تغذیه روزمره بی‌خطر است، اما قرص‌های جوشان و مکمل‌های دوز بالای ویتامین C می‌توانند استرس اکسیداتیو و همولیز ایجاد کنند.',
    saferAlternativeFa:
      'تأمین ویتامین C از میوه و سبزیجات طبیعی و پرهیز از مکمل دوز بالا بدون تجویز پزشک.',
    citationFa: 'UpToDate G6PD Management · NIH ODS',
  },
  {
    id: 'other_legumes_lentils',
    category: 'food_legume',
    nameFa: 'عدس، نخود، لوبیا، ماش و نخودفرنگی (سایر حبوبات)',
    nameEn: 'Lentils, Chickpeas, Common Beans & Peas',
    aliases: ['عدس', 'نخود', 'لوبیا', 'ماش', 'لپه', 'نخودفرنگی', 'حبوبات', 'lentil', 'chickpea', 'bean', 'pea'],
    riskLevel: 'USUALLY_TOLERATED',
    badgeFa: 'معمولاً قابل تحمل (غیرباقلا)',
    guidanceFa:
      'بر پایه راهنماهای AAP و UpToDate، محرک قطعی فاویسم فقط «باقلا (Vicia faba)» است و سایر حبوبات مانند عدس، نخود، لوبیا و ماش معمولاً برای کودکان فاویسم قابل تحمل هستند (مگر آلرژی جداگانه یا ترکیب شدن با آرد باقلا).',
    saferAlternativeFa: 'در محصولات حبوبات آماده یا رستورانی مطمئن شوید باقلا یا آرد باقلا اضافه نشده باشد.',
    citationFa: 'AAP Pediatrics · UpToDate G6PD Dietary Evidence',
  },
  {
    id: 'soy_blueberry_diet',
    category: 'food_legume',
    nameFa: 'سویا و بلوبری در مصرف غذایی معمول',
    nameEn: 'Dietary Soy & Blueberries (Usual Portions)',
    aliases: ['سویا', 'شیر سویا', 'بلوبری', 'soy', 'soya', 'blueberry'],
    riskLevel: 'USUALLY_TOLERATED',
    badgeFa: 'معمولاً قابل تحمل در غذای معمول',
    guidanceFa:
      'شواهد بالینی معتبری مبنی بر همولیز ناشی از مصرف غذایی معمول سویا یا بلوبری وجود ندارد؛ با این حال از مکمل‌ها یا عصاره‌های غلیظ بدون نظر پزشک خودداری کنید.',
    saferAlternativeFa: 'در صورت سابقه حساسیت فردی کودک یا مصرف فرآورده‌های صنعتی، برچسب ترکیبات را بررسی کنید.',
    citationFa: 'UpToDate G6PD Evidence Review · G6PD Deficiency Association',
  },
  {
    id: 'naphthalene_mothballs',
    category: 'household_chemical',
    nameFa: 'نفتالین و قرص ضدبید لباس',
    nameEn: 'Naphthalene Mothballs',
    aliases: ['نفتالین', 'قرص نفتالین', 'ضد بید', 'ضدبید', 'قرص کمد', 'naphthalene', 'mothball'],
    riskLevel: 'STRICT_AVOID',
    badgeFa: 'اجتناب اکید — محرک خانگی',
    guidanceFa:
      'استنشاق بخار نفتالین یا تماس پوستی با پتو و لباس‌های نگهداری‌شده با نفتالین از خطرناک‌ترین عوامل همولیز شدید در نوزادان و کودکان مبتلا به فاویسم است.',
    saferAlternativeFa:
      'حذف کامل نفتالین از منزل و شست‌وشو و هوادهی کامل لباس‌ها و پتوهای انباری پیش از استفاده.',
    citationFa: 'AAP Pediatrics · WHO G6PD Prevention',
  },
  {
    id: 'paradichlorobenzene_deodorizer',
    category: 'household_chemical',
    nameFa: 'بوگیرهای شیمیایی کمد و سرویس (پارادی‌کلروبنزن)',
    nameEn: 'Paradichlorobenzene Blocks & Deodorizers',
    aliases: ['بوگیر', 'پارادی کلروبنزن', 'بوگیر سرویس', 'قرص سرویس', 'paradichlorobenzene', 'deodorizer', 'moth cake'],
    riskLevel: 'STRICT_AVOID',
    badgeFa: 'اجتناب اکید — بخار همولیتیک',
    guidanceFa:
      'قرص‌های بوگیر و ضدبید شیمیایی جایگزین نفتالین (حاوی پارادی‌کلروبنزن) نیز در کودکان مبتلا به فاویسم خطر همولیز و مسمومیت دارند و نباید در منزل کودک استفاده شوند.',
    saferAlternativeFa: 'تهویه طبیعی، شست‌وشوی منظم و کیسه‌های دربسته خشک بدون قرص شیمیایی.',
    citationFa: 'Pediatric Toxicology · AAP Environmental Safety',
  },
  {
    id: 'methylene_blue_dye',
    category: 'household_chemical',
    nameFa: 'رنگ‌ها و محلول‌های حاوی متیلن بلو یا تولوئیدین بلو',
    nameEn: 'Methylene Blue / Toluidine Blue Dyes',
    aliases: ['متیلن بلو', 'تولوئیدین بلو', 'جوهر متیلن', 'methylene blue', 'toluidine blue', 'aniline dye'],
    riskLevel: 'STRICT_AVOID',
    badgeFa: 'اجتناب اکید — پرخطر CPIC',
    guidanceFa:
      'متیلن بلو و تولوئیدین بلو (در برخی رنگدانه‌ها یا محلول‌های ضدعفونی آکواریوم/آزمایشگاهی) خطر بالای همولیز حاد در کمبود G6PD دارند و باید کاملاً دور از دسترس کودک باشند.',
    saferAlternativeFa: 'نگهداری ایمن خارج از دسترس کودک و استفاده نکردن از محلول‌های رنگی ناشناخته.',
    citationFa: 'CPIC 2023 (doi:10.1002/cpt.2735)',
  },
  {
    id: 'pesticide_solvent_fumes',
    category: 'household_chemical',
    nameFa: 'حشره‌کش‌ها، اسپری‌های قوی و بخار رنگ/تینر',
    nameEn: 'Insecticides, Pesticides & Paint Solvents',
    aliases: ['حشره کش', 'حشره‌کش', 'سمپاشی', 'سم پاشی', 'تینر', 'رنگ ساختمانی', 'insecticide', 'pesticide', 'solvent'],
    riskLevel: 'CAUTION_VERIFY',
    badgeFa: 'احتیاط — پرهیز از تماس و بخار',
    guidanceFa:
      'برخی حلال‌ها و سموم خانگی می‌توانند استرس اکسیداتیو و تحریک تنفسی شدید در کودک ایجاد کنند؛ کودک نباید در محیط سم‌پاشی یا رنگ‌آمیزی حضور داشته باشد.',
    saferAlternativeFa: 'توری پنجره، تهویه کامل محیط و خارج کردن کودک تا رفع کامل بو و بخارات شیمیایی.',
    citationFa: 'AAP Pediatric Environmental Health',
  },
  {
    id: 'henna_topical',
    category: 'cosmetic_topical',
    nameFa: 'حنا، حنای هندی و تاتوی موقت حنا',
    nameEn: 'Henna (Lawsonia inermis)',
    aliases: ['حنا', 'حنای هندی', 'حنای سیاه', 'تاتو حنا', 'henna', 'lawsone'],
    riskLevel: 'STRICT_AVOID',
    badgeFa: 'اجتناب اکید — جذب پوستی خطرناک',
    guidanceFa:
      'ماده «لوسون» موجود در حنا از طریق پوست نوزاد و کودک جذب می‌شود و موارد متعددی از همولیز حاد شدید و زردی تهدیدکننده حیات پس از حناگذاری در کودکان G6PD گزارش شده است.',
    saferAlternativeFa:
      'هرگز از حنا یا رنگ‌های پوستی سنتی روی پوست، دست، پا یا موی کودک مبتلا به فاویسم استفاده نکنید.',
    citationFa: 'UpToDate · Pediatric Hematology Case Reviews',
  },
  {
    id: 'menthol_camphor_rub',
    category: 'cosmetic_topical',
    nameFa: 'پماد و روغن‌های منتول یا کافور (مثل ویکس و اکالیپتوس)',
    nameEn: 'Menthol & Camphor Balms / Rubs',
    aliases: ['منتول', 'کافور', 'ویکس', 'پماد ویکس', 'اکالیپتوس', 'پماد سرماخوردگی', 'menthol', 'camphor', 'vicks', 'eucalyptus'],
    riskLevel: 'CAUTION_VERIFY',
    badgeFa: 'احتیاط جدی — اجتناب در نوزاد و کودک',
    guidanceFa:
      'تماس یا مصرف مقادیر بالای منتول و کافور (در پمادهای سینه، روغن‌های معطر، آبنبات‌های منتول‌دار و برخی خمیردندان‌ها) در کودکان فاویسم با هشدار همولیز همراه است و کافور/ویکس برای کودکان زیر ۲ سال نیز ممنوعیت تنفسی دارد.',
    saferAlternativeFa:
      'بخور خنک ساده و قطره یا اسپری سدیم کلراید (سرم شست‌وشوی بینی) بدون منتول و کافور.',
    citationFa: 'Pediatric G6PD Case Reports · AAP Cough/Cold Safety',
  },
  {
    id: 'unlabeled_herbal_attari',
    category: 'herbal_traditional',
    nameFa: 'دمنوش، عرقیات و ترکیب‌های گیاهی بدون برچسب عطاری',
    nameEn: 'Unlabeled Herbal / Traditional Remedies',
    aliases: ['عطاری', 'دمنوش عطاری', 'داروی گیاهی', 'ترکیب گیاهی', 'شربت گیاهی', 'دمنوش', 'herbal mix', 'attari', 'unknown herb', 'acalypha'],
    riskLevel: 'STRICT_AVOID',
    badgeFa: 'اجتناب اکید — ترکیب نامشخص',
    guidanceFa:
      'فرآورده‌های گیاهی بدون برچسب و ترکیب‌های عطاری ممکن است حاوی ترکیبات اکسیدان (مانند منتول غلیظ، گیاهان محلی همولیززا یا ناخالصی دارویی) باشند و در کودکان فاویسم ایمنی تأییدشده ندارند.',
    saferAlternativeFa: 'پرهیز از دادن هرگونه ترکیب گیاهی فله‌ای به کودک و مشورت با پزشک یا داروساز پیش از مصرف.',
    citationFa: 'WHO G6PD Guidance · MANO Fail-Closed Safety Rule',
  },
  {
    id: 'peppermint_concentrated_drop',
    category: 'herbal_traditional',
    nameFa: 'عرق نعناع غلیظ، اسانس نعناع و قطره‌های منتول‌دار',
    nameEn: 'Concentrated Peppermint Oil / Menthol Drops',
    aliases: ['عرق نعناع', 'عرق نعنا', 'اسانس نعناع', 'قطره نعناع', 'نعناع فلفلی', 'peppermint', 'mint oil'],
    riskLevel: 'CAUTION_VERIFY',
    badgeFa: 'احتیاط — حاوی منتول غلیظ',
    guidanceFa:
      'اسانس نعناع فلفلی و قطره‌های غلیظ نعناع حاوی منتول بالا هستند که در کودکان مبتلا به فاویسم و به‌ویژه نوزادان توصیه نمی‌شوند.',
    saferAlternativeFa: 'برای دل‌درد یا نفخ کودک فقط از روش‌های غیردارویی ایمن یا داروی تأییدشده توسط پزشک استفاده کنید.',
    citationFa: 'Pediatric Hematology & Toxicology Reference',
  },
];

export const G6PD_HOME_AUDIT_CHECKLIST: HomeAuditChecklistItem[] = [
  {
    id: 'kitchen_fava_free',
    category: 'food_legume',
    roomLabelFa: 'آشپزخانه و فریزر',
    titleFa: 'حذف کامل باقلا (تازه، خشک و منجمد)',
    detailFa: 'اطمینان از نبودن باقلا و باقلاپلو در یخچال، فریزر و کابینت منزل.',
  },
  {
    id: 'packaged_fava_flour',
    category: 'food_legume',
    roomLabelFa: 'مواد غذایی آماده',
    titleFa: 'بررسی برچسب فلافل و اسنک‌ها از نظر آرد باقلا',
    detailFa: 'کنترل فهرست ترکیبات پودر فلافل، سس‌ها و محصولات پروتئینی گیاهی پیش از مصرف.',
  },
  {
    id: 'breastfeeding_diet',
    category: 'food_legume',
    roomLabelFa: 'تغذیه مادر شیرده',
    titleFa: 'پرهیز مادر شیرده از باقلا (یا عدم شمول)',
    detailFa: 'اگر کودک شیر مادر می‌خورد، مادر نباید باقلا مصرف کند؛ در غیر این صورت ایمن علامت بزنید.',
  },
  {
    id: 'closet_no_naphthalene',
    category: 'household_chemical',
    roomLabelFa: 'کمد و انباری',
    titleFa: 'نبودن نفتالین و بوگیر شیمیایی در کمد لباس و پتو',
    detailFa: 'بررسی جیب لباس‌های زمستانی، رختخواب مهمان و سرویس بهداشتی از نظر قرص نفتالین یا پارادی‌کلروبنزن.',
  },
  {
    id: 'skin_no_henna',
    category: 'cosmetic_topical',
    roomLabelFa: 'حمام و پوست کودک',
    titleFa: 'نبودن حنا، حنای هندی و رنگ پوستی سنتی',
    detailFa: 'پرهیز کامل از تماس پوستی حنا و تاتوی موقت حنا با نوزاد و کودک.',
  },
  {
    id: 'topical_no_menthol',
    category: 'cosmetic_topical',
    roomLabelFa: 'کمد آرایشی و سرماخوردگی',
    titleFa: 'دور بودن پمادهای منتول/کافور (ویکس) و روغن‌های معطر',
    detailFa: 'استفاده نکردن از پمادهای منتول‌دار، کافور و اسانس اکالیپتوس برای کودک.',
  },
  {
    id: 'herbal_cabinet_verified',
    category: 'herbal_traditional',
    roomLabelFa: 'کابینت دمنوش و عطاری',
    titleFa: 'نبودن ترکیب گیاهی یا دمنوش بدون برچسب عطاری',
    detailFa: 'ندادن عرقیات غلیظ نعناع یا ترکیب‌های گیاهی ناشناخته به کودک بدون تأیید پزشک.',
  },
  {
    id: 'family_briefed',
    category: 'food_legume',
    roomLabelFa: 'اطرافیان و مهدکودک',
    titleFa: 'اطلاع‌رسانی فهرست پرهیز فاویسم به خانواده و مهد',
    detailFa: 'آگاه کردن پدربزرگ، مادربزرگ، پرستار و مربی از ممنوعیت باقلا، نفتالین، حنا و داروهای همولیتیک.',
  },
];

export function normalizeHouseholdText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\s]+/g, ' ');
}

function riskOrder(risk: G6pdHouseholdRiskLevel): number {
  switch (risk) {
    case 'STRICT_AVOID':
      return 0;
    case 'CAUTION_VERIFY':
      return 1;
    case 'USUALLY_TOLERATED':
      return 2;
    case 'UNKNOWN_REQUIRE_REVIEW':
      return 3;
  }
}

export function getHouseholdEntriesForCategory(
  category: G6pdHouseholdCategory | null,
): G6pdHouseholdTriggerEntry[] {
  if (!category) return G6PD_HOUSEHOLD_ENTRIES;
  return G6PD_HOUSEHOLD_ENTRIES.filter((entry) => entry.category === category);
}

export function scanHouseholdTriggerQuery(
  rawQuery: string,
  categoryFilter: G6pdHouseholdCategory | null = null,
): G6pdHouseholdScanResult {
  const clean = rawQuery.trim();
  const norm = normalizeHouseholdText(clean);
  const pool = getHouseholdEntriesForCategory(categoryFilter);

  if (!norm) {
    return {
      query: '',
      matchedEntries: [],
      riskLevel: 'UNKNOWN_REQUIRE_REVIEW',
      headlineFa: 'نام خوراکی، شوینده، ماده پوستی یا گیاهی را برای بررسی وارد کنید',
      badgeFa: 'آماده پایش',
      guidanceFa:
        'می‌توانید مواردی مثل باقلاپلو، فلافل، عدس، نفتالین، حنا، پماد ویکس یا دمنوش عطاری را فوراً بررسی کنید.',
      saferAlternativeFa: 'برای مرور کامل، از دسته‌بندی‌های زیر استفاده کنید.',
      citationFa: 'WHO G6PD Guidance · AAP / UpToDate Pediatrics',
    };
  }

  const matchesList = (entries: G6pdHouseholdTriggerEntry[]) => {
    const exact = entries.filter((entry) => {
      const candidates = [entry.nameFa, entry.nameEn, ...entry.aliases].map(normalizeHouseholdText);
      return candidates.some((c) => c === norm);
    });
    if (exact.length > 0) return exact;
    return entries.filter((entry) => {
      const candidates = [entry.nameFa, entry.nameEn, ...entry.aliases].map(normalizeHouseholdText);
      return candidates.some(
        (c) => c.length >= 2 && (norm.includes(c) || (norm.length >= 3 && c.includes(norm))),
      );
    });
  };

  let matched = matchesList(pool);
  if (matched.length === 0 && categoryFilter !== null) {
    matched = matchesList(G6PD_HOUSEHOLD_ENTRIES);
  }

  if (matched.length > 0) {
    const sorted = [...matched].sort((a, b) => riskOrder(a.riskLevel) - riskOrder(b.riskLevel));
    const primary = sorted[0];
    return {
      query: clean,
      matchedEntries: sorted,
      riskLevel: primary.riskLevel,
      headlineFa: primary.nameFa,
      badgeFa: primary.badgeFa,
      guidanceFa: primary.guidanceFa,
      saferAlternativeFa: primary.saferAlternativeFa,
      citationFa: primary.citationFa,
    };
  }

  return {
    query: clean,
    matchedEntries: [],
    riskLevel: 'UNKNOWN_REQUIRE_REVIEW',
    headlineFa: `«${clean}» در فهرست خانگی ثبت نشده — نیازمند بررسی`,
    badgeFa: 'نامشخص — تأیید لازم است',
    guidanceFa:
      'نبودن این خوراکی یا محصول در فهرست به‌معنی بی‌خطر بودن قطعی آن نیست. پیش از مصرف، برچسب ترکیبات را از نظر آرد باقلا، منتول/کافور، رنگ‌های مصنوعی یا مواد گیاهی ناشناخته بررسی و با پزشک یا داروساز مشورت کنید.',
    saferAlternativeFa: 'در محصولات بسته‌بندی یا ترکیبی، تنها پس از اطمینان از تمام ترکیبات مصرف شود.',
    citationFa: 'MANO Fail-Closed Safety Rule · WHO / UpToDate',
  };
}

export function evaluateHomeReadiness(
  states: Record<string, HomeAuditItemState>,
): HomeReadinessSummary {
  const totalCount = G6PD_HOME_AUDIT_CHECKLIST.length;
  let clearedCount = 0;
  let presentTriggerCount = 0;

  for (const item of G6PD_HOME_AUDIT_CHECKLIST) {
    const st = states[item.id] ?? 'unaudited';
    if (st === 'cleared') clearedCount += 1;
    else if (st === 'trigger_present') presentTriggerCount += 1;
  }

  const unauditedCount = Math.max(0, totalCount - clearedCount - presentTriggerCount);
  const progressPercent = totalCount === 0 ? 0 : Math.round((clearedCount / totalCount) * 100);

  if (presentTriggerCount > 0) {
    return {
      totalCount,
      clearedCount,
      presentTriggerCount,
      unauditedCount,
      status: 'ACTION_REQUIRED',
      heroBadgeLabelFa: `${toPersianDigits(presentTriggerCount)} محرک در منزل — نیازمند حذف`,
      modalHeadlineFa: `${toPersianDigits(presentTriggerCount)} مورد محرک فعال در منزل ثبت شده است — هرچه سریع‌تر ایمن‌سازی کنید`,
      progressPercent,
    };
  }

  if (clearedCount === totalCount && totalCount > 0) {
    return {
      totalCount,
      clearedCount,
      presentTriggerCount: 0,
      unauditedCount: 0,
      status: 'READY',
      heroBadgeLabelFa: `پایش خانه کامل: ${toPersianDigits(clearedCount)}/${toPersianDigits(totalCount)} ایمن`,
      modalHeadlineFa: `تمام ${toPersianDigits(totalCount)} محور پایش منزل و خوراکی‌ها ایمن‌سازی شده‌اند`,
      progressPercent: 100,
    };
  }

  if (clearedCount > 0) {
    return {
      totalCount,
      clearedCount,
      presentTriggerCount: 0,
      unauditedCount,
      status: 'IN_PROGRESS',
      heroBadgeLabelFa: `پایش خانه: ${toPersianDigits(clearedCount)}/${toPersianDigits(totalCount)} ایمن`,
      modalHeadlineFa: `${toPersianDigits(clearedCount)} از ${toPersianDigits(totalCount)} مورد پایش خانه ایمن شده است`,
      progressPercent,
    };
  }

  return {
    totalCount,
    clearedCount: 0,
    presentTriggerCount: 0,
    unauditedCount: totalCount,
    status: 'UNAUDITED',
    heroBadgeLabelFa: 'پایش خانه: انجام‌نشده',
    modalHeadlineFa: 'پایش ایمنی آشپزخانه، کمد لباس و خوراکی‌های منزل را انجام دهید',
    progressPercent: 0,
  };
}

export function loadHomeAuditStates(): Record<string, HomeAuditItemState> {
  const defaults: Record<string, HomeAuditItemState> = {};
  for (const item of G6PD_HOME_AUDIT_CHECKLIST) {
    defaults[item.id] = 'unaudited';
  }
  if (typeof window === 'undefined' || !window.localStorage) return defaults;
  try {
    const raw = window.localStorage.getItem(G6PD_HOUSEHOLD_AUDIT_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    for (const item of G6PD_HOME_AUDIT_CHECKLIST) {
      const value = parsed[item.id];
      if (value === 'cleared' || value === 'trigger_present' || value === 'unaudited') {
        defaults[item.id] = value;
      }
    }
    return defaults;
  } catch {
    return defaults;
  }
}

export function saveHomeAuditStates(
  next: Record<string, HomeAuditItemState>,
): Record<string, HomeAuditItemState> {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(G6PD_HOUSEHOLD_AUDIT_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(G6PD_HOUSEHOLD_AUDIT_EVENT, { detail: { states: next } }));
    } catch {
      // Ignore storage quota errors safely
    }
  }
  return next;
}

export function resetHomeAuditStates(): Record<string, HomeAuditItemState> {
  const empty: Record<string, HomeAuditItemState> = {};
  for (const item of G6PD_HOME_AUDIT_CHECKLIST) {
    empty[item.id] = 'unaudited';
  }
  return saveHomeAuditStates(empty);
}
