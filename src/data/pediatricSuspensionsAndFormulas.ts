export interface PediatricSuspensionGuide {
  id: string;
  nameFa: string;
  genericNameEn: string;
  categoryFa: string;
  requiresPrescription: boolean;
  concentrationsFa: string[];
  concentrationAlertFa: string;
  reconstitutionFa: string;
  openedShelfLifeFa: string;
  measurementGuidanceFa: string;
  criticalDonTsFa: string;
  searchAliases: string;
}

export interface VerifiedInfantFormulaGroup {
  id:
    | 'stage_1_0_6m'
    | 'stage_2_6_12m'
    | 'stage_3_12m_plus'
    | 'specialty_reflux_comfort'
    | 'specialty_allergy_lf_soy';
  titleFa: string;
  ageRangeFa: string;
  clinicalRoleFa: string;
  exampleBrandsFa: string[];
  requiresClinicianOrder: boolean;
  preparationRuleFa: string;
  safetyNoteFa: string;
}

export const PEDIATRIC_SUSPENSION_GUIDES: readonly PediatricSuspensionGuide[] = [
  {
    id: 'susp_amoxicillin',
    nameFa: 'سوسپانسیون آموکسی‌سیلین کودکان',
    genericNameEn: 'Amoxicillin Oral Suspension',
    categoryFa: 'آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)',
    requiresPrescription: true,
    concentrationsFa: ['۱۲۵ mg در ۵ mL (استاندارد)', '۲۵۰ mg در ۵ mL (دوبرابر غلیظ‌تر)'],
    concentrationAlertFa:
      'تفاوت حیاتی غلظت: شربت ۲۵۰ mg/5 mL دقیقاً دو برابر شربت ۱۲۵ mg/5 mL دارو دارد؛ اگر داروخانه غلظت دیگری داد، حجم mL را حتماً مجدد با داروساز تطبیق دهید.',
    reconstitutionFa:
      'ابتدا پودر داخل شیشه را با تکان دادن آزاد کنید؛ سپس آب جوشیده سردشده را در دو مرحله تا خط نشانه روی بطری بریزید و هر بار خوب تکان دهید تا یکنواخت شود.',
    openedShelfLifeFa: 'پس از حل‌کردن: ۷ روز در دمای اتاق یا ۱۴ روز در یخچال (۲–۸°C)',
    measurementGuidanceFa: 'پیش از هر نوبت شیشه را ۱۰–۱۵ ثانیه تکان دهید و دقیق با سرنگ مدرج mL بکشید.',
    criticalDonTsFa: 'دوره تجویزی پزشک را نیمه‌کاره قطع نکنید و شربت باقی‌مانده بعد از ۱۴ روز را دور بریزید.',
    searchAliases: 'آموکسی سیلین آموکسی‌سیلین ۱۲۵ ۲۵۰ سوسپانسیون آنتی بیوتیک فاراموکس',
  },
  {
    id: 'susp_co_amoxiclav',
    nameFa: 'سوسپانسیون کوآموکسی‌کلاو (آگمنتین / فارمنتین)',
    genericNameEn: 'Amoxicillin + Clavulanate Suspension',
    categoryFa: 'آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)',
    requiresPrescription: true,
    concentrationsFa: [
      '۱۵۶ mg در ۵ mL (نسبت ۴:۱)',
      '۲۲۸ mg در ۵ mL (نسبت ۷:۱ — هر ۱۲ ساعت)',
      '۳۱۲ mg در ۵ mL (نسبت ۴:۱)',
      '۴۵۷ mg در ۵ mL (نسبت ۷:۱ — هر ۱۲ ساعت)',
    ],
    concentrationAlertFa:
      'چهار غلظت کاملاً متفاوت در بازار ایران! نسبت‌های ۱۵۶ و ۳۱۲ معمولاً هر ۸ ساعت ولی ۲۲۸ و ۴۵۷ معمولاً هر ۱۲ ساعت تجویز می‌شوند. جایگزینی خودسرانه بین این ۴ عدد باعث خطای شدید دوز کلاولانات و اسهال شدید یا کم‌بودن اثر می‌شود.',
    reconstitutionFa:
      'پودر را تکان دهید، با آب جوشیده سردشده در دو نوبت دقیق تا خط نشانه رقیق کنید و پیش از هر بار مصرف به خوبی تکان دهید.',
    openedShelfLifeFa: 'پس از حل‌کردن: حداکثر ۷ روز فقط در یخچال (۲–۸°C)',
    measurementGuidanceFa: 'همراه یا بلافاصله در شروع غذا با سرنگ mL داده شود تا دل‌درد و تهوع کمتر شود.',
    criticalDonTsFa:
      'اگر رنگ سوسپانسیون تیره یا قهوه‌ای شد یا بیش از ۷ روز از حل‌کردن گذشت، به هیچ وجه مصرف نکنید و دور بریزید.',
    searchAliases: 'کوآموکسی کلاو کواموکسی کلاو آگمنتین فارمنتین ۱۵۶ ۲۲۸ ۳۱۲ ۴۵۷',
  },
  {
    id: 'susp_azithromycin',
    nameFa: 'سوسپانسیون آزیترومایسین کودکان',
    genericNameEn: 'Azithromycin Oral Suspension',
    categoryFa: 'آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)',
    requiresPrescription: true,
    concentrationsFa: ['۱۰۰ mg در ۵ mL', '۲۰۰ mg در ۵ mL (دوبرابر غلیظ‌تر)'],
    concentrationAlertFa:
      'بسیار مهم: هر دو غلظت ۱۰۰ و ۲۰۰ در داروخانه‌های ایران موجود است! اشتباه گرفتن ۲۰۰ به جای ۱۰۰ دوز کودک را دو برابر می‌کند.',
    reconstitutionFa:
      'طبق بروشور کارخانه (معمولاً با حلال/آب مقطر داخل جعبه یا آب جوشیده سردشده تا خط نشانه) آماده و پیش از هر نوبت کامل تکان داده شود.',
    openedShelfLifeFa: 'پس از حل‌کردن: ۵ تا ۱۰ روز در دمای اتاق (طبق بروشور برند)',
    measurementGuidanceFa: 'معمولاً روزی ۱ نوبت در ساعت ثابت با سرنگ مدرج mL؛ غلظت روی جعبه چک شود.',
    criticalDonTsFa:
      'برخی برندهای آزیترومایسین نباید در یخچال نگهداری شوند (غلیظ یا تلخ می‌شوند)؛ حتماً دمای نگهداری روی همان جعبه را بخوانید.',
    searchAliases: 'آزیترومایسین ازیترومایسین ۱۰۰ ۲۰۰ زیتروماکس سوسپانسیون',
  },
  {
    id: 'susp_cefixime',
    nameFa: 'سوسپانسیون سفیکسیم کودکان',
    genericNameEn: 'Cefixime Oral Suspension',
    categoryFa: 'آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)',
    requiresPrescription: true,
    concentrationsFa: ['۱۰۰ mg در ۵ mL (استاندارد رایج ایران)'],
    concentrationAlertFa:
      'اگرچه اغلب برندها ۱۰۰ mg/5 mL هستند، همیشه عدد mg در ۵ mL و حجم کل بطری (۵۰ یا ۱۰۰ mL) را با نسخه پزشک تطبیق دهید.',
    reconstitutionFa:
      'پودر را با تکان دادن از دیواره جدا کنید، آب جوشیده سردشده را در دو مرحله تا خط نشانه اضافه و کامل حل کنید.',
    openedShelfLifeFa: 'پس از حل‌کردن: حداکثر ۱۴ روز در دمای اتاق یا یخچال (طبق بروشور)',
    measurementGuidanceFa: 'پیش از هر بار کشیدن با سرنگ mL، بطری را ۱۵–۲۰ ثانیه تکان دهید.',
    criticalDonTsFa: 'در صورت بروز اسهال شدید یا خون در مدفوع حین مصرف آنتی‌بیوتیک، فوری با پزشک تماس بگیرید.',
    searchAliases: 'سفیکسیم سفکسیم ۱۰۰ سوسپانسیون آنتی بیوتیک',
  },
  {
    id: 'susp_antipyretics',
    nameFa: 'تفاوت غلظت تب‌برهای مایع (استامینوفن و ایبوپروفن)',
    genericNameEn: 'Acetaminophen & Ibuprofen Liquid Concentrations',
    categoryFa: 'تب‌بر و ضددرد اطفال',
    requiresPrescription: false,
    concentrationsFa: [
      'قطره استامینوفن: ۱۰۰ mg در ۱ mL (۵۰۰ mg در ۵ mL!)',
      'شربت استامینوفن استاندارد: ۱۲۰ mg در ۵ mL',
      'سوسپانسیون استامینوفن غلیظ: ۱۶۰ mg در ۵ mL',
      'سوسپانسیون ایبوپروفن: ۱۰۰ mg در ۵ mL (نوع ۲۰۰ mg/5 mL هم در برخی برندها هست)',
    ],
    concentrationAlertFa:
      'قطره استامینوفن بیش از ۴ برابر شربت ۱۲۰ mg غلیظ‌تر است! هرگز حجم سرنگ قطره و شربت را یکی نگیرید.',
    reconstitutionFa: 'آماده مصرف است؛ سوسپانسیون ایبوپروفن را پیش از هر نوبت ۲۰ ثانیه تکان دهید.',
    openedShelfLifeFa: 'پس از بازشدن: دمای اتاق زیر ۲۵–۳۰°C، تا زمان انقضا (درپوش ایمن بسته شود)',
    measurementGuidanceFa: 'فقط با سرنگ مدرج mL بر اساس وزن فعلی کودک و فاصله زمانی ایمن.',
    criticalDonTsFa: 'ایبوپروفن در نوزاد زیر ۶ ماه یا کودک دچار کم‌آبی/استفراغ بدون دستور پزشک ممنوع است.',
    searchAliases: 'استامینوفن قطره شربت ۱۲۰ ۱۶۰ ایبوپروفن پروفن بروفن ۱۰۰ ۲۰۰',
  },
  {
    id: 'susp_cetirizine_ketotifen',
    nameFa: 'تفاوت غلظت ضدحساسیت‌های مایع (ستیریزین و کتوتیفن)',
    genericNameEn: 'Cetirizine & Ketotifen Pediatric Liquids',
    categoryFa: 'آلرژی و تنفسی اطفال',
    requiresPrescription: true,
    concentrationsFa: [
      'قطره ستیریزین: ۱۰ mg در ۱ mL (بسیار غلیظ)',
      'شربت ستیریزین: ۱ mg در ۱ mL (۵ mg در ۵ mL)',
      'شربت کتوتیفن: ۱ mg در ۵ mL',
    ],
    concentrationAlertFa:
      'قطره ستیریزین دقیقاً ۱۰ برابر شربت ستیریزین غلیظ‌تر است! اشتباه گرفتن ۱ mL قطره به جای ۱ mL شربت باعث خواب‌آلودگی شدید می‌شود.',
    reconstitutionFa: 'آماده مصرف است؛ با سرنگ مدرج یا قطره‌چکان اختصاصی خود جعبه اندازه‌گیری شود.',
    openedShelfLifeFa: 'پس از بازشدن: دمای اتاق دور از نور؛ مصرف مطابق دستور پزشک',
    measurementGuidanceFa: 'در کودک زیر ۲ سال، مصرف ضدحساسیت‌ها صرفاً باید با تجویز پزشک باشد.',
    criticalDonTsFa: 'شربت‌های ضدحساسیت یا سرماخوردگی را خودسرانه برای خواباندن شیرخوار استفاده نکنید.',
    searchAliases: 'ستیریزین ستیریزن قطره شربت کتوتیفن حساسیت آلرژی',
  },
];

