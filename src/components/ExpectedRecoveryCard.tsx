import React, { useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import {
  EXPECTED_RECOVERY_GUIDES,
  resolveSuggestedRecoveryIds,
  type RecoveryScenarioId,
} from '../domain/expectedRecovery.ts';

interface ExpectedRecoveryCardProps {
  contextHint?: string;
}

export const ExpectedRecoveryCard: React.FC<ExpectedRecoveryCardProps> = ({ contextHint }) => {
  const suggestedIds = useMemo(() => resolveSuggestedRecoveryIds(contextHint), [contextHint]);
  const [selection, setSelection] = useState<{ hint?: string; id: RecoveryScenarioId } | null>(null);
  if (suggestedIds.length === 0) return null;
  const selectedId = selection?.hint === contextHint && selection ? selection.id : suggestedIds[0];
  const activeGuide = EXPECTED_RECOVERY_GUIDES.find((g) => g.id === selectedId);
  if (!activeGuide) return null;

  return (
    <section
      data-testid="expected-recovery-card"
      className="no-print space-y-4 rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-primary)]">
            <Activity className="h-5 w-5 shrink-0" />
            <span>مسیر بهبودی و علائم قابل انتظار پس از شروع درمان</span>
          </div>
          <p className="mt-1 text-xs leading-5 text-[var(--mano-muted)]">
            راهنمای آموزشی عمومی؛ تشخیص یا پیش‌بینی قطعی نیست. در صورت بدتر شدن علائم یا وجود نشانه خطر، منتظر زمان‌های ذکرشده نمانید.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-primary)]">
          <Clock className="h-3.5 w-3.5" />
          <span>{activeGuide.typicalTimelineFa}</span>
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="انتخاب مسیر درمان یا علامت">
        {EXPECTED_RECOVERY_GUIDES.map((guide) => {
          const isSuggested = suggestedIds.includes(guide.id);
          const isSelected = guide.id === activeGuide.id;
          return (
            <button
              key={guide.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-testid={`recovery-chip-${guide.id}`}
              onClick={() => setSelection({ hint: contextHint, id: guide.id })}
              className={`min-h-[42px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                isSelected
                  ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                  : isSuggested
                    ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]/50 text-[var(--mano-ink)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
              }`}
            >
              {guide.shortTitleFa}
              {isSuggested && !isSelected ? ' ★' : ''}
            </button>
          );
        })}
      </div>

      <div className="space-y-3 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)]/60 p-4">
        <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
          {activeGuide.titleFa}
        </h3>
        <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6 text-[var(--mano-ink)]">
          {activeGuide.expectedCourseFa.map((point, idx) => (
            <li key={idx}>{point}</li>
          ))}
        </ul>

        <div className="rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)]/60 p-3 text-xs leading-6 text-[var(--mano-ink)] dark:bg-[var(--mano-surface)]">
          <span className="font-extrabold text-[var(--mano-primary)]">قانون تکمیل و استمرار دوره: </span>
          {activeGuide.courseCompletionRuleFa}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] p-3 text-xs leading-6 text-[var(--mano-ink)]">
            <div className="flex items-center gap-1.5 font-extrabold text-[var(--mano-success)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>مسیر مورد انتظار و طبیعی</span>
            </div>
            <p className="mt-1">{activeGuide.normalVsConcerningFa.mildExpectedFa}</p>
          </div>

          <div className="rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-xs leading-6 text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]">
            <div className="flex items-center gap-1.5 font-extrabold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>چه زمانی دوباره یا فوری به پزشک برویم؟</span>
            </div>
            <p className="mt-1">{activeGuide.normalVsConcerningFa.redFlagEscalationFa}</p>
          </div>
        </div>

        <p className="text-[11px] leading-5 text-[var(--mano-muted)]">
          <strong className="text-[var(--mano-ink)]">پرهیز مهم: </strong>
          {activeGuide.doNotDoFa}
        </p>
      </div>
    </section>
  );
};
