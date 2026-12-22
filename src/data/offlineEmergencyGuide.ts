import type { ChildProfile } from '../domain/models.ts';
import type { FeverDoseTimelineSnapshot } from '../domain/feverDoseTimelineEngine.ts';
import { buildPharmacyClinicSummary } from '../domain/pharmacyClinicSummary.ts';

export interface OfflineEmergencyProtocol {
  id: string;
  titleFa: string;
  subtitleFa: string;
  badgeFa: string;
  severity: 'critical' | 'urgent';
  call115Immediately: boolean;
  immediateDoFa: readonly string[];
  neverDoFa: readonly string[];
}

export const OFFLINE_EMERGENCY_BANNER_FA =
  'این راهنما کاملاً آفلاین است و به اینترنت یا هوش مصنوعی وابسته نیست. در خطر فوری، پیش از هر اقدامی به نزدیک‌ترین مرکز اورژانس مراجعه کنید.';

export const OFFLINE_EMERGENCY_PROTOCOLS: readonly OfflineEmergencyProtocol[] = [
  {
    id: 'emg_infant_fever_seizure',
    titleFa: 'تب نوزاد زیر ۳ ماه یا تشنج ناشی از تب',
    subtitleFa: 'تب ≥ ۳۸°C در نوزاد زیر ۳ ماه یا لرزش/قفل شدن اندام و برگشتن چشم‌ها',
    badgeFa: 'اورژانس فوری',
    severity: 'critical',
    call115Immediately: true,
    immediateDoFa: [
      'کودک را با احتیاط به پهلو بخوابانید و اطراف سر او را از اجسام سخت خالی کنید.',
      'ساعت شروع تشنج را نگاه کنید؛ اگر بیش از ۵ دقیقه طول کشید یا تنفس مختل شد بلافاصله به نزدیک‌ترین مرکز اورژانس مراجعه کنید.',
      'در نوزاد زیر ۳ ماه با تب ۳۸ درجه یا بالاتر، بدون تأخیر و حتی با حال عمومی ظاهراً خوب به اورژانس مراجعه کنید.',
    ],
    neverDoFa: [
      'هرگز قاشق، دستمال یا انگشت را داخل دهان کودک در حال تشنج نگذارید.',
      'حین تشنج یا بی‌حالی شدید هیچ مایعات، شربت یا قرصی به کودک نخورانید.',
      'از پاشویه با الکل یا آب سرد و یخ خودداری کنید.',
    ],
  },
  {
    id: 'emg_breathing',
    titleFa: 'تنگی نفس شدید، خرخر یا کبودی لب‌ها',
    subtitleFa: 'تنفس خیلی تند، فرورفتن بین دنده‌ها/گودی گلو، ناله تنفسی یا کبودی دور لب و زبان',
    badgeFa: 'اورژانس فوری',
    severity: 'critical',
    call115Immediately: true,
    immediateDoFa: [
      'بلافاصله به نزدیک‌ترین مرکز اورژانس اطفال مراجعه کنید یا کودک را در سریع‌ترین زمان به نزدیک‌ترین مرکز اورژانس برسانید.',
      'کودک را آرام نگه دارید و اجازه دهید در وضعیت نشسته یا بغل عمودی (راحت‌ترین حالت نفس کشیدن) بماند.',
      'لباس‌های تنگ دور گردن و قفسه سینه را باز کنید و هنگام تماس، سن و سابقه آلرژی یا آسم را اعلام کنید.',
    ],
    neverDoFa: [
      'کودک دچار تنگی نفس را به اجبار به پشت نخوابانید.',
      'شربت سرفه، ضداحتقان یا بخور داغِ سوزاننده خودسرانه استفاده نکنید.',
    ],
  },
  {
    id: 'emg_choking_age_split',
    titleFa: 'خفگی و پریدن جسم یا غذا در گلو (تفکیک سن)',
    subtitleFa: 'ناتوانی ناگهانی در گریه یا سرفه صدادار، کبود شدن صورت یا گرفتن گلو با دست',
    badgeFa: 'اقدام ثانیه‌ای · زیر ۱ سال / بالای ۱ سال',
    severity: 'critical',
    call115Immediately: true,
    immediateDoFa: [
      'اگر کودک سرفه محکم و صدادار می‌کند: مانع سرفه نشوید، فقط در کنار او بمانید و در صورت تشدید به نزدیک‌ترین مرکز اورژانس مراجعه کنید.',
      'شیرخوار زیر ۱ سال (بی‌صدا/ناتوان در سرفه): صورت به پایین روی ساعد با سر پایین‌تر از تنه و حمایت فک، ۵ ضربه محکم بین دو کتف و سپس ۵ فشار با دو انگشت در مرکز قفسه سینه؛ تکرار تا خروج جسم یا رسیدن اورژانس.',
      'کودک بالای ۱ سال (هوشیار و ناتوان در سرفه): ۵ ضربه بین دو کتف و سپس ۵ فشار شکمی (مانور هایملیخ) از پشت بالای ناف؛ در صورت بی‌هوشی فوراً مراجعه به مرکز اورژانس و شروع احیا.',
    ],
    neverDoFa: [
      'هرگز بدون دیدن واضح جسم، با انگشت به‌صورت کور داخل حلق کودک نگردید؛ جسم ممکن است عمیق‌تر برود.',
      'شیرخوار را از پا آویزان نکنید و به شکم نوزاد زیر ۱ سال فشار شکمی (هایملیخ) وارد نکنید.',
    ],
  },
  {
    id: 'emg_dehydration_poisoning',
    titleFa: 'مسمومیت تصادفی یا کم‌آبی شدید کودک',
    subtitleFa: 'بلع تصادفی دارو (قطره آهن، تب‌بر، قرص بزرگسال) یا شوینده، یا بی‌ادرار ماندن و خواب‌آلودگی',
    badgeFa: 'اورژانس فوری · همراه داشتن قوطی دارو',
    severity: 'urgent',
    call115Immediately: true,
    immediateDoFa: [
      'قوطی یا بسته باقی‌مانده دارو/ماده خورده‌شده را همراه داشته باشید تا نام دقیق و غلظت به مرکز اورژانس یا اورژانس نشان داده شود.',
      'زمان تقریبی مصرف، وزن کودک و مقدار کم‌شده از شیشه را یادداشت کنید و بلافاصله به نزدیک‌ترین مرکز اورژانس مراجعه کنید.',
      'در اسهال و استفراغ شدید با بی‌حالی، چشم گودافتاده، گریه بدون اشک یا خیس نشدن پوشک بالای ۶ ساعت، مراجعه فوری به اورژانس لازم است.',
    ],
    neverDoFa: [
      'در مسمومیت با مواد شوینده، اسید/قلیا یا داروها، کودک را به زور وادار به استفراغ نکنید.',
      'پیش از دستور اورژانس یا مرکز مسمومیت، شیر، ماست یا روغن به کودک نخورانید.',
    ],
  },
];

