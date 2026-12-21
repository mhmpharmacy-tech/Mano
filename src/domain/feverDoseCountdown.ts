import {
  formatHourMinute,
  isAcetaminophenFamily,
  isIbuprofenFamily,
  type TimelineDosePoint,
} from './feverDoseTimelineEngine.ts';
import { toPersianDigits } from './persianNormalizer.ts';

export type DoseCountdownFamily = 'acetaminophen' | 'ibuprofen' | 'other';

export type DoseCountdownState =
  | 'waiting'
  | 'cap_reached'
  | 'overlap_review'
  | 'elapsed'
  | 'no_recent_log'
  | 'not_tracked';

export interface DoseCountdownEvaluation {
  family: DoseCountdownFamily;
  familyLabelFa: string;
  minIntervalHours: number;
  maxDoses24h: number;
  dosesLast24h: number;
  state: DoseCountdownState;
  remainingMs: number;
  elapsedFraction: number;
  countdownHhMmFa: string;
  countdownHhMmSsFa: string;
  earliestNextTimeMs: number | null;
  earliestNextTimeLabelFa: string | null;
  lastDoseLabelFa: string | null;
  crossFormulationWarningFa: string | null;
  headlineFa: string;
  sublineFa: string;
}

const WINDOW_24H_MS = 24 * 3600 * 1000;

export function resolveCountdownFamily(formulationKeyOrId: string): DoseCountdownFamily {
  const key = formulationKeyOrId.toLowerCase();
  if (key.includes('acetaminophen') || key.includes('paracetamol') || key.includes('استامینوفن')) {
    return 'acetaminophen';
  }
  if (key.includes('ibuprofen') || key.includes('ایبوپروفن') || key.includes('بروفن')) {
    return 'ibuprofen';
  }
  return 'other';
}

export function formatCountdownHhMm(remainingMs: number): string {
  const totalMinutes = Math.max(0, Math.ceil(remainingMs / 60_000));
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatCountdownHhMmSs(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1_000));
  const hh = Math.floor(totalSeconds / 3600);
  const mm = Math.floor((totalSeconds % 3600) / 60);
  const ss = totalSeconds % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function isDifferentFormulation(lastDose: TimelineDosePoint, selectedFormulationLabel: string): boolean {
  const lastText = `${lastDose.medicationSlug} ${lastDose.medicationNameFa} ${lastDose.dosageFormFa}`.toLowerCase();
  const sel = selectedFormulationLabel.toLowerCase();
  const lastIsDrops = lastText.includes('drop') || lastText.includes('قطره');
  const selIsDrops = sel.includes('drop') || sel.includes('قطره');
  const lastIsSyrup = lastText.includes('syrup') || lastText.includes('شربت') || lastText.includes('سوسپانسیون');
  const selIsSyrup = sel.includes('syrup') || sel.includes('شربت') || sel.includes('سوسپانسیون');
  const lastIs160 = lastText.includes('160') || lastText.includes('۱۶۰');
  const selIs160 = sel.includes('160') || sel.includes('۱۶۰');
  const lastIs120 = lastText.includes('120') || lastText.includes('۱۲۰');
  const selIs120 = sel.includes('120') || sel.includes('۱۲۰');

  if (lastIsDrops !== selIsDrops && (lastIsDrops || lastIsSyrup) && (selIsDrops || selIsSyrup)) return true;
  if ((lastIs160 && selIs120) || (lastIs120 && selIs160)) return true;
  return false;
}

