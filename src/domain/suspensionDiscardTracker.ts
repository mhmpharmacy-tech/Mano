export type SuspensionStorageMode = 'fridge' | 'room';

export type SuspensionBottleStatus = 'active' | 'expiring_soon' | 'expiring_today' | 'expired';

export interface JalaliDate {
  year: number;
  month: number;
  day: number;
}

export interface TrackedSuspensionBottle {
  id: string;
  drugNameFa: string;
  mixedAtEpochMs: number;
  shelfLifeDays: number;
  storageMode: SuspensionStorageMode;
  leafletConfirmed: boolean;
  checklistCompleted: boolean;
}

export interface SuspensionBottleEvaluation {
  bottle: TrackedSuspensionBottle;
  mixedJalali: JalaliDate;
  discardJalali: JalaliDate;
  mixedJalaliFa: string;
  discardJalaliFa: string;
  elapsedDays: number;
  remainingDays: number;
  progressFraction: number;
  status: SuspensionBottleStatus;
  statusBadgeFa: string;
  countdownLabelFa: string;
  guidanceFa: string;
  storageBadgeFa: string;
}

export const SUSPENSION_TRACKER_STORAGE_KEY = 'mano_tracked_suspensions_v1';

export const ALLOWED_SHELF_LIFE_DAYS = [5, 7, 10, 14] as const;

export const COMMON_SUSPENSION_PRESETS_FA = [
  'آموکسی‌سیلین (سوسپانسیون)',
  'کوآموکسی‌کلاو (سوسپانسیون)',
  'آزیترومایسین (سوسپانسیون)',
  'سفیکسیم (سوسپانسیون)',
  'سفالکسین (سوسپانسیون)',
] as const;

export const MIXED_DAY_OFFSET_OPTIONS = [
  { daysAgo: 0, labelFa: 'امروز' },
  { daysAgo: 1, labelFa: 'دیروز' },
  { daysAgo: 2, labelFa: '۲ روز پیش' },
  { daysAgo: 3, labelFa: '۳ روز پیش' },
] as const;

export const RECONSTITUTION_CHECKLIST_STEPS_FA = [
  'نوع و مقدار مایع لازم از دستور همان بسته با داروساز تطبیق داده شده است.',
  'روش آماده‌سازی همان فرآورده بررسی شده است؛ به سوسپانسیون آماده دوباره آب اضافه نشده است.',
  'روش تکان دادن در صورت نیاز و وسیله اندازه‌گیری مطابق دستور همان فرآورده بررسی شده است.',
] as const;

const DAY_MS = 86_400_000;

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

const JALALI_MONTH_NAMES_FA = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

/**
 * Deterministic Gregorian-to-Jalali calendar conversion (Kazimierz Borkowski algorithm).
 * Works fully offline without Intl or locale runtime discrepancies.
 */
export function gregorianToJalali(gyInput: number, gm: number, gd: number): JalaliDate {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy = gyInput;
  let jy: number;
  if (gy > 1600) {
    jy = 979;
    gy -= 1600;
  } else {
    jy = 0;
    gy -= 621;
  }
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gd +
    gdm[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { year: jy, month: jm, day: jd };
}

export function formatJalaliLongFa(date: JalaliDate): string {
  const monthName = JALALI_MONTH_NAMES_FA[date.month - 1] ?? String(date.month);
  return `${toPersianDigits(date.day)} ${monthName} ${toPersianDigits(date.year)}`;
}

export function formatJalaliNumericFa(date: JalaliDate): string {
  const mm = String(date.month).padStart(2, '0');
  const dd = String(date.day).padStart(2, '0');
  return toPersianDigits(`${date.year}/${mm}/${dd}`);
}

function localCalendarDayNumber(epochMs: number): number {
  const d = new Date(epochMs);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}

function addLocalCalendarDays(epochMs: number, deltaDays: number): Date {
  const base = new Date(epochMs);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays, 12, 0, 0, 0);
}

export function epochFromDaysAgo(daysAgo: number, nowMs: number = Date.now()): number {
  const safeOffset = Math.max(0, Math.min(30, Math.trunc(daysAgo)));
  return addLocalCalendarDays(nowMs, -safeOffset).getTime();
}

export interface CreateTrackedSuspensionInput {
  drugNameFa: string;
  mixedAtEpochMs: number;
  shelfLifeDays: number;
  storageMode: SuspensionStorageMode;
  leafletConfirmed: boolean;
  checklistCompleted: boolean;
  id?: string;
}

