export type PediatricLabPanelId =
  | 'cbc'
  | 'urinalysis'
  | 'inflammation'
  | 'iron_vitd'
  | 'neonatal_bilirubin_tsh';

export type LabRangeComparison =
  | 'INCOMPLETE'
  | 'REQUIRES_LAB_RANGE'
  | 'BELOW_LAB_REF'
  | 'WITHIN_LAB_REF'
  | 'ABOVE_LAB_REF';

export type LabReviewUrgency =
  | 'URGENT_PHYSICIAN_OR_115'
  | 'PHYSICIAN_REVIEW_RECOMMENDED'
  | 'NEEDS_REFERENCE_RANGE'
  | 'DISCUSS_WITH_CLINICIAN'
  | 'EMPTY';

export interface PediatricLabParameterSpec {
  id: string;
  labelFa: string;
  codeEn: string;
  commonUnits: readonly string[];
  parentGuidanceFa: string;
}

export interface PediatricLabPanelSpec {
  id: PediatricLabPanelId;
  titleFa: string;
  subtitleFa: string;
  ageContextWarningFa: string;
  pharmacistPreparationTipsFa: readonly string[];
  parameters: readonly PediatricLabParameterSpec[];
}

export interface PediatricLabRedFlagSpec {
  id: string;
  labelFa: string;
  urgentAdviceFa: string;
}

export interface LabParameterEntryInput {
  parameterId: string;
  measuredValueText: string;
  unitText: string;
  refMinText: string;
  refMaxText: string;
}

export interface LabParameterEvaluation {
  parameterId: string;
  labelFa: string;
  codeEn: string;
  measuredValue: number | null;
  unit: string;
  refMin: number | null;
  refMax: number | null;
  comparison: LabRangeComparison;
  statusLabelFa: string;
  noteFa: string;
}

export interface PediatricLabReviewResult {
  panel: PediatricLabPanelSpec;
  evaluations: readonly LabParameterEvaluation[];
  activeRedFlags: readonly PediatricLabRedFlagSpec[];
  urgency: LabReviewUrgency;
  headlineFa: string;
  actionGuidanceFa: string;
  nonDiagnosticDisclaimerFa: string;
}

export const PEDIATRIC_LAB_NON_DIAGNOSTIC_DISCLAIMER_FA =
  'مانو ابزار سازمان‌دهی و مقایسه با بازه مرجع چاپ‌شده آزمایشگاه است و هیچ‌گونه تشخیص پزشکی، تأیید سلامت یا تجویز دارو انجام نمی‌دهد. تفسیر نهایی آزمایش کودک فقط بر عهده پزشک معالج است.';

export const PEDIATRIC_LAB_RED_FLAGS: readonly PediatricLabRedFlagSpec[] = [
  {
    id: 'neonatal_jaundice_under_14d',
    labelFa: 'نوزاد زیر ۱۴ روز با زردی پوست/چشم یا افزایش بیلی‌روبین',
    urgentAdviceFa: 'ارزیابی بیلی‌روبین نوزاد وابسته به سن ساعتی و نمودار تخصصی است و نیاز به بررسی فوری پزشک/بخش نوزادان دارد.',
  },
  {
    id: 'fever_with_abnormal_ua',
    labelFa: 'تب همراه با تغییر آزمایش ادرار، بی‌قراری شدید یا سوزش ادرار',
    urgentAdviceFa: 'احتمال عفونت ادراری تب‌دار در کودک نیازمند معاینه سریع پزشک و بررسی کشت ادرار است.',
  },
  {
    id: 'pallor_petechiae_bleeding',
    labelFa: 'رنگ‌پریدگی شدید، کبودی بی‌دلیل، نقاط قرمز پوستی یا خونریزی',
    urgentAdviceFa: 'این علائم همراه با آزمایش خون نیازمند مراجعه فوری به اورژانس یا پزشک اطفال است.',
  },
  {
    id: 'dehydration_or_breathing_distress',
    labelFa: 'خواب‌آلودگی شدید، تنگی نفس، تشنج یا ناتوانی در نوشیدن مایعات',
    urgentAdviceFa: 'معطل پاسخ آزمایش نمانید؛ بلافاصله با اورژانس ۱۱۵ تماس بگیرید یا به اورژانس مراجعه کنید.',
  },
];

