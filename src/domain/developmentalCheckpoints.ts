export type CheckpointObservationStatus =
  | 'OBSERVED'
  | 'NOT_YET'
  | 'DISCUSS_WITH_DOCTOR';

export type DevelopmentalDomainId =
  | 'SOCIAL_EMOTIONAL'
  | 'LANGUAGE_COMM'
  | 'COGNITIVE'
  | 'MOTOR';

export interface DevelopmentalCheckpointItem {
  id: string;
  domain: DevelopmentalDomainId;
  promptFa: string;
  watchHintFa: string;
}

export interface DevelopmentalAgeWindow {
  id: string;
  months: number;
  labelFa: string;
  iranWellChildNoteFa: string;
  items: readonly DevelopmentalCheckpointItem[];
}

export interface DevelopmentalPreVisitState {
  statuses: Record<string, CheckpointObservationStatus>;
  regressionConcern: boolean;
  parentNotesFa: string;
  updatedAtLabelFa?: string;
}

export interface DevelopmentalWindowSummary {
  window: DevelopmentalAgeWindow;
  totalCount: number;
  observedCount: number;
  notYetCount: number;
  discussCount: number;
  regressionConcern: boolean;
  nonDiagnosticDisclaimerFa: string;
  digestTitleFa: string;
  summaryLinesFa: string[];
}

export const NON_DIAGNOSTIC_DEVELOPMENTAL_DISCLAIMER_FA =
  'این چک‌لیست یک ابزار مشاهده والدین پیش از ویزیت پزشک اطفال است (CDC/AAP و مراقبت‌های کودک سالم ایران)؛ به‌تنهایی تشخیص یا نمره‌دهی پزشکی محسوب نمی‌شود.';

export const DEVELOPMENTAL_DOMAIN_LABELS_FA: Record<DevelopmentalDomainId, string> = {
  SOCIAL_EMOTIONAL: 'اجتماعی و هیجانی',
  LANGUAGE_COMM: 'گفتار و ارتباط',
  COGNITIVE: 'شناختی و یادگیری',
  MOTOR: 'حرکتی درشت و ظریف',
};

export const CHECKPOINT_STATUS_LABELS_FA: Record<CheckpointObservationStatus, string> = {
  OBSERVED: 'مشاهده شده',
  NOT_YET: 'هنوز ندیده‌ام',
  DISCUSS_WITH_DOCTOR: 'طرح در ویزیت پزشک',
};