export function evaluateDoseCountdown(
  formulationKeyOrId: string,
  selectedFormulationLabel: string,
  doseLogs: TimelineDosePoint[],
  nowMs = Date.now(),
): DoseCountdownEvaluation {
  const family = resolveCountdownFamily(formulationKeyOrId);
  if (family === 'other') {
    return {
      family,
      familyLabelFa: 'این فرآورده',
      minIntervalHours: 0,
      maxDoses24h: 0,
      dosesLast24h: 0,
      state: 'not_tracked',
      remainingMs: 0,
      elapsedFraction: 0,
      countdownHhMmFa: toPersianDigits('00:00'),
      countdownHhMmSsFa: toPersianDigits('00:00:00'),
      earliestNextTimeMs: null,
      earliestNextTimeLabelFa: null,
      lastDoseLabelFa: null,
      crossFormulationWarningFa: null,
      headlineFa: 'شمارشگر فاصله دوز برای خانواده استامینوفن و ایبوپروفن فعال است',
      sublineFa: 'زمان مصرف این فرآورده را مطابق برچسب و دستور پزشک یا داروساز بررسی کنید.',
    };
  }

  const isAcet = family === 'acetaminophen';
  const minIntervalHours = isAcet ? 4 : 6;
  const maxDoses24h = isAcet ? 5 : 4;
  const familyLabelFa = isAcet ? 'استامینوفن' : 'ایبوپروفن';
  const minIntervalMs = minIntervalHours * 3600 * 1000;
  const cutoff24h = nowMs - WINDOW_24H_MS;

  const matching = doseLogs
    .filter((d) => d.timestampMs >= cutoff24h && d.timestampMs <= nowMs + 60_000)
    .filter((d) => (isAcet ? isAcetaminophenFamily(d) : isIbuprofenFamily(d)))
    .sort((a, b) => b.timestampMs - a.timestampMs);

  if (matching.length === 0) {
    return {
      family,
      familyLabelFa,
      minIntervalHours,
      maxDoses24h,
      dosesLast24h: 0,
      state: 'no_recent_log',
      remainingMs: 0,
      elapsedFraction: 1,
      countdownHhMmFa: toPersianDigits('00:00'),
      countdownHhMmSsFa: toPersianDigits('00:00:00'),
      earliestNextTimeMs: null,
      earliestNextTimeLabelFa: null,
      lastDoseLabelFa: null,
      crossFormulationWarningFa: null,
      headlineFa: `نوبتی از ${familyLabelFa} در ۲۴ ساعت اخیر ثبت نشده است`,
      sublineFa: `حداقل فاصله استاندارد رایج: ${toPersianDigits(String(minIntervalHours))} ساعت. نبود ثبت به معنی مصرف‌نشدن نیست.`,
    };
  }

  const latest = matching[0];
  const lastDoseLabelFa = `${latest.medicationNameFa} · ساعت ${latest.givenAtLabelFa || formatHourMinute(latest.timestampMs)}`;
  const elapsedMs = Math.max(0, nowMs - latest.timestampMs);
  const remainingMs = Math.max(0, minIntervalMs - elapsedMs);
  const elapsedFraction = Math.min(1, Math.max(0, elapsedMs / minIntervalMs));
  const earliestNextTimeMs = latest.timestampMs + minIntervalMs;
  const earliestNextTimeLabelFa = toPersianDigits(formatHourMinute(earliestNextTimeMs));

  const hasShortOverlap = matching.some(
    (dose, i) => i + 1 < matching.length && dose.timestampMs - matching[i + 1].timestampMs < minIntervalMs,
  );

  const crossFormulationWarningFa =
    remainingMs > 0 && isDifferentFormulation(latest, `${formulationKeyOrId} ${selectedFormulationLabel}`)
      ? `هشدار تداخل غلظت/فرم دارو: آخرین نوبت ${familyLabelFa} با فرم/غلظت متفاوت (${latest.medicationNameFa}) در ساعت ${latest.givenAtLabelFa || formatHourMinute(latest.timestampMs)} ثبت شده است. هر دو فرم از یک ماده مؤثره محسوب می‌شوند و نباید هم‌زمان یا پیش از پایان فاصله ${toPersianDigits(String(minIntervalHours))} ساعته مصرف شوند.`
      : null;

  if (matching.length >= maxDoses24h) {
    return {
      family,
      familyLabelFa,
      minIntervalHours,
      maxDoses24h,
      dosesLast24h: matching.length,
      state: 'cap_reached',
      remainingMs,
      elapsedFraction,
      countdownHhMmFa: toPersianDigits(formatCountdownHhMm(remainingMs)),
      countdownHhMmSsFa: toPersianDigits(formatCountdownHhMmSs(remainingMs)),
      earliestNextTimeMs: null,
      earliestNextTimeLabelFa: null,
      lastDoseLabelFa,
      crossFormulationWarningFa,
      headlineFa: `سقف ۲۴ ساعته ${familyLabelFa} پر شده است (${toPersianDigits(String(matching.length))} از ${toPersianDigits(String(maxDoses24h))})`,
      sublineFa: 'پیش از هر نوبت جدید حتماً با پزشک یا داروساز مشورت کنید.',
    };
  }

  if (hasShortOverlap) {
    return {
      family,
      familyLabelFa,
      minIntervalHours,
      maxDoses24h,
      dosesLast24h: matching.length,
      state: 'overlap_review',
      remainingMs,
      elapsedFraction,
      countdownHhMmFa: toPersianDigits(formatCountdownHhMm(remainingMs)),
      countdownHhMmSsFa: toPersianDigits(formatCountdownHhMmSs(remainingMs)),
      earliestNextTimeMs: null,
      earliestNextTimeLabelFa: null,
      lastDoseLabelFa,
      crossFormulationWarningFa,
      headlineFa: `فاصله کوتاه میان نوبت‌های ثبت‌شده ${familyLabelFa}`,
      sublineFa: `بین دو نوبت اخیر کمتر از ${toPersianDigits(String(minIntervalHours))} ساعت فاصله ثبت شده است؛ پیش از نوبت بعدی با داروساز هماهنگ کنید.`,
    };
  }

  if (remainingMs > 0) {
    return {
      family,
      familyLabelFa,
      minIntervalHours,
      maxDoses24h,
      dosesLast24h: matching.length,
      state: 'waiting',
      remainingMs,
      elapsedFraction,
      countdownHhMmFa: toPersianDigits(formatCountdownHhMm(remainingMs)),
      countdownHhMmSsFa: toPersianDigits(formatCountdownHhMmSs(remainingMs)),
      earliestNextTimeMs,
      earliestNextTimeLabelFa,
      lastDoseLabelFa,
      crossFormulationWarningFa,
      headlineFa: `${toPersianDigits(formatCountdownHhMm(remainingMs))} تا پایان حداقل فاصله ${toPersianDigits(String(minIntervalHours))} ساعته`,
      sublineFa: `زودترین زمان پایان فاصله ثبت‌شده: ساعت ${earliestNextTimeLabelFa} (این شمارشگر مجوز مصرف نیست).`,
    };
  }

  return {
    family,
    familyLabelFa,
    minIntervalHours,
    maxDoses24h,
    dosesLast24h: matching.length,
    state: 'elapsed',
    remainingMs: 0,
    elapsedFraction: 1,
    countdownHhMmFa: toPersianDigits('00:00'),
    countdownHhMmSsFa: toPersianDigits('00:00:00'),
    earliestNextTimeMs: null,
    earliestNextTimeLabelFa: null,
    lastDoseLabelFa,
    crossFormulationWarningFa: null,
    headlineFa: `حداقل فاصله ${toPersianDigits(String(minIntervalHours))} ساعته ${familyLabelFa} سپری شده است`,
    sublineFa: `تعداد ثبت ۲۴ ساعته: ${toPersianDigits(String(matching.length))} از ${toPersianDigits(String(maxDoses24h))} نوبت. پیش از هر نوبت نیاز کودک و برچسب بطری را بررسی کنید.`,
  };
}