export const PEDIATRIC_LAB_PANELS: readonly PediatricLabPanelSpec[] = [
  {
    id: 'cbc',
    titleFa: 'شمارش کامل خون (CBC)',
    subtitleFa: 'هموگلوبین، گلبول سفید، پلاکت و شاخص حجم گلبول (MCV)',
    ageContextWarningFa: 'بازه طبیعی Hb، WBC و MCV از بدو تولد تا سن مدرسه کاملاً تغییر می‌کند؛ فقط بازه چاپ‌شده روی برگه آزمایشگاه معتبر است.',
    pharmacistPreparationTipsFa: [
      'نام کامل آزمایشگاه، تاریخ نمونه‌گیری و سن دقیق کودک هنگام آزمایش را در برگه همراه داشته باشید.',
      'مصرف اخیر مکمل آهن یا عفونت ویروسی چند روز گذشته را حتماً به پزشک و داروساز اطلاع دهید.',
    ],
    parameters: [
      {
        id: 'hb',
        labelFa: 'هموگلوبین (Hb)',
        codeEn: 'Hb',
        commonUnits: ['g/dL'],
        parentGuidanceFa: 'مقدار Hb و بازه مرجع سنی درج‌شده در ستون Reference برگه را دقیق وارد کنید.',
      },
      {
        id: 'wbc',
        labelFa: 'گلبول سفید (WBC)',
        codeEn: 'WBC',
        commonUnits: ['10^3/µL', '/µL'],
        parentGuidanceFa: 'واحد گزارش (مثلاً هزار در میکرولیتر) در آزمایشگاه‌ها متفاوت است؛ دقیقاً مطابق برگه ثبت شود.',
      },
      {
        id: 'plt',
        labelFa: 'پلاکت (PLT)',
        codeEn: 'PLT',
        commonUnits: ['10^3/µL', '/µL'],
        parentGuidanceFa: 'مقدار پلاکت به تنهایی تفسیر نمی‌شود و باید کنار علائم بالینی و لام خون بررسی شود.',
      },
      {
        id: 'mcv',
        labelFa: 'حجم متوسط گلبول (MCV)',
        codeEn: 'MCV',
        commonUnits: ['fL'],
        parentGuidanceFa: 'MCV در کودکان خردسال با بزرگسالان متفاوت است و کنار فریتین و تالاسمی مینور بررسی می‌شود.',
      },
    ],
  },
  {
    id: 'urinalysis',
    titleFa: 'آزمایش و کشت ادرار (U/A & U/C)',
    subtitleFa: 'گلبول سفید ادرار، گلبول قرمز و شمارش کلونی کشت ادرار',
    ageContextWarningFa: 'روش نمونه‌گیری ادرار (کیسه ادرار، میانه ادرار یا کاتتر) در احتمال آلودگی نمونه و تفسیر کشت حیاتی است.',
    pharmacistPreparationTipsFa: [
      'حتماً یادداشت کنید نمونه با کیسه ادرار گرفته شده یا نمونه میانه تمیز (Clean Catch).',
      'اگر کودک پیش از آزمایش آنتی‌بیوتیک مصرف کرده، به پزشک اطلاع دهید تا نتیجه کشت درست تفسیر شود.',
    ],
    parameters: [
      {
        id: 'ua_wbc',
        labelFa: 'گلبول سفید ادرار (WBC/HPF)',
        codeEn: 'U/A WBC',
        commonUnits: ['/HPF'],
        parentGuidanceFa: 'عدد بالایی که روی برگه چاپ شده (مثلاً در بازه 2-4 عدد 4) را با بازه مرجع ثبت کنید.',
      },
      {
        id: 'ua_rbc',
        labelFa: 'گلبول قرمز ادرار (RBC/HPF)',
        codeEn: 'U/A RBC',
        commonUnits: ['/HPF'],
        parentGuidanceFa: 'وجود RBC در ادرار همراه با علائم یا تغییر رنگ ادرار نیاز به بررسی پزشک دارد.',
      },
      {
        id: 'uc_cfu',
        labelFa: 'شمارش کلونی کشت ادرار (CFU/mL)',
        codeEn: 'U/C CFU',
        commonUnits: ['CFU/mL'],
        parentGuidanceFa: 'نوع میکروب و جدول آنتی‌بیوگرام را در بخش یادداشت برای پزشک یا داروساز بنویسید.',
      },
    ],
  },
  {
    id: 'inflammation',
    titleFa: 'شاخص‌های التهاب (CRP / ESR)',
    subtitleFa: 'پروتئین واکنشی C و سرعت رسوب گلبول قرمز',
    ageContextWarningFa: 'واحد CRP می‌تواند mg/L یا mg/dL (ده برابر تفاوت!) باشد. هرگز بدون تطبیق واحد برگه قضاوت نکنید.',
    pharmacistPreparationTipsFa: [
      'واحد چاپ‌شده کنار عدد CRP (mg/L در برابر mg/dL) را دو بار چک کنید.',
      'بالا بودن CRP یا ESR علت التهاب (ویروسی یا باکتریایی) را به تنهایی مشخص نمی‌کند و جایگزین معاینه نیست.',
    ],
    parameters: [
      {
        id: 'crp',
        labelFa: 'CRP (پروتئین واکنشی C)',
        codeEn: 'CRP',
        commonUnits: ['mg/L', 'mg/dL'],
        parentGuidanceFa: 'واحد دقیق روی برگه و سقف مرجع آزمایشگاه (Ref Max) را وارد کنید.',
      },
      {
        id: 'esr',
        labelFa: 'ESR (ساعت اول)',
        codeEn: 'ESR',
        commonUnits: ['mm/hr'],
        parentGuidanceFa: 'ESR به‌تنهایی تشخیص‌دهنده نیست و باید همراه علائم بالینی بررسی شود.',
      },
    ],
  },
  {
    id: 'iron_vitd',
    titleFa: 'آهن، فریتین و ویتامین D',
    subtitleFa: 'ارزیابی ذخایر آهن و سطح ۲۵-هیدروکسی ویتامین D',
    ageContextWarningFa: 'فریتین در زمان عفونت یا تب می‌تواند به‌طور کاذب بالا نشان داده شود؛ مکمل‌ها را هرگز بدون نظر پزشک تغییر ندهید.',
    pharmacistPreparationTipsFa: [
      'نام برند و غلظت دقیق قطره یا شربت آهن/ویتامین D مصرفی کودک را کنار برگه آزمایش بنویسید.',
      'برای ویتامین D حتماً واحد ng/mL در برابر nmol/L را از برگه بررسی کنید.',
    ],
    parameters: [
      {
        id: 'vit_d',
        labelFa: 'ویتامین D (25-OH)',
        codeEn: '25-OH Vit D',
        commonUnits: ['ng/mL', 'nmol/L'],
        parentGuidanceFa: 'واحد ng/mL با nmol/L حدود ۲.۵ برابر تفاوت دارد؛ دقیقاً مطابق برگه وارد کنید.',
      },
      {
        id: 'ferritin',
        labelFa: 'فریتین (Ferritin)',
        codeEn: 'Ferritin',
        commonUnits: ['ng/mL', 'µg/L'],
        parentGuidanceFa: 'اگر کودک هنگام آزمایش تب یا سرماخوردگی داشته، در یادداشت ذکر کنید.',
      },
      {
        id: 'serum_iron',
        labelFa: 'آهن سرم (Serum Iron)',
        codeEn: 'Serum Iron',
        commonUnits: ['µg/dL'],
        parentGuidanceFa: 'زمان نمونه‌گیری (ناشتا یا غیرناشتا) و مصرف اخیر قطره آهن روی نتیجه اثر می‌گذارد.',
      },
    ],
  },
  {
    id: 'neonatal_bilirubin_tsh',
    titleFa: 'بیلی‌روبین و غربالگری تیروئید نوزاد',
    subtitleFa: 'بیلی‌روبین تام، بیلی‌روبین مستقیم و TSH غربالگری',
    ageContextWarningFa: 'تفسیر بیلی‌روبین نوزاد فقط بر اساس سن ساعتی نوزاد، هفته تولد (رسیده یا نارس) و نمودار درمانی پزشک ممکن است.',
    pharmacistPreparationTipsFa: [
      'سن دقیق نوزاد بر حسب ساعت/روز هنگام خون‌گیری و هفته بارداری هنگام تولد را حتماً یادداشت کنید.',
      'افزایش بیلی‌روبین مستقیم (Direct) یا تغییر رنگ مدفوع/ادرار نیازمند ارزیابی فوری پزشک اطفال است.',
    ],
    parameters: [
      {
        id: 'total_bili',
        labelFa: 'بیلی‌روبین تام (Total Bilirubin)',
        codeEn: 'Total Bili',
        commonUnits: ['mg/dL', 'µmol/L'],
        parentGuidanceFa: 'بازه مرجع نوزادی وابسته به ساعت تولد است؛ در صورت زردی زیر ۱۴ روز فوراً با پزشک تماس بگیرید.',
      },
      {
        id: 'direct_bili',
        labelFa: 'بیلی‌روبین مستقیم (Direct Bilirubin)',
        codeEn: 'Direct Bili',
        commonUnits: ['mg/dL', 'µmol/L'],
        parentGuidanceFa: 'بازه مرجع چاپ‌شده آزمایشگاه را ثبت کنید؛ بالا بودن بیلی‌روبین مستقیم مهم است.',
      },
      {
        id: 'neonatal_tsh',
        labelFa: 'هورمون TSH نوزاد / کودک',
        codeEn: 'TSH',
        commonUnits: ['mIU/L', 'µIU/mL'],
        parentGuidanceFa: 'محدوده TSH در روزهای اول تولد با ماه‌های بعد فرق دارد؛ نتیجه غربالگری را سریع به پزشک نشان دهید.',
      },
    ],
  },
];

