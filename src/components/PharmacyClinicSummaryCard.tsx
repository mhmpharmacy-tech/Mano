import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, ClipboardList, Copy, Printer, Share2 } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { buildPharmacyClinicSummary } from '../domain/pharmacyClinicSummary.ts';
import { loadTrackedSuspensions } from '../domain/suspensionDiscardTracker.ts';
import { loadHomeMedicineCabinet } from '../domain/homeMedicineCabinet.ts';
import { loadLatestOrsAssessment } from '../domain/pediatricOrsEngine.ts';
import { loadG6pdShieldEnabled } from '../domain/g6pdActiveShield.ts';
import { resolveClinicalAge } from '../domain/clinicalAge.ts';
import {
  recommendCheckpointWindow,
  summarizeWindowCheckpoints,
} from '../domain/developmentalCheckpoints.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import {
  buildClinicVisitSheet,
  openPrintableClinicSheet,
} from '../domain/clinicVisitSheetBuilder.ts';

interface PharmacyClinicSummaryCardProps {
  compact?: boolean;
  embedded?: boolean;
  testId?: string;
}

export const PharmacyClinicSummaryCard: React.FC<PharmacyClinicSummaryCardProps> = ({
  compact = false,
  embedded = false,
  testId = 'pharmacy-clinic-summary-card',
}) => {
  const {
    childProfile,
    vaccineBirthDateEpochMs,
    feverLogs,
    doseLogs,
    timelineSnapshot,
    developmentalPreVisit,
    notify,
  } = useMano();
  const [copied, setCopied] = useState(false);
  const [windowHours, setWindowHours] = useState<24 | 72>(24);
  const [includeFeverAndDoses, setIncludeFeverAndDoses] = useState(true);
  const [includeSuspensionsAndCabinet, setIncludeSuspensionsAndCabinet] = useState(true);
  const [includeOrs, setIncludeOrs] = useState(true);
  const [includeDevelopmental, setIncludeDevelopmental] = useState(true);

  const summary = useMemo(
    () =>
      buildPharmacyClinicSummary({
        childProfile,
        birthDateEpochMs: vaccineBirthDateEpochMs,
        timelineSnapshot,
      }),
    [childProfile, vaccineBirthDateEpochMs, timelineSnapshot],
  );

  const developmentalSummary = useMemo(() => {
    const hasAnyInput =
      Object.keys(developmentalPreVisit.statuses).length > 0 ||
      developmentalPreVisit.regressionConcern ||
      developmentalPreVisit.parentNotesFa.trim().length > 0;
    if (!hasAnyInput) return null;
    const age = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
    const recommendedWin = recommendCheckpointWindow(age.ageMonths);
    return summarizeWindowCheckpoints(recommendedWin, developmentalPreVisit);
  }, [childProfile, vaccineBirthDateEpochMs, developmentalPreVisit]);

  const visitSheet = useMemo(
    () =>
      buildClinicVisitSheet({
        summary,
        suspensions: loadTrackedSuspensions(),
        cabinetItems: loadHomeMedicineCabinet(),
        latestOrs: loadLatestOrsAssessment(),
        g6pdShieldEnabled: loadG6pdShieldEnabled(),
        tempPoints: feverLogs,
        dosePoints: doseLogs,
        developmentalSummary,
        options: {
          timeWindowHours: windowHours,
          includeFeverAndDoses,
          includeSuspensionsAndCabinet,
          includeOrs,
          includeDevelopmentalChecklist: includeDevelopmental,
        },
      }),
    [
      summary,
      feverLogs,
      doseLogs,
      developmentalSummary,
      windowHours,
      includeFeverAndDoses,
      includeSuspensionsAndCabinet,
      includeOrs,
      includeDevelopmental,
    ],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(visitSheet.fullPlainTextFa);
      setCopied(true);
      notify('کارت خلاصه کودک برای داروخانه و مطب کپی شد.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      notify('امکان کپی خودکار نبود؛ متن خلاصه روی صفحه قابل مشاهده است.', 'info');
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'کارت خلاصه کودک مانوکید',
          text: visitSheet.fullPlainTextFa,
        });
        notify('خلاصه وضعیت کودک به اشتراک گذاشته شد.', 'success');
        return;
      } catch {
        // Fall back to copy if user dismissed or browser denied share
      }
    }
    await handleCopy();
  };

  const handlePrint = () => {
    const ok = openPrintableClinicSheet(visitSheet.printableHtmlFa);
    if (!ok) {
      notify('پنجره چاپ مسدود شد؛ لطفاً مجوز باز شدن پنجره چاپ را فعال کنید.', 'info');
    }
  };

  return (
    <section
      data-testid={testId} data-orbit-report=""
      className={`${
        embedded
          ? 'bg-transparent'
          : 'rounded-[18px] border border-[var(--mano-info-border)]/85 bg-[var(--mano-surface-soft)]/70 dark:bg-[var(--mano-info-soft)]/55'
      } ${
        compact ? 'mano-compact-summary space-y-2.5 p-3.5' : embedded ? 'space-y-3' : 'space-y-3 p-4 sm:p-5'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
            <ClipboardList className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
              کارت آماده تحویل به داروخانه و مطب
            </h3>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              گزارش یک‌نگاه و PDF با نمودار تب ({toPersianDigits(windowHours)} ساعته)، سوسپانسیون‌ها، کمد خانگی، ORS و چک‌لیست تکامل
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            data-testid="pharmacy-clinic-copy-btn"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[14px] bg-[var(--mano-primary)] px-3.5 text-xs font-bold text-[var(--mano-on-primary)] transition-colors hover:bg-[var(--mano-primary-hover)]"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'کپی شد!' : 'کپی کارت'}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            data-testid="pharmacy-clinic-share-btn"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold text-[var(--mano-ink)] hover:bg-[var(--mano-bg)]"
          >
            <Share2 className="h-4 w-4" />
            <span>اشتراک‌گذاری</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            data-testid="pharmacy-clinic-print-btn"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] px-3 text-xs font-bold text-[var(--mano-info-ink)] hover:opacity-90"
          >
            <Printer className="h-4 w-4" />
            <span>چاپ / PDF پیشرفته</span>
          </button>
        </div>
      </div>

      {/* Report Window & Section Inclusion Toggles */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <button
          type="button"
          data-testid="clinic-window-24h" aria-pressed={windowHours===24}
          onClick={() => setWindowHours(24)}
          className={`min-h-[36px] rounded-xl border px-2.5 font-bold transition-colors ${
            windowHours === 24
              ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
          }`}
        >
          بازه ۲۴ ساعت
        </button>
        <button
          type="button"
          data-testid="clinic-window-72h" aria-pressed={windowHours===72}
          onClick={() => setWindowHours(72)}
          className={`min-h-[36px] rounded-xl border px-2.5 font-bold transition-colors ${
            windowHours === 72
              ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
          }`}
        >
          بازه ۷۲ ساعت + نمودار تب
        </button>
        <button
          type="button"
          aria-pressed={includeFeverAndDoses}
          onClick={() => setIncludeFeverAndDoses((v) => !v)}
          className={`min-h-[36px] rounded-xl border px-2.5 font-bold ${
            includeFeverAndDoses
              ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
          }`}
        >
          تب و دارو
        </button>
        <button
          type="button"
          aria-pressed={includeSuspensionsAndCabinet}
          onClick={() => setIncludeSuspensionsAndCabinet((v) => !v)}
          className={`min-h-[36px] rounded-xl border px-2.5 font-bold ${
            includeSuspensionsAndCabinet
              ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
          }`}
        >
          سوسپانسیون و کمد
        </button>
        <button
          type="button"
          aria-pressed={includeOrs}
          onClick={() => setIncludeOrs((v) => !v)}
          className={`min-h-[36px] rounded-xl border px-2.5 font-bold ${
            includeOrs
              ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
          }`}
        >
          ORS
        </button>
        <button
          type="button"
          aria-pressed={includeDevelopmental}
          onClick={() => setIncludeDevelopmental((v) => !v)}
          className={`min-h-[36px] rounded-xl border px-2.5 font-bold ${
            includeDevelopmental
              ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
          }`}
        >
          چک‌لیست تکامل
        </button>
      </div>

      {visitSheet.g6pdWarningFa ? (
        <div
          data-testid="pharmacy-clinic-g6pd-alert"
          className="flex items-start gap-2 rounded-[12px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-3 py-2 text-xs font-extrabold text-[var(--mano-danger)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{visitSheet.g6pdWarningFa}</span>
        </div>
      ) : null}

      <div
        data-testid="pharmacy-clinic-allergy-badge"
        className={`flex flex-wrap items-center justify-between gap-2 rounded-[12px] border px-3 py-2 text-xs ${
          visitSheet.allergyBadge.kind === 'danger'
            ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
            : visitSheet.allergyBadge.kind === 'warn'
              ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
              : 'border-[var(--mano-border)] bg-[var(--mano-primary-soft)]/50 text-[var(--mano-primary)]'
        }`}
      >
        <div className="min-w-0 flex-1">
          <span className="font-extrabold">{visitSheet.allergyBadge.labelFa}: </span>
          <span className="font-semibold">{visitSheet.allergyBadge.detailFa}</span>
        </div>
        <span
          dir="ltr"
          className="shrink-0 rounded-full border border-current/30 bg-[var(--mano-surface)]/80 px-2 py-0.5 text-[11px] font-extrabold tracking-wide"
        >
          {visitSheet.allergyBadge.codeEn}
        </span>
      </div>

      {summary.redFlagNoticeFa ? (
        <div
          data-testid="pharmacy-clinic-redflag"
          className="flex items-start gap-2 rounded-[12px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-3 py-2 text-xs font-extrabold text-[var(--mano-danger)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{summary.redFlagNoticeFa}</span>
        </div>
      ) : null}

      {visitSheet.overlapWarningLinesFa.length > 0 ? (
        <div
          data-testid="pharmacy-clinic-overlap-alert"
          className="flex items-start gap-2 rounded-[12px] border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-3 py-2 text-xs font-bold text-[var(--mano-gold-ink)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{visitSheet.overlapWarningLinesFa[0]}</span>
        </div>
      ) : null}

      <div className="clinic-facts grid grid-cols-1 gap-2 sm:grid-cols-2" data-expanded={Boolean(visitSheet.windowSummary)}>
        <div className="py-2.5 sm:px-3">
          <div className="text-xs text-[var(--mano-muted)]">مشخصات کودک</div>
          <div className="mt-0.5 text-xs font-extrabold text-[var(--mano-ink)]">
            {summary.childAliasFa} · {summary.ageLabelFa} · {summary.weightLabelFa}
          </div>
        </div>
        <div className="py-2.5 sm:px-3">
          <div className="text-xs text-[var(--mano-muted)]">حساسیت دارویی</div>
          <div className="mt-0.5 text-xs font-bold text-[var(--mano-ink)]">
            {summary.allergiesFa}
          </div>
        </div>
        {visitSheet.windowSummary && <>
          <div className="py-2.5 sm:px-3">
            <div>آخرین دمای ثبت‌شده</div>
            <strong>{visitSheet.windowSummary.feverHeadlineFa}</strong>
          </div>
          <div className="py-2.5 sm:px-3">
            <div>نوبت‌های دارویی ثبت‌شده</div>
            <strong>{visitSheet.windowSummary.doseCount === null ? 'نامشخص' : toPersianDigits(visitSheet.windowSummary.doseCount)} در {toPersianDigits(windowHours)} ساعت</strong>
          </div>
        </>}
      </div>

      <div className="space-y-1.5 pt-1 text-xs leading-6">
        <div>
          <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">سابقه بیماری‌های قبلی: </strong>
          <span className="text-[var(--mano-ink)]">{summary.pastMedicalHistoryFa || 'ثبت‌نشده'}</span>
        </div>
        <div>
          <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">داروهای فعلی: </strong>
          <span className="text-[var(--mano-ink)]">{summary.currentMedsFa}</span>
        </div>
        {visitSheet.windowSummary ? (
          <>
            <div>
              <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
                تب {toPersianDigits(windowHours)} ساعت اخیر:{' '}
              </strong>
              <span className="text-[var(--mano-ink)]">
                {visitSheet.windowSummary.feverHeadlineFa}
                {visitSheet.windowSummary.peakHeadlineFa ? ` (بیشینه: ${visitSheet.windowSummary.peakHeadlineFa})` : ''}
              </span>
            </div>
            <div>
              <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">
                تب‌برهای {toPersianDigits(windowHours)}س:{' '}
              </strong>
              {visitSheet.windowSummary.doseRowsFa.length > 0 ? (
                <ul className="mt-1 space-y-0.5 text-xs text-[var(--mano-muted)]">
                  {visitSheet.windowSummary.doseRowsFa.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
              ) : (
                <span className="text-[var(--mano-muted)]">در این بازه ثبت نشده</span>
              )}
            </div>
          </>
        ) : null}
        {visitSheet.suspensionLinesFa.length > 0 ? (
          <div className="border-t border-[var(--mano-border)]/70 pt-1.5">
            <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">سوسپانسیون‌های فعال: </strong>
            <ul className="mt-0.5 space-y-0.5 text-xs text-[var(--mano-ink)]">
              {visitSheet.suspensionLinesFa.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {visitSheet.orsStatusLineFa ? (
          <div className="border-t border-[var(--mano-border)]/70 pt-1.5 text-xs">
            <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">وضعیت کم‌آبی/ORS امروز: </strong>
            <span className="text-[var(--mano-ink)]">{visitSheet.orsStatusLineFa}</span>
          </div>
        ) : null}
        {visitSheet.developmentalSummaryLinesFa.length > 0 ? (
          <div className="border-t border-[var(--mano-border)]/70 pt-1.5 text-xs">
            <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">چک‌لیست تکامل پیش از ویزیت: </strong>
            <span className="text-[var(--mano-ink)]">{visitSheet.developmentalSummaryLinesFa[0]}</span>
          </div>
        ) : null}
        {includeFeverAndDoses && summary.nextSafeDoseLinesFa.length > 0 ? (
          <div className="border-t border-[var(--mano-border)]/70 pt-1.5 text-xs font-bold text-[var(--mano-primary)]">
            {summary.nextSafeDoseLinesFa.map((line, idx) => (
              <div key={idx}>{line}</div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
};
