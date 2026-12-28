import type { PharmacyClinicSummaryData } from './pharmacyClinicSummary.ts';
import type { TimelineDosePoint, TimelineTempPoint } from './models.ts';
import { formatTempC } from './feverDoseTimelineEngine.ts';
import type { DevelopmentalWindowSummary } from './developmentalCheckpoints.ts';
import { toPersianDigits } from './persianNormalizer.ts';
import {
  type TrackedSuspensionBottle,
  evaluateSuspensionBottle,
  gregorianToJalali,
  formatJalaliLongFa,
} from './suspensionDiscardTracker.ts';
import {
  type HomeCabinetItem,
  auditHomeMedicineCabinet,
} from './homeMedicineCabinet.ts';
import type { PediatricOrsAssessment } from './pediatricOrsEngine.ts';

export interface ClinicVisitSheetOptions {
  timeWindowHours?: 24 | 72;
  includeFeverAndDoses?: boolean;
  includeSuspensionsAndCabinet?: boolean;
  includeOrs?: boolean;
  includeDevelopmentalChecklist?: boolean;
}

export interface ClinicVisitSheetInput {
  summary: PharmacyClinicSummaryData;
  suspensions: TrackedSuspensionBottle[];
  cabinetItems: HomeCabinetItem[];
  latestOrs: PediatricOrsAssessment | null;
  g6pdShieldEnabled?: boolean;
  nowMs?: number;
  tempPoints?: TimelineTempPoint[];
  dosePoints?: TimelineDosePoint[];
  developmentalSummary?: DevelopmentalWindowSummary | null;
  options?: ClinicVisitSheetOptions;
}

export interface ClinicSafetyBadge {
  kind: 'danger' | 'warn' | 'safe';
  codeEn: 'G6PD ALERT' | 'ALLERGY ALERT' | 'ALLERGY UNKNOWN' | 'NKDA SELF-REPORT';
  labelFa: string;
  detailFa: string;
}

export interface ClinicVisitSheetBundle {
  windowSummary: {
    feverHeadlineFa: string;
    peakHeadlineFa: string | null;
    doseRowsFa: string[];
    doseCount: number | null;
  } | null;
  generatedJalaliFa: string;
  windowHours: 24 | 72;
  g6pdWarningFa: string | null;
  g6pdBadge: ClinicSafetyBadge | null;
  allergyBadge: ClinicSafetyBadge;
  suspensionLinesFa: string[];
  cabinetSummaryLinesFa: string[];
  overlapWarningLinesFa: string[];
  orsStatusLineFa: string | null;
  developmentalSummaryLinesFa: string[];
  feverCurveSvg: string;
  fullPlainTextFa: string;
  printableHtmlFa: string;
}

export function classifyAllergyWarningBadge(allergiesFa: string): ClinicSafetyBadge {
  const trimmed = (allergiesFa ?? '').trim();
  const normalized = trimmed.replace(/\u200c/g, ' ').toLowerCase();

  if (
    !normalized ||
    normalized === '-' ||
    normalized === '—' ||
    normalized.includes('ثبت نشده') ||
    normalized.includes('نامشخص') ||
    normalized.includes('unknown')
  ) {
    return {
      kind: 'warn',
      codeEn: 'ALLERGY UNKNOWN',
      labelFa: 'حساسیت دارویی ثبت نشده',
      detailFa: 'پیش از تجویز یا تحویل دارو، وضعیت حساسیت از والد پرسیده شود.',
    };
  }

  if (
    normalized === 'ندارد' ||
    normalized.includes('ندارد') ||
    normalized.includes('بدون حساسیت') ||
    normalized.includes('nkda') ||
    normalized === 'none' ||
    normalized === 'no'
  ) {
    return {
      kind: 'safe',
      codeEn: 'NKDA SELF-REPORT',
      labelFa: 'بدون حساسیت ثبت‌شده (خوداظهاری والد)',
      detailFa: 'والد تا این لحظه حساسیت دارویی شناخته‌شده‌ای گزارش نکرده است.',
    };
  }

  return {
    kind: 'danger',
    codeEn: 'ALLERGY ALERT',
    labelFa: 'هشدار حساسیت دارویی ثبت‌شده',
    detailFa: trimmed,
  };
}