export function parseLabDecimal(raw: string): number | null {
  const normalized = raw
    .trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[,،٫]/g, '.');
  if (!normalized) return null;
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

export function getPediatricLabPanel(panelId: PediatricLabPanelId): PediatricLabPanelSpec {
  return PEDIATRIC_LAB_PANELS.find((p) => p.id === panelId) ?? PEDIATRIC_LAB_PANELS[0];
}

export function evaluatePediatricLabReview(
  panelId: PediatricLabPanelId,
  entries: readonly LabParameterEntryInput[],
  checkedRedFlagIds: readonly string[],
): PediatricLabReviewResult {
  const panel = getPediatricLabPanel(panelId);
  const entryMap = new Map(entries.map((e) => [e.parameterId, e]));
  const activeRedFlags = PEDIATRIC_LAB_RED_FLAGS.filter((rf) => checkedRedFlagIds.includes(rf.id));

  const evaluations: LabParameterEvaluation[] = panel.parameters.map((param) => {
    const input = entryMap.get(param.id);
    const measuredValue = input ? parseLabDecimal(input.measuredValueText) : null;
    const refMin = input ? parseLabDecimal(input.refMinText) : null;
    const refMax = input ? parseLabDecimal(input.refMaxText) : null;
    const unit = input?.unitText.trim() || param.commonUnits[0] || '';

    if (measuredValue === null) {
      return {
        parameterId: param.id,
        labelFa: param.labelFa,
        codeEn: param.codeEn,
        measuredValue: null,
        unit,
        refMin,
        refMax,
        comparison: 'INCOMPLETE',
        statusLabelFa: 'ثبت نشده',
        noteFa: 'در صورت وجود روی برگه آزمایش، مقدار و بازه مرجع چاپ‌شده را وارد کنید.',
      };
    }

    const hasInvalidRange = refMin !== null && refMax !== null && refMin > refMax;
    if ((refMin === null && refMax === null) || hasInvalidRange) {
      return {
        parameterId: param.id,
        labelFa: param.labelFa,
        codeEn: param.codeEn,
        measuredValue,
        unit,
        refMin: hasInvalidRange ? null : refMin,
        refMax: hasInvalidRange ? null : refMax,
        comparison: 'REQUIRES_LAB_RANGE',
        statusLabelFa: 'نیازمند بازه مرجع آزمایشگاه',
        noteFa: hasInvalidRange
          ? 'حداقل مرجع از حداکثر بیشتر وارد شده است؛ بازه چاپ‌شده برگه را اصلاح کنید.'
          : 'بازه مرجع سنی در کودکان ثابت نیست؛ برای مقایسه ساختاریافته، حداقل یا حداکثر مرجع چاپ‌شده روی برگه را وارد کنید.',
      };
    }

    if (refMin !== null && measuredValue < refMin) {
      return {
        parameterId: param.id,
        labelFa: param.labelFa,
        codeEn: param.codeEn,
        measuredValue,
        unit,
        refMin,
        refMax,
        comparison: 'BELOW_LAB_REF',
        statusLabelFa: 'پایین‌تر از بازه مرجع برگه',
        noteFa: 'مقدار واردشده کمتر از حداقل مرجع چاپ‌شده آزمایشگاه است؛ جهت تفسیر بالینی به پزشک نشان دهید.',
      };
    }

    if (refMax !== null && measuredValue > refMax) {
      return {
        parameterId: param.id,
        labelFa: param.labelFa,
        codeEn: param.codeEn,
        measuredValue,
        unit,
        refMin,
        refMax,
        comparison: 'ABOVE_LAB_REF',
        statusLabelFa: 'بالاتر از بازه مرجع برگه',
        noteFa: 'مقدار واردشده بیشتر از حداکثر مرجع چاپ‌شده آزمایشگاه است؛ جهت تفسیر بالینی به پزشک نشان دهید.',
      };
    }

    return {
      parameterId: param.id,
      labelFa: param.labelFa,
      codeEn: param.codeEn,
      measuredValue,
      unit,
      refMin,
      refMax,
      comparison: 'WITHIN_LAB_REF',
      statusLabelFa: 'در محدوده مرجع چاپ‌شده برگه',
      noteFa: 'این مقدار درون بازه چاپ‌شده آزمایشگاه قرار دارد؛ با این حال تفسیر نهایی کنار علائم کودک با پزشک است.',
    };
  });

  const entered = evaluations.filter((e) => e.comparison !== 'INCOMPLETE');
  const hasOutOfRange = entered.some(
    (e) => e.comparison === 'BELOW_LAB_REF' || e.comparison === 'ABOVE_LAB_REF',
  );
  const hasMissingRange = entered.some((e) => e.comparison === 'REQUIRES_LAB_RANGE');

  if (activeRedFlags.length > 0) {
    return {
      panel,
      evaluations,
      activeRedFlags,
      urgency: 'URGENT_PHYSICIAN_OR_115',
      headlineFa: 'هشدار فوری: نیازمند ارزیابی سریع پزشک یا تماس با ۱۱۵',
      actionGuidanceFa:
        'دست‌کم یک نشانه هشدار انتخاب شده است. هرگز به اتکای نتیجه آزمایش مراجعه اورژانسی را به تعویق نیندازید و برگه آزمایش را همراه خود به پزشک یا اورژانس ببرید.',
      nonDiagnosticDisclaimerFa: PEDIATRIC_LAB_NON_DIAGNOSTIC_DISCLAIMER_FA,
    };
  }

  if (entered.length === 0) {
    return {
      panel,
      evaluations,
      activeRedFlags,
      urgency: 'EMPTY',
      headlineFa: 'آماده ثبت ساختاریافته مقادیر برگه آزمایش',
      actionGuidanceFa:
        'مقادیر چاپ‌شده و بازه مرجع (Reference Range) همان آزمایشگاه را وارد کنید تا خلاصه شفاف برای پزشک یا داروساز آماده شود.',
      nonDiagnosticDisclaimerFa: PEDIATRIC_LAB_NON_DIAGNOSTIC_DISCLAIMER_FA,
    };
  }

  if (hasOutOfRange) {
    return {
      panel,
      evaluations,
      activeRedFlags,
      urgency: 'PHYSICIAN_REVIEW_RECOMMENDED',
      headlineFa: 'مقدار خارج از بازه مرجع چاپ‌شده آزمایشگاه ثبت شد',
      actionGuidanceFa:
        'خلاصه ساختاریافته زیر را برای بررسی پزشک اطفال (و هماهنگی مکمل یا دارو با داروساز) آماده کنید. هیچ دارویی را خودسرانه شروع یا قطع نکنید.',
      nonDiagnosticDisclaimerFa: PEDIATRIC_LAB_NON_DIAGNOSTIC_DISCLAIMER_FA,
    };
  }

  if (hasMissingRange) {
    return {
      panel,
      evaluations,
      activeRedFlags,
      urgency: 'NEEDS_REFERENCE_RANGE',
      headlineFa: 'بازه مرجع چاپ‌شده آزمایشگاه ناقص است',
      actionGuidanceFa:
        'مانو بازه طبیعی ثابت برای همه کودکان فرض نمی‌کند. لطفاً حداقل یا حداکثر بازه مرجع چاپ‌شده روی برگه را وارد کنید تا مقایسه انجام شود.',
      nonDiagnosticDisclaimerFa: PEDIATRIC_LAB_NON_DIAGNOSTIC_DISCLAIMER_FA,
    };
  }

  return {
    panel,
    evaluations,
    activeRedFlags,
    urgency: 'DISCUSS_WITH_CLINICIAN',
    headlineFa: 'مقادیر ثبت‌شده در محدوده مرجع چاپ‌شده همین آزمایشگاه هستند',
    actionGuidanceFa:
      'قرار گرفتن در بازه مرجع به‌تنهایی به‌معنای عدم نیاز به ویزیت نیست؛ خلاصه زیر را در ویزیت بعدی یا هنگام مشورت با داروساز همراه داشته باشید.',
    nonDiagnosticDisclaimerFa: PEDIATRIC_LAB_NON_DIAGNOSTIC_DISCLAIMER_FA,
  };
}

