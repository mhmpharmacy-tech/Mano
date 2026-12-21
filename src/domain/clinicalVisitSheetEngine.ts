import {
  AGE_BANDS,
  type ChildProfile,
  type GrowthMeasurementEntry,
  type SavedLabReviewRecord,
  type SavedSyrupScan,
  type SavedVisitDraft,
} from './models.ts';
import type { PediatricTreatmentPlan } from './treatmentPlan.ts';
import type { FeverDoseTimelineSnapshot } from './feverDoseTimelineEngine.ts';
import { formatHourMinute, formatTempC } from './feverDoseTimelineEngine.ts';
import { resolveClinicalAge } from './clinicalAge.ts';
import { toPersianDigits } from './persianNormalizer.ts';
import type { PrintableClinicalDocument } from './printExport.ts';

export type ChildG6pdStatus = 'unknown' | 'confirmed_deficient' | 'none_reported';

export type AllergyWarningStatus = 'reported' | 'none_reported' | 'unknown_verify';

export type WarningBadgeTone = 'critical_danger' | 'caution_verify' | 'neutral_self_reported';

export interface ClinicalWarningBadge {
  codeEn: string;
  titleFa: string;
  detailFa: string;
  tone: WarningBadgeTone;
  itemsFa: string[];
}

export interface VisitSheetKeyValue {
  labelFa: string;
  valueFa: string;
}

export interface ClinicalVisitSheetData {
  generatedAtLabelFa: string;
  childAliasFa: string;
  ageDisplayFa: string;
  weightDisplayFa: string;
  heightDisplayFa: string;
  headCircumferenceDisplayFa: string;
  identityFields: VisitSheetKeyValue[];
  g6pdStatusEffective: ChildG6pdStatus;
  g6pdAutoDetectedFromText: boolean;
  g6pdBadge: ClinicalWarningBadge;
  allergyStatus: AllergyWarningStatus;
  allergyBadge: ClinicalWarningBadge;
  activeRedFlagTitleFa: string | null;
  activeRedFlagBodyFa: string | null;
  latestFeverFa: string;
  peakFever24hFa: string | null;
  recentDoseLinesFa: string[];
  antipyreticCountSummaryFa: string | null;
  currentMedsFa: string;
  treatmentPlanLinesFa: string[];
  growthSummaryLinesFa: string[];
  syrupScanLinesFa: string[];
  labSummaryLinesFa: string[];
  consultationNoteLinesFa: string[];
  disclaimerFa: string;
  plainTextFa: string;
  printableDocument: PrintableClinicalDocument;
}

export const CLINICAL_VISIT_DISCLAIMER_FA =
  'این برگه صرفاً خلاصه خوداظهاری والدین برای تسهیل ویزیت پزشک یا داروساز است و جایگزین معاینه، تشخیص یا نسخه پزشکی نیست. مقادیر خالی به‌معنای «نامشخص / نیازمند بررسی» هستند و پیش از تجویز باید دوباره تأیید شوند.';

const G6PD_KEYWORDS = [
  'فاویسم',
  'فاویزم',
  'g6pd',
  'g-6-pd',
  'favism',
  'باقلا',
  'گلوکز ۶ فسفات',
  'گلوکز 6 فسفات',
];

const UNKNOWN_ALLERGY_TOKENS = new Set([
  '',
  '-',
  '—',
  'ثبت نشده',
  'ثبت‌نشده',
  'نامشخص',
  'نمیدانم',
  'نمی‌دانم',
  'بررسی نشده',
  'unknown',
  'n/a',
  'na',
]);

const NONE_ALLERGY_TOKENS = new Set([
  'ندارد',
  'نداریم',
  'خیر',
  'هیچ',
  'هیچکدام',
  'هیچ‌کدام',
  'حساسیت ندارد',
  'بدون حساسیت',
  'موردی ندارد',
  'none',
  'no',
  'nkda',
  'nka',
  'no known allergies',
  'no known drug allergies',
]);