export const VERIFIED_INFANT_FORMULA_MATRIX: readonly VerifiedInfantFormulaGroup[] = [
  {
    id: 'stage_1_0_6m',
    titleFa: 'شیرخشک پایه ۱ (شروع از بدو تولد تا ۶ ماهگی)',
    ageRangeFa: '۰ تا ۶ ماه',
    clinicalRoleFa: 'تنظیم‌شده نزدیک به شیر مادر برای نوزادانی که به هر دلیل از شیرخشک استفاده می‌کنند.',
    exampleBrandsFa: ['آپتامیل ۱', 'نان اپتی‌پرو ۱', 'ببلاک ۱', 'بیومیل پلاس ۱', 'سوپرامیل ۱', 'گیگوز ۱'],
    requiresClinicianOrder: false,
    preparationRuleFa: 'نسبت آب و پودر و نوع پیمانه را از برچسب همان فرآورده بخوانید؛ دما به شرایط کودک و دستور معتبر آماده‌سازی بستگی دارد.',
    safetyNoteFa: 'در ۶ ماه اول تغذیه انحصاری با شیر مادر یا شیرخشک استاندارد است؛ آب اضافه یا عسل ممنوع است.',
  },
  {
    id: 'stage_2_6_12m',
    titleFa: 'شیرخشک پایه ۲ (شیرخوار ۶ تا ۱۲ ماهه)',
    ageRangeFa: '۶ تا ۱۲ ماه',
    clinicalRoleFa: 'آهن و مواد مغذی متناسب با شروع غذای کمکی؛ ادامه تغذیه شیری در نیمه دوم سال اول.',
    exampleBrandsFa: ['آپتامیل ۲', 'نان اپتی‌پرو ۲', 'ببلاک ۲', 'بیومیل ۲', 'سوپرامیل ۲'],
    requiresClinicianOrder: false,
    preparationRuleFa: 'نسبت دقیق آب و پیمانه درج‌شده روی قوطی همان برند رعایت شود (پیمانه‌های برندها با هم فرق دارند).',
    safetyNoteFa: 'تا پایان ۱۲ ماهگی شیر گاو پاستوریزه جایگزین شیر مادر یا شیرخشک پایه نشود.',
  },
  {
    id: 'stage_3_12m_plus',
    titleFa: 'شیرخشک پایه ۳ (رشد کودک بالای ۱ سال)',
    ageRangeFa: '۱۲ ماه به بالا',
    clinicalRoleFa: 'رده تجاری محصولات کودکان نوپا؛ برای همه کودکان لازم نیست. نیاز تغذیه‌ای و ترکیب دقیق فرآورده باید بررسی شود.',
    exampleBrandsFa: ['آپتامیل ۳', 'نان اپتی‌پرو ۳', 'ببلاک ۳'],
    requiresClinicianOrder: false,
    preparationRuleFa: 'طبق دستور دقیق برچسب همان فرآورده، با آب سالم و ظرف تمیز آماده شود.',
    safetyNoteFa: 'در صورت مصرف شیرخشک غنی‌شده، دریافت هم‌زمان قطره آهن و ویتامین‌ها را با پزشک جمع‌بندی کنید.',
  },
  {
    id: 'specialty_reflux_comfort',
    titleFa: 'شیرخشک ضدرییفلاکس (AR) و هضم ملایم (Comfort)',
    ageRangeFa: 'بر اساس تجویز پزشک',
    clinicalRoleFa: 'فرمولاسیون غلیظ‌شده برای کاهش برگرداندن شیر (AR) یا پروتئین جزئی هیدرولیزشده/لاکتوز کمتر برای کولیک و نفخ (Comfort).',
    exampleBrandsFa: ['ببلاک AR (آنتی‌رفلاکس)', 'ببلاک کامفورت'],
    requiresClinicianOrder: true,
    preparationRuleFa: 'زمان انتظار، روش مخلوط‌کردن و نوع سرشیشه فقط مطابق دستور همان فرآورده و نظر تیم درمان؛ سوراخ سرشیشه را خودسرانه تغییر ندهید.',
    safetyNoteFa: 'انتخاب یا تعویض بین شیرخشک معمولی، AR و کامفورت باید با تشخیص پزشک کودک انجام شود.',
  },
  {
    id: 'specialty_allergy_lf_soy',
    titleFa: 'شیرخشک تخصصی حساسیت (HA/پپتی)، بدون لاکتوز (LF/AL110) و سویا',
    ageRangeFa: 'فقط با تجویز پزشک اطفال',
    clinicalRoleFa: 'فرمول‌های تخصصی با ترکیبات و کاربردهای متفاوت؛ HA، پپتی، LF و سویا معادل یکدیگر نیستند و انتخاب آن‌ها نیازمند ارزیابی پزشک است.',
    exampleBrandsFa: ['آپتامیل پپتی ۱ و ۲', 'نان HA ۱', 'نان AL 110', 'ببلاک LF', 'بیومیل سوی'],
    requiresClinicianOrder: true,
    preparationRuleFa: 'دستور آماده‌سازی و مدت مصرف پس از بازشدن قوطی باید از برچسب همان فرآورده بررسی شود؛ برای فرمول‌های تخصصی با تیم درمان هماهنگ کنید.',
    safetyNoteFa: 'HA با هیدرولیز جزئی برای درمان حساسیت اثبات‌شده به پروتئین شیر گاو مناسب نیست؛ پزشک نوع فرمول درمانی را تعیین می‌کند.',
  },
];

