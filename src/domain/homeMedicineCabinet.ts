import {
  gregorianToJalali,
  toPersianDigits,
} from './suspensionDiscardTracker.ts';

export type CabinetIngredientGroup =
  | 'acetaminophen'
  | 'ibuprofen'
  | 'vitamin_d3'
  | 'iron'
  | 'cetirizine'
  | 'zinc_supplement'
  | 'multivitamin'
  | 'cold_combination'
  | 'topical_or_saline'
  | 'other';

export type CabinetItemStatus = 'safe' | 'expiring_soon' | 'expired';

export type CabinetOverlapSeverity = 'critical' | 'warning';

export interface HomeCabinetItem {
  id: string;
  productNameFa: string;
  ingredientGroup: CabinetIngredientGroup;
  expiryJalaliYear: number;
  expiryJalaliMonth: number; // 1..12
  isOpened: boolean;
  openedAtEpochMs: number | null;
  paoDaysAfterOpening: number | null;
  labelConfirmed: boolean;
}

export interface CabinetItemEvaluation {
  item: HomeCabinetItem;
  status: CabinetItemStatus;
  statusBadgeFa: string;
  reasonFa: string;
  expiryLabelFa: string;
  iranianStandardDosingMatch: boolean;
  dosingBadgeFa: string;
}

export interface CabinetOverlapAlert {
  id: string;
  severity: CabinetOverlapSeverity;
  titleFa: string;
  bodyFa: string;
  involvedItemIds: string[];
}

export interface CabinetAuditSummary {
  evaluations: CabinetItemEvaluation[];
  overlaps: CabinetOverlapAlert[];
  expiredCount: number;
  expiringSoonCount: number;
  criticalOverlapCount: number;
}

export const HOME_CABINET_STORAGE_KEY = 'mano_home_medicine_cabinet_v1';

export interface CabinetGroupPreset {
  group: CabinetIngredientGroup;
  labelFa: string;
  exampleNameFa: string;
  iranianStandardDosingMatch: boolean;
}

export const CABINET_GROUP_PRESETS: CabinetGroupPreset[] = [
  {
    group: 'acetaminophen',
    labelFa: 'استامینوفن (قطره/شربت)',
    exampleNameFa: 'قطره یا شربت استامینوفن ایرانی',
    iranianStandardDosingMatch: true,
  },
  {
    group: 'ibuprofen',
    labelFa: 'ایبوپروفن (شربت ۱۰۰/۵)',
    exampleNameFa: 'شربت ایبوپروفن ۱۰۰ میلی‌گرم در ۵ سی‌سی',
    iranianStandardDosingMatch: true,
  },
  {
    group: 'vitamin_d3',
    labelFa: 'قطره ویتامین D3',
    exampleNameFa: 'قطره ویتامین D3 (۴۰۰ واحد)',
    iranianStandardDosingMatch: true,
  },
  {
    group: 'iron',
    labelFa: 'قطره یا شربت آهن',
    exampleNameFa: 'قطره آهن کودکان (۱۵ میلی‌گرم در سی‌سی)',
    iranianStandardDosingMatch: true,
  },
  {
    group: 'cetirizine',
    labelFa: 'شربت ستیریزین (۵/۵)',
    exampleNameFa: 'شربت ستیریزین کودکان',
    iranianStandardDosingMatch: true,
  },
  {
    group: 'zinc_supplement',
    labelFa: 'شربت روی (زینک)',
    exampleNameFa: 'شربت زینک سولفات / گلوکونات',
    iranianStandardDosingMatch: false,
  },
  {
    group: 'multivitamin',
    labelFa: 'مولتی‌ویتامین کودک',
    exampleNameFa: 'قطره یا شربت مولتی‌ویتامین',
    iranianStandardDosingMatch: false,
  },
  {
    group: 'cold_combination',
    labelFa: 'شربت ترکیبی سرماخوردگی',
    exampleNameFa: 'شربت سرماخوردگی کودکان',
    iranianStandardDosingMatch: false,
  },
  {
    group: 'topical_or_saline',
    labelFa: 'پماد پوستی / قطره بینی',
    exampleNameFa: 'پماد زینک اکساید / قطره بینی کلرید سدیم',
    iranianStandardDosingMatch: false,
  },
  {
    group: 'other',
    labelFa: 'سایر داروها',
    exampleNameFa: 'سایر فرآورده‌های کودک',
    iranianStandardDosingMatch: false,
  },
];