export const DEVELOPMENTAL_AGE_WINDOWS: readonly DevelopmentalAgeWindow[] = [
  {
    id: 'cp_2m',
    months: 2,
    labelFa: '۲ ماهگی',
    iranWellChildNoteFa: 'در معاینه ۲ ماهگی مرکز بهداشت، تماس چشمی، لبخند و رفلکس شنوایی نیز بررسی می‌شود.',
    items: [
      { id: 'cp_2m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'با دیدن چهره والد یا شنیدن صدا، لبخند اجتماعی می‌زند', watchHintFa: 'هنگام صحبت آرام و لبخند از فاصله نزدیک (۲۰–۳۰ سانتی‌متری) نگاه کنید.' },
      { id: 'cp_2m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'صداهای ملایم (غان‌وغن/آوا) درمی‌آورد و به صدا واکنش نشان می‌دهد', watchHintFa: 'در سکوت و بیداری آرام به برگشت سر یا مکث کودک در پاسخ به صدا دقت کنید.' },
      { id: 'cp_2m_cog_1', domain: 'COGNITIVE', promptFa: 'چهره یا اسباب‌بازی نزدیک را با چشم دنبال می‌کند', watchHintFa: 'حرکت آرام اسباب‌بازی ساده از یک سمت به خط وسط.' },
      { id: 'cp_2m_mot_1', domain: 'MOTOR', promptFa: 'هنگام دمر (Tummy time تحت نظارت) سر را کوتاه بالا نگه می‌دارد', watchHintFa: 'روزانه چند نوبت کوتاه در بیداری و حضور والد انجام شود.' },
    ],
  },
  {
    id: 'cp_4m',
    months: 4,
    labelFa: '۴ ماهگی',
    iranWellChildNoteFa: 'مقارن بودن حرکت دست‌وپا و کنترل گردن در معاینه ۴ ماهگی اهمیت دارد.',
    items: [
      { id: 'cp_4m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'خودبه‌خود برای جلب توجه لبخند می‌زند و با دیدن شما ذوق می‌کند', watchHintFa: 'واکنش به بازی و چهره والدین یا پرستار اصلی.' },
      { id: 'cp_4m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'با شنیدن صداها می‌خندد یا آواهای مختلف در جواب شما تکرار می‌کند', watchHintFa: 'گفت‌وگوی نوبتی (آواسازی متقابل با والد).' },
      { id: 'cp_4m_cog_1', domain: 'COGNITIVE', promptFa: 'اگر گرسنه باشد با دیدن شیر یا آماده شدن برای تغذیه هیجان نشان می‌دهد', watchHintFa: 'شناخت نشانه‌های روزمره تغذیه.' },
      { id: 'cp_4m_mot_1', domain: 'MOTOR', promptFa: 'سر را در آغوش بدون حمایت ثابت نگه می‌دارد و دست را به سمت اسباب‌بازی می‌برد', watchHintFa: 'تقارن حرکت هر دو دست و باز کردن پنجه‌ها.' },
    ],
  },
  {
    id: 'cp_6m',
    months: 6,
    labelFa: '۶ ماهگی',
    iranWellChildNoteFa: 'در ۶ ماهگی هم‌زمان با شروع غذای کمکی و قطره آهن، نشستن با تکیه و ارتباط چشمی چک می‌شود.',
    items: [
      { id: 'cp_6m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'چهره‌های آشنا را تشخیص می‌دهد و با نگاه در آینه لبخند می‌زند', watchHintFa: 'تفاوت واکنش به والدین در برابر چهره ناآشنا.' },
      { id: 'cp_6m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'نوبتی آواسازی می‌کند و صدای غلغل یا جیغ‌های شادی‌آمیز دارد', watchHintFa: 'پاسخ صوتی به نام خود یا صدای والد.' },
      { id: 'cp_6m_cog_1', domain: 'COGNITIVE', promptFa: 'اشیا را به دهان می‌برد تا بشناسد و با دست به سوی اسباب‌بازی دورتر می‌کشد', watchHintFa: 'اشیای کوچکِ قابل بلع همیشه دور نگه داشته شوند.' },
      { id: 'cp_6m_mot_1', domain: 'MOTOR', promptFa: 'از پشت به رو (یا برعکس) غلت می‌زند و با کمک یا تکیه دست‌ها می‌نشیند', watchHintFa: 'روی تشک ایمن کف زمین مشاهده کنید.' },
    ],
  },
  {
    id: 'cp_9m',
    months: 9,
    labelFa: '۹ ماهگی',
    iranWellChildNoteFa: 'معاینه ۹ ماهگی به غربالگری بینایی، شنوایی، قلاب گرفتن انگشت‌ها و اضطراب غریبه می‌پردازد.',
    items: [
      { id: 'cp_9m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'نسبت به غریبه‌ها خجالت یا احتیاط نشان می‌دهد و با دالی‌موشه لبخند می‌زند', watchHintFa: 'بازی‌های تعاملی ساده با والد.' },
      { id: 'cp_9m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'هجاهای تکراری مثل «ماما/بابا/دادا» را نامفهوم تکرار می‌کند و به نامش برمی‌گردد', watchHintFa: 'وقتی آرام نامش را صدا می‌زنید به منبع صدا برگردد.' },
      { id: 'cp_9m_cog_1', domain: 'COGNITIVE', promptFa: 'اسباب‌بازی که جلوی چشمش زیر پارچه پنهان شده را پیدا می‌کند', watchHintFa: 'درک ماندگاری اشیا و ضربه زدن دو جسم به هم.' },
      { id: 'cp_9m_mot_1', domain: 'MOTOR', promptFa: 'بدون تکیه می‌نشیند و با نوک شست و سبابه لقمه نرم را برمی‌دارد', watchHintFa: 'نشستن پایدار و انتقال وسیله از یک دست به دست دیگر.' },
    ],
  },
  {
    id: 'cp_12m',
    months: 12,
    labelFa: '۱۲ ماهگی',
    iranWellChildNoteFa: 'در ۱ سالگی علاوه بر واکسن و رشد، اشاره با انگشت، بای‌بای و کلمه معنادار اولیه مهم است.',
    items: [
      { id: 'cp_12m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'بازی‌هایی مثل دالی‌موشه یا بای‌بای با دست را با شما انجام می‌دهد', watchHintFa: 'تقلید حرکات اجتماعی ساده.' },
      { id: 'cp_12m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'برای بای‌بای دست تکان می‌دهد و «ماما/بابا» یا ۱ کلمه با منظور می‌گوید', watchHintFa: 'درک درخواست ساده مثل «بیا» یا «بده» همراه اشاره.' },
      { id: 'cp_12m_cog_1', domain: 'COGNITIVE', promptFa: 'از وسایل ساده درست استفاده می‌کند (فنجان را سمت دهان می‌برد) و شیء پنهان‌شده را می‌جوید', watchHintFa: 'تقلید کارهای روزمره بزرگترها.' },
      { id: 'cp_12m_mot_1', domain: 'MOTOR', promptFa: 'با گرفتن لبه مبل می‌ایستد یا کنار وسایل قدم برمی‌دارد', watchHintFa: 'برخی کودکان حوالی ۱۲–۱۵ ماه راه رفتن مستقل را آغاز می‌کنند.' },
    ],
  },
  {
    id: 'cp_15m',
    months: 15,
    labelFa: '۱۵ ماهگی',
    iranWellChildNoteFa: 'در ۱۵ ماهگی استفاده از اشاره برای خواستن یا نشان دادن چیز جالب، نشانه کلیدی ارتباط است.',
    items: [
      { id: 'cp_15m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'اسباب‌بازی یا کتاب را می‌آورد و با اشاره به شما نشان می‌دهد تا شریک شوید', watchHintFa: 'توجه مشترک (نگاه به شیء و سپس به چهره والد).' },
      { id: 'cp_15m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'علاوه بر ماما/بابا ۱ تا ۲ کلمه معنادار دیگر می‌گوید و با اشاره درخواست می‌کند', watchHintFa: 'تقلید کلمات یا صداهای روزمره.' },
      { id: 'cp_15m_cog_1', domain: 'COGNITIVE', promptFa: 'چند لگو را روی هم می‌گذارد یا شیء کوچک را داخل ظرف می‌اندازد', watchHintFa: 'حل مسئله ساده با دست‌ها.' },
      { id: 'cp_15m_mot_1', domain: 'MOTOR', promptFa: 'چند قدم مستقل راه می‌رود و غذا را با انگشتان می‌خورد', watchHintFa: 'راه رفتن ممکن است هنوز کمی نامطمئن باشد.' },
    ],
  },
  {
    id: 'cp_18m',
    months: 18,
    labelFa: '۱۸ ماهگی',
    iranWellChildNoteFa: 'در ویزیت ۱۸ ماهگی، بررسی تکامل و غربالگری ارتباط اجتماعی (مانند M-CHAT در مطب پزشک) انجام می‌شود.',
    items: [
      { id: 'cp_18m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'با انگشت به چیز جالب اشاره می‌کند تا شما هم نگاه کنید و از حضور والد مطمئن می‌شود', watchHintFa: 'علاقه به تعامل و تقلید کارهای خانه.' },
      { id: 'cp_18m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'حداقل ۳ کلمه علاوه بر ماما/بابا می‌گوید و دستور ساده بدون اشاره را می‌فهمد', watchHintFa: 'مثلاً «توپ را بده» بدون اشاره دست والد.' },
      { id: 'cp_18m_cog_1', domain: 'COGNITIVE', promptFa: 'کارهای روزمره مثل شانه زدن یا غذا دادن به عروسک را تقلید می‌کند', watchHintFa: 'شروع بازی نمادین ساده.' },
      { id: 'cp_18m_mot_1', domain: 'MOTOR', promptFa: 'بدون کمک راه می‌رود، خط‌خطی می‌کشد و سعی می‌کند از قاشق استفاده کند', watchHintFa: 'مدادشمعی غیرسمی و نظارت همیشه لازم است.' },
    ],
  },
  {
    id: 'cp_24m',
    months: 24,
    labelFa: '۲۴ ماهگی (۲ سال)',
    iranWellChildNoteFa: 'در ۲ سالگی جمله ۲ کلمه‌ای خودجوش و پیگیری غربالگری ارتباط در ویزیت پزشک مرور می‌شود.',
    items: [
      { id: 'cp_24m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'متوجه ناراحتی دیگران می‌شود و هنگام انجام کار جدید به واکنش شما نگاه می‌کند', watchHintFa: 'همدلی اولیه و بازی در کنار همسالان.' },
      { id: 'cp_24m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'حداقل دو کلمه را کنار هم می‌آورد (مثلاً «آب بده» یا «مامان بیا») و تصویر را با اشاره نشان می‌دهد', watchHintFa: 'ترکیب خودجوش کلمات (غیرتکراری).' },
      { id: 'cp_24m_cog_1', domain: 'COGNITIVE', promptFa: 'با یک دست ظرف را می‌گیرد و با دست دیگر درش را باز می‌کند یا هم‌زمان با دو اسباب‌بازی بازی می‌کند', watchHintFa: 'هماهنگی دو دست در بازی.' },
      { id: 'cp_24m_mot_1', domain: 'MOTOR', promptFa: 'به توپ شوت می‌زند، می‌دود و بدون کمک از پله (با تکیه نرده) بالا می‌رود', watchHintFa: 'خوردن با قاشق با حداقل ریزش.' },
    ],
  },
  {
    id: 'cp_30m',
    months: 30,
    labelFa: '۳۰ ماهگی (۲٫۵ سال)',
    iranWellChildNoteFa: 'گسترش دایره واژگان، بازی تخیلی و پرش جفت‌پا در ۲٫۵ سالگی چک می‌شود.',
    items: [
      { id: 'cp_30m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'برای تماشا یا همراهی در بازی کنار کودکان دیگر قرار می‌گیرد و دستورهای ساده را انجام می‌دهد', watchHintFa: 'بازی موازی یا تعامل کوتاه با همسالان.' },
      { id: 'cp_30m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'حدود ۵۰ کلمه می‌گوید، از ضمایر ساده (من/تو) استفاده می‌کند و تصویرهای کتاب را نام می‌برد', watchHintFa: 'افزایش سریع عبارات روزمره.' },
      { id: 'cp_30m_cog_1', domain: 'COGNITIVE', promptFa: 'از وسایل بازی نقش تخیلی می‌سازد (مثلاً بلوک را قایق یا تلفن فرض می‌کند)', watchHintFa: 'بازی وانمودسازی خلاق.' },
      { id: 'cp_30m_mot_1', domain: 'MOTOR', promptFa: 'با هر دو پا از زمین می‌پرد و با انگشتان دست صفحات کتاب را ورق می‌زند', watchHintFa: 'پیچاندن در شیشه/دستگیره.' },
    ],
  },
  {
    id: 'cp_36m',
    months: 36,
    labelFa: '۳۶ ماهگی (۳ سال)',
    iranWellChildNoteFa: 'در ۳ سالگی وضوح گفتار برای خانواده، بازی مشارکتی و بینایی/شنوایی بررسی می‌شود.',
    items: [
      { id: 'cp_36m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'ظرف ۱۰ دقیقه بعد از خداحافظی آرام می‌گیرد و به بازی با کودکان دیگر می‌پیوندد', watchHintFa: 'آمادگی تدریجی برای مهد و بازی گروهی.' },
      { id: 'cp_36m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'با جمله‌های کوتاه گفتگو می‌کند (۲–۳ نوبت پرسش و پاسخ) و نام/سن خود را می‌گوید', watchHintFa: 'سوالات «چرا/کجا/کی» می‌پرسد.' },
      { id: 'cp_36m_cog_1', domain: 'COGNITIVE', promptFa: 'دایره را پس از دیدن رسم می‌کند و از دست زدن به اجسام داغ/خطرناک طبق هشدار پرهیز می‌کند', watchHintFa: 'رعایت قانون ایمنی ساده.' },
      { id: 'cp_36m_mot_1', domain: 'MOTOR', promptFa: 'بعضی لباس‌های گشاد را خودش می‌پوشد و از قاشق و چنگال راحت استفاده می‌کند', watchHintFa: 'رد کردن مهره درشت از نخ.' },
    ],
  },
  {
    id: 'cp_48m',
    months: 48,
    labelFa: '۴۸ ماهگی (۴ سال)',
    iranWellChildNoteFa: 'معاینات بینایی (آمبلیوپی/تنبلی چشم)، وضوح گفتار برای افراد غریبه و بازی تخیلی در ۴ سالگی مهم است.',
    items: [
      { id: 'cp_48m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'بازی تخیلی نقش‌محور (دکتر، معلم، ابرقهرمان) را با دیگران انجام می‌دهد و به احساس دوستش توجه می‌کند', watchHintFa: 'رعایت نوبت در بازی گروهی.' },
      { id: 'cp_48m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'جمله‌های ۴ کلمه‌ای به بالا می‌گوید و بخش زیادی از صحبت‌هایش برای دیگران قابل فهم است', watchHintFa: 'تعریف کردن اتفاق کوتاه روزانه.' },
      { id: 'cp_48m_cog_1', domain: 'COGNITIVE', promptFa: 'چند رنگ را نام می‌برد و پیش‌بینی می‌کند در داستان چه اتفاقی می‌افتد', watchHintFa: 'درک مفهوم شمارش پایه و مقایسه.' },
      { id: 'cp_48m_mot_1', domain: 'MOTOR', promptFa: 'توپ بزرگ را با دو دست می‌گیرد و با مداد/مدادشمعی شکل‌های ساده یا آدمک رسم می‌کند', watchHintFa: 'دکمه‌بندی یا استفاده از قیچی ایمن کودک با نظارت.' },
    ],
  },
  {
    id: 'cp_60m',
    months: 60,
    labelFa: '۶۰ ماهگی (۵ سال)',
    iranWellChildNoteFa: 'ارزیابی آمادگی پیش‌دبستانی و سنجش سلامت ۵–۶ سال (بینایی، شنوایی، گفتار و مهارت‌های حرکتی) در پیش از مدرسه انجام می‌شود.',
    items: [
      { id: 'cp_60m_soc_1', domain: 'SOCIAL_EMOTIONAL', promptFa: 'قوانین بازی گروهی را رعایت می‌کند و در خانه یا مهد کارهای ساده مشارکتی انجام می‌دهد', watchHintFa: 'همدلی، نوبت‌گیری و انجام وظیفه کوچک.' },
      { id: 'cp_60m_lang_1', domain: 'LANGUAGE_COMM', promptFa: 'داستان کوتاه را با حداقل دو رخداد تعریف می‌کند و قافیه‌های ساده را تشخیص می‌دهد', watchHintFa: 'گفتار روان و پاسخ به پرسش درباره داستان.' },
      { id: 'cp_60m_cog_1', domain: 'COGNITIVE', promptFa: 'تا ۱۰ می‌شمارد، حروف یا اسم خود را می‌شناسد و مفهوم زمان روزمره (صبح/شب) را درک می‌کند', watchHintFa: 'توجه به فعالیت ۱۰–۱۵ دقیقه‌ای.' },
      { id: 'cp_60m_mot_1', domain: 'MOTOR', promptFa: 'روی یک پا می‌پرد، دکمه‌ها را می‌بندد و شکل آدمک با چند جزء می‌کشد', watchHintFa: 'هماهنگی ریز انگشتان برای آمادگی نوشتن.' },
    ],
  },
];

export function recommendCheckpointWindow(ageMonths: number | null): DevelopmentalAgeWindow {
  if (ageMonths === null || !Number.isFinite(ageMonths) || ageMonths < 0) {
    return DEVELOPMENTAL_AGE_WINDOWS.find((w) => w.months === 12) ?? DEVELOPMENTAL_AGE_WINDOWS[0];
  }
  if (ageMonths < 3) return DEVELOPMENTAL_AGE_WINDOWS[0]; // 2m
  if (ageMonths < 5) return DEVELOPMENTAL_AGE_WINDOWS[1]; // 4m
  if (ageMonths < 7.5) return DEVELOPMENTAL_AGE_WINDOWS[2]; // 6m
  if (ageMonths < 10.5) return DEVELOPMENTAL_AGE_WINDOWS[3]; // 9m
  if (ageMonths < 13.5) return DEVELOPMENTAL_AGE_WINDOWS[4]; // 12m
  if (ageMonths < 16.5) return DEVELOPMENTAL_AGE_WINDOWS[5]; // 15m
  if (ageMonths < 21) return DEVELOPMENTAL_AGE_WINDOWS[6]; // 18m
  if (ageMonths < 27) return DEVELOPMENTAL_AGE_WINDOWS[7]; // 24m
  if (ageMonths < 33) return DEVELOPMENTAL_AGE_WINDOWS[8]; // 30m
  if (ageMonths < 42) return DEVELOPMENTAL_AGE_WINDOWS[9]; // 36m
  if (ageMonths < 54) return DEVELOPMENTAL_AGE_WINDOWS[10]; // 48m
  return DEVELOPMENTAL_AGE_WINDOWS[11]; // 60m
}

export function getCheckpointWindowById(windowId: string): DevelopmentalAgeWindow {
  return DEVELOPMENTAL_AGE_WINDOWS.find((w) => w.id === windowId) ?? DEVELOPMENTAL_AGE_WINDOWS[4];
}

export function summarizeWindowCheckpoints(
  window: DevelopmentalAgeWindow,
  state: DevelopmentalPreVisitState,
): DevelopmentalWindowSummary {
  let observedCount = 0;
  let notYetCount = 0;
  let discussCount = 0;
  const discussPrompts: string[] = [];
  const notYetPrompts: string[] = [];

  for (const item of window.items) {
    const status = state.statuses[item.id];
    if (status === 'OBSERVED') observedCount += 1;
    else if (status === 'NOT_YET') {
      notYetCount += 1;
      notYetPrompts.push(`${DEVELOPMENTAL_DOMAIN_LABELS_FA[item.domain]}: ${item.promptFa}`);
    } else if (status === 'DISCUSS_WITH_DOCTOR') {
      discussCount += 1;
      discussPrompts.push(`${DEVELOPMENTAL_DOMAIN_LABELS_FA[item.domain]}: ${item.promptFa}`);
    }
  }

  const summaryLinesFa: string[] = [
    `پنجره سنی چک‌لیست تکامل پیش از ویزیت: ${window.labelFa} (${observedCount} از ${window.items.length} مورد مشاهده‌شده)`,
  ];

  if (state.regressionConcern) {
    summaryLinesFa.push(
      'اولویت گفتگو با پزشک: والد نگرانی از افت یا از دست رفتن مهارت قبلی ثبت کرده است (نیازمند ارزیابی دقیق در ویزیت).',
    );
  }
  if (discussPrompts.length > 0) {
    summaryLinesFa.push(`موارد انتخاب‌شده برای طرح در ویزیت پزشک: ${discussPrompts.join(' | ')}`);
  }
  if (notYetPrompts.length > 0) {
    summaryLinesFa.push(`مواردی که هنوز دیده نشده‌اند: ${notYetPrompts.join(' | ')}`);
  }
  const note = state.parentNotesFa.trim();
  if (note) {
    summaryLinesFa.push(`یادداشت مشاهده والد: ${note}`);
  }
  summaryLinesFa.push(NON_DIAGNOSTIC_DEVELOPMENTAL_DISCLAIMER_FA);

  return {
    window,
    totalCount: window.items.length,
    observedCount,
    notYetCount,
    discussCount,
    regressionConcern: state.regressionConcern,
    nonDiagnosticDisclaimerFa: NON_DIAGNOSTIC_DEVELOPMENTAL_DISCLAIMER_FA,
    digestTitleFa: `چک‌لیست تکامل پیش از ویزیت (${window.labelFa})`,
    summaryLinesFa,
  };
}
