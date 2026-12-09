import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle2,
  ClipboardList,
  FileText,
  HeartHandshake,
  HelpCircle,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import {
  CHECKPOINT_STATUS_LABELS_FA,
  DEVELOPMENTAL_AGE_WINDOWS,
  DEVELOPMENTAL_DOMAIN_LABELS_FA,
  recommendCheckpointWindow,
  summarizeWindowCheckpoints,
  type CheckpointObservationStatus,
  type DevelopmentalDomainId,
  type DevelopmentalPreVisitState,
} from '../domain/developmentalCheckpoints.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { SeverityAlert } from './SeverityAlert.tsx';

function domainIcon(domain: DevelopmentalDomainId) {
  switch (domain) {
    case 'SOCIAL_EMOTIONAL':
      return HeartHandshake;
    case 'LANGUAGE_COMM':
      return MessageCircle;
    case 'COGNITIVE':
      return Brain;
    case 'MOTOR':
      return Activity;
  }
}

function statusPillClass(status: CheckpointObservationStatus, selected: boolean): string {
  if (!selected) {
    return 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] hover:border-[var(--mano-primary)]/40';
  }
  switch (status) {
    case 'OBSERVED':
      return 'border-[var(--mano-success)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]';
    case 'NOT_YET':
      return 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]';
    case 'DISCUSS_WITH_DOCTOR':
      return 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]';
  }
}

