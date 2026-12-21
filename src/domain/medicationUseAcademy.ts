import {
  epochFromDaysAgo,
  formatJalaliLongFa,
  gregorianToJalali,
  toPersianDigits,
} from './suspensionDiscardTracker.ts';

export type MedicationAcademyGroupId =
  | 'all'
  | 'sprays'
  | 'suspensions'
  | 'eye_ear'
  | 'vitamins'
  | 'measuring';

export type MedicationAcademyGuideId =
  | 'inhaler_spacer'
  | 'nasal_spray'
  | 'antibiotic_suspension'
  | 'eye_drops'
  | 'ear_drops'
  | 'multivitamin_drops'
  | 'vitamin_ad_d3'
  | 'oral_syringe_dropper';

export type MedicationAcademyAccent = 'teal' | 'info' | 'gold' | 'danger' | 'plum';

export type OpenedBottleCategory = 'eye_drops' | 'ear_drops' | 'nasal_spray';

export interface MedicationTimerPreset {
  id: string;
  labelFa: string;
  descriptionFa: string;
  seconds: number;
}

export interface MedicationAcademyGuide {
  id: MedicationAcademyGuideId;
  group: Exclude<MedicationAcademyGroupId, 'all'>;
  titleFa: string;
  shortTitleFa: string;
  subtitleFa: string;
  badgeFa: string;
  routeHintFa: string;
  accent: MedicationAcademyAccent;
  leafletNoteFa: string;
  checklistStepsFa: readonly string[];
  timers: readonly MedicationTimerPreset[];
  cautionsFa: readonly string[];
  storageSummaryFa: string;
  trackerMode: 'none' | 'suspension' | 'opened_bottle';
  openedBottleCategory?: OpenedBottleCategory;
}

export interface MedicationAcademyGroupFilter {
  id: MedicationAcademyGroupId;
  labelFa: string;
}

export const MEDICATION_ACADEMY_GROUPS: readonly MedicationAcademyGroupFilter[] = [
  { id: 'all', labelFa: 'همه راهنماها' },
  { id: 'sprays', labelFa: 'اسپری تنفسی و بینی' },
  { id: 'suspensions', labelFa: 'سوسپانسیون آنتی‌بیوتیک' },
  { id: 'eye_ear', labelFa: 'قطره چشمی و گوشی' },
  { id: 'vitamins', labelFa: 'مولتی‌ویتامین و ویتامین‌ها' },
  { id: 'measuring', labelFa: 'سرنگ و قطره‌چکان' },
];

export const OPENED_BOTTLE_PRESETS_BY_CATEGORY: Record<OpenedBottleCategory, readonly string[]> = {
  eye_drops: [
    'قطره چشمی استریل (مطابق بروشور)',
    'قطره اشک مصنوعی تک‌دوز / چنددوز',
    'پماد چشمی کودک',
  ],
  ear_drops: [
    'قطره گوشی تجویزی کودک',
    'محلول نرم‌کننده موم گوش',
  ],
  nasal_spray: [
    'اسپری نرمال سالین / آب دریای بینی',
    'اسپری بینی تجویزی (کورتونی یا ضداستحساسیت)',
  ],
};

export const OPENED_BOTTLE_SHELF_LIFE_DAYS = [7, 14, 28, 30] as const;

export const OPENED_BOTTLE_DAY_OFFSETS = [
  { daysAgo: 0, labelFa: 'امروز' },
  { daysAgo: 1, labelFa: 'دیروز' },
  { daysAgo: 3, labelFa: '۳ روز پیش' },
  { daysAgo: 7, labelFa: '۷ روز پیش' },
] as const;