export function buildEmergencyChildSummaryTextFa(params: {
  childProfile: ChildProfile;
  birthDateEpochMs: number | null;
  timelineSnapshot: FeverDoseTimelineSnapshot;
}): string {
  const summary = buildPharmacyClinicSummary(params);
  return [
    'خلاصه فوری کودک برای اورژانس اطفال / پزشک (مانو کید)',
    `نام/لقب: ${summary.childAliasFa} | سن: ${summary.ageLabelFa} | وزن: ${summary.weightLabelFa}`,
    `حساسیت دارویی: ${summary.allergiesFa}`,
    `سابقه بیماری‌های قبلی: ${summary.pastMedicalHistoryFa ?? 'ثبت‌نشده'}`,
    `داروهای فعلی: ${summary.currentMedsFa}`,
    `آخرین تب ۲۴س: ${summary.latestFeverLabelFa}${summary.peakFeverLabelFa ? ` (بیشینه: ${summary.peakFeverLabelFa})` : ''}`,
    summary.recentDosesSummaryFa.length > 0
      ? `تب‌برهای ۲۴س اخیر:\n${summary.recentDosesSummaryFa.map((d) => `• ${d}`).join('\n')}`
      : 'تب‌بر ۲۴س اخیر: ثبت نشده',
  ].join('\n');
}