export interface PediatricLabBriefContext {
  childAliasFa?: string;
  childAgeLabelFa?: string;
  childWeightKgText?: string;
  labDateFa?: string;
  samplingOrNotesFa?: string;
}

export function buildPediatricLabReviewBriefFa(
  result: PediatricLabReviewResult,
  context: PediatricLabBriefContext = {},
): string {
  const lines: string[] = [];
  lines.push(`خلاصه ساختاریافته آزمایش کودک — ${result.panel.titleFa}`);
  if (context.childAliasFa?.trim() || context.childAgeLabelFa?.trim() || context.childWeightKgText?.trim()) {
    const parts: string[] = [];
    if (context.childAliasFa?.trim()) parts.push(`کودک: ${context.childAliasFa.trim()}`);
    if (context.childAgeLabelFa?.trim()) parts.push(`سن: ${context.childAgeLabelFa.trim()}`);
    if (context.childWeightKgText?.trim()) parts.push(`وزن: ${context.childWeightKgText.trim()} کیلوگرم`);
    lines.push(parts.join(' · '));
  }
  if (context.labDateFa?.trim()) {
    lines.push(`تاریخ آزمایش: ${context.labDateFa.trim()}`);
  }
  lines.push(`وضعیت بررسی: ${result.headlineFa}`);

  const entered = result.evaluations.filter((e) => e.comparison !== 'INCOMPLETE');
  if (entered.length > 0) {
    lines.push('مقادیر ثبت‌شده از روی برگه آزمایشگاه:');
    for (const item of entered) {
      const rangeStr =
        item.refMin !== null && item.refMax !== null
          ? `${item.refMin} تا ${item.refMax}`
          : item.refMin !== null
            ? `حداقل ${item.refMin}`
            : item.refMax !== null
              ? `حداکثر ${item.refMax}`
              : 'ثبت‌نشده';
      lines.push(
        `- ${item.labelFa}: ${item.measuredValue} ${item.unit} | بازه مرجع آزمایشگاه: ${rangeStr} | وضعیت: ${item.statusLabelFa}`,
      );
    }
  } else {
    lines.push('هنوز مقدار عددی از برگه ثبت نشده است.');
  }

  if (result.activeRedFlags.length > 0) {
    lines.push('علائم هشدار انتخاب‌شده (نیازمند ارزیابی فوری):');
    for (const rf of result.activeRedFlags) {
      lines.push(`! ${rf.labelFa}`);
    }
  }

  if (context.samplingOrNotesFa?.trim()) {
    lines.push(`یادداشت والد / روش نمونه‌گیری / داروهای اخیر: ${context.samplingOrNotesFa.trim()}`);
  }

  lines.push(`توضیح ایمنی: ${result.nonDiagnosticDisclaimerFa}`);
  return lines.join('\n');
}