export const MEDICATION_ACADEMY_GUIDES: readonly MedicationAcademyGuide[] = [
  {
    id: 'inhaler_spacer',
    group: 'sprays',
    titleFa: 'اسپری تنفسی دهانی با آسم‌یار (MDI + Spacer)',
    shortTitleFa: 'اسپری تنفسی و دمیار',
    subtitleFa: 'چک‌لیست مرحله‌به‌مرحله، زمان‌سنج تکان دادن، مکث بین پاف‌ها و شست‌وشوی آسم‌یار',
    badgeFa: 'تنفسی',
    routeHintFa: 'استنشاقی با دمیار و ماسک مناسب سن',
    accent: 'info',
    leafletNoteFa: 'تعداد پاف و فاصله بین نوبت‌ها فقط از نسخه پزشک و برچسب داروخوانی است.',
    checklistStepsFa: [
      'درپوش اسپری را بردارید و وجود جسم خارجی داخل دهانه و آسم‌یار را بررسی کنید.',
      'کپسول اسپری را پیش از پاف به صورت عمودی به‌خوبی تکان دهید (از تایمر ۵ ثانیه کمک بگیرید).',
      'فقط ۱ پاف داخل محفظه آسم‌یار بزنید؛ چند پاف را هم‌زمان داخل محفظه نزنید.',
      'ماسک را آرام و بدون نشت هوا روی بینی و دهان کودک قرار دهید تا ۵ تا ۶ نفس آرام بکشد (در کودکان همکار می‌توان تا ۱۰ ثانیه حبس نفس را تمرین کرد).',
      'اگر بیش از یک پاف تجویز شده است، بین پاف‌ها صبر کنید (از تایمر ۳۰ یا ۶۰ ثانیه استفاده کنید) و مراحل را از تکان دادن تکرار کنید.',
      'پس از اسپری‌های کورتونی، دهان را بشویید (یا در شیرخوار لب/داخل دهان و پوست زیر ماسک را با دستمال مرطوب پاک کنید).',
    ],
    timers: [
      {
        id: 'mdi_shake',
        labelFa: 'تکان دادن اسپری',
        descriptionFa: 'پیش از هر پاف در آسم‌یار',
        seconds: 5,
      },
      {
        id: 'mdi_breath_hold',
        labelFa: 'نگه‌داشتن آرام نفس',
        descriptionFa: 'برای کودک بزرگ‌تر یا ۵ تا ۶ نفس آرام',
        seconds: 10,
      },
      {
        id: 'mdi_between_puffs_30',
        labelFa: 'فاصله تا پاف دوم (۳۰ ثانیه)',
        descriptionFa: 'مکث استاندارد پیش از پاف بعدی',
        seconds: 30,
      },
      {
        id: 'mdi_between_puffs_60',
        labelFa: 'فاصله تا پاف دوم (۶۰ ثانیه)',
        descriptionFa: 'در صورت توصیه پزشک/بروشور',
        seconds: 60,
      },
    ],
    cautionsFa: [
      'زدن پاف مستقیم بدون آسم‌یار در کودکان باعث رسوب دارو در حلق و کاهش اثر در ریه می‌شود.',
      'در تنفس دشوار، کبودی لب‌ها یا ناتوانی در صحبت، منتظر این راهنما نمانید و ارزیابی فوری پزشکی بگیرید.',
      'آسم‌یار را با دستمال یا اسکاج خشک نکنید؛ هواخشک کنید تا الکتریسیته ساکن ایجاد نشود.',
    ],
    storageSummaryFa: 'اسپری را دور از گرمای مستقیم نگه دارید و آسم‌یار را هفته‌ای یک‌بار طبق بروشور با آب ولرم و شوینده ملایم شسته و در هوای اتاق خشک کنید.',
    trackerMode: 'none',
  },
  {
    id: 'nasal_spray',
    group: 'sprays',
    titleFa: 'اسپری بینی کودک (شست‌وشو و دارویی)',
    shortTitleFa: 'اسپری بینی',
    subtitleFa: 'زاویه صحیح رو به دیواره خارجی بینی، بهداشت سری افشانه و پیگیری تاریخ باز شدن درپوش',
    badgeFa: 'بینی',
    routeHintFa: 'موضعی داخل حفره بینی',
    accent: 'teal',
    leafletNoteFa: 'مدت اعتبار پس از باز شدن بسته به برند و وجود نگهدارنده متفاوت است؛ عدد بروشور را وارد کنید.',
    checklistStepsFa: [
      'دست‌ها را بشویید و در صورت وجود ترشح نرم، بینی را خیلی ملایم پیش از اسپری تمیز کنید.',
      'اگر افشانه تازه یا مدتی بدون استفاده بوده، طبق بروشور در هوای آزاد آماده (Prime) کنید.',
      'کودک بنشیند و سر کمی رو به جلو باشد؛ سر را شدید به عقب خم نکنید تا دارو به حلق نریزد.',
      'نوک افشانه را به سمت دیواره خارجی بینی (گوشه خارجی چشم همان سمت) زاویه دهید و از تیغه وسط بینی دور نگه دارید.',
      'نوک افشانه را با دستمال تمیز پاک کرده، درپوش را ببندید و از اشتراک‌گذاری با سایر افراد خانواده خودداری کنید.',
    ],
    timers: [
      {
        id: 'nasal_pause',
        labelFa: 'مکث آرام پس از اسپری',
        descriptionFa: 'پیش از پاک‌کردن ملایم بینی یا نوبت بعدی',
        seconds: 30,
      },
    ],
    cautionsFa: [
      'اسپری‌های منقبض‌کننده عروق بزرگسالان (مانند نفازولین یا اکسی‌متازولین) نباید خودسرانه در خردسالان مصرف شوند.',
      'پاشش مکرر به تیغه وسط بینی می‌تواند باعث سوزش، خشکی یا خونریزی بینی شود.',
    ],
    storageSummaryFa: 'هر بطری اختصاصی یک کودک است؛ تاریخ باز شدن و مهلت درج‌شده در بروشور را ثبت کنید.',
    trackerMode: 'opened_bottle',
    openedBottleCategory: 'nasal_spray',
  },
  {
    id: 'antibiotic_suspension',
    group: 'suspensions',
    titleFa: 'آماده‌سازی و نگهداری سوسپانسیون آنتی‌بیوتیک',
    shortTitleFa: 'سوسپانسیون آنتی‌بیوتیک',
    subtitleFa: 'چک‌لیست رقیق‌سازی دوفاز، زمان‌سنج تکان دادن و محاسبه‌گر تاریخ شمسی دورریزی',
    badgeFa: 'سوسپانسیون',
    routeHintFa: 'خوراکی — نیازمند بررسی غلظت و سرنگ mL',
    accent: 'gold',
    leafletNoteFa: 'دمای نگهداری (یخچال یا دمای اتاق) و مدت پایداری پس از تهیه فقط از بروشور همان برند تعیین می‌شود.',
    checklistStepsFa: [
      'نام دقیق دارو، غلظت (mg/5mL) و دستور آب‌افزایی روی جعبه را با برچسب داروساز تطبیق دهید.',
      'پیش از افزودن آب، بطری درپوش‌دار را آرام تکان دهید یا چند بار به کف دست بزنید تا پودر کلوخه‌شده باز شود.',
      'مطمئن شوید سوسپانسیون از قبل آماده نشده است (به شیشه آماده دوباره آب اضافه نکنید).',
      'آب جوشیده خنک‌شده را طبق بروشور در دو مرحله اضافه کنید: ابتدا حدود نیمی تا خط پایین، تکان دهید، سپس دقیقاً تا خط نشان بطری پر کنید.',
      'پیش از هر بار مصرف، شیشه را کاملاً تکان دهید (تایمر ۱۵ ثانیه) و مقدار تجویزی را فقط با سرنگ مدرج mL بردارید.',
      'تاریخ تهیه و مهلت دورریزی را روی بطری و در ثبت‌کننده پایین صفحه یادداشت کنید.',
    ],
    timers: [
      {
        id: 'susp_shake_mix',
        labelFa: 'تکان دادن برای یکنواختی',
        descriptionFa: 'پیش از هر نوبت مصرف سوسپانسیون',
        seconds: 15,
      },
      {
        id: 'susp_settle',
        labelFa: 'مکث برای نشست کف و حباب',
        descriptionFa: 'پیش از تنظیم خط نهایی آب پس از تهیه',
        seconds: 60,
      },
    ],
    cautionsFa: [
      'اگر رنگ، بو، قوام یا درب بطری تغییر کرده یا تاریخ دورریزی گذشته است، باقی‌مانده را مصرف نکنید.',
      'هرگز باقیمانده آنتی‌بیوتیک دوره قبل را برای بیماری جدید کودک استفاده نکنید.',
    ],
    storageSummaryFa: 'به‌محض اتمام مهلت پایداری درج‌شده روی بروشور (مثلاً ۷، ۱۰ یا ۱۴ روز بسته به دارو)، بطری را دور بریزید.',
    trackerMode: 'suspension',
  },
  {
    id: 'eye_drops',
    group: 'eye_ear',
    titleFa: 'قطره چشمی کودک و مهلت دورریزی پس از باز شدن',
    shortTitleFa: 'قطره چشمی',
    subtitleFa: 'چک‌لیست پیشگیری از آلودگی نوک قطره، تایمر فشار گوشه داخلی چشم و فاصله دو قطره',
    badgeFa: 'چشمی (استریل)',
    routeHintFa: 'داخل پلک پایین — تماس مستقیم ممنوع',
    accent: 'info',
    leafletNoteFa: 'بسیاری از قطره‌های چشمی چنددوز پس از باز شدن مهلت محدود (اغلب ۲۸ روز یا کمتر) دارند؛ حتماً بروشور همین بسته را چک کنید.',
    checklistStepsFa: [
      'دست‌ها را با آب و صابون بشویید و پیش از مصرف، نام دارو و «استریل چشمی» بودن آن را دوباره بخوانید.',
      'در صورت داشتن ترشح، پلک‌ها را با گاز استریل یا پنبه تمیز مرطوب از گوشه داخلی به بیرون پاک کنید.',
      'سر کودک را کمی به عقب برگردانید و پلک پایین را به آرامی به سمت پایین بکشید تا جیب کوچکی بسازید.',
      'نوک قطره‌چکان را با چشم، مژه یا پوست تماس ندهید و مقدار تجویزشده را داخل همان جیب پلک پایین بچکانید.',
      'چشم کودک را به آرامی ببندید و گوشه داخلی چشم (کنار بینی) را به‌مدت ۶۰ ثانیه خیلی ملایم فشار دهید تا جذب موضعی بیشتر شود.',
      'اگر دو قطره چشمی مختلف تجویز شده، پیش از قطره دوم ۵ دقیقه صبر کنید (پماد چشمی معمولاً در پایان زده می‌شود).',
    ],
    timers: [
      {
        id: 'eye_occlusion',
        labelFa: 'فشار ملایم گوشه داخلی چشم',
        descriptionFa: 'کاهش خروج دارو به مجرای اشکی و بینی',
        seconds: 60,
      },
      {
        id: 'eye_wait_second',
        labelFa: 'فاصله تا قطره چشمی دوم (۵ دقیقه)',
        descriptionFa: 'جلوگیری از شسته شدن قطره اول',
        seconds: 300,
      },
    ],
    cautionsFa: [
      'قطره گوشی و چشمی را هرگز جابه‌جا نکنید؛ این دو کاملاً متفاوت هستند.',
      'درد شدید چشم، ترس از نور، کاهش دید یا تورم پلک نیازمند بررسی فوری پزشک است.',
      'اگر نوک قطره با چشم یا سطح آلوده تماس داشت یا محلول کدر شد، با داروساز مشورت کنید.',
    ],
    storageSummaryFa: 'تاریخ باز شدن درپوش را روی بطری بنویسید و در ثبت‌کننده پایین صفحه نگه دارید تا از مصرف بعد از انقضا جلوگیری شود.',
    trackerMode: 'opened_bottle',
    openedBottleCategory: 'eye_drops',
  },
  {
    id: 'ear_drops',
    group: 'eye_ear',
    titleFa: 'قطره گوشی کودک (گرمایش ملایم و موقعیت سر)',
    shortTitleFa: 'قطره گوشی',
    subtitleFa: 'چک‌لیست ایمن چکاندن قطره در مجرای گوش و هشدارهای پرده گوش',
    badgeFa: 'گوشی',
    routeHintFa: 'موضعی در مجرای گوش خارجی',
    accent: 'plum',
    leafletNoteFa: 'مدت اعتبار پس از باز شدن و مناسب بودن برای پرده گوش آسیب‌دیده فقط با نظر پزشک و بروشور مشخص می‌شود.',
    checklistStepsFa: [
      'پیش از مصرف از سالم بودن پرده گوش و نبود ترشح/خونریزی یا لوله تهویه (در صورت منع بروشور) مطمئن شوید.',
      'بطری را ۱ تا ۲ دقیقه در کف دست نگه دارید تا هم‌دمای بدن شود؛ قطره سرد ممکن است باعث سرگیجه یا بی‌قراری شود.',
      'کودک را به پهلو بخوابانید طوری که گوش مورد نظر رو به بالا باشد.',
      'برای باز شدن مسیر مجرا در کودکان زیر ۳ سال لاله گوش را آرام به سمت پایین و عقب (و در بزرگ‌ترها به بالا و عقب) بکشید.',
      'نوک قطره‌چکان را داخل مجرای گوش فرو نکنید؛ فقط نزدیک دهانه بچکانید و کودک را حدود ۶۰ تا ۱۲۰ ثانیه در همان حالت نگه دارید.',
    ],
    timers: [
      {
        id: 'ear_warm',
        labelFa: 'گرم‌کردن بطری در کف دست',
        descriptionFa: 'پیشگیری از سرگیجه ناشی از قطره سرد',
        seconds: 60,
      },
      {
        id: 'ear_stay_side',
        labelFa: 'ماندن به پهلو پس از قطره',
        descriptionFa: 'کمک به نفوذ آرام دارو در مجرا',
        seconds: 120,
      },
    ],
    cautionsFa: [
      'هرگز بطری قطره گوشی را با آب جوش یا مایکروویو گرم نکنید.',
      'در صورت ترشح چرکی/خونی از گوش، درد شدید، تب بالا یا سابقه پارگی پرده گوش، پیش از مصرف قطره با پزشک مشورت کنید.',
    ],
    storageSummaryFa: 'تاریخ باز شدن بطری را یادداشت کنید و دور از نور مستقیم و رطوبت حمام نگه دارید.',
    trackerMode: 'opened_bottle',
    openedBottleCategory: 'ear_drops',
  },
  {
    id: 'multivitamin_drops',
    group: 'vitamins',
    titleFa: 'قطره و شربت مولتی‌ویتامین کودک (مجزا از زینک)',
    shortTitleFa: 'مولتی‌ویتامین کودک',
    subtitleFa: 'بررسی هم‌پوشانی ویتامین A و D با سایر مکمل‌ها و تفاوت آن با شربت زینک ساده',
    badgeFa: 'مولتی‌ویتامین',
    routeHintFa: 'خوراکی — معمولاً همراه وعده غذا یا شیر',
    accent: 'gold',
    leafletNoteFa: 'ترکیب مولتی‌ویتامین‌های ایرانی متفاوت است (بعضی‌ها آهن یا زینک دارند و بعضی ندارند)؛ جدول ترکیبات پشت جعبه را چک کنید.',
    checklistStepsFa: [
      'برچسب ترکیبات را بخوانید تا مطمئن شوید محصول فقط مولتی‌ویتامین است یا شامل ویتامین A/D، آهن یا زینک نیز هست.',
      'مجموع ویتامین A و D دریافتی از شیرخشک، قطره A+D/D3 و مولتی‌ویتامین را از هم جدا کرده و با داروساز بررسی کنید.',
      'مقدار را فقط با قطره‌چکان یا پیمانه مدرج داخل همان جعبه اندازه بگیرید.',
      'اگر مکمل حاوی زینک باشد، با قطره آهن هم‌زمان ندهید (فاصله زمانی را طبق برچسب رعایت کنید).',
    ],
    timers: [
      {
        id: 'multi_shake',
        labelFa: 'تکان دادن شربت یا قطره',
        descriptionFa: 'اگر در بروشور نیاز به تکان دادن قید شده',
        seconds: 10,
      },
    ],
    cautionsFa: [
      'مصرف هم‌زمان چند مکمل ترکیبی (مثل مولتی‌ویتامین + A+D + زینک پلاس) می‌تواند باعث دریافت بیش‌ازحد ویتامین‌ها شود.',
      'داروها و مکمل‌های خوش‌طعم را حتماً دور از دسترس کودک نگه دارید.',
    ],
    storageSummaryFa: 'در جای خشک و خنک، دور از نور مستقیم و با درپوش کاملاً بسته نگهداری شود.',
    trackerMode: 'none',
  },
  {
    id: 'vitamin_ad_d3',
    group: 'vitamins',
    titleFa: 'قطره ویتامین A+D و D3 نوزاد و کودک',
    shortTitleFa: 'ویتامین A+D و D3',
    subtitleFa: 'تطبیق واحد IU با تعداد قطره روی قطره‌چکان همان برند و جلوگیری از مصرف مضاعف',
    badgeFa: 'ویتامین پایه',
    routeHintFa: 'خوراکی — محلول در چربی',
    accent: 'gold',
    leafletNoteFa: 'غلظت واحد IU در هر میلی‌لیتر یا قطره بین برندهای ایرانی یکسان نیست؛ قطره‌چکان را جابه‌جا نکنید.',
    checklistStepsFa: [
      'روی جعبه بررسی کنید که محصول «ویتامین D3 ساده» است یا «A+D».',
      'واحد IU در هر قطره یا هر میلی‌لیتر را روی برچسب بخوانید و با دستور مراقب سلامت یا پزشک تطبیق دهید.',
      'در شیرخواران نیمه‌نشسته قطره را آرام داخل گونه بچکانید و بلافاصله بعد از وعده شیر/غذا بدهید.',
    ],
    timers: [],
    cautionsFa: [
      'ویتامین‌های A و D محلول در چربی هستند و دریافت مضاعف آن‌ها می‌تواند در بدن تجمع یابد.',
    ],
    storageSummaryFa: 'دور از گرما و نور مستقیم آفتاب نگه دارید و تاریخ انقضای روی بطری را بررسی کنید.',
    trackerMode: 'none',
  },
  {
    id: 'oral_syringe_dropper',
    group: 'measuring',
    titleFa: 'سرنگ مدرج خوراکی (mL) و قطره‌چکان',
    shortTitleFa: 'سرنگ و قطره‌چکان',
    subtitleFa: 'پیشگیری از خطای قاشق خانگی و تکنیک کاهش تیرگی سطحی دندان با قطره آهن',
    badgeFa: 'ابزار اندازه‌گیری',
    routeHintFa: 'خوراکی — خط‌کش mL در سطح چشم',
    accent: 'teal',
    leafletNoteFa: 'هرگز حجم قاشق چای‌خوری خانگی یا عدد میلی‌گرم (mg) را با میلی‌لیتر (mL) یکی ندانید.',
    checklistStepsFa: [
      'پیش از اندازه‌گیری، نام دارو و غلظت (mg/mL یا mg/5mL) را در نور کافی بررسی کنید.',
      'بطری را در صورت نیاز تکان دهید و سرنگ را در سطح چشم نگه دارید تا لبه حلقه پیستون دقیقاً روی خط mL باشد.',
      'در شیرخوار، کودک را نیمه‌نشسته نگه دارید و مایع را آهسته سمت داخل گونه (نه وسط حلق) بریزید.',
      'در قطره آهن مرسوم، پس از چکاندن، متناسب با سن کودک مراقبت ملایم دهان/دندان انجام دهید.',
      'پس از هر بار مصرف، پیستون سرنگ را جدا کرده و با آب ولرم و شوینده ملایم بشویید و کامل خشک کنید.',
    ],
    timers: [
      {
        id: 'syringe_shake',
        labelFa: 'تکان دادن بطری پیش از کشیدن',
        descriptionFa: 'برای یکنواخت شدن شربت یا قطره',
        seconds: 10,
      },
    ],
    cautionsFa: [
      'از سرنگ تزریقی بدون سوزن که درپوش کوچک جداشدنی دارد استفاده نکنید (خطر بلع).',
      'قطره‌چکان یک بطری را هرگز روی بطری برند دیگر نگذارید.',
    ],
    storageSummaryFa: 'سرنگ را با خطوط خوانا نگه دارید؛ اگر درجه‌بندی پاک شد آن را تعویض کنید.',
    trackerMode: 'none',
  },
];