export function createTrackedSuspensionBottle(
  input: CreateTrackedSuspensionInput,
): TrackedSuspensionBottle | null {
  const trimmedName = input.drugNameFa.trim().slice(0, 80);
  if (!trimmedName) return null;
  if (input.leafletConfirmed !== true) return null;
  const safeShelfDays = input.shelfLifeDays;
  if (!Number.isInteger(safeShelfDays) || safeShelfDays < 1 || safeShelfDays > 30) {
    return null;
  }
  if (!Number.isFinite(input.mixedAtEpochMs) || input.mixedAtEpochMs <= 0) {
    return null;
  }
  if (input.storageMode !== 'fridge' && input.storageMode !== 'room') return null;
  const id =
    input.id?.trim() ||
    `susp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    drugNameFa: trimmedName,
    mixedAtEpochMs: input.mixedAtEpochMs,
    shelfLifeDays: safeShelfDays,
    storageMode: input.storageMode,
    leafletConfirmed: true,
    checklistCompleted: Boolean(input.checklistCompleted),
  };
}

export function evaluateSuspensionBottle(
  bottle: TrackedSuspensionBottle,
  nowMs: number = Date.now(),
): SuspensionBottleEvaluation {
  const mixedDate = new Date(bottle.mixedAtEpochMs);
  const discardDate = addLocalCalendarDays(bottle.mixedAtEpochMs, bottle.shelfLifeDays);
  const mixedJalali = gregorianToJalali(
    mixedDate.getFullYear(),
    mixedDate.getMonth() + 1,
    mixedDate.getDate(),
  );
  const discardJalali = gregorianToJalali(
    discardDate.getFullYear(),
    discardDate.getMonth() + 1,
    discardDate.getDate(),
  );

  const elapsedDays = Math.max(
    0,
    localCalendarDayNumber(nowMs) - localCalendarDayNumber(bottle.mixedAtEpochMs),
  );
  const remainingDays = bottle.shelfLifeDays - elapsedDays;
  const progressFraction = Math.min(1, Math.max(0, elapsedDays / Math.max(1, bottle.shelfLifeDays)));

  let status: SuspensionBottleStatus;
  let statusBadgeFa: string;
  let countdownLabelFa: string;
  let guidanceFa: string;

  if (remainingDays < 0) {
    status = 'expired';
    statusBadgeFa = 'منقضی شده — دور بریزید';
    countdownLabelFa = `${toPersianDigits(Math.abs(remainingDays))} روز از مهلت دورریزی گذشته است`;
    guidanceFa =
      'مهلت مصرف این سوسپانسیون طبق بروشور به پایان رسیده است. نوبت جدید ندهید، باقیمانده شیشه را دور بریزید و در صورت ناتمام بودن دوره با پزشک یا داروساز مشورت کنید.';
  } else if (remainingDays === 0) {
    status = 'expiring_today';
    statusBadgeFa = 'تاریخ ثبت‌شده دورریزی';
    countdownLabelFa = 'امروز تاریخ محاسبه‌شده دورریزی است';
    guidanceFa =
      'مهلت دقیق ممکن است پیش از پایان امروز تمام شود؛ پیش از مصرف بعدی با داروساز تطبیق دهید. ظاهر و بو اعتبار دارو را ثابت نمی‌کند.';
  } else if (remainingDays === 1) {
    status = 'expiring_soon';
    statusBadgeFa = '۱ روز باقی‌مانده';
    countdownLabelFa = 'فردا تاریخ دورریزی است (۱ روز باقی‌مانده)';
    guidanceFa =
      'مهلت دقیق و روش مصرف را طبق دستور همان فرآورده بررسی کنید؛ تا پایان فردا اعتبار دارو تضمین نمی‌شود.';
  } else {
    status = 'active';
    statusBadgeFa = 'پیش از تاریخ ثبت‌شده';
    countdownLabelFa = `${toPersianDigits(remainingDays)} روز تا تاریخ دورریزی باقی است`;
    guidanceFa =
      'مطابق شرایط نگهداری بروشور بسته ایرانی نگهداری شود و دوز فقط با سرنگ دهانی میلی‌لیتری داده شود.';
  }

  const storageBadgeFa =
    bottle.storageMode === 'fridge'
      ? 'یخچال (مطابق دمای درج‌شده روی همان بسته)'
      : 'نگهداری در دمای اتاق (مطابق بروشور بسته ایرانی)';

  return {
    bottle,
    mixedJalali,
    discardJalali,
    mixedJalaliFa: formatJalaliLongFa(mixedJalali),
    discardJalaliFa: formatJalaliLongFa(discardJalali),
    elapsedDays,
    remainingDays,
    progressFraction,
    status,
    statusBadgeFa,
    countdownLabelFa,
    guidanceFa,
    storageBadgeFa,
  };
}

export function loadTrackedSuspensions(): TrackedSuspensionBottle[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(SUSPENSION_TRACKER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) =>
        item && typeof item === 'object'
          ? createTrackedSuspensionBottle({
              id: typeof item.id === 'string' ? item.id : undefined,
              drugNameFa: typeof item.drugNameFa === 'string' ? item.drugNameFa : '',
              mixedAtEpochMs: Number(item.mixedAtEpochMs),
              shelfLifeDays: Number(item.shelfLifeDays),
              storageMode: item.storageMode,
              leafletConfirmed: item.leafletConfirmed === true,
              checklistCompleted: Boolean(item.checklistCompleted),
            })
          : null,
      )
      .filter((item): item is TrackedSuspensionBottle => item !== null);
  } catch {
    return [];
  }
}

export function saveTrackedSuspensions(bottles: TrackedSuspensionBottle[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SUSPENSION_TRACKER_STORAGE_KEY, JSON.stringify(bottles));
  } catch {
    // Ignore storage quota or privacy-mode errors safely.
  }
}
