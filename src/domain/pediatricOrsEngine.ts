export type DehydrationSeverityTier = 'NO_DEHYDRATION' | 'MILD_MODERATE' | 'SEVERE_RED_FLAG';

export type DehydrationSignId =
  | 'lethargy_unresponsive'
  | 'unable_to_drink'
  | 'bilious_or_blood_vomit'
  | 'blood_in_stool'
  | 'no_tears_dry_mouth'
  | 'sunken_eyes_or_fontanelle'
  | 'infant_under_3m';

export interface DehydrationSignOption {
  id: DehydrationSignId;
  labelFa: string;
  isImmediateRedFlag: boolean;
}

export interface PediatricOrsInput {
  weightKg: number | null;
  ageUnder2Years: boolean;
  wetDiapersLast8Hours: number;
  vomitingEpisodes24h: number;
  diarrheaEpisodes24h: number;
  selectedSigns: DehydrationSignId[];
}

export interface PediatricOrsAssessment {
  tier: DehydrationSeverityTier;
  planCode: 'ER_URGENT' | 'WHO_PLAN_B' | 'WHO_PLAN_A';
  headlineFa: string;
  badgeFa: string;
  summaryFa: string;
  fourHourMinMl: number | null;
  fourHourMaxMl: number | null;
  syringeSipMlEvery5Min: number | null;
  perEpisodeReplacementFa: string;
  orsPreparationWarningFa: string;
  actionBulletsFa: string[];
  redFlagReasonsFa: string[];
  citationFa: string;
  recordedAtEpochMs: number;
}

export const ORS_STORAGE_KEY = 'mano_ors_assessment_v1';

export const DEHYDRATION_SIGN_OPTIONS: DehydrationSignOption[] = [
  {
    id: 'lethargy_unresponsive',
    labelFa: 'بی‌حالی شدید، خواب‌آلودگی غیرعادی یا پاسخ ندادن',
    isImmediateRedFlag: true,
  },
  {
    id: 'unable_to_drink',
    labelFa: 'ناتوانی در نوشیدن یا بالا آوردن هر جرعه مایع',
    isImmediateRedFlag: true,
  },
  {
    id: 'bilious_or_blood_vomit',
    labelFa: 'استفراغ سبز/صفراوی یا وجود خون در استفراغ',
    isImmediateRedFlag: true,
  },
  {
    id: 'blood_in_stool',
    labelFa: 'وجود خون در مدفوع',
    isImmediateRedFlag: true,
  },
  {
    id: 'infant_under_3m',
    labelFa: 'نوزاد زیر ۳ ماه با اسهال یا استفراغ مکرر',
    isImmediateRedFlag: true,
  },
  {
    id: 'no_tears_dry_mouth',
    labelFa: 'گریه بدون اشک و خشکی واضح زبان و دهان',
    isImmediateRedFlag: false,
  },
  {
    id: 'sunken_eyes_or_fontanelle',
    labelFa: 'گودرفتگی واضح چشم‌ها یا ملاج سر',
    isImmediateRedFlag: false,
  },
];

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

