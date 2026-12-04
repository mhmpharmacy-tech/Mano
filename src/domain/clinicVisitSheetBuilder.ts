import type { PharmacyClinicSummaryData } from './pharmacyClinicSummary.ts';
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

export interface ClinicVisitSheetInput {
  summary: PharmacyClinicSummaryData;
  suspensions: TrackedSuspensionBottle[];
  cabinetItems: HomeCabinetItem[];
  latestOrs: PediatricOrsAssessment | null;
  g6pdShieldEnabled?: boolean;
  nowMs?: number;
}

export interface ClinicVisitSheetBundle {
  generatedJalaliFa: string;
  g6pdWarningFa: string | null;
  suspensionLinesFa: string[];
  cabinetSummaryLinesFa: string[];
  overlapWarningLinesFa: string[];
  orsStatusLineFa: string | null;
  fullPlainTextFa: string;
  printableHtmlFa: string;
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildClinicVisitSheet(input: ClinicVisitSheetInput): ClinicVisitSheetBundle {
  const nowMs = input.nowMs ?? Date.now();
  const nowDate = new Date(nowMs);
  const generatedJalaliFa = formatJalaliLongFa(
    gregorianToJalali(nowDate.getFullYear(), nowDate.getMonth() + 1, nowDate.getDate()),
  );

  const suspensionEvals = input.suspensions.map((b) => evaluateSuspensionBottle(b, nowMs));
  const suspensionLinesFa = suspensionEvals.map(
    (ev) =>
      `${ev.bottle.drugNameFa} — ${ev.statusBadgeFa} (آماده‌سازی: ${ev.mixedJalaliFa} · دورریزی: ${ev.discardJalaliFa})`,
  );

  const cabinetAudit = auditHomeMedicineCabinet(input.cabinetItems, nowMs);
  const cabinetSummaryLinesFa = cabinetAudit.evaluations.map(
    (ev) => `${ev.item.productNameFa} — ${ev.statusBadgeFa} (انقضا: ${ev.expiryLabelFa})`,
  );
  const overlapWarningLinesFa = cabinetAudit.overlaps.map(
    (ov) => `${ov.titleFa}: ${ov.bodyFa}`,
  );

  const orsStatusLineFa = input.latestOrs
    ? `${input.latestOrs.headlineFa} (${input.latestOrs.badgeFa})`
    : null;

  const g6pdWarningFa = input.g6pdShieldEnabled
    ? 'هشدار حیاتی فاویسم (کمبود آنزیم G6PD): کودک مبتلا به فاویسم است — پیش از تجویز هر دارو بررسی شود.'
    : null;

  const extraLines: string[] = [];
  if (g6pdWarningFa) {
    extraLines.push('');
    extraLines.push(`!!! ${g6pdWarningFa}`);
  }
  if (suspensionLinesFa.length > 0) {
    extraLines.push('');
    extraLines.push('سوسپانسیون‌های آماده ثبت‌شده:');
    suspensionLinesFa.forEach((line) => extraLines.push(`• ${line}`));
  }
  if (cabinetSummaryLinesFa.length > 0) {
    extraLines.push('');
    extraLines.push('اقلام ثبت‌شده در کمد داروی خانگی:');
    cabinetSummaryLinesFa.forEach((line) => extraLines.push(`• ${line}`));
  }
  if (overlapWarningLinesFa.length > 0) {
    extraLines.push('');
    extraLines.push('هشدارهای هم‌پوشانی کمد خانگی:');
    overlapWarningLinesFa.forEach((line) => extraLines.push(`! ${line}`));
  }
  if (orsStatusLineFa) {
    extraLines.push('');
    extraLines.push(`ارزیابی کم‌آبی و ORS امروز: ${orsStatusLineFa}`);
  }

  const fullPlainTextFa = [
    `تاریخ تنظیم برگ خلاصه: ${generatedJalaliFa}`,
    input.summary.plainTextFa,
    ...extraLines,
  ].join('\n');

  const renderList = (items: string[], emptyText: string) => {
    if (items.length === 0) return `<p class="muted">${escapeHtml(emptyText)}</p>`;
    return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
  };

  const g6pdHtml = g6pdWarningFa
    ? `<div class="alert danger"><strong>هشدار حیاتی فاویسم (G6PD):</strong> ${escapeHtml(g6pdWarningFa)}</div>`
    : '';

  const redFlagHtml = input.summary.redFlagNoticeFa
    ? `<div class="alert danger"><strong>هشدار بالینی فعال:</strong> ${escapeHtml(input.summary.redFlagNoticeFa)}</div>`
    : '';

  const overlapHtml =
    overlapWarningLinesFa.length > 0
      ? `<div class="alert warn"><strong>هشدار هم‌پوشانی کمد خانگی:</strong>${renderList(overlapWarningLinesFa, '')}</div>`
      : '';

  const orsHtml = orsStatusLineFa
    ? `<section class="box"><h2>وضعیت کم‌آبی و ORS امروز</h2><p>${escapeHtml(orsStatusLineFa)}</p></section>`
    : '';

  const printableHtmlFa = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>کارت خلاصه کودک مانوکید — ${escapeHtml(input.summary.childAliasFa)}</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; color: #162B2A; background: #ffffff; margin: 20px; line-height: 1.7; font-size: 13px; }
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
    ul { margin: 4px 0 0; padding-right: 18px; }
    .muted { color: #64748B; margin: 0; }
    footer { margin-top: 14px; border-top: 1px dashed #CBD5E1; padding-top: 8px; font-size: 11px; color: #64748B; }
    @media print { body { margin: 8mm; } }
  </style>
</head>
<body>
  <header>
    <h1>کارت خلاصه تحویل به پزشک و داروخانه — مانوکید</h1>
    <span class="meta">تاریخ تنظیم: ${escapeHtml(generatedJalaliFa)}</span>
  </header>
  ${g6pdHtml}
  ${redFlagHtml}
  ${overlapHtml}
  <div class="grid">
    <div class="pill"><strong>کودک و سن</strong>${escapeHtml(input.summary.childAliasFa)} · ${escapeHtml(input.summary.ageLabelFa)}</div>
    <div class="pill"><strong>وزن ثبت‌شده</strong>${escapeHtml(input.summary.weightLabelFa)}</div>
    <div class="pill"><strong>حساسیت دارویی</strong>${escapeHtml(input.summary.allergiesFa)}</div>
  </div>
  <section class="box">
    <h2>تب و تب‌برهای ۲۴ ساعت اخیر</h2>
    <p><strong>آخرین تب:</strong> ${escapeHtml(input.summary.latestFeverLabelFa)}${input.summary.peakFeverLabelFa ? ` (بیشینه: ${escapeHtml(input.summary.peakFeverLabelFa)})` : ''}</p>
    ${renderList(input.summary.recentDosesSummaryFa, 'در ۲۴ ساعت اخیر تب‌بری ثبت نشده است.')}
    ${input.summary.nextSafeDoseLinesFa.length > 0 ? renderList(input.summary.nextSafeDoseLinesFa, '') : ''}
  </section>
  <section class="box">
    <h2>سوسپانسیون‌های آماده و تاریخ دورریزی</h2>
    ${renderList(suspensionLinesFa, 'سوسپانسیون فعالی ثبت نشده است.')}
  </section>
  <section class="box">
    <h2>کمد داروی خانگی و داروهای فعلی</h2>
    <p><strong>داروهای ثبت‌شده در پروفایل:</strong> ${escapeHtml(input.summary.currentMedsFa)}</p>
    ${renderList(cabinetSummaryLinesFa, 'دارویی در کمد خانگی ثبت نشده است.')}
  </section>
  ${orsHtml}
  <footer>
    این برگه صرفاً خلاصه داده‌های ثبت‌شده توسط خانواده برای تسهیل بررسی توسط پزشک یا داروساز است و جایگزین معاینه یا نسخه پزشکی نیست.
  </footer>
</body>
</html>`;

  return {
    generatedJalaliFa,
    g6pdWarningFa,
    suspensionLinesFa,
    cabinetSummaryLinesFa,
    overlapWarningLinesFa,
    orsStatusLineFa,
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
