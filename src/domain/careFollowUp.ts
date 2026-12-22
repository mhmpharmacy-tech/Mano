export type SymptomTrendId = 'IMPROVING' | 'UNCHANGED' | 'WORSENING';
export type MedicationAdherenceId = 'TAKEN_AS_DIRECTED' | 'REFUSAL_OR_MISSED' | 'STOPPED_EARLY';
export type CareFollowUpActionLevel =
  | 'URGENT_ESCALATION'
  | 'PHARMACIST_REVIEW'
  | 'CONTINUE_HOME_MONITORING';

export interface CareFollowUpAdverseFlag {
  id: string;
  labelFa: string;
  isRedFlag: boolean;
}

export interface CareFollowUpInput {
  symptomTrend: SymptomTrendId;
  adherence: MedicationAdherenceId;
  adverseFlagIds: readonly string[];
  parentNoteFa?: string;
}

export interface CareFollowUpEvaluation {
  actionLevel: CareFollowUpActionLevel;
  headlineFa: string;
  guidanceFa: string;
  activeRedFlags: readonly CareFollowUpAdverseFlag[];
  activeNonUrgentFlags: readonly CareFollowUpAdverseFlag[];
  nextStepsFa: readonly string[];
}

export interface ContinueCareContext {
  childAliasFa?: string;
  childAgeLabelFa?: string;
  childWeightKgText?: string;
  activeCareCardTitleFa?: string;
  latestTempSummaryFa?: string;
  latestDoseSummaryFa?: string;
}

export const SYMPTOM_TREND_OPTIONS: readonly { id: SymptomTrendId; labelFa: string }[] = [
  { id: 'IMPROVING', labelFa: 'علائم بهتر شده است' },
  { id: 'UNCHANGED', labelFa: 'تغییری نکرده است' },
  { id: 'WORSENING', labelFa: 'علائم بدتر شده است' },
];

export const ADHERENCE_OPTIONS: readonly { id: MedicationAdherenceId; labelFa: string }[] = [
  { id: 'TAKEN_AS_DIRECTED', labelFa: 'مطابق کارت مراقبت مصرف شده' },
  { id: 'REFUSAL_OR_MISSED', labelFa: 'امتناع کودک یا فراموشی نوبت' },
  { id: 'STOPPED_EARLY', labelFa: 'مصرف پیش از موعد متوقف شده' },
];

export const CARE_FOLLOWUP_ADVERSE_FLAGS: readonly CareFollowUpAdverseFlag[] = [
  {
    id: 'rash_or_swelling',
    labelFa: 'کهیر، بثورات پوستی جدید یا تورم لب/صورت',
    isRedFlag: true,
  },
  {
    id: 'breathing_trouble',
    labelFa: 'تنگی نفس، خس‌خس یا تنفس سریع/سخت',
    isRedFlag: true,
  },
  {
    id: 'severe_lethargy_or_dehydration',
    labelFa: 'بی‌حالی شدید، خواب‌آلودگی غیرعادی یا علائم کم‌آبی (پوشک خشک)',
    isRedFlag: true,
  },
  {
    id: 'persistent_high_fever',
    labelFa: 'تب بالای ۳۹ درجه، تداوم تب بیش از ۷۲ ساعت یا تب ۳۸+ در نوزاد زیر ۳ ماه',
    isRedFlag: true,
  },
  {
    id: 'vomiting_or_stomach_upset',
    labelFa: 'استفراغ پس از دارو، دل‌درد یا اسهال خفیف',
    isRedFlag: false,
  },
];

