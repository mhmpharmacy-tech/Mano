import type {
  AlertSeverity,
  ChildProfile,
  TimelineTempPoint,
} from './models.ts';
import type { TimelineDosePoint } from './models.ts';
export type { TimelineDosePoint } from './models.ts';
import { clinicalRuleReviewStatus } from './clinicalRuleReview.ts';
import { resolveClinicalAge, shouldShowFeverAlert } from './clinicalAge.ts';
import { toAsciiDigits } from './persianNormalizer.ts';

const HOUR_MS = 3_600_000;
const WINDOW_24H_MS = 24 * HOUR_MS;
export const HIGH_FEVER_ALERT_THRESHOLD_C = 39.0;

// Documentation arithmetic only: never infer a strength from the brand, dose form, or usual dose.
export interface RecordedMassSummary {
  knownMg: number | null;
  knownCount: number;
  unknownCount: number;
}

function normalizeRecordedMassText(raw: string): string {
  return toAsciiDigits(raw).replace(/٫/g, '.').trim().toLowerCase();
}

export function recordedSingleIngredientMassMg(dose: TimelineDosePoint, family: 'acetaminophen' | 'ibuprofen'): number | null {
  const slug = dose.medicationSlug.trim().toLowerCase();
  const name = normalizeRecordedMassText(dose.medicationNameFa);
  // Restrict conversion to explicitly identified single-ingredient records.
  const identityMatches = family === 'acetaminophen'
    ? ['acetaminophen', 'acetaminophen-pediatric'].includes(slug) && /^(?:(?:قطره|شربت|سوسپانسیون) )?استامینوفن(?: کودکان)?$/.test(name)
    : ['ibuprofen', 'ibuprofen-pediatric'].includes(slug) && /^(?:(?:قطره|شربت|سوسپانسیون) )?ایبوپروفن(?: کودکان)?$/.test(name);
  if (!identityMatches) return null;
  const amount = /^(\d+(?:\.\d+)?)\s*(mg|ml)$/.exec(normalizeRecordedMassText(dose.volumeMlText));
  if (!amount) return null;
  const value = Number(amount[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  // New records without explicit label evidence are intentionally unknown; legacy records retain provisional arithmetic.
  if (dose.reportedLiquidLabel === null) return null;
  if (dose.reportedLiquidLabel !== undefined) {
    const label = dose.reportedLiquidLabel;
    if (label.provenance !== 'caregiver-reported' || label.ingredient !== family || !Number.isFinite(label.strengthMg) || !Number.isFinite(label.perMl) || label.strengthMg <= 0 || label.perMl <= 0 || label.strengthMg > Number.MAX_SAFE_INTEGER || label.perMl > Number.MAX_SAFE_INTEGER || amount[2] !== 'ml') return null;
    const raw = normalizeRecordedMassText(dose.dosageFormFa);
    // A second explicit strength must agree; free-text combinations or unparseable names stay unknown.
    const explicit = /^(?:(?:قطره|شربت|سوسپانسیون)\s+)?(\d+(?:\.\d+)?)\s*mg\s*\/\s*(?:(\d+(?:\.\d+)?)\s*)?ml$/.exec(raw);
    if (!/^(قطره|شربت|سوسپانسیون)$/.test(raw) && (!explicit || Number(explicit[1]) !== label.strengthMg || Number(explicit[2] ?? '1') !== label.perMl)) return null;
    const mg = value * label.strengthMg / label.perMl;
    return Number.isFinite(mg) && mg > 0 ? mg : null;
  }
  if (amount[2] === 'mg') return value;
  const strength = /^(?:(?:قطره|شربت|سوسپانسیون)\s+)?(\d+(?:\.\d+)?)\s*mg\s*\/\s*(?:(\d+(?:\.\d+)?)\s*)?ml$/.exec(normalizeRecordedMassText(dose.dosageFormFa));
  if (!strength) return null;
  const numerator = Number(strength[1]), denominator = Number(strength[2] ?? '1');
  const mg = value * numerator / denominator;
  return numerator > 0 && denominator > 0 && Number.isFinite(mg) && mg > 0 ? mg : null;
}

export function summarizeRecordedMass(doses: TimelineDosePoint[], family: 'acetaminophen' | 'ibuprofen'): RecordedMassSummary {
  let knownCount = 0, total = 0;
  for (const dose of doses) {
    const mg = recordedSingleIngredientMassMg(dose, family);
    if (mg !== null && Number.isFinite(total + mg)) { total += mg; knownCount++; }
  }
  return { knownMg: knownCount > 0 ? total : null, knownCount, unknownCount: doses.length - knownCount };
}

export function formatRecordedMassFa(summary: RecordedMassSummary): string {
  const amount = summary.knownMg === null ? 'مقدار قابل محاسبه ثبت نشده' : `مجموع بخش قابل محاسبه ثبت‌ها: حدود ${Number(summary.knownMg.toPrecision(6))} mg`;
  return `${amount}؛ ${summary.unknownCount} ثبت با مقدار نامعلوم؛ اطلاعات گزارش‌شده و ناقص، نه تأیید دوز یا کل مصرف واقعی.`;
}

export interface RecordedWeightMassSummary {
  perDose: { id: string; timeLabelFa: string; mgPerKg: number; weightKg: number }[];
  unavailableCount: number;
  totalMgPerKg: number | null;
}
export function summarizeRecordedWeightMass(doses: TimelineDosePoint[], family: 'acetaminophen' | 'ibuprofen'): RecordedWeightMassSummary {
  const perDose: RecordedWeightMassSummary['perDose'] = [];
  let totalMg = 0;
  for (const dose of doses) {
    const label = dose.reportedLiquidLabel;
    const kg = label?.weightAtDoseKg;
    const mg = recordedSingleIngredientMassMg(dose, family);
    if (label?.provenance !== 'caregiver-reported' || typeof kg !== 'number' || !Number.isFinite(kg) || kg < 3 || kg > 40 || mg === null) continue;
    const ratio = mg / kg;
    if (!Number.isFinite(ratio) || ratio <= 0) continue;
    perDose.push({ id: dose.id, timeLabelFa: dose.givenAtLabelFa, mgPerKg: ratio, weightKg: kg });
    totalMg += mg;
  }
  const common = perDose[0]?.weightKg;
  const total = common !== undefined && perDose.length === doses.length && perDose.every(d => d.weightKg === common) && Number.isFinite(totalMg) ? totalMg / common : null;
  return { perDose, unavailableCount: doses.length - perDose.length, totalMgPerKg: total !== null && Number.isFinite(total) && total > 0 ? total : null };
}
export function formatRecordedWeightMassFa(s: RecordedWeightMassSummary): string {
  const perDose = s.perDose.slice(-4).map(d => `${d.timeLabelFa}: حدود ${Number(d.mgPerKg.toPrecision(6))} mg/kg`).join('؛ ');
  const total = s.totalMgPerKg === null ? 'مجموع mg/kg نامعلوم (اطلاعات ناقص یا وزن‌ها متفاوت)' : `مجموع همین ثبت‌ها: حدود ${Number(s.totalMgPerKg.toPrecision(6))} mg/kg`;
  return `${perDose ? perDose + '؛ ' : ''}${total}؛ ${s.unavailableCount} ثبت بدون محاسبه وزنی. محاسبه بر اساس وزن گزارش‌شده هر نوبت؛ نه کل مصرف واقعی یا تأیید ایمنی.`;
}

export interface AntipyreticIntervalStatus {
  recordedWeightMass: RecordedWeightMassSummary;
  recordedMass: RecordedMassSummary;
  medFamilyLabelFa: string;
  medicationKey: 'acetaminophen' | 'ibuprofen';
  minIntervalHours: number;
  maxDoses24h: number;
  dosesLast24h: number;
  minutesSinceLastDose: number | null;
  minutesRemainingSafeInterval: number;
  nextSafeDoseTimeMs: number | null;
  nextSafeDoseTimeLabelFa: string | null;
  lastCaregiverFa: string | null;
  duplicateCaregiverWarningFa: string | null;
  lastDoseSummaryFa: string | null;
  severity: AlertSeverity;
  statusMessageFa: string;
}

export interface FeverDoseTimelineSnapshot {
  windowStartMs: number;
  windowEndMs: number;
  tempPoints: TimelineTempPoint[];
  dosePoints: TimelineDosePoint[];
  latestTempCelsius: number | null;
  peakTemp24h: number | null;
  acetaminophenStatus: AntipyreticIntervalStatus;
  ibuprofenStatus: AntipyreticIntervalStatus;
}

export type TimelineFeedItem =
  | { kind: 'temp'; key: string; timestampMs: number; temp: TimelineTempPoint }
  | { kind: 'dose'; key: string; timestampMs: number; dose: TimelineDosePoint };

export interface HighFeverClinicalAlert {
  triggerTempCelsius: number;
  caregiverFa: string;
  timeLabelFa: string;
  isHighFeverOver39: boolean;
  titleFa: string;
  bodyFa: string;
  checklistFa: string[];
}

export function resolveDoseTimeMs(labelFa: string, recordedAtMs = Date.now()): number | null {
  const ascii = toAsciiDigits(labelFa).trim();
  const match = ascii.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  const d = new Date(recordedAtMs);
  d.setHours(hour, minute, 0, 0);
  if (d.getTime() > recordedAtMs + 60_000) {
    d.setDate(d.getDate() - 1);
  }
  const ms = d.getTime();
  return ms <= recordedAtMs + 60_000 && recordedAtMs - ms < WINDOW_24H_MS ? ms : null;
}

export function isAcetaminophenFamily(dose: TimelineDosePoint): boolean {
  const combined = `${dose.medicationSlug} ${dose.medicationNameFa} ${dose.dosageFormFa}`.toLowerCase();
  return (
    combined.includes('acetaminophen') ||
    combined.includes('paracetamol') ||
    combined.includes('استامینوفن') ||
    combined.includes('otc-cough-cold')
  );
}

export function isIbuprofenFamily(dose: TimelineDosePoint): boolean {
  const combined = `${dose.medicationSlug} ${dose.medicationNameFa} ${dose.dosageFormFa}`.toLowerCase();
  return (
    combined.includes('ibuprofen') ||
    combined.includes('بروفن') ||
    combined.includes('ایبوپروفن')
  );
}

export function formatHourMinute(timestampMs: number): string {
  const d = new Date(timestampMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDurationFa(totalMinutes: number): string {
  const clean = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(clean / 60);
  const m = clean % 60;
  if (h === 0) return `${m} دقیقه`;
  if (m === 0) return `${h} ساعت`;
  return `${h} ساعت و ${m} دقیقه`;
}

export function formatRelativeTimeFa(timestampMs: number, nowMs = Date.now()): string {
  const diffMin = Math.max(0, Math.floor((nowMs - timestampMs) / 60_000));
  return diffMin < 1 ? 'هم‌اکنون' : `${formatDurationFa(diffMin)} پیش`;
}

export function formatTempC(temp: number): string {
  return `${(Math.round(temp * 10) / 10).toFixed(1)}°C`;
}

function evaluateAntipyreticInterval(
  medFamilyLabelFa: string,
  medicationKey: 'acetaminophen' | 'ibuprofen',
  matchingDoses: TimelineDosePoint[],
  minIntervalHours: number,
  maxDoses24h: number,
  nowMs: number,
): AntipyreticIntervalStatus {
  const count = matchingDoses.length;
  const recordedMass = summarizeRecordedMass(matchingDoses, medicationKey);
  const recordedWeightMass = summarizeRecordedWeightMass(matchingDoses, medicationKey);
  const sortedDesc = [...matchingDoses].sort((a, b) => b.timestampMs - a.timestampMs);
  const latest = sortedDesc[0] ?? null;

  if (!latest) {
    return {
      recordedMass,
      recordedWeightMass,
      medFamilyLabelFa,
      medicationKey,
      minIntervalHours,
      maxDoses24h,
      dosesLast24h: 0,
      minutesSinceLastDose: null,
      minutesRemainingSafeInterval: 0,
      nextSafeDoseTimeMs: null,
      nextSafeDoseTimeLabelFa: null,
      lastCaregiverFa: null,
      duplicateCaregiverWarningFa: null,
      lastDoseSummaryFa: null,
      severity: 'info',
      statusMessageFa: `در ۲۴ ساعت گذشته نوبتی ثبت نشده است ؛ نبود ثبت به معنی عدم مصرف نیست.`,
    };
  }

  const elapsedMin = Math.max(0, Math.floor((nowMs - latest.timestampMs) / 60_000));
  const minReqMin = minIntervalHours * 60;
  const remainingMin = Math.max(0, minReqMin - elapsedMin);
  const intervalEndMs = latest.timestampMs + minReqMin * 60_000;
  const lastCaregiverFa = latest.caregiverFa?.trim() || null;
  const summary = `${latest.volumeMlText} در ساعت ${latest.givenAtLabelFa} (${formatDurationFa(elapsedMin)} پیش)`;

  const overlapIndex = sortedDesc.findIndex((dose, index) => index + 1 < sortedDesc.length && dose.timestampMs - sortedDesc[index + 1].timestampMs < minReqMin * 60_000);
  const hasShortOverlap = overlapIndex >= 0;
  const requiresReview = hasShortOverlap || count >= maxDoses24h;
  // Legacy field names: this is an interval end, not dosing authorization.
  const nextSafeDoseTimeMs = !requiresReview && remainingMin > 0 ? intervalEndMs : null;
  const nextSafeDoseTimeLabelFa = nextSafeDoseTimeMs === null ? null : formatHourMinute(nextSafeDoseTimeMs);

  let duplicateCaregiverWarningFa: string | null = null;
  if (hasShortOverlap) {
    const gapMin = Math.max(0, Math.round((sortedDesc[overlapIndex].timestampMs - sortedDesc[overlapIndex + 1].timestampMs) / 60_000));
    duplicateCaregiverWarningFa = `هشدار دوز تکراری بین مراقبان: دو نوبت ${medFamilyLabelFa} با فاصله فقط ${formatDurationFa(gapMin)} (کمتر از ${minIntervalHours} ساعت) ثبت شده است؛ پیش از نوبت بعدی با پزشک یا داروساز هماهنگ کنید.`;
  } else if (nextSafeDoseTimeLabelFa !== null) {
    const whoPart = lastCaregiverFa ? ` توسط «${lastCaregiverFa}»` : '';
    duplicateCaregiverWarningFa = `محافظت دوز تکراری بین مراقبان: آخرین نوبت ${medFamilyLabelFa} در ساعت ${latest.givenAtLabelFa}${whoPart} داده شده است؛ پایان حداقل فاصله ثبت‌شده ساعت ${nextSafeDoseTimeLabelFa} است؛ این زمان مجوز مصرف نیست.`;
  }

  let severity: AlertSeverity = 'info';
  let msg = `حداقل فاصله زمانی سپری شده (${count} از ${maxDoses24h} نوبت ثبت‌شده)؛ ایمنی دوز بررسی نشده است.`;

  if (count >= maxDoses24h) {
    severity = 'danger';
    msg = `هشدار سقف ۲۴ ساعته: ${count} نوبت در ۲۴ ساعت اخیر ثبت شده (سقف رایج ${maxDoses24h} نوبت). پیش از هر دوز جدید با پزشک یا داروساز مشورت کنید.`;
  } else if (hasShortOverlap) {
    severity = 'danger';
    msg = 'فاصله کوتاه میان ثبت‌ها؛ پیش از نوبت دیگر با پزشک یا داروساز هماهنگ کنید.';
  } else if (remainingMin > 0) {
    severity = 'danger';
    msg = `حداقل فاصله ${minIntervalHours} ساعته هنوز کامل نشده! ${formatDurationFa(remainingMin)} تا ساعت ${nextSafeDoseTimeLabelFa} باقی مانده است.`;
  }

  return {
    recordedMass,
    recordedWeightMass,
    medFamilyLabelFa,
    medicationKey,
    minIntervalHours,
    maxDoses24h,
    dosesLast24h: count,
    minutesSinceLastDose: elapsedMin,
    minutesRemainingSafeInterval: remainingMin,
    nextSafeDoseTimeMs,
    nextSafeDoseTimeLabelFa,
    lastCaregiverFa,
    duplicateCaregiverWarningFa,
    lastDoseSummaryFa: summary,
    severity,
    statusMessageFa: msg,
  };
}

export function buildTimelineSnapshot(
  feverLogs: TimelineTempPoint[],
  doseLogs: TimelineDosePoint[],
  nowMs = Date.now(),
): FeverDoseTimelineSnapshot {
  const windowStart = nowMs - WINDOW_24H_MS;

  const allTemps = feverLogs
.filter((t) => t.timestampMs >= windowStart && t.timestampMs <= nowMs + 60_000)
.sort((a, b) => a.timestampMs - b.timestampMs);

  const allDoses = doseLogs
.filter((d) => d.timestampMs >= windowStart && d.timestampMs <= nowMs + 60_000)
.sort((a, b) => a.timestampMs - b.timestampMs);

  const latestTempCelsius = allTemps.length > 0 ? allTemps[allTemps.length - 1].tempCelsius : null;
  const peakTemp24h =
    allTemps.length > 0 ? Math.max(...allTemps.map((t) => t.tempCelsius)) : null;

  return {
    windowStartMs: windowStart,
    windowEndMs: nowMs,
    tempPoints: allTemps,
    dosePoints: allDoses,
    latestTempCelsius,
    peakTemp24h,
    acetaminophenStatus: evaluateAntipyreticInterval(
      'خانواده استامینوفن',
      'acetaminophen',
      allDoses.filter(isAcetaminophenFamily),
      4,
      5,
      nowMs,
    ),
    ibuprofenStatus: evaluateAntipyreticInterval(
      'خانواده ایبوپروفن',
      'ibuprofen',
      allDoses.filter(isIbuprofenFamily),
      6,
      4,
      nowMs,
    ),
  };
}

export function mergedChronologicalEvents(snapshot: FeverDoseTimelineSnapshot): TimelineFeedItem[] {
  const temps: TimelineFeedItem[] = snapshot.tempPoints.map((temp) => ({
    kind: 'temp',
    key: `temp_${temp.id}`,
    timestampMs: temp.timestampMs,
    temp,
  }));
  const doses: TimelineFeedItem[] = snapshot.dosePoints.map((dose) => ({
    kind: 'dose',
    key: `dose_${dose.id}`,
    timestampMs: dose.timestampMs,
    dose,
  }));
  return [...temps, ...doses].sort((a, b) => b.timestampMs - a.timestampMs);
}

export function evaluateHighFeverAlert(
  snapshot: FeverDoseTimelineSnapshot,
  childProfile: ChildProfile | null | undefined,
  birthDateEpochMs?: number | null,
): HighFeverClinicalAlert | null {
  const age = resolveClinicalAge(childProfile, birthDateEpochMs);
  const underThreeMonths = age.status === 'known' && age.ageMonths! < 3;

  const matching = snapshot.tempPoints.filter(
    (t) =>
      shouldShowFeverAlert(t.tempCelsius, age),
  );
  if (matching.length === 0) return null;
  const latestHigh = matching[matching.length - 1];
  const tempStr = formatTempC(latestHigh.tempCelsius);
  const childLabel = childProfile?.aliasFa?.trim() ? `برای ${childProfile.aliasFa.trim()} ` : '';
  const newbornUrgency = underThreeMonths && latestHigh.tempCelsius >= 38.0;

  return {
    triggerTempCelsius: latestHigh.tempCelsius,
    caregiverFa: latestHigh.caregiverFa,
    timeLabelFa: latestHigh.timeLabelFa,
    isHighFeverOver39: latestHigh.tempCelsius > HIGH_FEVER_ALERT_THRESHOLD_C,
    titleFa: newbornUrgency
      ? `هشدار فوری: تب ۳۸ درجه یا بیشتر در شیرخوار زیر ۳ ماه (${tempStr})`
      : age.status !== 'known'
        ? `هشدار تب با سن تأییدنشده (${tempStr})`
      : `هشدار فوری تب بالای ۳۹ درجه (${tempStr}) — مراجعه به پزشک`,
    bodyFa: newbornUrgency
      ? `دمای ثبت‌شده ${childLabel}به ${tempStr} رسیده است. تب ۳۸ درجه یا بیشتر در شیرخوار زیر سه ماه نیازمند ارزیابی فوری حضوری توسط پزشک یا اورژانس است. داروی خودسرانه ندهید.`
      : age.status !== 'known'
        ? 'سن واقعی کودک مشخص نیست یا منابع سن با هم ناسازگارند؛ تب ۳۸ درجه یا بیشتر را برای ارزیابی فوری حضوری با پزشک مطرح کنید و خودسرانه دارو ندهید.'
      : `دمای ثبت‌شده ${childLabel}در ساعت ${latestHigh.timeLabelFa} (توسط ${latestHigh.caregiverFa}) به ${tempStr} رسیده و از آستانه ۳۹.۰°C فراتر رفته است. لطفاً وضعیت کودک را فوری بررسی کرده و برای ویزیت به پزشک یا مرکز درمانی مراجعه کنید.`,
    checklistFa: [
      'در صورت بی‌حالی شدید، خواب‌آلودگی غیرعادی، تنفس تند یا تشنج بلافاصله به نزدیک‌ترین مرکز اورژانس اطفال مراجعه کنید.',
      'در نوزاد زیر ۳ ماه حتی تب ۳۸.۰°C نیازمند ارجاع فوری و اورژانسی است.',
      'از پاشویه با آب یخ یا الکل و دادن خودسرانه آسپیرین اکیداً خودداری کنید.',
      'گزارش ۲۴ ساعته خط زمانی و نوبت داروهای داده‌شده را همراه داشته باشید.',
    ],
  };
}

export function buildDoctorTimelineReportFa(
  snapshot: FeverDoseTimelineSnapshot,
  childProfile: ChildProfile | null | undefined,
): string {
  const lines: string[] = ['گزارش ۲۴ ساعته تب و دارو — مانو کید'];
  if (childProfile) {
    const bandLabel = childProfile.ageBand;
    lines.push(
      `کودک: ${childProfile.aliasFa} (${bandLabel} • وزن: ${childProfile.weightKgText.trim() || 'ثبت‌نشده'} kg)`,
    );
  }
  if (snapshot.peakTemp24h !== null) {
    lines.push(`بالاترین دمای ۲۴ ساعت: ${formatTempC(snapshot.peakTemp24h)}`);
  }
  lines.push(`ثبت‌های دما (${snapshot.tempPoints.length}):`);
  if (snapshot.tempPoints.length === 0) {
    lines.push('• موردی ثبت نشده است');
  } else {
    [...snapshot.tempPoints]
.reverse()
.slice(0, 8)
.forEach((t) => {
        lines.push(`• ${t.timeLabelFa}: ${formatTempC(t.tempCelsius)} (${t.siteFa}) — توسط ${t.caregiverFa}`);
      });
  }
  lines.push(`نوبت‌های دارو (${snapshot.dosePoints.length}):`);
  if (snapshot.dosePoints.length === 0) {
    lines.push('• موردی ثبت نشده است');
  } else {
    [...snapshot.dosePoints]
.reverse()
.slice(0, 8)
.forEach((d) => {
        const notePart = d.noteFa.trim() ? ` (${d.noteFa})` : '';
        lines.push(`• ${d.givenAtLabelFa}: ${d.medicationNameFa} — ${d.volumeMlText}${notePart}`);
      });
  }
  for (const st of [snapshot.acetaminophenStatus, snapshot.ibuprofenStatus]) {
    if (st.dosesLast24h > 0) {
      lines.push(st.medFamilyLabelFa + ': ' + formatRecordedMassFa(st.recordedMass));
      lines.push(st.medFamilyLabelFa + ': ' + formatRecordedWeightMassFa(st.recordedWeightMass));
    }
  }
  lines.push(clinicalRuleReviewStatus().noticeFa);
  return lines.join('\n');
}