export const OPENED_BOTTLE_STORAGE_KEY = 'mano_opened_bottle_trackers_v1';
export const ACADEMY_CHECKLIST_STORAGE_KEY = 'mano_academy_checklists_v1';

export interface OpenedBottleTrackerItem {
  id: string;
  category: OpenedBottleCategory;
  nameFa: string;
  openedAtEpochMs: number;
  shelfLifeDays: number;
  leafletConfirmed: boolean;
}

export interface OpenedBottleEvaluation {
  item: OpenedBottleTrackerItem;
  openedJalaliFa: string;
  discardJalaliFa: string;
  remainingDays: number;
  progressFraction: number;
  status: 'active' | 'expiring_soon' | 'expired';
  statusLabelFa: string;
}

export function mapInitialGuideToAcademyId(initialGuideId?: string): MedicationAcademyGuideId {
  switch (initialGuideId) {
    case 'nasal_oral_inhaler_spacer':
    case 'inhaler_spacer':
      return 'inhaler_spacer';
    case 'nasal_spray':
    case 'nasal_wash':
      return 'nasal_spray';
    case 'antibiotic_suspension':
    case 'suspension':
      return 'antibiotic_suspension';
    case 'eye_drops':
    case 'hyg_eye_drops':
      return 'eye_drops';
    case 'ear_drops':
    case 'hyg_ear_drops':
      return 'ear_drops';
    case 'multivitamin':
    case 'multivitamin_drops':
    case 'supp_multivitamin':
      return 'multivitamin_drops';
    case 'vitamin_ad_d3':
    case 'supp_vit_ad_d3':
      return 'vitamin_ad_d3';
    case 'oral_syringe_liquid':
    case 'dropper_and_iron_dental_care':
    case 'oral_syringe_dropper':
      return 'oral_syringe_dropper';
    default:
      return 'inhaler_spacer';
  }
}