export const PAO_OPTIONS_DAYS = [30, 60, 90, 180] as const;

const DAY_MS = 86_400_000;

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

export function isStandardIranianDosingGroup(group: CabinetIngredientGroup): boolean {
  return (
    group === 'acetaminophen' ||
    group === 'ibuprofen' ||
    group === 'vitamin_d3' ||
    group === 'iron' ||
    group === 'cetirizine'
  );
}

export interface CreateHomeCabinetItemInput {
  id?: string;
  productNameFa: string;
  ingredientGroup: CabinetIngredientGroup;
  expiryJalaliYear: number;
  expiryJalaliMonth: number;
  isOpened: boolean;
  openedAtEpochMs?: number | null;
  paoDaysAfterOpening?: number | null;
  labelConfirmed: boolean;
}

export function createHomeCabinetItem(input: CreateHomeCabinetItemInput): HomeCabinetItem | null {
  const name = input.productNameFa.trim().slice(0, 80);
  if (!name || !input.labelConfirmed) return null;
  const year = Math.trunc(input.expiryJalaliYear);
  const month = Math.trunc(input.expiryJalaliMonth);
  if (year < 1400 || year > 1425 || month < 1 || month > 12) return null;

  const isOpened = Boolean(input.isOpened);
  let openedAtEpochMs: number | null = null;
  let paoDaysAfterOpening: number | null = null;

  if (isOpened) {
    if (
      typeof input.openedAtEpochMs !== 'number' ||
      !Number.isFinite(input.openedAtEpochMs) ||
      input.openedAtEpochMs <= 0
    ) {
      return null;
    }
    if (
      typeof input.paoDaysAfterOpening === 'number' &&
      Number.isFinite(input.paoDaysAfterOpening)
    ) {
      const safePao = Math.trunc(input.paoDaysAfterOpening);
      if (safePao < 1 || safePao > 730) return null;
      paoDaysAfterOpening = safePao;
    }
    openedAtEpochMs = input.openedAtEpochMs;
  }

  return {
    id: input.id?.trim() || `cab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    productNameFa: name,
    ingredientGroup: input.ingredientGroup,
    expiryJalaliYear: year,
    expiryJalaliMonth: month,
    isOpened,
    openedAtEpochMs,
    paoDaysAfterOpening,
    labelConfirmed: true,
  };
}

export function evaluateCabinetItem(
  item: HomeCabinetItem,
  nowMs: number = Date.now(),
): CabinetItemEvaluation {
  const nowDate = new Date(nowMs);
  const todayJalali = gregorianToJalali(
    nowDate.getFullYear(),
    nowDate.getMonth() + 1,
    nowDate.getDate(),
  );

  const monthDiff =
    (item.expiryJalaliYear - todayJalali.year) * 12 +
    (item.expiryJalaliMonth - todayJalali.month);
  const monthName = JALALI_MONTH_NAMES_FA[item.expiryJalaliMonth - 1] ?? String(item.expiryJalaliMonth);
  const expiryLabelFa = `${monthName} ${toPersianDigits(item.expiryJalaliYear)}`;

  let status: CabinetItemStatus = 'safe';
  let statusBadgeFa = 'قابل نگهداری';
  let reasonFa = `انقضای جعبه تا ${expiryLabelFa} معتبر است.`;

  if (monthDiff < 0) {
    status = 'expired';
    statusBadgeFa = 'منقضی شده — دور بریزید';
    reasonFa = `تاریخ انقضای چاپ‌شده روی جعبه (${expiryLabelFa}) گذشته است. این دارو را مصرف نکنید و دور بریزید.`;
  } else if (item.isOpened && item.openedAtEpochMs && item.paoDaysAfterOpening) {
    const elapsedDays = Math.max(0, Math.floor((nowMs - item.openedAtEpochMs) / DAY_MS));
    const remainingPao = item.paoDaysAfterOpening - elapsedDays;
    if (remainingPao < 0) {
      status = 'expired';
      statusBadgeFa = 'پایان مهلت پس از بازشدن';
      reasonFa = `${toPersianDigits(Math.abs(remainingPao))} روز از مهلت پس از بازشدن درِ بطری (${toPersianDigits(item.paoDaysAfterOpening)} روز طبق بروشور) گذشته است — دور بریزید.`;
    } else if (remainingPao <= 7) {
      status = 'expiring_soon';
      statusBadgeFa = 'نزدیک پایان مهلت بازشدن';
      reasonFa = `تنها ${toPersianDigits(remainingPao)} روز از مهلت مصرف پس از بازشدن باقی مانده است.`;
    } else if (monthDiff <= 2) {
      status = 'expiring_soon';
      statusBadgeFa = 'نزدیک انقضای جعبه';
      reasonFa = `کمتر از ۲ ماه تا تاریخ انقضای جعبه (${expiryLabelFa}) باقی است.`;
    } else {
      reasonFa = `${toPersianDigits(remainingPao)} روز از مهلت پس از بازشدن باقی مانده · انقضای جعبه: ${expiryLabelFa}`;
    }
  } else if (monthDiff === 0) {
    status = 'expiring_soon';
    statusBadgeFa = 'انقضا در همین ماه';
    reasonFa = `تاریخ انقضای این بسته در همین ماه (${expiryLabelFa}) به پایان می‌رسد.`;
  } else if (monthDiff <= 2) {
    status = 'expiring_soon';
    statusBadgeFa = 'نزدیک انقضا';
    reasonFa = `کمتر از ۲ ماه تا پایان تاریخ انقضا (${expiryLabelFa}) باقی است.`;
  }

  const standardMatch = isStandardIranianDosingGroup(item.ingredientGroup);
  return {
    item,
    status,
    statusBadgeFa,
    reasonFa,
    expiryLabelFa,
    iranianStandardDosingMatch: standardMatch,
    dosingBadgeFa: standardMatch
      ? 'دوز استاندارد محصول ایرانی — بدون نیاز به تأیید داروساز'
      : 'نیازمند بررسی برچسب یا نظر داروساز',
  };
}

export function auditHomeMedicineCabinet(
  items: HomeCabinetItem[],
  nowMs: number = Date.now(),
): CabinetAuditSummary {
  const evaluations = items.map((item) => evaluateCabinetItem(item, nowMs));
  const activeItems = evaluations.filter((e) => e.status !== 'expired').map((e) => e.item);
  const overlaps: CabinetOverlapAlert[] = [];

  const acetaminophenRisk = activeItems.filter(
    (i) => i.ingredientGroup === 'acetaminophen' || i.ingredientGroup === 'cold_combination',
  );
  if (acetaminophenRisk.length >= 2) {
    overlaps.push({
      id: 'overlap_acetaminophen',
      severity: 'critical',
      titleFa: 'هشدار جدی هم‌پوشانی استامینوفن / داروی سرماخوردگی',
      bodyFa: `در کمد خانگی ${toPersianDigits(acetaminophenRisk.length)} فرآورده با ریسک استامینوفن ثبت شده است (${acetaminophenRisk.map((i) => i.productNameFa).join(' و ')}). مصرف هم‌زمان باعث سمیت کبدی می‌شود.`,
      involvedItemIds: acetaminophenRisk.map((i) => i.id),
    });
  }

  const ibuprofenRisk = activeItems.filter((i) => i.ingredientGroup === 'ibuprofen');
  if (ibuprofenRisk.length >= 2) {
    overlaps.push({
      id: 'overlap_ibuprofen',
      severity: 'critical',
      titleFa: 'دو شربت ایبوپروفن هم‌زمان در کمد خانگی',
      bodyFa: 'برای جلوگیری از اشتباه دوز تکراری یا تفاوت غلظت، فقط یک شیشه مشخص را در دسترس نگه دارید.',
      involvedItemIds: ibuprofenRisk.map((i) => i.id),
    });
  }

  const vitDRisk = activeItems.filter(
    (i) => i.ingredientGroup === 'vitamin_d3' || i.ingredientGroup === 'multivitamin',
  );
  if (vitDRisk.length >= 2) {
    overlaps.push({
      id: 'overlap_vitamin_d3',
      severity: 'warning',
      titleFa: 'هم‌پوشانی پنهان ویتامین D3 (قطره D3 + مولتی‌ویتامین)',
      bodyFa: `هر دو فرآورده (${vitDRisk.map((i) => i.productNameFa).join(' و ')}) می‌توانند حاوی ویتامین D3 باشند؛ مجموع واحد روزانه (IU) را بررسی کنید.`,
      involvedItemIds: vitDRisk.map((i) => i.id),
    });
  }

  const ironRisk = activeItems.filter(
    (i) => i.ingredientGroup === 'iron' || i.ingredientGroup === 'multivitamin',
  );
  if (ironRisk.length >= 2) {
    overlaps.push({
      id: 'overlap_iron',
      severity: 'warning',
      titleFa: 'هم‌پوشانی پنهان آهن (قطره آهن + مولتی‌ویتامین)',
      bodyFa: 'برچسب مولتی‌ویتامین را از نظر وجود آهن المنتال بررسی کنید تا دوز روزانه کودک بیش از حد مجاز نشود.',
      involvedItemIds: ironRisk.map((i) => i.id),
    });
  }

  const antihistamineRisk = activeItems.filter(
    (i) => i.ingredientGroup === 'cetirizine' || i.ingredientGroup === 'cold_combination',
  );
  if (antihistamineRisk.length >= 2) {
    overlaps.push({
      id: 'overlap_antihistamine',
      severity: 'warning',
      titleFa: 'هم‌پوشانی آنتی‌هیستامین (ستیریزین + شربت سرماخوردگی)',
      bodyFa: 'بسیاری از شربت‌های ترکیبی سرماخوردگی حاوی آنتی‌هیستامین هستند؛ از مصرف هم‌زمان با ستیریزین بدون نظر پزشک خودداری کنید.',
      involvedItemIds: antihistamineRisk.map((i) => i.id),
    });
  }

  const zincRisk = activeItems.filter(
    (i) => i.ingredientGroup === 'zinc_supplement' || i.ingredientGroup === 'multivitamin',
  );
  if (zincRisk.length >= 2) {
    overlaps.push({
      id: 'overlap_zinc',
      severity: 'warning',
      titleFa: 'هم‌پوشانی پنهان زینک (شربت روی + مولتی‌ویتامین)',
      bodyFa: 'مجموع زینک روزانه از هر دو مکمل را با نیاز سنی کودک تطبیق دهید.',
      involvedItemIds: zincRisk.map((i) => i.id),
    });
  }

  return {
    evaluations,
    overlaps,
    expiredCount: evaluations.filter((e) => e.status === 'expired').length,
    expiringSoonCount: evaluations.filter((e) => e.status === 'expiring_soon').length,
    criticalOverlapCount: overlaps.filter((o) => o.severity === 'critical').length,
  };
}

export function loadHomeMedicineCabinet(): HomeCabinetItem[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(HOME_CABINET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((entry) =>
        entry && typeof entry === 'object'
          ? createHomeCabinetItem({
              id: typeof entry.id === 'string' ? entry.id : undefined,
              productNameFa: typeof entry.productNameFa === 'string' ? entry.productNameFa : '',
              ingredientGroup: entry.ingredientGroup as CabinetIngredientGroup,
              expiryJalaliYear: Number(entry.expiryJalaliYear),
              expiryJalaliMonth: Number(entry.expiryJalaliMonth),
              isOpened: Boolean(entry.isOpened),
              openedAtEpochMs:
                typeof entry.openedAtEpochMs === 'number' ? entry.openedAtEpochMs : null,
              paoDaysAfterOpening:
                typeof entry.paoDaysAfterOpening === 'number' ? entry.paoDaysAfterOpening : null,
              labelConfirmed: Boolean(entry.labelConfirmed),
            })
          : null,
      )
      .filter((item): item is HomeCabinetItem => item !== null);
  } catch {
    return [];
  }
}

export function saveHomeMedicineCabinet(items: HomeCabinetItem[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(HOME_CABINET_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors safely.
  }
}
