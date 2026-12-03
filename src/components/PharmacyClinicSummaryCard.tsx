import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, ClipboardList, Copy } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { buildPharmacyClinicSummary } from '../domain/pharmacyClinicSummary.ts';

interface PharmacyClinicSummaryCardProps {
  compact?: boolean;
}

export const PharmacyClinicSummaryCard: React.FC<PharmacyClinicSummaryCardProps> = ({
  compact = false,
}) => {
  const { childProfile, vaccineBirthDateEpochMs, timelineSnapshot, notify } = useMano();
  const [copied, setCopied] = useState(false);

  const summary = useMemo(
    () =>
      buildPharmacyClinicSummary({
        childProfile,
        birthDateEpochMs: vaccineBirthDateEpochMs,
        timelineSnapshot,
      }),
    [childProfile, vaccineBirthDateEpochMs, timelineSnapshot],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary.plainTextFa);
      setCopied(true);
      notify('کارت خلاصه کودک برای داروخانه و مطب کپی شد.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      notify('امکان کپی خودکار نبود؛ متن خلاصه روی صفحه قابل مشاهده است.', 'info');
    }
  };

  return (
    <section
      data-testid="pharmacy-clinic-summary-card"
      className={`rounded-[18px] border border-[var(--mano-info-border)]/85 bg-[var(--mano-surface-soft)]/70 dark:bg-[var(--mano-info-soft)]/55 ${
        compact ? 'mano-compact-summary space-y-2.5 p-3.5' : 'space-y-3 p-4 shadow-[0_4px_18px_rgba(18,43,42,0.04)] sm:p-5'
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
            <p className="mt-0.5 text-[11px] text-[var(--mano-muted)]">
              خلاصه یک‌نگاه سن، وزن، حساسیت و تب/داروی ۲۴س (قطعی و بدون نیاز به اینترنت)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          data-testid="pharmacy-clinic-copy-btn"
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] bg-[var(--mano-primary)] px-3.5 text-xs font-bold text-[var(--mano-on-primary)] shadow-xs transition-colors hover:bg-[var(--mano-primary-hover)]"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{copied ? 'کپی شد!' : 'کپی کارت برای داروخانه / پزشک'}</span>
        </button>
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

      <div className="grid grid-cols-1 gap-0 sm:grid-cols-3 sm:gap-2">
        <div className="rounded-[12px] border border-[var(--mano-border)]/70 bg-[var(--mano-surface)]/95 px-3 py-2">
          <div className="text-[11px] text-[var(--mano-muted)]">کودک و سن</div>
          <div className="mt-0.5 text-xs font-extrabold text-[var(--mano-ink)]">
            {summary.childAliasFa} · {summary.ageLabelFa}
          </div>
        </div>
        <div className="rounded-[12px] border border-[var(--mano-border)]/70 bg-[var(--mano-surface)]/95 px-3 py-2">
          <div className="text-[11px] text-[var(--mano-muted)]">وزن ثبت‌شده</div>
          <div className="mt-0.5 text-xs font-extrabold text-[var(--mano-primary)]">
            {summary.weightLabelFa}
          </div>
        </div>
        <div className="rounded-[12px] border border-[var(--mano-border)]/70 bg-[var(--mano-surface)]/95 px-3 py-2">
          <div className="text-[11px] text-[var(--mano-muted)]">حساسیت دارویی</div>
          <div className="mt-0.5 text-xs font-bold text-[var(--mano-ink)]">
            {summary.allergiesFa}
          </div>
        </div>
      </div>

      <div className="space-y-1.5 rounded-[12px] border border-[var(--mano-border)]/70 bg-[var(--mano-surface)]/95 p-3 text-xs leading-6">
        <div>
          <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">داروهای فعلی: </strong>
          <span className="text-[var(--mano-ink)]">{summary.currentMedsFa}</span>
        </div>
        <div>
          <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">تب ۲۴ ساعت اخیر: </strong>
          <span className="text-[var(--mano-ink)]">
            {summary.latestFeverLabelFa}
            {summary.peakFeverLabelFa ? ` (بیشینه: ${summary.peakFeverLabelFa})` : ''}
          </span>
        </div>
        <div>
          <strong className="font-bold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]">تب‌برهای ۲۴س: </strong>
          {summary.recentDosesSummaryFa.length > 0 ? (
            <ul className="mt-1 space-y-0.5 text-[11px] text-[var(--mano-muted)]">
              {summary.recentDosesSummaryFa.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
          ) : (
            <span className="text-[var(--mano-muted)]">در ۲۴ ساعت اخیر ثبت نشده</span>
          )}
        </div>
        {summary.nextSafeDoseLinesFa.length > 0 ? (
          <div className="border-t border-[var(--mano-border)]/70 pt-1.5 text-[11px] font-bold text-[var(--mano-primary)]">
            {summary.nextSafeDoseLinesFa.map((line, idx) => (
              <div key={idx}>{line}</div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
};