export function formatCountdownMmSsFa(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${toPersianDigits(String(mins).padStart(2, '0'))}:${toPersianDigits(String(secs).padStart(2, '0'))}`;
}

export function loadAcademyChecklists(): Record<string, boolean[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ACADEMY_CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<string, boolean[]> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        result[k] = v.map(Boolean);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveAcademyChecklists(state: Record<string, boolean[]>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACADEMY_CHECKLIST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors safely
  }
}

export function loadOpenedBottleTrackers(): OpenedBottleTrackerItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OPENED_BOTTLE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is OpenedBottleTrackerItem =>
        Boolean(x) &&
        typeof x === 'object' &&
        typeof (x as OpenedBottleTrackerItem).id === 'string' &&
        typeof (x as OpenedBottleTrackerItem).nameFa === 'string' &&
        typeof (x as OpenedBottleTrackerItem).openedAtEpochMs === 'number' &&
        typeof (x as OpenedBottleTrackerItem).shelfLifeDays === 'number' &&
        (x as OpenedBottleTrackerItem).leafletConfirmed === true,
    );
  } catch {
    return [];
  }
}

export function saveOpenedBottleTrackers(items: OpenedBottleTrackerItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OPENED_BOTTLE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors safely
  }
}

export function createOpenedBottleTracker(input: {
  category: OpenedBottleCategory;
  nameFa: string;
  daysAgo: number;
  shelfLifeDays: number;
  leafletConfirmed: boolean;
}): OpenedBottleTrackerItem | null {
  const trimmed = input.nameFa.trim().slice(0, 80);
  if (!trimmed || !input.leafletConfirmed) return null;
  if (input.shelfLifeDays < 1 || input.shelfLifeDays > 90) return null;
  if (input.daysAgo < 0 || input.daysAgo > 90) return null;
  return {
    id: `open_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
    category: input.category,
    nameFa: trimmed,
    openedAtEpochMs: epochFromDaysAgo(input.daysAgo),
    shelfLifeDays: Math.trunc(input.shelfLifeDays),
    leafletConfirmed: true,
  };
}