function normalizeTextForCheck(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ');
}

export function containsG6pdSignal(...texts: Array<string | null | undefined>): boolean {
  const combined = normalizeTextForCheck(texts.filter(Boolean).join(' '));
  return G6PD_KEYWORDS.some((kw) => combined.includes(kw));
}

export function classifyAllergies(rawAllergiesFa?: string | null): {
  status: AllergyWarningStatus;
  items: string[];
} {
  const trimmed = (rawAllergiesFa ?? '').trim();
  const normalized = normalizeTextForCheck(trimmed);
  if (UNKNOWN_ALLERGY_TOKENS.has(normalized)) {
    return { status: 'unknown_verify', items: [] };
  }
  if (NONE_ALLERGY_TOKENS.has(normalized)) {
    return { status: 'none_reported', items: [] };
  }
  const items = Array.from(
    new Set(
      trimmed
        .split(/[،,;؛/+\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
  if (items.length === 0) return { status: 'unknown_verify', items: [] };
  return { status: 'reported', items };
}

function formatGeneratedAtFa(nowMs: number): string {
  const d = new Date(nowMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return toPersianDigits(
    `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} · ${pad(d.getHours())}:${pad(d.getMinutes())}`,
  );
}

export function buildClinicalVisitSheet(input: {
  profile: ChildProfile;
  g6pdStatus: ChildG6pdStatus;
  timelineSnapshot: FeverDoseTimelineSnapshot;
  treatmentPlan?: PediatricTreatmentPlan | null;
  growthMeasurements?: GrowthMeasurementEntry[];
  vaccineBirthDateEpochMs?: number | null;
  recentSyrupScans?: SavedSyrupScan[];
  recentLabReviews?: SavedLabReviewRecord[];
  recentVisitDrafts?: SavedVisitDraft[];
  nowMs?: number;
}): ClinicalVisitSheetData {
  const nowMs = input.nowMs ?? Date.now();
  const generatedAtLabelFa = formatGeneratedAtFa(nowMs);
  const { profile, timelineSnapshot } = input;
  const growthList = input.growthMeasurements ?? [];

  const childAliasFa = profile.aliasFa?.trim() || 'نامشخص (ثبت‌نشده)';
  const ageRes = resolveClinicalAge(profile, input.vaccineBirthDateEpochMs ?? null, nowMs);
  const ageBandMeta = AGE_BANDS.find((b) => b.id === profile.ageBand);
  const ageDisplayFa =
    ageRes.status === 'known' && ageRes.ageMonths !== null
      ? ageRes.ageMonths >= 24
        ? `${toPersianDigits(String(Math.floor(ageRes.ageMonths / 12)))} سال${
            ageRes.ageMonths % 12 > 0
              ? ` و ${toPersianDigits(String(ageRes.ageMonths % 12))} ماه`
              : ''
          }`
        : `${toPersianDigits(String(ageRes.ageMonths))} ماه`
      : profile.birthDateOrAgeFa?.trim()
        ? toPersianDigits(profile.birthDateOrAgeFa.trim())
        : ageBandMeta
          ? `${ageBandMeta.labelFa} (${ageBandMeta.rangeMonthsText})`
          : 'نامشخص — نیازمند بررسی';

  // ManoStore prepends new measurements at index 0 (newest-first).
  const latestWeight = growthList.find((g) => g.metricId === 'weight_for_age');
  const latestHeight = growthList.find((g) => g.metricId === 'height_for_age');
  const latestHeadCirc = growthList.find(
    (g) => String(g.metricId) === 'head_circumference_for_age',
  );

  const weightDisplayFa = profile.weightKgText?.trim()
    ? `${toPersianDigits(profile.weightKgText.trim())} کیلوگرم`
    : latestWeight
      ? `${toPersianDigits(String(latestWeight.measuredValue))} کیلوگرم (${latestWeight.recordedAtLabelFa})`
      : 'نامشخص — نیازمند توزین';

  const heightDisplayFa = latestHeight
    ? `${toPersianDigits(String(latestHeight.measuredValue))} سانتی‌متر (${latestHeight.recordedAtLabelFa})`
    : 'نامشخص';

  const headCircumferenceDisplayFa = latestHeadCirc
    ? `${toPersianDigits(String(latestHeadCirc.measuredValue))} سانتی‌متر (${latestHeadCirc.recordedAtLabelFa})`
    : 'ثبت نشده';

  const g6pdSignalInText = containsG6pdSignal(
    profile.allergiesFa,
    profile.currentMedsFa,
    profile.pastMedicalHistoryFa,
  );
  const g6pdStatusEffective: ChildG6pdStatus =
    input.g6pdStatus === 'confirmed_deficient' || g6pdSignalInText
      ? 'confirmed_deficient'
      : input.g6pdStatus;
  const g6pdAutoDetectedFromText =
    input.g6pdStatus !== 'confirmed_deficient' && g6pdSignalInText;

  const g6pdBadge: ClinicalWarningBadge =
    g6pdStatusEffective === 'confirmed_deficient'
      ? {
          codeEn: 'G6PD ALERT',
          titleFa: 'هشدار حیاتی فاویسم (کمبود آنزیم G6PD)',
          detailFa: g6pdAutoDetectedFromText
            ? 'در سوابق کودک نشانه فاویسم/G6PD ثبت شده است. داروهای همولیززا ممنوع‌اند؛ پیش از هر تجویز بررسی شود.'
            : 'کودک مبتلا به فاویسم (کمبود G6PD) است. پیش از تجویز هر دارو یا مکمل، ایمنی همولیز بررسی شود.',
          tone: 'critical_danger',
          itemsFa: ['تأیید ایمنی همولیز پیش از تجویز', 'پرهیز از داروهای اکسیدان ممنوع'],
        }
      : g6pdStatusEffective === 'none_reported'
        ? {
            codeEn: 'G6PD SELF-REPORT',
            titleFa: 'فاویسم (G6PD): توسط والد گزارش نشده',
            detailFa: 'والدین ابتلا به فاویسم گزارش نکرده‌اند؛ در صورت نیاز بالینی به‌صورت حضوری تأیید شود.',
            tone: 'neutral_self_reported',
            itemsFa: [],
          }
        : {
            codeEn: 'G6PD UNKNOWN',
            titleFa: 'وضعیت فاویسم (G6PD): نامشخص',
            detailFa: 'وضعیت فاویسم در پرونده ثبت نشده است؛ پیش از تجویز داروهای حساس از والدین استعلام شود.',
            tone: 'caution_verify',
            itemsFa: [],
          };

  const allergy = classifyAllergies(profile.allergiesFa);
  const allergyBadge: ClinicalWarningBadge =
    allergy.status === 'reported'
      ? {
          codeEn: 'ALLERGY ALERT',
          titleFa: 'حساسیت دارویی / غذایی گزارش‌شده',
          detailFa: 'پیش از تجویز دارو یا مکمل، موارد حساسیت ثبت‌شده زیر باید با والدین تأیید شود:',
          tone: 'critical_danger',
          itemsFa: allergy.items,
        }
      : allergy.status === 'none_reported'
        ? {
            codeEn: 'ALLERGY SELF-REPORT',
            titleFa: 'حساسیت شناخته‌شده: گزارش نشده',
            detailFa: 'طبق خوداظهاری والدین موردی ثبت نشده است؛ پیش از تجویز مجدداً بررسی شود.',
            tone: 'neutral_self_reported',
            itemsFa: [],
          }
        : {
            codeEn: 'ALLERGY UNKNOWN',
            titleFa: 'وضعیت حساسیت دارویی: نامشخص',
            detailFa: 'فهرست حساسیت‌ها تکمیل نشده است؛ نبود متن به معنی نداشتن حساسیت نیست.',
            tone: 'caution_verify',
            itemsFa: [],
          };

  const latestTemp = timelineSnapshot.tempPoints.slice(-1)[0] ?? null;
  const isUnder3m =
    (ageRes.status === 'known' && ageRes.ageMonths !== null && ageRes.ageMonths < 3) ||
    (ageRes.status !== 'known' && profile.ageBand === 'NEWBORN');
  let activeRedFlagTitleFa: string | null = null;
  let activeRedFlagBodyFa: string | null = null;
  if (latestTemp && isUnder3m && latestTemp.tempCelsius >= 38.0) {
    activeRedFlagTitleFa = 'هشدار فوری تب در نوزاد زیر ۳ ماه';
    activeRedFlagBodyFa = `دمای ${toPersianDigits(formatTempC(latestTemp.tempCelsius))} در نوزاد زیر ۳ ماه نیازمند ارزیابی فوری اورژانس بیمارستان یا پزشک است.`;
  } else if (latestTemp && latestTemp.tempCelsius > 39.0) {
    activeRedFlagTitleFa = `هشدار تب بالا (${toPersianDigits(formatTempC(latestTemp.tempCelsius))})`;
    activeRedFlagBodyFa = 'ثبت دمای بالای ۳۹ درجه نیازمند پایش علائم خطر (بی‌حالی، تنگی نفس، تشنج، کاهش ادرار) و مراجعه یا مشورت فوری با پزشک است.';
  }

  const latestFeverFa = latestTemp
    ? `${toPersianDigits(formatTempC(latestTemp.tempCelsius))} در ساعت ${toPersianDigits(latestTemp.timeLabelFa || formatHourMinute(latestTemp.timestampMs))} (${latestTemp.siteFa})`
    : 'در ۲۴ ساعت اخیر دمایی ثبت نشده است';
  const peakFever24hFa =
    timelineSnapshot.peakTemp24h !== null
      ? toPersianDigits(formatTempC(timelineSnapshot.peakTemp24h))
      : null;

  const recentDoseLinesFa = [...timelineSnapshot.dosePoints]
    .sort((a, b) => b.timestampMs - a.timestampMs)
    .slice(0, 8)
    .map(
      (d) =>
        `${d.medicationNameFa} · ${toPersianDigits(d.volumeMlText)} · ساعت ${toPersianDigits(d.givenAtLabelFa || formatHourMinute(d.timestampMs))}`,
    );

  const acetCount = timelineSnapshot.acetaminophenStatus.dosesLast24h;
  const ibuCount = timelineSnapshot.ibuprofenStatus.dosesLast24h;
  const antipyreticCountSummaryFa =
    timelineSnapshot.dosePoints.length > 0
      ? `مجموع ۲۴ ساعت اخیر: ${toPersianDigits(String(timelineSnapshot.dosePoints.length))} نوبت (استامینوفن: ${toPersianDigits(String(acetCount))} · ایبوپروفن: ${toPersianDigits(String(ibuCount))})`
      : null;

  const currentMedsFa = profile.currentMedsFa?.trim() || 'ثبت نشده (پیش از تجویز استعلام شود)';

  const treatmentPlanLinesFa = (input.treatmentPlan?.medications ?? []).map(
    (m) => `${m.nameWithStrengthFa} — ${m.doseAmountFa} (${m.scheduleLabelFa})`,
  );

  const growthSummaryLinesFa = growthList
    .slice(0, 5)
    .map((g) => {
      const metricLabel =
        g.metricId === 'weight_for_age'
          ? 'وزن'
          : String(g.metricId) === 'head_circumference_for_age'
            ? 'دور سر'
            : 'قد';
      const unit = g.metricId === 'weight_for_age' ? 'kg' : 'cm';
      return `${metricLabel}: ${toPersianDigits(String(g.measuredValue))} ${unit} (سن ${toPersianDigits(String(g.ageMonths))} ماه · صدک ${toPersianDigits(String(Math.round(g.percentile)))} · ${g.bandLabelFa})`;
    });

  const syrupScanLinesFa = [...(input.recentSyrupScans ?? [])]
    .slice(0, 5)
    .map(
      (s) =>
        `${s.detectedDrugNameFa} (${toPersianDigits(String(s.mgAmount))}mg/${toPersianDigits(String(s.perMlAmount))}mL) · ${s.parentVerified ? 'تأیید والد' : 'نیازمند تطبیق'}`,
    );

  const labSummaryLinesFa = [...(input.recentLabReviews ?? [])]
    .slice(0, 5)
    .map((l) => `${l.panelTitleFa} (${toPersianDigits(l.labDateFa || l.createdAtLabelFa)}): ${l.headlineFa}`);

  const consultationNoteLinesFa = [...(input.recentVisitDrafts ?? [])]
    .slice(0, 4)
    .map((d) => `${d.titleFa}: ${d.draftTextFa.slice(0, 180)}${d.draftTextFa.length > 180 ? '…' : ''}`);

  const identityFields: VisitSheetKeyValue[] = [
    { labelFa: 'نام مستعار کودک', valueFa: childAliasFa },
    { labelFa: 'سن / رده سنی', valueFa: ageDisplayFa },
    { labelFa: 'وزن ثبت‌شده', valueFa: weightDisplayFa },
    { labelFa: 'قد ثبت‌شده', valueFa: heightDisplayFa },
    { labelFa: 'دور سر ثبت‌شده', valueFa: headCircumferenceDisplayFa },
  ];

  const plainLines = [
    'برگه یکپارچه ویزیت پزشک و داروساز — مانو کید',
    `زمان تهیه: ${generatedAtLabelFa}`,
    `کودک: ${childAliasFa} | سن: ${ageDisplayFa} | وزن: ${weightDisplayFa} | قد: ${heightDisplayFa} | دور سر: ${headCircumferenceDisplayFa}`,
    `فاویسم (G6PD): ${g6pdBadge.titleFa}`,
    `حساسیت: ${allergyBadge.titleFa}${allergyBadge.itemsFa.length ? ` (${allergyBadge.itemsFa.join('، ')})` : ''}`,
    activeRedFlagTitleFa ? `هشدار خطر فعال: ${activeRedFlagTitleFa} — ${activeRedFlagBodyFa}` : null,
    `آخرین تب: ${latestFeverFa}${peakFever24hFa ? ` | اوج ۲۴ ساعت: ${peakFever24hFa}` : ''}`,
    antipyreticCountSummaryFa,
    recentDoseLinesFa.length ? `داروهای ۲۴ ساعت اخیر:\n- ${recentDoseLinesFa.join('\n- ')}` : null,
    `داروهای مصرفی فعلی: ${currentMedsFa}`,
    treatmentPlanLinesFa.length ? `برنامه مراقبت فعال:\n- ${treatmentPlanLinesFa.join('\n- ')}` : null,
    growthSummaryLinesFa.length ? `خلاصه رشد WHO:\n- ${growthSummaryLinesFa.join('\n- ')}` : null,
    syrupScanLinesFa.length ? `اسکن‌های اخیر شربت:\n- ${syrupScanLinesFa.join('\n- ')}` : null,
    labSummaryLinesFa.length ? `مرور آزمایش‌های اخیر:\n- ${labSummaryLinesFa.join('\n- ')}` : null,
    consultationNoteLinesFa.length ? `یادداشت‌ها و پیش‌نویس ویزیت:\n- ${consultationNoteLinesFa.join('\n- ')}` : null,
    `سلب مسئولیت: ${CLINICAL_VISIT_DISCLAIMER_FA}`,
  ].filter(Boolean) as string[];

  const printableDocument: PrintableClinicalDocument = {
    titleFa: 'برگه یکپارچه ویزیت پزشک و داروساز',
    subtitleFa: 'خلاصه خوداظهاری والدین برای مرور سریع بالینی (بدون تشخیص یا تجویز خودکار)',
    badgeFa: g6pdStatusEffective === 'confirmed_deficient' ? 'هشدار G6PD فعال' : 'مرور بالینی',
    childSummaryFa: `${childAliasFa} · ${ageDisplayFa} · وزن: ${weightDisplayFa}`,
    generatedAtFa: generatedAtLabelFa,
    metaPairs: identityFields,
    sections: [
      ...(activeRedFlagTitleFa && activeRedFlagBodyFa
        ? [{ headingFa: activeRedFlagTitleFa, linesFa: [activeRedFlagBodyFa], tone: 'danger' as const }]
        : []),
      {
        headingFa: 'هشدارهای ایمنی پایه (G6PD و حساسیت)',
        linesFa: [
          `${g6pdBadge.titleFa}: ${g6pdBadge.detailFa}`,
          `${allergyBadge.titleFa}: ${allergyBadge.detailFa}${
            allergyBadge.itemsFa.length ? ` (${allergyBadge.itemsFa.join('، ')})` : ''
          }`,
        ],
        tone:
          g6pdBadge.tone === 'critical_danger' || allergyBadge.tone === 'critical_danger'
            ? 'danger'
            : 'info',
      },
      {
        headingFa: 'پایش ۲۴ ساعته تب و داروها',
        linesFa: [
          `آخرین تب: ${latestFeverFa}`,
          ...(peakFever24hFa ? [`اوج دمای ۲۴ ساعت گذشته: ${peakFever24hFa}`] : []),
          ...(antipyreticCountSummaryFa ? [antipyreticCountSummaryFa] : []),
          ...(recentDoseLinesFa.length ? recentDoseLinesFa : ['نوبت دارویی در ۲۴ ساعت اخیر ثبت نشده است.']),
        ],
        tone: 'default',
      },
      {
        headingFa: 'داروهای فعلی و برنامه مراقبت',
        linesFa: [
          `داروهای مصرفی فعلی: ${currentMedsFa}`,
          ...(treatmentPlanLinesFa.length ? treatmentPlanLinesFa : ['برنامه درمانی فعالی ثبت نشده است.']),
        ],
        tone: 'default',
      },
      ...(growthSummaryLinesFa.length
        ? [{ headingFa: 'خلاصه رشد (WHO)', linesFa: growthSummaryLinesFa, tone: 'info' as const }]
        : []),
      ...(syrupScanLinesFa.length
        ? [{ headingFa: 'اسکن‌های اخیر برچسب شربت', linesFa: syrupScanLinesFa, tone: 'default' as const }]
        : []),
      ...(labSummaryLinesFa.length
        ? [{ headingFa: 'خلاصه آزمایش‌های ثبت‌شده', linesFa: labSummaryLinesFa, tone: 'default' as const }]
        : []),
      ...(consultationNoteLinesFa.length
        ? [{ headingFa: 'پیش‌نویس پرسش‌ها و یادداشت‌های ویزیت', linesFa: consultationNoteLinesFa, tone: 'default' as const }]
        : []),
    ],
    disclaimerFa: CLINICAL_VISIT_DISCLAIMER_FA,
  };

  return {
    generatedAtLabelFa,
    childAliasFa,
    ageDisplayFa,
    weightDisplayFa,
    heightDisplayFa,
    headCircumferenceDisplayFa,
    identityFields,
    g6pdStatusEffective,
    g6pdAutoDetectedFromText,
    g6pdBadge,
    allergyStatus: allergy.status,
    allergyBadge,
    activeRedFlagTitleFa,
    activeRedFlagBodyFa,
    latestFeverFa,
    peakFever24hFa,
    recentDoseLinesFa,
    antipyreticCountSummaryFa,
    currentMedsFa,
    treatmentPlanLinesFa,
    growthSummaryLinesFa,
    syrupScanLinesFa,
    labSummaryLinesFa,
    consultationNoteLinesFa,
    disclaimerFa: CLINICAL_VISIT_DISCLAIMER_FA,
    plainTextFa: plainLines.join('\n'),
    printableDocument,
  };
}
