export type RecoveryScenarioId =
  | 'ANTIBIOTIC_COURSE'
  | 'POST_VIRAL_COUGH'
  | 'ACUTE_GASTROENTERITIS_ORS'
  | 'ANTIPYRETIC_EXPECTATION'
  | 'IRON_SUPPLEMENT_EXPECTATION';

export interface RecoveryTrajectoryGuide {
  id: RecoveryScenarioId;
  shortTitleFa: string;
  titleFa: string;
  typicalTimelineFa: string;
  expectedCourseFa: string[];
  courseCompletionRuleFa: string;
  normalVsConcerningFa: {
    mildExpectedFa: string;
    redFlagEscalationFa: string;
  };
  doNotDoFa: string;
}

export const EXPECTED_RECOVERY_GUIDES: RecoveryTrajectoryGuide[] = [
  {
    id: 'ANTIBIOTIC_COURSE',
    shortTitleFa: 'دوره آنتی‌بیوتیک',
    titleFa: 'مسیر بهبودی در مصرف آنتی‌بیوتیک تجویزی کودک',
    typicalTimelineFa: '۴۸ تا ۷۲ ساعت برای افت تب · ۷ تا ۱۰ روز دوره کامل نسخه',
    expectedCourseFa: [
      'تب و بی‌حالی در عفونت‌های باکتریایی پاسخ‌گو معمولاً ظرف ۴۸ تا ۷۲ ساعت پس از شروع منظم دارو کاهش می‌یابد.',
      'بهبود اشتها و انرژی کودک ممکن است ۲ تا ۳ روز پس از کاهش تب به تدریج برگردد.',
      'شل‌شدن خفیف مدفوع بدون خون یا تب در طول مصرف آنتی‌بیوتیک گاهی رخ می‌دهد.',
    ],
    courseCompletionRuleFa:
      'با افتادن تب و سرحال‌شدن کودک، دوره آنتی‌بیوتیک را زودتر قطع نکنید؛ مگر آنکه پزشک معالج یا بروز حساسیت دارویی قطع آن را لازم بداند.',
    normalVsConcerningFa: {
      mildExpectedFa: 'افت تدریجی تب طی ۲ تا ۳ روز و کاهش درد گلو یا گوش به شکل پله‌ای.',
      redFlagEscalationFa:
        'تداوم تب بالا پس از ۷۲ ساعت مصرف منظم، بروز کهیر/تورم لب و پلک، یا اسهال شدید آبکی و خونی.',
    },
    doNotDoFa:
      'باقی‌مانده شربت آماده‌شده پس از اتمام دوره یا گذشت ۷ تا ۱۴ روز در یخچال (طبق برچسب برند) را برای بیماری بعدی نگه ندارید.',
  },
  {
    id: 'POST_VIRAL_COUGH',
    shortTitleFa: 'سرفه پس از سرماخوردگی',
    titleFa: 'مسیر بهبودی سرفه و گرفتگی بینی پس از عفونت ویروسی',
    typicalTimelineFa: '۳ تا ۵ روز اوج آبریزش · ۷ تا ۱۴ روز کاهش تدریجی سرفه',
    expectedCourseFa: [
      'تب و گرفتگی بینی معمولاً ظرف ۳ تا ۵ روز آرام‌تر می‌شوند، اما حساسیت مجاری هوایی و سرفه خشک یا خلط‌دار سبک می‌تواند تا ۲ هفته ادامه داشته باشد.',
      'در کودک بالای ۱ سال، مایعات ولرم و نیمه‌عسل در شب و بخور سرد کنار شست‌وشوی بینی با سرم نمکی می‌تواند شدت سرفه شبانه را کم کند.',
    ],
    courseCompletionRuleFa:
      'در سرماخوردگی ویروسی ساده دارو برای «متوقف‌کردن کامل سرفه» وجود ندارد؛ معیار خوب‌بودن مسیر این است که سرفه شب‌به‌شب شدیدتر و نفس کودک تندتر نشود.',
    normalVsConcerningFa: {
      mildExpectedFa: 'تک‌سرفه‌های خفیف هنگام خواب یا بیداری که فاصله آن‌ها روزبه‌روز بیشتر می‌شود و کودک بین سرفه‌ها راحت بازی و شیر/غذا می‌خورد.',
      redFlagEscalationFa:
        'تنفس سریع، فرورفتگی زیر دنده یا گودی گلو، خس‌خس مداوم، کبودی لب‌ها، تب مجدد پس از چند روز بهبودی، یا سرفه بیش از ۲ هفته.',
    },
    doNotDoFa:
      'در کودکان خردسال بدون نسخه پزشک شربت ضدسرفه یا سرماخوردگی ترکیبی مصرف نکنید.',
  },
  {
    id: 'ACUTE_GASTROENTERITIS_ORS',
    shortTitleFa: 'اسهال و ORS',
    titleFa: 'مسیر بهبودی اسهال، استفراغ و جبران مایعات با ORS',
    typicalTimelineFa: '۲۴ ساعت کاهش استفراغ · ۳ تا ۵ روز برگشت تدریجی قوام مدفوع',
    expectedCourseFa: [
      'هدف اصلی محلول ORS پیشگیری از کم‌آبی و حفظ آب و املاح بدن است، نه قطع فوری تعداد دفع مدفوع.',
      'با جرعه‌های مکرر ۵ تا ۱۰ میلی‌لیتری ORS و ادامه شیر مادر یا غذای سبک، استفراغ معمولاً طی ۲۴ تا ۴۸ ساعت فروکش می‌کند ولی نرم‌بودن مدفوع ممکن است چند روز بماند.',
    ],
    courseCompletionRuleFa:
      'محلول ORS آماده‌شده را حداکثر تا ۲۴ ساعت در ظرف دربسته در یخچال نگه دارید و سپس تازه تهیه کنید؛ تا برگشت اشتها و پوشک خیس منظم پیگیری مایعات را ادامه دهید.',
    normalVsConcerningFa: {
      mildExpectedFa: 'کودک هوشیار است، مایعات جرعه‌جرعه را نگه می‌دارد و هر ۶ تا ۸ ساعت حداقل یک پوشک خیس یا ادرار روشن دارد.',
      redFlagEscalationFa:
        'نداشتن ادرار بیش از ۶ تا ۸ ساعت، گریه بدون اشک، گودی چشم یا ملاج، خواب‌آلودگی، خون در مدفوع یا استفراغ مکرر سبز/زرد پررنگ.',
    },
    doNotDoFa:
      'هرگز از داروهای ضداسهال بزرگسالان، نوشابه یا آب‌میوه پرشکر برای جبران مایعات کودک استفاده نکنید.',
  },
  {
    id: 'ANTIPYRETIC_EXPECTATION',
    shortTitleFa: 'تب و تب‌بر',
    titleFa: 'انتظار علمی از استامینوفن یا ایبوپروفن هنگام تب',
    typicalTimelineFa: '۳۰ تا ۶۰ دقیقه شروع اثر · کاهش ۱ تا ۱٫۵ درجه برای راحتی کودک',
    expectedCourseFa: [
      'تب یک واکنش دفاعی بدن است؛ داروی تب‌بر قرار نیست دمای بدن را به عدد ۳۶٫۵ ثابت برگرداند بلکه با کاهش حدود ۱ تا ۱٫۵ درجه، حال عمومی کودک را بهتر می‌کند تا مایعات بنوشد و استراحت کند.',
      'برگشت مجدد تب تا چند نوبت در ۲۴ تا ۴۸ ساعت اول بیماری‌های ویروسی رایج است و معیار مهم‌تر، هوشیاری و سرحال‌شدن نسبی کودک هنگام افت دماست.',
    ],
    courseCompletionRuleFa:
      'فاصله ۴ تا ۶ ساعت (حداکثر ۵ نوبت در ۲۴ ساعت) برای استامینوفن یا ۶ تا ۸ ساعت برای ایبوپروفن بالای ۶ ماه را فقط با وزن کودک و سرنگ mL رعایت کنید.',
    normalVsConcerningFa: {
      mildExpectedFa: 'کودک ۳۰ تا ۶۰ دقیقه پس از تب‌بر آرام‌تر می‌شود، تماس چشمی دارد و مایعات می‌پذیرد.',
      redFlagEscalationFa:
        'هر تب ۳۸ درجه و بالاتر در نوزاد زیر ۳ ماه، تداوم تب بیش از ۷۲ ساعت، تشنج، لکه‌های بنفش زیرپوستی، تنگی نفس یا بی‌حالی حتی پس از پایین آمدن تب.',
    },
    doNotDoFa:
      'هرگز برای پایین آوردن سریع تب از الکل، حمام آب سرد یا اضافه‌کردن شربت سرماخوردگی روی تب‌بر استفاده نکنید.',
  },
  {
    id: 'IRON_SUPPLEMENT_EXPECTATION',
    shortTitleFa: 'قطره آهن و مکمل',
    titleFa: 'علائم قابل انتظار هنگام شروع قطره آهن یا مولتی‌ویتامین',
    typicalTimelineFa: '۷ تا ۱۴ روز تطبیق گوارشی · مصرف منظم طبق برنامه رشد',
    expectedCourseFa: [
      'تیره یا سبز تیره شدن رنگ مدفوع پس از مصرف قطره آهن کاملاً طبیعی است و به معنای خونریزی گوارشی نیست.',
      'پذیرش طعم فلزی یا یبوست خفیف در روزهای اول ممکن است رخ دهد که با دادن آب کافی یا خوراکی متناسب سن و تکنیک چکاندن در عقب دهان بهتر می‌شود.',
    ],
    courseCompletionRuleFa:
      'برنامه پیشگیری روزانه آهن و ویتامین D3 را طبق سن کودک ادامه دهید و بدون نظر پزشک آن را به علت رنگ مدفوع قطع نکنید.',
    normalVsConcerningFa: {
      mildExpectedFa: 'مدفوع سبز تیره یا مایل به سیاه بدون درد شکم، همراه با پذیرش طبیعی شیر و غذا.',
      redFlagEscalationFa:
        'بلع تصادفی بیش از دوز روزانه (تماس فوری با اورژانس ۱۱۵ و مسمومیت)، استفراغ مکرر، یبوست شدید یا درد واضح شکم.',
    },
    doNotDoFa:
      'قطره آهن را کنار شیر و لبنیات فراوان ندهید و بطری را همیشه با درپوش ایمن دور از دسترس کودک نگه دارید.',
  },
];

