import type { UnifiedProduct } from './unifiedProductReview.ts';

export type OverlapSeverity = 'danger' | 'caution';

export interface HiddenOverlapFinding {
  id: string;
  severity: OverlapSeverity;
  titleFa: string;
  detailFa: string;
  actionFa: string;
}

interface IngredientSignals {
  acetaminophen: boolean;
  ibuprofen: boolean;
  antihistamine: boolean;
  vitaminD: boolean;
  vitaminA: boolean;
  iron: boolean;
  zinc: boolean;
  calcium: boolean;
  melatonin: boolean;
}

function norm(s: string): string {
  return s
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function extractSignals(p: Pick<UnifiedProduct, 'name' | 'ingredients' | 'reportedIdentity' | 'sourceCategory'>): IngredientSignals {
  const bag = norm(
    [
      p.name,
      p.sourceCategory,
      p.reportedIdentity?.active ?? '',
      ...(p.ingredients ?? []),
    ].join(' | '),
  );

  const isMulti = /مولتی\s*ویتامین|multivitamin|sanostol|سانستول|wellkid|ول\s*کید|ویتوکید|میم\s|آسماویت|asmavit|کیندر\s*مولتی|baby\s*juice/.test(bag);

  return {
    acetaminophen: /استامینوفن|پاراستامول|تایلوفن|مینوفن|ولوتیل|نوافن|ساسفن|ستادین|تیدی\s*فلو|دکستا\s*کلد|فور\s*کلد|acetaminophen|paracetamol/.test(bag),
    ibuprofen: /ایبوپروفن|ادوی\s*کید|ایبوکیم|بروفن|ibuprofen/.test(bag),
    antihistamine: /ستیریزین|سیتیریزین|دسلوراتادین|لوراتادین|کتوتیفن|کلرفنیرآمین|دیفن\s*هیدرامین|هیدروکسی\s*زین|پرومتازین|کوفکس|ستادین\s*دی|دکستا\s*کلد|فور\s*کلد|cetirizine|loratadine|diphenhydramine|chlorpheniramine/.test(bag),
    vitaminD: isMulti || /ویتامین\s*d|ویتامین\s*د|a\s*\+\s*d|آ\s*\+\s*د|آ\s*و\s*د|کلسی|calcikid|calcisure|calcicare|calcipower|albone|vitamin_ad|d3|د۳|wellgut-d3/.test(bag),
    vitaminA: isMulti || /ویتامین\s*a|ویتامین\s*آ|a\s*\+\s*d|آ\s*\+\s*د|آ\s*و\s*د|vitamin_ad/.test(bag),
    iron: /آهن|فروس|ففول|سیدرال|فروکیدز|فروسیس|لیپی\s*فر|لیپوفروس|فلیپ|ویتاگلوبین|سان\s*اکتین|iron|ferro|fefol|sideral/.test(bag),
    zinc: /زینک|روی\b|zinc|سانستول\s*پلاس\s*زینک|کلسی\s*کید|calcikid|calcisure|calcicare|calcipower|albone|مولتی\s*ویتامین.*روی/.test(bag),
    calcium: /کلسیم|کلسی|calcium|calcikid|calcisure|calcicare|calcipower|albone|استئوکیر|osteocare/.test(bag),
    melatonin: /ملاتونین|ملادوکس|ملاتونایت|خواب|sleep|melatonin/.test(bag),
  };
}

/**
 * Deterministic hidden-overlap and cumulative micronutrient safety check across any 2 selected catalog products.
 * Complements legacy 11-marker review by catching real Iranian household combinations across all 520 records.
 */
export function evaluateCatalogHiddenOverlap(
  products: ReadonlyArray<Pick<UnifiedProduct, 'key' | 'name' | 'group' | 'ingredients' | 'reportedIdentity' | 'sourceCategory'>>,
): HiddenOverlapFinding[] {
  if (products.length < 2) return [];
  const signals = products.map(extractSignals);
  const count = (k: keyof IngredientSignals) => signals.filter(s => s[k]).length;
  const findings: HiddenOverlapFinding[] = [];

  if (count('acetaminophen') >= 2) {
    findings.push({
      id: 'hidden_acetaminophen_duplication',
      severity: 'danger',
      titleFa: 'خطر بحرانی هم‌پوشانی استامینوفن (مسمومیت کبدی)',
      detailFa: 'هر دو فرآورده انتخاب‌شده حاوی استامینوفن هستند (از جمله استامینوفن پنهان در شربت‌های ترکیبی سرماخوردگی).',
      actionFa: 'هرگز هم‌زمان داده نشوند؛ مجموع دوز استامینوفن از همه منابع باید از سقف ۲۴ ساعته کمتر باشد.',
    });
  }

  if (count('ibuprofen') >= 2) {
    findings.push({
      id: 'duplicate_ibuprofen',
      severity: 'danger',
      titleFa: 'هشدار مصرف تکراری ایبوپروفن (NSAID)',
      detailFa: 'هر دو فرآورده حاوی ایبوپروفن هستند و مصرف هم‌زمان خطر آسیب معده و کلیه کودک را افزایش می‌دهد.',
      actionFa: 'فقط یک برند ایبوپروفن با فاصله حداقل ۶ تا ۸ ساعت استفاده شود.',
    });
  }

  if (count('antihistamine') >= 2) {
    findings.push({
      id: 'duplicate_antihistamine',
      severity: 'danger',
      titleFa: 'هشدار تجمیع آنتی‌هیستامین (خواب‌آلودگی شدید یا بی‌قراری)',
      detailFa: 'هر دو فرآورده دارای جزء آنتی‌هیستامین هستند (مثل ستیریزین + شربت سرماخوردگی حاوی کلرفنیرآمین/دیفن‌هیدرامین).',
      actionFa: 'بدون تجویز پزشک هم‌زمان مصرف نشوند.',
    });
  }

  if (count('vitaminD') >= 2) {
    findings.push({
      id: 'cumulative_vitamin_d',
      severity: 'caution',
      titleFa: 'هشدار تجمیع ویتامین D از دو فرآورده',
      detailFa: 'هر دو فرآورده منبع ویتامین D (یا مولتی‌ویتامین/قطره A+D/شربت کلسیم حاوی D3) هستند.',
      actionFa: 'مجموع واحد روزانه ویتامین D از همه مکمل‌ها و شیرخشک را بررسی کنید تا از سقف مجاز سنی (NIH UL) فراتر نرود.',
    });
  }

  if (count('vitaminA') >= 2) {
    findings.push({
      id: 'cumulative_vitamin_a',
      severity: 'caution',
      titleFa: 'هشدار تجمیع ویتامین A محلول در چربی',
      detailFa: 'هر دو فرآورده حاوی ویتامین A هستند؛ ویتامین A در بدن ذخیره می‌شود و مصرف هم‌زمان قطره A+D و مولتی‌ویتامین خطر تجمع دارد.',
      actionFa: 'قطره A+D و مولتی‌ویتامین حاوی ویتامین A را بدون هماهنگی پزشک هم‌زمان ندهید.',
    });
  }

  if (count('iron') >= 2) {
    findings.push({
      id: 'cumulative_iron',
      severity: 'danger',
      titleFa: 'هشدار تجمیع آهن المنتال',
      detailFa: 'هر دو فرآورده حاوی آهن هستند؛ تجمیع آهن می‌تواند باعث مسمومیت گوارشی و سیستمیک در کودکان شود.',
      actionFa: 'مجموع میلی‌گرم آهن المنتال روزانه را بررسی کرده و فقط یک مکمل آهن طبق نظر پزشک استفاده کنید.',
    });
  }

  if (count('zinc') >= 2) {
    findings.push({
      id: 'cumulative_zinc',
      severity: 'caution',
      titleFa: 'هشدار تجمیع زینک (روی)',
      detailFa: 'هر دو فرآورده حاوی زینک هستند؛ مصرف مداوم بیش از سقف مجاز سنی می‌تواند باعث تهوع و اختلال جذب مس شود.',
      actionFa: 'مجموع میلی‌گرم روی در ۲۴ ساعت را از جدول هر دو بسته جمع بزنید.',
    });
  }

  if (count('iron') >= 1 && count('calcium') >= 1) {
    findings.push({
      id: 'iron_calcium_absorption',
      severity: 'caution',
      titleFa: 'تداخل جذبی کلسیم و آهن',
      detailFa: 'کلسیم جذب خوراکی آهن را در روده کاهش می‌دهد.',
      actionFa: 'بین مصرف مکمل آهن و شربت کلسیم (یا لبنیات) دست‌کم ۲ ساعت فاصله بگذارید.',
    });
  }

  if (count('melatonin') >= 2) {
    findings.push({
      id: 'duplicate_sleep_aid',
      severity: 'danger',
      titleFa: 'هشدار مصرف هم‌زمان دو فرآورده خواب‌آور / ملاتونین',
      detailFa: 'هر دو فرآورده از گروه خواب‌آور یا ملاتونین کودکان هستند و ریسک خواب‌آلودگی بیش‌ازحد دارند.',
      actionFa: 'هم‌زمان مصرف نشوند و تنها زیر نظر پزشک اطفال بررسی شوند.',
    });
  }

  return findings;
}
