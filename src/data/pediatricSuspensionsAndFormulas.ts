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

export const SUSPENSION_REFERENCE_LABELS: Readonly<Record<string, readonly string[]>> = {
  "susp_amoxicillin": [
    "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=88e76bdd-39f2-48c4-91ca-609511afd382"
  ],
  "susp_co_amoxiclav": [
    "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=04a31a42-d79e-bbb4-e063-6394a90a63ee",
    "https://www.medicines.org.uk/emc/product/10038/smpc"
  ],
  "susp_azithromycin": [
    "https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=99e5bd22-a721-4e2e-a46c-d61a53c25c3d",
    "https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?audience=professional&setid=6cb41b00-0589-42d0-9e3e-230385768875"
  ],
  "susp_cefixime": [
    "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6d68dbd9-7d75-4ff1-91db-79ff8ae879ec"
  ]
};

export const PEDIATRIC_SUSPENSION_GUIDES: readonly PediatricSuspensionGuide[] = [
  {
    id: 'susp_amoxicillin',
    nameFa: 'سوسپانسیون آموکسی‌سیلین کودکان',
    genericNameEn: 'Amoxicillin Oral Suspension',
    categoryFa: 'آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)',
    requiresPrescription: true,
    concentrationsFa: ['۱۲۵ mg در ۵ mL (نمونه غلظت)', '۲۵۰ mg در ۵ mL (دوبرابر غلیظ‌تر)'],
    concentrationAlertFa:
      'نمونه‌های ۱۲۵ و ۲۵۰ mg/5 mL از نظر غلظت دو برابر تفاوت دارند؛ هر تغییر فرآورده یا غلظت باید با داروساز و نسخه تطبیق داده شود.',
    reconstitutionFa:
      'اگر داروخانه فرآورده را آماده نکرده است، فقط نوع و حجم حلال و مراحل بازسازی درج‌شده در بروشور همان بطری را رعایت کنید. حجم نهایی بطری برابر حجم آب افزودنی نیست. در صورت ابهام، قبل از آماده‌سازی با داروساز هماهنگ کنید.',
    openedShelfLifeFa: 'مدت و دمای نگهداری از برچسب همان فرآورده. نمونه برچسب آمریکایی DailyMed برای ۱۲۵ و ۲۵۰ mg/5 mL: دورریزی پس از ۱۴ روز؛ یخچال ترجیحی، نه الزامی. قابل تعمیم به برند ایرانی نیست.',
    measurementGuidanceFa: 'قبل از هر نوبت طبق بروشور خوب تکان دهید؛ مقدار تجویزی را با سرنگ مدرج خوراکی mL اندازه بگیرید. فاصله و طول دوره صرفاً مطابق نسخه.',
    criticalDonTsFa: 'تاریخ بازسازی و دورریزی را داروساز مشخص کند. دارو را طبق دوره تجویزی مصرف کنید؛ باقی‌مانده را برای بیماری دیگر نگه ندارید.',
    searchAliases: 'آموکسی سیلین آموکسی‌سیلین ۱۲۵ ۲۵۰ سوسپانسیون آنتی بیوتیک فاراموکس',
  },
  {
    id: 'susp_co_amoxiclav',
    nameFa: 'سوسپانسیون کوآموکسی‌کلاو (آگمنتین / فارمنتین)',
    genericNameEn: 'Amoxicillin + Clavulanate Suspension',
    categoryFa: 'آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)',
    requiresPrescription: true,
    concentrationsFa: [
      '۱۲۵ + ۳۱٫۲۵ mg در ۵ mL (آموکسی‌سیلین + کلاولانات)',
      '۲۰۰ + ۲۸٫۵ mg در ۵ mL',
      '۲۵۰ + ۶۲٫۵ mg در ۵ mL',
      '۴۰۰ + ۵۷ mg در ۵ mL',
    ],
    concentrationAlertFa:
      'هر دو ماده مؤثره را جداگانه بر حسب mg/5 mL بررسی کنید؛ نسبت‌های ۴:۱ و حدود ۷:۱ معادل نیستند. از جمع دو ماده برای محاسبه دوز آموکسی‌سیلین یا تعیین فاصله مصرف استفاده نکنید.',
    reconstitutionFa:
      'اگر داروخانه فرآورده را آماده نکرده است، فقط نوع و حجم حلال و مراحل بازسازی درج‌شده در بروشور همان بطری را رعایت کنید. حجم نهایی بطری برابر حجم آب افزودنی نیست. در صورت ابهام، قبل از آماده‌سازی با داروساز هماهنگ کنید.',
    openedShelfLifeFa: 'نگهداری پس از بازسازی طبق برچسب همان فرآورده؛ نمونه AUGMENTIN آمریکا: یخچال و دورریزی پس از ۱۰ روز؛ نمونه Augmentin Duo بریتانیا ۴۰۰/۵۷: یخچال و ۷ روز. این اعداد دستور عمومی برندهای ایران نیستند.',
    measurementGuidanceFa: 'در برچسب AUGMENTIN مصرف در ابتدای غذا توصیه شده است؛ برای فرآورده تجویزشده دستور همان برچسب و داروساز را رعایت کنید. قبل از مصرف خوب تکان دهید و با سرنگ خوراکی اندازه بگیرید.',
    criticalDonTsFa:
      'تاریخ دورریزی و زنجیره دمایی را بررسی کنید؛ تغییر رنگ یا نگهداری نامطمئن نیازمند بررسی داروساز است. ظاهر طبیعی به تنهایی پایداری را ثابت نمی‌کند.',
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
      'نمونه‌های ۱۰۰ و ۲۰۰ mg/5 mL دو برابر تفاوت غلظت دارند. نام ژنریک و حجم به تنهایی برای تطبیق نسخه کافی نیست.',
    reconstitutionFa:
      'اگر داروخانه فرآورده را آماده نکرده است، فقط نوع و حجم حلال و مراحل بازسازی درج‌شده در بروشور همان بطری را رعایت کنید. حجم نهایی بطری برابر حجم آب افزودنی نیست. در صورت ابهام، قبل از آماده‌سازی با داروساز هماهنگ کنید.',
    openedShelfLifeFa: 'دما و مهلت از برچسب همان فرآورده؛ نمونه‌های DailyMed: ۱۰ روز پس از بازسازی با محدوده ۵ تا ۳۰ یا ۵ تا ۲۵ درجه سانتی‌گراد، بسته به برچسب. حکم عمومی ممنوعیت یخچال یا دمای اتاق صادر نشود.',
    measurementGuidanceFa: 'قبل از هر نوبت طبق بروشور خوب تکان دهید؛ مقدار تجویزی را با سرنگ مدرج خوراکی mL اندازه بگیرید. فاصله و طول دوره صرفاً مطابق نسخه.',
    criticalDonTsFa:
      'تعداد روزهای پایداری پس از بازسازی برابر طول دوره تجویزی نیست. باقیمانده را برای درمان بعدی نگه ندارید.',
    searchAliases: 'آزیترومایسین ازیترومایسین ۱۰۰ ۲۰۰ زیتروماکس سوسپانسیون',
  },
  {
    id: 'susp_cefixime',
    nameFa: 'سوسپانسیون سفیکسیم کودکان',
    genericNameEn: 'Cefixime Oral Suspension',
    categoryFa: 'آنتی‌بیوتیک سوسپانسیون (نیازمند نسخه)',
    requiresPrescription: true,
    concentrationsFa: ['۱۰۰ mg در ۵ mL', '۲۰۰ mg در ۵ mL (نمونه برچسب مرجع)'],
    concentrationAlertFa:
      'نمونه‌های ۱۰۰ و ۲۰۰ mg/5 mL در برچسب‌های مرجع متفاوت‌اند؛ موجودی و غلظت هر فرآورده ایرانی باید جداگانه تطبیق داده شود.',
    reconstitutionFa:
      'اگر داروخانه فرآورده را آماده نکرده است، فقط نوع و حجم حلال و مراحل بازسازی درج‌شده در بروشور همان بطری را رعایت کنید. حجم نهایی بطری برابر حجم آب افزودنی نیست. در صورت ابهام، قبل از آماده‌سازی با داروساز هماهنگ کنید.',
    openedShelfLifeFa: 'در نمونه برچسب DailyMed برای سوسپانسیون ۱۰۰ و ۲۰۰ mg/5 mL: ۱۴ روز در دمای اتاق یا یخچال؛ دستور و تاریخ دورریزی فرآورده تحویلی باید تأیید شود.',
    measurementGuidanceFa: 'قبل از هر نوبت طبق بروشور خوب تکان دهید؛ مقدار تجویزی را با سرنگ مدرج خوراکی mL اندازه بگیرید. فاصله و طول دوره صرفاً مطابق نسخه.',
    criticalDonTsFa: 'در صورت اسهال شدید یا خون در مدفوع حین یا پس از درمان، ارزیابی پزشکی لازم است.',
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
    openedShelfLifeFa: 'شرایط نگهداری و مدت مصرف پس از بازشدن به فرآورده وابسته است؛ از تاریخ انقضای چاپ‌شده به تنهایی برای تعیین مهلت پس از بازشدن استفاده نکنید.',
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
    openedShelfLifeFa: 'شرایط نگهداری و مهلت پس از بازشدن مطابق برچسب دقیق همان فرآورده.',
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

export type FormulaCategoryFilterId = 'all' | 'base_1_3' | 'specialty';

export const FORMULA_CATEGORY_FILTERS: readonly { id: FormulaCategoryFilterId; labelFa: string }[] = [
  { id: 'all', labelFa: 'همه رده‌ها (۵)' },
  { id: 'base_1_3', labelFa: 'پایه سنی ۱ تا ۳' },
  { id: 'specialty', labelFa: 'تخصصی پزشکی (AR / حساسیت)' },
];

export function filterInfantFormulaGroups(
  filter: FormulaCategoryFilterId,
): readonly VerifiedInfantFormulaGroup[] {
  if (filter === 'base_1_3') {
    return VERIFIED_INFANT_FORMULA_MATRIX.filter((g) => !g.requiresClinicianOrder);
  }
  if (filter === 'specialty') {
    return VERIFIED_INFANT_FORMULA_MATRIX.filter((g) => g.requiresClinicianOrder);
  }
  return VERIFIED_INFANT_FORMULA_MATRIX;
}