export function resolveG6pdWarningBadge(
  g6pdShieldEnabled?: boolean,
  summary?: PharmacyClinicSummaryData,
): ClinicSafetyBadge | null {
  const history = `${summary?.pastMedicalHistoryFa ?? ''} ${summary?.allergiesFa ?? ''}`.toLowerCase();
  const inferred =
    history.includes('g6pd') ||
    history.includes('فاویسم') ||
    history.includes('favism') ||
    history.includes('باقلا');

  if (!g6pdShieldEnabled && !inferred) return null;

  return {
    kind: 'danger',
    codeEn: 'G6PD ALERT',
    labelFa: 'هشدار حیاتی فاویسم (کمبود آنزیم G6PD)',
    detailFa: 'کودک دارای پرچم فاویسم است — پیش از تجویز یا تحویل هر دارو فهرست منع مصرف G6PD بررسی شود.',
  };
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildFeverTrendSvg(
  points: TimelineTempPoint[],
  windowHours: 24 | 72 = 24,
): string {
  if (points.length === 0) return '';
  const sorted = [...points].sort((a, b) => a.timestampMs - b.timestampMs).slice(-14);
  const width = 640;
  const height = 186;
  const padLeft = 46;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const minT = 35.5;
  const maxT = 41.5;

  const yForTemp = (temp: number) => {
    const clamped = Math.max(minT, Math.min(maxT, temp));
    const ratio = (clamped - minT) / (maxT - minT);
    return padTop + plotH - ratio * plotH;
  };

  const minMs = sorted[0].timestampMs;
  const maxMs = sorted[sorted.length - 1].timestampMs;
  const spanMs = Math.max(1, maxMs - minMs);

  const coords = sorted.map((p, idx) => {
    const x =
      sorted.length === 1
        ? padLeft + plotW / 2
        : padLeft + ((p.timestampMs - minMs) / spanMs) * plotW;
    const y = yForTemp(p.tempCelsius);
    return { x, y, point: p, showLabel: sorted.length <= 7 || idx === 0 || idx === sorted.length - 1 || idx % 2 === 0 };
  });

  const polylinePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const y38 = yForTemp(38.0).toFixed(1);
  const y39 = yForTemp(39.0).toFixed(1);
  const y37 = yForTemp(37.0).toFixed(1);

  const dotsSvg = coords
    .map((c) => {
      const fill =
        c.point.tempCelsius >= 39.0
          ? '#C62828'
          : c.point.tempCelsius >= 38.0
            ? '#D97706'
            : '#17675B';
      const tempText = escapeHtml(toPersianDigits(formatTempC(c.point.tempCelsius).replace(' °C', '°')));
      const timeText = escapeHtml(toPersianDigits(c.point.timeLabelFa));
      return `
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="${fill}" stroke="#FFFFFF" stroke-width="1.5" />
        ${c.showLabel ? `<text x="${c.x.toFixed(1)}" y="${Math.max(13, c.y - 8).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="bold" fill="${fill}">${tempText}</text>` : ''}
        ${c.showLabel ? `<text x="${c.x.toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="9.5" fill="#546A68">${timeText}</text>` : ''}
      `;
    })
    .join('');

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="170" role="img" aria-label="نمودار روند تب ${toPersianDigits(windowHours)} ساعت اخیر">
      <rect x="0" y="0" width="${width}" height="${height}" rx="10" fill="#F8FBFA" stroke="#D3E2DF" />
      <line x1="${padLeft}" y1="${y37}" x2="${width - padRight}" y2="${y37}" stroke="#CBD5E1" stroke-dasharray="3 3" />
      <text x="6" y="${Number(y37) + 3}" font-size="9.5" fill="#64748B">۳۷°</text>
      <line x1="${padLeft}" y1="${y38}" x2="${width - padRight}" y2="${y38}" stroke="#D97706" stroke-dasharray="4 3" />
      <text x="6" y="${Number(y38) + 3}" font-size="9.5" font-weight="bold" fill="#B45309">۳۸°</text>
      <line x1="${padLeft}" y1="${y39}" x2="${width - padRight}" y2="${y39}" stroke="#D94E4E" stroke-dasharray="4 3" />
      <text x="6" y="${Number(y39) + 3}" font-size="9.5" font-weight="bold" fill="#B91C1C">۳۹°</text>
      ${coords.length > 1 ? `<polyline fill="none" stroke="#17675B" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${polylinePts}" />` : ''}
      ${dotsSvg}
    </svg>
  `.trim();
}

export function buildClinicVisitSheet(input: ClinicVisitSheetInput): ClinicVisitSheetBundle {
  const nowMs = input.nowMs ?? Date.now();
  const options = input.options ?? {};
  const windowHours: 24 | 72 = options.timeWindowHours === 72 ? 72 : 24;
  const includeFeverAndDoses = options.includeFeverAndDoses !== false;
  const includeSuspensionsAndCabinet = options.includeSuspensionsAndCabinet !== false;
  const includeOrs = options.includeOrs !== false;
  const includeDevelopmentalChecklist = options.includeDevelopmentalChecklist !== false;

  const nowDate = new Date(nowMs);
  const generatedJalaliFa = formatJalaliLongFa(
    gregorianToJalali(nowDate.getFullYear(), nowDate.getMonth() + 1, nowDate.getDate()),
  );

  const cutoffMs = nowMs - windowHours * 3_600_000;
  const filteredTemps = input.tempPoints
    ? input.tempPoints
        .filter((t) => t.timestampMs >= cutoffMs && t.timestampMs <= nowMs + 60_000)
        .sort((a, b) => a.timestampMs - b.timestampMs)
    : [];

  const filteredDoses = input.dosePoints
    ? input.dosePoints
        .filter((d) => d.timestampMs >= cutoffMs && d.timestampMs <= nowMs + 60_000)
        .sort((a, b) => a.timestampMs - b.timestampMs)
    : null;

  const latestWindowTemp = filteredTemps[filteredTemps.length - 1] ?? null;
  const peakWindowTemp =
    filteredTemps.length > 0 ? Math.max(...filteredTemps.map((t) => t.tempCelsius)) : null;

  const feverHeadlineFa =
    input.tempPoints !== undefined
      ? latestWindowTemp
        ? `${toPersianDigits(formatTempC(latestWindowTemp.tempCelsius))} · ساعت ${toPersianDigits(latestWindowTemp.timeLabelFa)} (${latestWindowTemp.siteFa})`
        : `تب در ${toPersianDigits(windowHours)} ساعت اخیر ثبت نشده`
      : input.summary.latestFeverLabelFa;

  const peakHeadlineFa =
    input.tempPoints !== undefined
      ? peakWindowTemp !== null
        ? toPersianDigits(formatTempC(peakWindowTemp))
        : null
      : input.summary.peakFeverLabelFa;

  const doseRowsFa =
    filteredDoses !== null
      ? [...filteredDoses]
          .reverse()
          .slice(0, windowHours === 72 ? 10 : 4)
          .map((d) => {
            const caregiver = d.caregiverFa?.trim() ? ` · مراقب: ${d.caregiverFa.trim()}` : '';
            return `${d.medicationNameFa} (${toPersianDigits(d.volumeMlText)}) · ساعت ${toPersianDigits(d.givenAtLabelFa)}${caregiver}`;
          })
      : input.summary.recentDosesSummaryFa;

  const feverCurveSvg =
    includeFeverAndDoses && filteredTemps.length > 0
      ? buildFeverTrendSvg(filteredTemps, windowHours)
      : '';

  const suspensionEvals = includeSuspensionsAndCabinet
    ? input.suspensions.map((b) => evaluateSuspensionBottle(b, nowMs))
    : [];
  const suspensionLinesFa = suspensionEvals.map(
    (ev) =>
      `${ev.bottle.drugNameFa} — ${ev.statusBadgeFa} (آماده‌سازی: ${ev.mixedJalaliFa} · دورریزی: ${ev.discardJalaliFa})`,
  );

  const cabinetAudit = includeSuspensionsAndCabinet
    ? auditHomeMedicineCabinet(input.cabinetItems, nowMs)
    : { evaluations: [], overlaps: [] };
  const cabinetSummaryLinesFa = cabinetAudit.evaluations.map(
    (ev) => `${ev.item.productNameFa} — ${ev.statusBadgeFa} (انقضا: ${ev.expiryLabelFa})`,
  );
  const overlapWarningLinesFa = cabinetAudit.overlaps.map(
    (ov) => `${ov.titleFa}: ${ov.bodyFa}`,
  );

  const orsStatusLineFa =
    includeOrs && input.latestOrs
      ? `${input.latestOrs.headlineFa} (${input.latestOrs.badgeFa})`
      : null;

  const developmentalSummaryLinesFa =
    includeDevelopmentalChecklist && input.developmentalSummary
      ? input.developmentalSummary.summaryLinesFa
      : [];

  const g6pdBadge = resolveG6pdWarningBadge(input.g6pdShieldEnabled, input.summary);
  const allergyBadge = classifyAllergyWarningBadge(input.summary.allergiesFa);

  const g6pdWarningFa = g6pdBadge
    ? 'هشدار حیاتی فاویسم (کمبود آنزیم G6PD): کودک مبتلا به فاویسم است — پیش از تجویز هر دارو بررسی شود.'
    : null;

  const extraLines: string[] = [];
  if (g6pdWarningFa) {
    extraLines.push('');
    extraLines.push(`!!! ${g6pdWarningFa}`);
  }
  if (includeFeverAndDoses && windowHours === 72 && input.tempPoints !== undefined) {
    extraLines.push('');
    extraLines.push(`گزارش ${toPersianDigits(72)} ساعته تب و تب‌برها:`);
    extraLines.push(`• آخرین دما: ${feverHeadlineFa}${peakHeadlineFa ? ` (بیشینه: ${peakHeadlineFa})` : ''}`);
    if (doseRowsFa.length > 0) {
      doseRowsFa.forEach((line) => extraLines.push(`• ${line}`));
    }
  }
  if (includeSuspensionsAndCabinet && suspensionLinesFa.length > 0) {
    extraLines.push('');
    extraLines.push('سوسپانسیون‌های آماده ثبت‌شده:');
    suspensionLinesFa.forEach((line) => extraLines.push(`• ${line}`));
  }
  if (includeSuspensionsAndCabinet && cabinetSummaryLinesFa.length > 0) {
    extraLines.push('');
    extraLines.push('اقلام ثبت‌شده در کمد داروی خانگی:');
    cabinetSummaryLinesFa.forEach((line) => extraLines.push(`• ${line}`));
  }
  if (includeSuspensionsAndCabinet && overlapWarningLinesFa.length > 0) {
    extraLines.push('');
    extraLines.push('هشدارهای هم‌پوشانی کمد خانگی:');
    overlapWarningLinesFa.forEach((line) => extraLines.push(`! ${line}`));
  }
  if (orsStatusLineFa) {
    extraLines.push('');
    extraLines.push(`ارزیابی کم‌آبی و ORS امروز: ${orsStatusLineFa}`);
  }
  if (developmentalSummaryLinesFa.length > 0) {
    extraLines.push('');
    extraLines.push('چک‌لیست تکامل سنی پیش از ویزیت (غیرتشخیصی):');
    developmentalSummaryLinesFa.forEach((line) => extraLines.push(`• ${line}`));
  }

  const baseTextLines = includeFeverAndDoses
    ? input.summary.plainTextFa
    : [
        'کارت خلاصه تحویل به داروخانه و مطب — مانو کید',
        `کودک: ${input.summary.childAliasFa} · سن: ${input.summary.ageLabelFa} · وزن: ${input.summary.weightLabelFa}`,
        `حساسیت دارویی: ${input.summary.allergiesFa}`,
        `سابقه بیماری‌های قبلی: ${input.summary.pastMedicalHistoryFa || 'ثبت‌نشده'}`,
        `داروهای مصرفی فعلی: ${input.summary.currentMedsFa}`,
      ].join('\n');

  const fullPlainTextFa = [
    `تاریخ تنظیم برگ خلاصه: ${generatedJalaliFa} (بازه گزارش: ${toPersianDigits(windowHours)} ساعته)`,
    baseTextLines,
    ...extraLines,
  ].join('\n');

  const renderList = (items: string[], emptyText: string) => {
    if (items.length === 0) return `<p class="muted">${escapeHtml(emptyText)}</p>`;
    return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
  };

  const renderBadgeHtml = (badge: ClinicSafetyBadge) =>
    `<div class="safety-badge ${badge.kind}">
      <div class="safety-badge-head"><strong>${escapeHtml(badge.labelFa)}</strong><span class="safety-code" dir="ltr">${escapeHtml(badge.codeEn)}</span></div>
      <p>${escapeHtml(badge.detailFa)}</p>
    </div>`;

  const badgesGridHtml = `<div class="badges-grid">${g6pdBadge ? renderBadgeHtml(g6pdBadge) : ''}${renderBadgeHtml(allergyBadge)}</div>`;

  const g6pdHtml = g6pdWarningFa
    ? `<div class="alert danger"><strong>هشدار حیاتی فاویسم (G6PD):</strong> ${escapeHtml(g6pdWarningFa)}</div>`
    : '';

  const redFlagHtml = input.summary.redFlagNoticeFa
    ? `<div class="alert danger"><strong>هشدار بالینی فعال:</strong> ${escapeHtml(input.summary.redFlagNoticeFa)}</div>`
    : '';

  const regressionHtml =
    includeDevelopmentalChecklist && input.developmentalSummary?.regressionConcern
      ? `<div class="alert warn"><strong>نگرانی از افت مهارت تکاملی:</strong> والد افت یا از دست رفتن مهارتی که کودک قبلاً داشته را علامت‌گذاری کرده است؛ هرچه زودتر با پزشک اطفال تماس بگیرید و منتظر ویزیت دوره‌ای بعدی نمانید.</div>`
      : '';

  const overlapHtml =
    includeSuspensionsAndCabinet && overlapWarningLinesFa.length > 0
      ? `<div class="alert warn"><strong>هشدار هم‌پوشانی کمد خانگی:</strong>${renderList(overlapWarningLinesFa, '')}</div>`
      : '';

  const feverHtml = includeFeverAndDoses
    ? `<section class="box">
    <h2>تب و تب‌برهای ${toPersianDigits(windowHours)} ساعت اخیر</h2>
    <p><strong>آخرین تب:</strong> ${escapeHtml(feverHeadlineFa)}${peakHeadlineFa ? ` (بیشینه: ${escapeHtml(peakHeadlineFa)})` : ''}</p>
    ${feverCurveSvg ? `<div style="margin: 8px 0;">${feverCurveSvg}</div>` : ''}
    ${renderList(doseRowsFa, `در ${toPersianDigits(windowHours)} ساعت اخیر تب‌بری ثبت نشده است.`)}
    ${input.summary.nextSafeDoseLinesFa.length > 0 ? renderList(input.summary.nextSafeDoseLinesFa, '') : ''}
  </section>`
    : '';

  const suspensionAndCabinetHtml = includeSuspensionsAndCabinet
    ? `<section class="box">
    <h2>سوسپانسیون‌های آماده و تاریخ دورریزی</h2>
    ${renderList(suspensionLinesFa, 'سوسپانسیون فعالی ثبت نشده است.')}
  </section>
  <section class="box">
    <h2>کمد داروی خانگی و داروهای فعلی</h2>
    <p><strong>داروهای ثبت‌شده در پروفایل:</strong> ${escapeHtml(input.summary.currentMedsFa)}</p>
    ${renderList(cabinetSummaryLinesFa, 'دارویی در کمد خانگی ثبت نشده است.')}
  </section>`
    : '';

  const orsHtml = orsStatusLineFa
    ? `<section class="box"><h2>وضعیت کم‌آبی و ORS امروز</h2><p>${escapeHtml(orsStatusLineFa)}</p></section>`
    : '';

  const developmentalHtml =
    developmentalSummaryLinesFa.length > 0
      ? `<section class="box"><h2>چک‌لیست تکامل سنی پیش از ویزیت (مشاهده والدین)</h2>${renderList(developmentalSummaryLinesFa, '')}</section>`
      : '';

  const printableHtmlFa = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>کارت خلاصه کودک مانوکید — ${escapeHtml(input.summary.childAliasFa)}</title>
  <style>
    @font-face { font-family: "Vazirmatn"; src: url("/fonts/vazirmatn.ttf") format("truetype"); font-weight: 400; font-display: swap; }
    @font-face { font-family: "Vazirmatn"; src: url("/fonts/vazirmatn_bold.ttf") format("truetype"); font-weight: 700; font-display: swap; }
    body { font-family: "Vazirmatn", system-ui, -apple-system, sans-serif; color: #162B2A; background: #ffffff; margin: 20px; line-height: 1.75; font-size: 13px; }
    header { border-bottom: 2px solid #17675B; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: baseline; }
    h1 { margin: 0; font-size: 18px; color: #17675B; }
    h2 { margin: 0 0 6px; font-size: 14px; color: #0F5148; }
    .meta { font-size: 12px; color: #546A68; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
    .pill { border: 1px solid #D3E2DF; border-radius: 8px; padding: 8px 10px; background: #F7FBFA; }
    .pill strong { display: block; font-size: 11px; color: #546A68; }
    .box { border: 1px solid #D3E2DF; border-radius: 10px; padding: 10px 12px; margin-bottom: 10px; }
    .alert { border-radius: 10px; padding: 10px 12px; margin-bottom: 10px; }
    .alert.danger { border: 1px solid #D94E4E; background: #FFF2F2; color: #9E1F1F; }
    .alert.warn { border: 1px solid #D69E2E; background: #FFFBEA; color: #7C4D00; }
    .badges-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; margin-bottom: 12px; }
    .safety-badge { border-radius: 10px; padding: 9px 11px; border: 1px solid #D3E2DF; background: #F7FBFA; }
    .safety-badge.danger { border-color: #D94E4E; background: #FFF2F2; color: #9E1F1F; }
    .safety-badge.warn { border-color: #D69E2E; background: #FFFBEA; color: #7C4D00; }
    .safety-badge.safe { border-color: #17675B; background: #EEF7F5; color: #0F5148; }
    .safety-badge-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 4px; font-size: 12px; }
    .safety-code { font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.72); border: 1px solid currentColor; }
    .safety-badge p { margin: 0; font-size: 11.5px; }
    ul { margin: 4px 0 0; padding-right: 18px; }
    .muted { color: #64748B; margin: 0; }
    footer { margin-top: 14px; border-top: 1px dashed #CBD5E1; padding-top: 8px; font-size: 11px; color: #64748B; }
    @media print { body { margin: 8mm; } }
  </style>
</head>
<body>
  <header>
    <h1>کارت خلاصه تحویل به پزشک و داروخانه — مانوکید</h1>
    <span class="meta">تاریخ تنظیم: ${escapeHtml(generatedJalaliFa)} · بازه ${toPersianDigits(windowHours)} ساعته</span>
  </header>
  ${badgesGridHtml}
  ${g6pdHtml}
  ${redFlagHtml}
  ${regressionHtml}
  ${overlapHtml}
  <div class="grid">
    <div class="pill"><strong>کودک و سن</strong>${escapeHtml(input.summary.childAliasFa)} · ${escapeHtml(input.summary.ageLabelFa)}</div>
    <div class="pill"><strong>وزن ثبت‌شده</strong>${escapeHtml(input.summary.weightLabelFa)}</div>
    <div class="pill"><strong>حساسیت دارویی</strong>${escapeHtml(input.summary.allergiesFa)}</div>
  </div>
  ${input.summary.pastMedicalHistoryFa && input.summary.pastMedicalHistoryFa !== 'ثبت‌نشده' ? `<section class="box"><h2>سابقه بیماری‌های قبلی و زمینه‌ای</h2><p>${escapeHtml(input.summary.pastMedicalHistoryFa)}</p></section>` : ''}
  ${feverHtml}
  ${suspensionAndCabinetHtml}
  ${orsHtml}
  ${developmentalHtml}
  <footer>
    این برگه صرفاً خلاصه داده‌های ثبت‌شده توسط خانواده برای تسهیل بررسی توسط پزشک یا داروساز است و جایگزین معاینه یا نسخه پزشکی نیست.
  </footer>
</body>
</html>`;

  return {
    windowSummary: includeFeverAndDoses ? {
      feverHeadlineFa, peakHeadlineFa, doseRowsFa,
      doseCount: filteredDoses?.length ?? null,
    } : null,
    generatedJalaliFa,
    windowHours,
    g6pdWarningFa,
    g6pdBadge,
    allergyBadge,
    suspensionLinesFa,
    cabinetSummaryLinesFa,
    overlapWarningLinesFa,
    orsStatusLineFa,
    developmentalSummaryLinesFa,
    feverCurveSvg,
    fullPlainTextFa,
    printableHtmlFa,
  };
}

export function openPrintableClinicSheet(html: string): boolean {
  if (typeof window === 'undefined') return false;
  const win = window.open('', '_blank', 'noopener,noreferrer,width=820,height=900');
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    try {
      win.print();
    } catch {
      // User closed window before print
    }
  }, 250);
  return true;
}