export const DevelopmentalPreVisitChecklistPanel: React.FC<{
  childAgeMonths: number | null;
  state: DevelopmentalPreVisitState;
  onSetStatus: (itemId: string, status: CheckpointObservationStatus | null) => void;
  onSetRegressionConcern: (concern: boolean) => void;
  onSetParentNotes: (notesFa: string) => void;
  onAttachToVisitPdf: (digestTitleFa: string, linesFa: string[]) => void;
}> = ({
  childAgeMonths,
  state,
  onSetStatus,
  onSetRegressionConcern,
  onSetParentNotes,
  onAttachToVisitPdf,
}) => {
  const recommendedWindow = useMemo(
    () => recommendCheckpointWindow(childAgeMonths),
    [childAgeMonths],
  );
  const [selectedWindowId, setSelectedWindowId] = useState<string>(recommendedWindow.id);

  const activeWindow = useMemo(
    () => DEVELOPMENTAL_AGE_WINDOWS.find((w) => w.id === selectedWindowId) ?? recommendedWindow,
    [selectedWindowId, recommendedWindow],
  );

  const summary = useMemo(
    () => summarizeWindowCheckpoints(activeWindow, state),
    [activeWindow, state],
  );

  if (childAgeMonths === null || !Number.isFinite(childAgeMonths) || childAgeMonths < 2 || childAgeMonths >= 72) {
    return <p role="note" className="text-xs leading-6 text-[var(--mano-muted)]">برای چک‌لیست تکامل، سن معتبر ۲ ماه تا پایان ۵ سالگی لازم است. اگر درباره تکامل یا از دست رفتن مهارت نگرانی دارید، هرچه زودتر با پزشک اطفال تماس بگیرید.</p>;
  }

  return (
    <section
      className="space-y-4 rounded-[22px] border border-[var(--mano-info-border)] bg-[var(--mano-surface)] p-5 shadow-sm"
      data-testid="developmental-previsit-panel"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mano-info-soft)] px-3 py-1 text-xs font-extrabold text-[var(--mano-info)]">
            <ClipboardList className="h-3.5 w-3.5" />
            <span>چک‌لیست تکامل سنی پیش از ویزیت پزشک (غیرتشخیصی)</span>
          </div>
          <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
            آماده‌سازی مشاهده‌های والد برای معاینه دوره {activeWindow.labelFa}
          </h2>
          <p className="text-xs leading-6 text-[var(--mano-muted)]">
            {summary.nonDiagnosticDisclaimerFa} برای کودکی که بیش از سه هفته زودتر متولد شده، سن اصلاح‌شده باید با پزشک تعیین شود. این فهرست گزیده است و معادل ابزار استاندارد غربالگری نیست.
          </p>
        </div>

        <button
          type="button"
          data-testid="developmental-attach-visit-btn"
          onClick={() => onAttachToVisitPdf(summary.digestTitleFa, summary.summaryLinesFa)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
        >
          <FileText className="h-4 w-4" />
          <span>افزودن به برگه ویزیت و PDF پزشک</span>
        </button>
      </div>

      {/* Age Checkpoint Window Chips */}
      <div className="space-y-1.5">
        <div className="text-xs font-bold text-[var(--mano-ink)]">
          انتخاب پنجره سنی ویزیت ({childAgeMonths !== null ? `پیشنهاد خودکار بر اساس سن ${toPersianDigits(Math.floor(childAgeMonths))} ماه: ${recommendedWindow.labelFa}` : 'پنجره مناسب سن کودک را انتخاب کنید'}):
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {DEVELOPMENTAL_AGE_WINDOWS.map((win) => {
            const isSelected = win.id === activeWindow.id;
            const isRecommended = win.id === recommendedWindow.id;
            return (
              <button
                key={win.id}
                type="button"
                data-testid={`checkpoint-window-${win.id}`}
                onClick={() => setSelectedWindowId(win.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
                  isSelected
                    ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                }`}
              >
                {isRecommended ? <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                <span>{win.labelFa}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Iran Well-Child Guidance + Summary Badges */}
      <div className="rounded-2xl border border-[var(--mano-primary-border)]/70 bg-[var(--mano-primary-soft)]/50 p-3.5 text-xs leading-6 text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]">
        <div className="font-bold text-[var(--mano-primary)]">نکته مراقبت کودک سالم ایران ({activeWindow.labelFa}):</div>
        <div>{activeWindow.iranWellChildNoteFa}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mano-success-soft)] px-2.5 py-0.5 font-bold text-[var(--mano-success)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            مشاهده شده: {toPersianDigits(summary.observedCount)}/{toPersianDigits(summary.totalCount)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mano-info-soft)] px-2.5 py-0.5 font-bold text-[var(--mano-info)]">
            هنوز ندیده‌ام: {toPersianDigits(summary.notYetCount)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mano-gold-soft)] px-2.5 py-0.5 font-bold text-[var(--mano-gold-ink)]">
            <HelpCircle className="h-3.5 w-3.5" />
            طرح در ویزیت: {toPersianDigits(summary.discussCount)}
          </span>
        </div>
      </div>

      {/* Regression Concern Alert Switch */}
      <label
        className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-xs transition-colors ${
          state.regressionConcern
            ? 'border-[var(--mano-danger)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
            : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/70 text-[var(--mano-gold-ink)]'
        }`}
      >
        <input
          type="checkbox"
          data-testid="developmental-regression-toggle"
          checked={state.regressionConcern}
          onChange={(e) => onSetRegressionConcern(e.target.checked)}
          className="mt-0.5 h-5 w-5 accent-[var(--mano-danger)]"
        />
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-extrabold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>آیا مهارتی که کودک قبلاً انجام می‌داد اخیراً از دست رفته یا پسرفت کرده است؟</span>
          </div>
          <p className="font-normal opacity-90">
            برای نمونه، کاهش تماس چشمی، توقف کلمه‌های قبلی یا از دست رفتن توان حرکتی قبلی نیازمند ارزیابی زودتر پزشک اطفال است.
          </p>
        </div>
      </label>

      {state.regressionConcern ? (
        <SeverityAlert
          severity="danger"
          title="اولویت طرح در ویزیت پزشک ثبت شد"
          body="پسرفت یا از دست رفتن مهارت قبلی با تأخیر عادی متفاوت است؛ هرچه زودتر با پزشک اطفال تماس بگیرید و منتظر ویزیت دوره‌ای بعدی نمانید. این هشدار به برگه ویزیت PDF اضافه می‌شود."
          testId="developmental-regression-alert"
        />
      ) : null}

      {/* Domain Items with 3-State Pills */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {activeWindow.items.map((item) => {
          const Icon = domainIcon(item.domain);
          const currentStatus = state.statuses[item.id] ?? null;
          return (
            <article
              key={item.id}
              data-testid={`checkpoint-item-${item.id}`}
              className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)]/50 p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--mano-info)]">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{DEVELOPMENTAL_DOMAIN_LABELS_FA[item.domain]}</span>
              </div>
              <p className="text-xs font-bold leading-6 text-[var(--mano-ink)]">{item.promptFa}</p>
              <p className="text-[11px] leading-5 text-[var(--mano-muted)]">{item.watchHintFa}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(['OBSERVED', 'NOT_YET', 'DISCUSS_WITH_DOCTOR'] as const).map((statusOption) => {
                  const selected = currentStatus === statusOption;
                  return (
                    <button
                      key={statusOption}
                      type="button"
                      data-testid={`checkpoint-status-${item.id}-${statusOption}`}
                      aria-pressed={selected}
                      onClick={() => onSetStatus(item.id, selected ? null : statusOption)}
                      className={`min-h-[40px] rounded-xl border px-2.5 text-[11px] font-bold transition-colors ${statusPillClass(statusOption, selected)}`}
                    >
                      {CHECKPOINT_STATUS_LABELS_FA[statusOption]}
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>

      {/* Parent Pre-Visit Notes */}
      <div className="space-y-1.5">
        <label htmlFor="dev-parent-notes" className="block text-xs font-bold text-[var(--mano-ink)]">
          پرسش یا مشاهده والد برای طرح در ویزیت پزشک (اختیاری)
        </label>
        <textarea
          id="dev-parent-notes"
          data-testid="developmental-parent-notes"
          rows={2}
          value={state.parentNotesFa}
          onChange={(e) => onSetParentNotes(e.target.value)}
          placeholder="مثلاً: در محیط شلوغ کمتر به اسمش برمی‌گردد یا درباره تلفظ چند کلمه سؤال دارم..."
          className="mano-input w-full text-xs"
        />
      </div>
    </section>
  );
};