export function resolveSuggestedRecoveryIds(hintText?: string): RecoveryScenarioId[] {
  const norm = (hintText ?? '').toLowerCase();
  const picks: RecoveryScenarioId[] = [];
  if (
    norm.includes('آموکسی') ||
    norm.includes('آنتی') ||
    norm.includes('سفیکسیم') ||
    norm.includes('آزیترو') ||
    norm.includes('amox') ||
    norm.includes('earache')
  ) {
    picks.push('ANTIBIOTIC_COURSE');
  }
  if (
    norm.includes('سرفه') ||
    norm.includes('cough') ||
    norm.includes('اسپری') ||
    norm.includes('آسم') ||
    norm.includes('بینی')
  ) {
    picks.push('POST_VIRAL_COUGH');
  }
  if (
    norm.includes('ors') ||
    norm.includes('اسهال') ||
    norm.includes('استفراغ') ||
    norm.includes('diarrhea')
  ) {
    picks.push('ACUTE_GASTROENTERITIS_ORS');
  }
  if (
    norm.includes('تب') ||
    norm.includes('استامینوفن') ||
    norm.includes('ایبوپروفن') ||
    norm.includes('fever') ||
    norm.includes('acetaminophen')
  ) {
    picks.push('ANTIPYRETIC_EXPECTATION');
  }
  if (norm.includes('آهن') || norm.includes('ویتامین') || norm.includes('iron')) {
    picks.push('IRON_SUPPLEMENT_EXPECTATION');
  }
  if (picks.length === 0) {
    return ['ANTIBIOTIC_COURSE', 'ANTIPYRETIC_EXPECTATION'];
  }
  return picks;
}
