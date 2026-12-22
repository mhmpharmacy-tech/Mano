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
 * Heuristic screening only: name/category signals are not verified ingredient presence.
 */
export function evaluateCatalogHiddenOverlap(
  products: ReadonlyArray<Pick<UnifiedProduct, 'key' | 'name' | 'group' | 'ingredients' | 'reportedIdentity' | 'sourceCategory'>>,
): HiddenOverlapFinding[] {
  const distinct = [...new Map(products.filter(p => p.key.trim()).map(p => [p.key,p])).values()];
  if (distinct.length < 2) return [];
  const signals = distinct.map(extractSignals);
  const count = (k: keyof IngredientSignals) => signals.filter(s => s[k]).length;
  const findings: HiddenOverlapFinding[] = [];

  if (count('acetaminophen') >= 2) {
    findings.push({
      id: 'hidden_acetaminophen_duplication',
      severity: 'danger',
      titleFa: 'خطر بحرانی هم‌پوشانی استامینوفن (مسمومیت کبدی)',
      detailFa: 'نام یا ترکیبات گزارش‌شده نشان‌دهنده احتمال وجود استامینوفن در هر دو فرآورده است؛ برچسب هر دو بسته بررسی شود.',
      actionFa: 'پیش از مصرف هم‌زمان، داروساز ماده مؤثره و مجموع دریافت را بررسی کند. در احتمال مصرف بیش‌ازحد، حتی بدون علامت، ارزیابی فوری پزشکی لازم است.',
    });
  }

  if (count('ibuprofen') >= 2) {
    findings.push({
      id: 'duplicate_ibuprofen',
      severity: 'danger',
      titleFa: 'هشدار مصرف تکراری ایبوپروفن (NSAID)',
      detailFa: 'احتمال تکرار ایبوپروفن وجود دارد؛ مصرف تکراری می‌تواند خطر آسیب گوارشی و کلیوی را افزایش دهد.',
      actionFa: 'تا بررسی برچسب و دستور پزشک یا داروساز، فرآورده‌ها هم‌زمان داده نشوند؛ این هشدار تعیین فاصله یا دوز نیست.',
    });
  }

  if (count('antihistamine') >= 2) {
    findings.push({
      id: 'duplicate_antihistamine',
      severity: 'danger',
      titleFa: 'هشدار تجمیع آنتی‌هیستامین (خواب‌آلودگی شدید یا بی‌قراری)',
      detailFa: 'احتمال وجود آنتی‌هیستامین در هر دو فرآورده از نام یا ترکیبات گزارش‌شده مطرح است؛ ترکیبات واقعی بررسی شوند.',
      actionFa: 'بدون تجویز پزشک هم‌زمان مصرف نشوند.',
    });
  }

  if (count('vitaminD') >= 2) {
    findings.push({
      id: 'cumulative_vitamin_d',
      severity: 'caution',
      titleFa: 'هشدار تجمیع ویتامین D از دو فرآورده',
      detailFa: 'احتمال هم‌پوشانی ویتامین D وجود دارد؛ همه مولتی‌ویتامین‌ها و فرآورده‌های کلسیم الزاماً حاوی D3 نیستند.',
      actionFa: 'داروساز ترکیب، واحد، سن و مجموع دریافت از منابع مختلف را بررسی کند؛ مقدار نامعلوم را صفر فرض نکنید.',
    });
  }

  if (count('vitaminA') >= 2) {
    findings.push({
      id: 'cumulative_vitamin_a',
      severity: 'caution',
      titleFa: 'هشدار تجمیع ویتامین A محلول در چربی',
      detailFa: 'احتمال هم‌پوشانی ویتامین A وجود دارد؛ وجود و شکل شیمیایی آن در هر بسته باید بررسی شود.',
      actionFa: 'قطره A+D و مولتی‌ویتامین حاوی ویتامین A را بدون هماهنگی پزشک هم‌زمان ندهید.',
    });
  }

  if (count('iron') >= 2) {
    findings.push({
      id: 'cumulative_iron',
      severity: 'danger',
      titleFa: 'هشدار تجمیع آهن المنتال',
      detailFa: 'احتمال هم‌پوشانی آهن مطرح است؛ وجود آهن و مقدار المنتال آن در هر بسته باید بررسی شود. مصرف بیش‌ازحد آهن می‌تواند مسمومیت جدی ایجاد کند.',
      actionFa: 'پیش از مصرف هم‌زمان، داروساز مقدار آهن المنتال و دستور درمان را بررسی کند؛ در احتمال مسمومیت، ارزیابی فوری پزشکی لازم است.',
    });
  }

  if (count('zinc') >= 2) {
    findings.push({
      id: 'cumulative_zinc',
      severity: 'caution',
      titleFa: 'هشدار تجمیع زینک (روی)',
      detailFa: 'احتمال هم‌پوشانی زینک مطرح است؛ وجود و مقدار المنتال آن روی هر دو بسته بررسی شود.',
      actionFa: 'داروساز مجموع دریافت و واحدهای هم‌ارز را بررسی کند؛ این هشدار محاسبه مقدار مصرف نیست.',
    });
  }

  if (signals.some((s,i)=>s.iron && signals.some((t,j)=>i!==j && t.calcium))) {
    findings.push({
      id: 'iron_calcium_absorption',
      severity: 'caution',
      titleFa: 'تداخل جذبی کلسیم و آهن',
      detailFa: 'در صورت تأیید وجود آهن و کلسیم در دو فرآورده مستقل، احتمال تداخل جذب نیازمند بررسی است.',
      actionFa: 'فاصله مصرف براساس فرآورده، شکل آهن و دستور پزشک یا داروساز تعیین شود؛ فاصله ثابت از نام تجاری استنباط نشود.',
    });
  }

  if (count('melatonin') >= 2) {
    findings.push({
      id: 'duplicate_sleep_aid',
      severity: 'danger',
      titleFa: 'هشدار مصرف هم‌زمان دو فرآورده خواب‌آور / ملاتونین',
      detailFa: 'نام یا ترکیبات گزارش‌شده احتمال هم‌پوشانی فرآورده‌های خواب‌آور را مطرح می‌کند؛ وجود ملاتونین یا ترکیب گیاهی در هر بسته تأیید نشده است.',
      actionFa: 'هم‌زمان مصرف نشوند و تنها زیر نظر پزشک اطفال بررسی شوند.',
    });
  }

  return findings;
}