export function evaluateOpenedBottleTracker(
  item: OpenedBottleTrackerItem,
  nowMs: number = Date.now(),
): OpenedBottleEvaluation {
  const DAY_MS = 86_400_000;
  const openDate = new Date(item.openedAtEpochMs);
  const discardDate = new Date(
    openDate.getFullYear(),
    openDate.getMonth(),
    openDate.getDate() + item.shelfLifeDays,
    12,
    0,
    0,
    0,
  );
  const openDayNum = Math.floor(
    Date.UTC(openDate.getFullYear(), openDate.getMonth(), openDate.getDate()) / DAY_MS,
  );
  const nowDate = new Date(nowMs);
  const nowDayNum = Math.floor(
    Date.UTC(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()) / DAY_MS,
  );
  const elapsedDays = Math.max(0, nowDayNum - openDayNum);
  const remainingDays = item.shelfLifeDays - elapsedDays;
  const progressFraction = Math.max(0, Math.min(1, elapsedDays / Math.max(1, item.shelfLifeDays)));

  const openedJalali = gregorianToJalali(openDate.getFullYear(), openDate.getMonth() + 1, openDate.getDate());
  const discardJalali = gregorianToJalali(
    discardDate.getFullYear(),
    discardDate.getMonth() + 1,
    discardDate.getDate(),
  );

  let status: 'active' | 'expiring_soon' | 'expired';
  let statusLabelFa: string;
  if (remainingDays <= 0) {
    status = 'expired';
    statusLabelFa =
      remainingDays === 0 ? 'آخرین روز مهلت — امروز دور ریخته شود' : 'منقضی شده — مصرف نشود';
  } else if (remainingDays <= 3) {
    status = 'expiring_soon';
    statusLabelFa = `${toPersianDigits(remainingDays)} روز تا تاریخ دورریزی`;
  } else {
    status = 'active';
    statusLabelFa = `${toPersianDigits(remainingDays)} روز باقی‌مانده`;
  }

  return {
    item,
    openedJalaliFa: formatJalaliLongFa(openedJalali),
    discardJalaliFa: formatJalaliLongFa(discardJalali),
    remainingDays,
    progressFraction,
    status,
    statusLabelFa,
  };
}