export function evaluateCareFollowUp(input: CareFollowUpInput): CareFollowUpEvaluation {
  const activeFlags = CARE_FOLLOWUP_ADVERSE_FLAGS.filter((f) => input.adverseFlagIds.includes(f.id));
  const activeRedFlags = activeFlags.filter((f) => f.isRedFlag);
  const activeNonUrgentFlags = activeFlags.filter((f) => !f.isRedFlag);

  if (activeRedFlags.length > 0 || input.symptomTrend === 'WORSENING') {
    const hasAllergyOrBreathing = activeRedFlags.some(
      (f) => f.id === 'rash_or_swelling' || f.id === 'breathing_trouble',
    );
    return {
      actionLevel: 'URGENT_ESCALATION',
      headlineFa: 'ارجاع فوری: نیازمند ارزیابی پزشک یا مراجعه فوری به مرکز اورژانس',
      guidanceFa: hasAllergyOrBreathing
        ? 'وجود بثورات/تورم یا مشکل تنفسی می‌تواند نشانه واکنش حساسیتی یا اورژانس باشد. نوبت بعدی دارو را تا ارزیابی پزشک ندهید و فوراً به پزشک یا مرکز اورژانس مراجعه کنید.'
        : 'بدتر شدن علائم یا وجود نشانه خطر در منزل نیازمند معاینه فوری پزشک اطفال یا مراجعه به اورژانس است.',
      activeRedFlags,
      activeNonUrgentFlags,
      nextStepsFa: [
        'کارت مراقبت فعلی و بطری داروهای مصرفی کودک را همراه خود به پزشک یا اورژانس ببرید.',
        'خلاصه پیگیری زیر را برای صرفه‌جویی در زمان ویزیت کپی و به کادر درمان نشان دهید.',
      ],
    };
  }

  if (
    input.adherence !== 'TAKEN_AS_DIRECTED' ||
    input.symptomTrend === 'UNCHANGED' ||
    activeNonUrgentFlags.length > 0
  ) {
    return {
      actionLevel: 'PHARMACIST_REVIEW',
      headlineFa: 'نیازمند بازبینی داروساز برای ادامه مراقبت',
      guidanceFa:
        'فراموشی نوبت، امتناع کودک، عارضه گوارشی خفیف یا بدون تغییر ماندن علائم باید توسط داروساز یا پزشک بازبینی شود. هرگز دوز بعدی را دو برابر نکنید.',
      activeRedFlags,
      activeNonUrgentFlags,
      nextStepsFa: [
        'خلاصه «ادامه مراقبت قبلی» را کپی کرده و در بخش سؤال از داروساز یا مراجعه حضوری ارائه دهید.',
        'در صورت استفراغ بلافاصله پس از دارو، پیش از تکرار دوز حتماً با داروساز یا پزشک هماهنگ کنید.',
      ],
    };
  }

  return {
    actionLevel: 'CONTINUE_HOME_MONITORING',
    headlineFa: 'روند رو به بهبود — ادامه مراقبت مطابق کارت فعلی',
    guidanceFa:
      'علائم کودک در مسیر بهبود است و نشانه خطر ثبت نشده است. دوره مراقبت را مطابق دستور کارت ادامه دهید و در صورت تغییر وضعیت دوباره پیگیری ثبت کنید.',
    activeRedFlags,
    activeNonUrgentFlags,
    nextStepsFa: [
      'فاصله بین نوبت‌ها و مقدار دقیق mL با سرنگ مدرج را همچنان ثبت و بررسی کنید.',
      'در صورت بازگشت تب یا بروز هر نشانه جدید، بلافاصله پیگیری جدید ثبت کنید.',
    ],
  };
}

export function buildContinueCareSummaryFa(
  input: CareFollowUpInput,
  evaluation: CareFollowUpEvaluation,
  context: ContinueCareContext = {},
): string {
  const trendLabel = SYMPTOM_TREND_OPTIONS.find((t) => t.id === input.symptomTrend)?.labelFa ?? '';
  const adherenceLabel = ADHERENCE_OPTIONS.find((a) => a.id === input.adherence)?.labelFa ?? '';
  const lines: string[] = [];

  lines.push('گزارش پیگیری در منزل و ادامه مراقبت قبلی — مانو کید');
  const childParts: string[] = [];
  if (context.childAliasFa?.trim()) childParts.push(`کودک: ${context.childAliasFa.trim()}`);
  if (context.childAgeLabelFa?.trim()) childParts.push(`سن: ${context.childAgeLabelFa.trim()}`);
  if (context.childWeightKgText?.trim()) childParts.push(`وزن: ${context.childWeightKgText.trim()} کیلوگرم`);
  if (childParts.length > 0) lines.push(childParts.join(' · '));

  if (context.activeCareCardTitleFa?.trim()) {
    lines.push(`کارت مراقبت فعال: ${context.activeCareCardTitleFa.trim()}`);
  }
  if (context.latestTempSummaryFa?.trim()) {
    lines.push(`آخرین تب ثبت‌شده: ${context.latestTempSummaryFa.trim()}`);
  }
  if (context.latestDoseSummaryFa?.trim()) {
    lines.push(`آخرین دوز ثبت‌شده: ${context.latestDoseSummaryFa.trim()}`);
  }

  lines.push(`روند علائم در منزل: ${trendLabel}`);
  lines.push(`وضعیت مصرف دارو: ${adherenceLabel}`);

  const allFlags = [...evaluation.activeRedFlags, ...evaluation.activeNonUrgentFlags];
  if (allFlags.length > 0) {
    lines.push(`علائم یا عوارض گزارش‌شده: ${allFlags.map((f) => f.labelFa).join('؛ ')}`);
  } else {
    lines.push('علائم هشدار یا عارضه جدید گزارش نشده است.');
  }

  if (input.parentNoteFa?.trim()) {
    lines.push(`یادداشت والد: ${input.parentNoteFa.trim()}`);
  }

  lines.push(`نتیجه پایش ساختاریافته: ${evaluation.headlineFa}`);
  lines.push('توضیح ایمنی: این گزارش جهت تسهیل بازبینی داروساز یا پزشک تنظیم شده و جایگزین معاینه بالینی نیست.');
  return lines.join('\n');
}
