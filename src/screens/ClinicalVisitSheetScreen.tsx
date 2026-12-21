import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ClipboardCopy,
  FileText,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  buildClinicalVisitSheet,
  type ChildG6pdStatus,
} from '../domain/clinicalVisitSheetEngine.ts';
import { openSafePrintableClinicalSheet } from '../domain/printExport.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';

const G6PD_OPTIONS: Array<{ id: ChildG6pdStatus; labelFa: string }> = [
  { id: 'unknown', labelFa: 'نامشخص (نیازمند بررسی)' },
  { id: 'confirmed_deficient', labelFa: 'مبتلا به فاویسم (G6PD)' },
  { id: 'none_reported', labelFa: 'گزارش نشده توسط والد' },
];

export const ClinicalVisitSheetScreen: React.FC = () => {
  const {
    childProfile,
    timelineSnapshot,
    treatmentPlan,
    growthMeasurements,
    vaccineBirthDateEpochMs,
    savedSyrupScans,
    savedLabReviews,
    savedVisitDrafts,
    navigate,
    notify,
  } = useMano();

  const [g6pdStatus, setG6pdStatus] = useState<ChildG6pdStatus>('unknown');

  const sheet = useMemo(
    () =>
      buildClinicalVisitSheet({
        profile: childProfile,
        g6pdStatus,
        timelineSnapshot,
        treatmentPlan,
        growthMeasurements,
        vaccineBirthDateEpochMs,
        recentSyrupScans: savedSyrupScans,
        recentLabReviews: savedLabReviews,
        recentVisitDrafts: savedVisitDrafts,
      }),
    [
      childProfile,
      g6pdStatus,
      timelineSnapshot,
      treatmentPlan,
      growthMeasurements,
      vaccineBirthDateEpochMs,
      savedSyrupScans,
      savedLabReviews,
      savedVisitDrafts,
    ],
  );

  const handlePrintPdf = () => {
    const ok = openSafePrintableClinicalSheet(sheet.printableDocument);
    if (ok) {
      notify('برگه یکپارچه A4 آماده چاپ و ذخیره PDF شد.', 'success');
    } else {
      notify('پنجره چاپ مسدود شد؛ لطفاً مجوز پنجره بازشو (Popup) را برای این صفحه فعال کنید.', 'danger');
    }
  };

  const handleCopyPlainText = async () => {
    try {
      await navigator.clipboard.writeText(sheet.plainTextFa);
      notify('متن خلاصه برگه ویزیت کپی شد؛ در اشتراک‌گذاری به حریم خصوصی کودک دقت کنید.', 'success');
    } catch {
      notify('کپی خودکار انجام نشد.', 'danger');
    }
  };

  const g6pdToneClass =
    sheet.g6pdBadge.tone === 'critical_danger'
      ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)]'
      : sheet.g6pdBadge.tone === 'caution_verify'
        ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-ink)]';

  const allergyToneClass =
    sheet.allergyBadge.tone === 'critical_danger'
      ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)]'
      : sheet.allergyBadge.tone === 'caution_verify'
        ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-ink)]';

  return (
    <div className="mano-sheet" data-testid="clinical-visit-sheet-screen">
      <ManoPageHeader
        variant="sheet"
        accentTone="teal"
        eyebrowFa="پرونده خلاصه ویزیت · A4 RTL"
        titleFa="برگه یکپارچه ویزیت پزشک و داروساز"
        descriptionFa="تجمیع خودکار هشدارهای ایمنی، خط زمانی تب و دارو، رشد WHO، اسکن شربت، آزمایش‌ها و یادداشت‌های شما در یک برگه آماده چاپ و PDF."
        onBackHome={() => navigate({ name: 'home' })}
      />

      {/* Quick Actions */}
      <section className="mano-sheet-section flex flex-wrap gap-3">
        <button
          type="button"
          data-testid="visit-sheet-print-pdf-btn"
          onClick={handlePrintPdf}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--mano-primary)] px-5 text-sm font-extrabold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)] sm:flex-none"
        >
          <Printer className="h-4 w-4 shrink-0" />
          <span>چاپ / ذخیره PDF جامع (A4)</span>
        </button>
        <button
          type="button"
          data-testid="visit-sheet-copy-btn"
          onClick={handleCopyPlainText}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--mano-primary)] px-5 text-sm font-extrabold text-[var(--mano-primary)] sm:flex-none"
        >
          <ClipboardCopy className="h-4 w-4 shrink-0" />
          <span>کپی خلاصه متنی برای ویزیت</span>
        </button>
      </section>

      {sheet.activeRedFlagTitleFa && sheet.activeRedFlagBodyFa ? (
        <section className="mano-sheet-section">
          <SeverityAlert
            severity="danger"
            title={sheet.activeRedFlagTitleFa}
            body={sheet.activeRedFlagBodyFa}
            testId="visit-sheet-red-flag"
          />
        </section>
      ) : null}

      {/* G6PD Selector & Safety Badges */}
      <section className="mano-sheet-section space-y-4">
        <div className="space-y-2">
          <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
            وضعیت فاویسم (G6PD) برای نمایش روی برگه ویزیت
          </h2>
          <div className="flex flex-wrap gap-2">
            {G6PD_OPTIONS.map((opt) => {
              const selected = sheet.g6pdStatusEffective === opt.id;
              const locked = sheet.g6pdAutoDetectedFromText && opt.id !== 'confirmed_deficient';
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={locked}
                  data-testid={`visit-sheet-g6pd-${opt.id}`}
                  onClick={() => setG6pdStatus(opt.id)}
                  className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    selected
                      ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                      : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                  }`}
                >
                  {opt.labelFa}
                </button>
              );
            })}
          </div>
          {sheet.g6pdAutoDetectedFromText ? (
            <p className="text-xs font-bold text-[var(--mano-danger-ink)]">
              به‌دلیل ثبت نشانه فاویسم/G6PD در حساسیت‌ها یا داروهای پرونده، این هشدار به‌صورت ایمن قفل شده است.
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className={`rounded-2xl border p-4 ${g6pdToneClass}`} data-testid="visit-sheet-g6pd-badge">
            <div className="flex items-center gap-2 text-xs font-extrabold">
              {sheet.g6pdBadge.tone === 'critical_danger' ? (
                <ShieldAlert className="h-4 w-4 shrink-0" />
              ) : (
                <ShieldCheck className="h-4 w-4 shrink-0" />
              )}
              <span>{sheet.g6pdBadge.titleFa}</span>
            </div>
            <p className="mt-2 text-xs leading-6">{sheet.g6pdBadge.detailFa}</p>
          </div>

          <div className={`rounded-2xl border p-4 ${allergyToneClass}`} data-testid="visit-sheet-allergy-badge">
            <div className="flex items-center gap-2 text-xs font-extrabold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{sheet.allergyBadge.titleFa}</span>
            </div>
            <p className="mt-2 text-xs leading-6">{sheet.allergyBadge.detailFa}</p>
            {sheet.allergyBadge.itemsFa.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sheet.allergyBadge.itemsFa.map((item) => (
                  <span key={item} className="rounded-lg bg-[var(--mano-surface)] px-2 py-0.5 text-xs font-bold">
                    {item}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Identity Snapshot */}
      <section className="mano-sheet-section space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">مشخصات پایه پرونده کودک</h2>
          <span className="text-xs text-[var(--mano-muted)]">{sheet.generatedAtLabelFa}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {sheet.identityFields.map((field) => (
            <div
              key={field.labelFa}
              className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)]/50 p-3"
            >
              <div className="text-[11px] font-bold text-[var(--mano-muted)]">{field.labelFa}</div>
              <div className="mt-1 tabular-nums text-start text-sm font-extrabold text-[var(--mano-ink)]">{field.valueFa}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 24h Fever & Dose Timeline */}
      <section className="mano-sheet-section space-y-3">
        <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">پایش ۲۴ ساعته تب و داروهای مصرف‌شده</h2>
        <div className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4 tabular-nums text-xs leading-7">
          <p className="font-bold text-[var(--mano-ink)]">آخرین دمای ثبت‌شده: {sheet.latestFeverFa}</p>
          {sheet.peakFever24hFa ? <p>اوج دمای ۲۴ ساعت گذشته: {sheet.peakFever24hFa}</p> : null}
          {sheet.antipyreticCountSummaryFa ? <p>{sheet.antipyreticCountSummaryFa}</p> : null}
          {sheet.recentDoseLinesFa.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 ps-5">
              {sheet.recentDoseLinesFa.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[var(--mano-muted)]">در ۲۴ ساعت اخیر نوبت دارویی ثبت نشده است.</p>
          )}
        </div>
      </section>

      {/* Treatment Plan, Growth, Scans, Labs & Drafts */}
      <section className="mano-sheet-section grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4">
          <h3 className="text-sm font-extrabold text-[var(--mano-ink)]">داروهای فعلی و برنامه مراقبت</h3>
          <p className="text-xs leading-6 text-[var(--mano-muted)]">{sheet.currentMedsFa}</p>
          {sheet.treatmentPlanLinesFa.length > 0 ? (
            <ul className="list-disc space-y-1 ps-5 text-xs leading-6">
              {sheet.treatmentPlanLinesFa.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          ) : null}
        </div>

        <div className="space-y-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4">
          <h3 className="text-sm font-extrabold text-[var(--mano-ink)]">خلاصه رشد WHO</h3>
          {sheet.growthSummaryLinesFa.length > 0 ? (
            <ul className="list-disc space-y-1 ps-5 tabular-nums text-xs leading-6">
              {sheet.growthSummaryLinesFa.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          ) : (
            <p className="text-xs text-[var(--mano-muted)]">اندازه‌گیری رشدی ثبت نشده است.</p>
          )}
        </div>

        <div className="space-y-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4">
          <h3 className="text-sm font-extrabold text-[var(--mano-ink)]">اسکن‌های اخیر شربت</h3>
          {sheet.syrupScanLinesFa.length > 0 ? (
            <ul className="list-disc space-y-1 ps-5 text-xs leading-6">
              {sheet.syrupScanLinesFa.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          ) : (
            <p className="text-xs text-[var(--mano-muted)]">اسکن شربتی ثبت نشده است.</p>
          )}
        </div>

        <div className="space-y-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4">
          <h3 className="text-sm font-extrabold text-[var(--mano-ink)]">آزمایش‌های مرور‌شده</h3>
          {sheet.labSummaryLinesFa.length > 0 ? (
            <ul className="list-disc space-y-1 ps-5 text-xs leading-6">
              {sheet.labSummaryLinesFa.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          ) : (
            <p className="text-xs text-[var(--mano-muted)]">آزمایشی ثبت نشده است.</p>
          )}
        </div>
      </section>

      <section className="mano-sheet-section space-y-2">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--mano-ink)]">
          <FileText className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
          <span>پیش‌نویس‌ها و پرسش‌های ویزیت</span>
        </div>
        {sheet.consultationNoteLinesFa.length > 0 ? (
          <ul className="list-disc space-y-1.5 ps-5 text-xs leading-6">
            {sheet.consultationNoteLinesFa.map((line, i) => <li key={i}>{line}</li>)}
          </ul>
        ) : (
          <p className="text-xs text-[var(--mano-muted)]">پیش‌نویس ویزیتی ثبت نشده است.</p>
        )}
      </section>

      <section className="mano-sheet-section">
        <SeverityAlert severity="info" title="تذکر ایمنی بالینی" body={sheet.disclaimerFa} />
      </section>
    </div>
  );
};