function toFaDigits(v: string | number): string {
  return String(v).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

const ORS_PREP_WARNING_FA =
  'پودر ORS را دقیقاً با حجم آب جوشیده سردشده درج‌شده روی ساشه ایرانی حل کنید؛ هرگز در شیر، آبمیوه یا نوشابه حل نکنید و محلول باقی‌مانده را پس از ۲۴ ساعت دور بریزید.';

export function evaluatePediatricDehydration(
  input: PediatricOrsInput,
  nowMs: number = Date.now(),
): PediatricOrsAssessment {
  const signs = new Set(input.selectedSigns);
  const validWeight =
    input.weightKg !== null &&
    Number.isFinite(input.weightKg) &&
    input.weightKg >= 2 &&
    input.weightKg <= 70
      ? input.weightKg
      : null;

  const wetDiapers = Math.max(0, Math.min(12, Math.trunc(input.wetDiapersLast8Hours)));
  const vomiting = Math.max(0, Math.min(30, Math.trunc(input.vomitingEpisodes24h)));
  const diarrhea = Math.max(0, Math.min(30, Math.trunc(input.diarrheaEpisodes24h)));

  const redFlagReasonsFa: string[] = [];
  for (const opt of DEHYDRATION_SIGN_OPTIONS) {
    if (opt.isImmediateRedFlag && signs.has(opt.id)) {
      redFlagReasonsFa.push(opt.labelFa);
    }
  }

  const hasDryOrSunken = signs.has('no_tears_dry_mouth') || signs.has('sunken_eyes_or_fontanelle');
  if (wetDiapers === 0 && hasDryOrSunken) {
    redFlagReasonsFa.push('عدم خیس شدن پوشک در ۸ ساعت اخیر همراه با خشکی یا گودرفتگی چشم');
  }
  if (wetDiapers === 0 && vomiting >= 6) {
    redFlagReasonsFa.push('استفراغ مکرر (۶ نوبت یا بیشتر) همراه با نبود ادرار در ۸ ساعت اخیر');
  }

  const perEpisodeReplacementFa = input.ageUnder2Years
    ? '۵۰ تا ۱۰۰ میلی‌لیتر محلول ORS پس از هر نوبت اسهال یا استفراغ (جرعه‌جرعه با سرنگ)'
    : '۱۰۰ تا ۲۰۰ میلی‌لیتر محلول ORS پس از هر نوبت اسهال یا استفراغ (جرعه‌جرعه)';

  if (redFlagReasonsFa.length > 0) {
    return {
      tier: 'SEVERE_RED_FLAG',
      planCode: 'ER_URGENT',
      headlineFa: 'علائم خطر کم‌آبی شدید — ارجاع فوری به اورژانس',
      badgeFa: 'اورژانس فوری (۱۱۵)',
      summaryFa:
        'بر اساس علائم ثبت‌شده، کودک ممکن است در معرض کم‌آبی شدید یا نیازمند مایع‌درمانی وریدی باشد. درمان خانگی را ادامه ندهید و بدون معطلی به اورژانس مراجعه کنید.',
      fourHourMinMl: null,
      fourHourMaxMl: null,
      syringeSipMlEvery5Min: null,
      perEpisodeReplacementFa: 'مایع‌درمانی خانگی کافی نیست؛ ارزیابی فوری پزشک اورژانس لازم است.',
      orsPreparationWarningFa: ORS_PREP_WARNING_FA,
      actionBulletsFa: [
        'همین الان به نزدیک‌ترین اورژانس اطفال مراجعه کنید یا با ۱۱۵ تماس بگیرید.',
        'در صورت بی‌حالی شدید یا ناتوانی در بلع، از خوراندن اجباری مایعات خودداری کنید (خطر آسپیراسیون).',
        'ساعت آخرین ادرار، تعداد نوبت استفراغ/اسهال و داروهای مصرفی ۲۴ ساعت اخیر را به پزشک گزارش دهید.',
      ],
      redFlagReasonsFa,
      citationFa: 'WHO IMCI Pocket Book · AAP Pediatric Rehydration Guideline',
      recordedAtEpochMs: nowMs,
    };
  }

  const isMildModerate =
    hasDryOrSunken || wetDiapers <= 1 || vomiting >= 3 || diarrhea >= 4;

  if (isMildModerate) {
    const fourHourMinMl = validWeight !== null ? Math.round(validWeight * 50) : null;
    const fourHourMaxMl = validWeight !== null ? Math.round(validWeight * 75) : null;
    const syringeSipMlEvery5Min =
      fourHourMinMl !== null ? Math.max(5, Math.min(15, Math.round(fourHourMinMl / 48))) : 5;

    const volumeText =
      fourHourMinMl !== null && fourHourMaxMl !== null
        ? `حجم هدف ۴ ساعته (برنامه B سازمان بهداشت جهانی برای وزن ${toFaDigits(validWeight!)} کیلوگرم): حدود ${toFaDigits(fourHourMinMl)} تا ${toFaDigits(fourHourMaxMl)} میلی‌لیتر.`
        : 'برای محاسبه دقیق حجم ۴ ساعته (۵۰ تا ۷۵ میلی‌لیتر به ازای هر کیلوگرم)، وزن کودک را وارد کنید.';

    return {
      tier: 'MILD_MODERATE',
      planCode: 'WHO_PLAN_B',
      headlineFa: 'احتمال کم‌آبی خفیف تا متوسط — جبران مایع با برنامه B (ORS)',
      badgeFa: 'نیازمند ORS منظم و پایش',
      summaryFa: `${volumeText} با روش جرعه‌جرعه (حدود ${toFaDigits(syringeSipMlEvery5Min)} میلی‌لیتر هر ۵ دقیقه با سرنگ دهانی) احتمال استفراغ کاهش می‌یابد.`,
      fourHourMinMl,
      fourHourMaxMl,
      syringeSipMlEvery5Min,
      perEpisodeReplacementFa,
      orsPreparationWarningFa: ORS_PREP_WARNING_FA,
      actionBulletsFa: [
        `هر ۵ دقیقه حدود ${toFaDigits(syringeSipMlEvery5Min)} میلی‌لیتر محلول ORS خنک را آرام با سرنگ دهانی یا قاشق به گوشه دهان بدهید.`,
        'در صورت بروز استفراغ، ۱۰ دقیقه صبر کنید و دوباره با سرعت آهسته‌تر (مثلاً ۵ میلی‌لیتر هر ۵ تا ۱۰ دقیقه) ادامه دهید.',
        'شیر مادر را قطع نکنید؛ در صورت بدتر شدن بی‌حالی، تداوم استفراغ یا نبود ادرار تا ۸ ساعت، همان روز به پزشک یا اورژانس مراجعه کنید.',
      ],
      redFlagReasonsFa: [],
      citationFa: 'WHO Plan B (50–75 mL/kg over 4h) · AAP Clinical Practice Guideline',
      recordedAtEpochMs: nowMs,
    };
  }

  return {
    tier: 'NO_DEHYDRATION',
    planCode: 'WHO_PLAN_A',
    headlineFa: 'بدون علامت کم‌آبی واضح — پیشگیری خانگی با برنامه A',
    badgeFa: 'پیشگیری و پایش در منزل',
    summaryFa:
      'در حال حاضر علامت خطر کم‌آبی ثبت نشده است. هدف اصلی، جبران مایع ازدست‌رفته پس از هر نوبت اسهال یا استفراغ و زیر نظر گرفتن وضعیت ادرار و هوشیاری کودک است.',
    fourHourMinMl: null,
    fourHourMaxMl: null,
    syringeSipMlEvery5Min: 5,
    perEpisodeReplacementFa,
    orsPreparationWarningFa: ORS_PREP_WARNING_FA,
    actionBulletsFa: [
      perEpisodeReplacementFa,
      'تغذیه عادی متناسب با سن و شیر مادر را ادامه دهید؛ از نوشابه، آبمیوه صنعتی و شربت‌های بسیار شیرین پرهیز کنید.',
      'تعداد پوشک خیس (حداقل ۱ نوبت هر ۶ تا ۸ ساعت) و هوشیاری کودک را پایش کنید و در صورت بروز علائم خطر به پزشک مراجعه کنید.',
    ],
    redFlagReasonsFa: [],
    citationFa: 'WHO Plan A Home Rehydration · AAP Pediatric Care',
    recordedAtEpochMs: nowMs,
  };
}

export function saveLatestOrsAssessment(assessment: PediatricOrsAssessment): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ORS_STORAGE_KEY, JSON.stringify(assessment));
  } catch {
    // Ignore storage errors safely.
  }
}

export function loadLatestOrsAssessment(nowMs: number = Date.now()): PediatricOrsAssessment | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(ORS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PediatricOrsAssessment>;
    if (!parsed || typeof parsed.recordedAtEpochMs !== 'number' || !parsed.tier) return null;
    // Expire assessment summary after 24 hours so stale alerts never mislead parents
    if (nowMs - parsed.recordedAtEpochMs > 24 * 60 * 60 * 1000) return null;
    return parsed as PediatricOrsAssessment;
  } catch {
    return null;
  }
}