export const FORMULA_UNIVERSAL_SAFETY_RULES_FA: readonly string[] = [
  'پودر شیرخشک استریل نیست. CDC برای اغلب شیرخواران رعایت دستور سازنده با آب سالم را توصیه می‌کند؛ WHO برای پودر شیرخشک دستور آماده‌سازی با آب حداقل ۷۰ درجه دارد. در نوزاد زیر ۲ ماه، نارس یا دارای ضعف ایمنی، احتیاط‌های ویژه CDC و نظر تیم درمان ضروری است. در صورت تعارض دستورها، از پزشک یا داروساز راهنمایی بگیرید.',
  'ابتدا حجم دقیق آب را اندازه بگیرید، سپس پودر را با پیمانه همان قوطی و دقیقاً مطابق دستور برچسب (پیمانه هم‌سطح در صورت ذکر) اضافه کنید؛ پودر یا آب اضافه نکنید.',
  'طبق CDC، شیرخشک آماده‌شده حداکثر تا ۲ ساعت پس از تهیه و ۱ ساعت پس از شروع تغذیه مصرف شود؛ اگر تغذیه شروع نشده و بلافاصله در یخچال گذاشته شود، حداکثر ۲۴ ساعت. باقی‌مانده شیشه پس از تغذیه دور ریخته شود؛ دستور سخت‌گیرانه‌تر فرآورده مقدم است.',
  'قوطی پودر را در جای خشک و خنک با در بسته نگهداری کنید؛ مدت مصرف پس از بازشدن و شرایط دقیق نگهداری از برچسب همان محصول تعیین می‌شود. تاریخ بازشدن را ثبت کنید.',
  'برای گروه‌های پرخطر، شیرخشک مایع آماده مصرف (RTF) در صورت مناسب‌بودن و دسترسی گزینه‌ای برای کاهش خطر آلودگی پودر است؛ فرمول تخصصی فقط با تیم درمان انتخاب شود.',
  'دست‌ها و تجهیزات تغذیه را تمیز کنید؛ برای گروه‌های پرخطر ضدعفونی تجهیزات اهمیت ویژه دارد. پس از آماده‌سازی با آب داغ، پیش از تغذیه آن را تا دمای مناسب خنک کنید؛ از مایکروویو استفاده نکنید.',
];

export function recommendFormulaGroupByAgeMonths(
  ageMonths: number | null,
): VerifiedInfantFormulaGroup['id'] | null {
  if (ageMonths === null || !Number.isFinite(ageMonths) || ageMonths < 0) return null;
  if (ageMonths < 6) return 'stage_1_0_6m';
  if (ageMonths < 12) return 'stage_2_6_12m';
  return 'stage_3_12m_plus';
}
