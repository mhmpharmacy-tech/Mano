import React, { useMemo, useState } from 'react';
import { BookmarkCheck, ClipboardCopy, HeartPulse, Printer, RotateCcw, Send, Stethoscope } from 'lucide-react';
import {
  ADHERENCE_OPTIONS,
  CARE_FOLLOWUP_ADVERSE_FLAGS,
  SYMPTOM_TREND_OPTIONS,
  buildContinueCareSummaryFa,
  evaluateCareFollowUp,
  type CareFollowUpActionLevel,
  type ContinueCareContext,
  type MedicationAdherenceId,
  type SymptomTrendId,
} from '../domain/careFollowUp.ts';
import { DEFAULT_PRINT_DISCLAIMER_FA, openSafePrintableClinicalSheet } from '../domain/printExport.ts';
import { currentTimeFa } from '../domain/treatmentPlan.ts';
import { SeverityAlert } from './SeverityAlert.tsx';
import { ExpectedRecoveryCard } from './ExpectedRecoveryCard.tsx';
import { DisclosureSection } from './DisclosureSection.tsx';

export interface CareFollowUpDraftPayload {
  symptomTrend: SymptomTrendId;
  adherence: MedicationAdherenceId;
  adverseFlagIds: string[];
  parentNoteFa: string;
  actionLevel: CareFollowUpActionLevel;
  headlineFa: string;
  handoffTextFa: string;
}

interface CareFollowUpCardProps {
  context: ContinueCareContext;
  onCopySuccess: (messageFa: string) => void;
  onAskPharmacist: () => void;
  onSaveFollowUp?: (draft: CareFollowUpDraftPayload) => void;
  onSendToPharmacistQueue?: (draft: CareFollowUpDraftPayload) => void;
  embedded?: boolean;
}

export const CareFollowUpCard: React.FC<CareFollowUpCardProps> = ({
  context,
  onCopySuccess,
  onAskPharmacist,
  onSaveFollowUp,
  onSendToPharmacistQueue,
  embedded = false,
}) => {
  const [symptomTrend, setSymptomTrend] = useState<SymptomTrendId | null>(null);
  const [adherence, setAdherence] = useState<MedicationAdherenceId | null>(null);
  const [adverseFlagIds, setAdverseFlagIds] = useState<string[]>([]);
  const [parentNoteFa, setParentNoteFa] = useState('');
  const [sentQueueFingerprint, setSentQueueFingerprint] = useState('');

  const toggleFlag = (id: string) => {
    setAdverseFlagIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleReset = () => {
    setSymptomTrend(null);
    setAdherence(null);
    setAdverseFlagIds([]);
    setParentNoteFa('');
    setSentQueueFingerprint('');
  };

  const evaluation = useMemo(
    () => symptomTrend && adherence ? evaluateCareFollowUp({ symptomTrend, adherence, adverseFlagIds, parentNoteFa }) : null,
    [symptomTrend, adherence, adverseFlagIds, parentNoteFa],
  );

  const handoffText = useMemo(
    () => symptomTrend && adherence && evaluation ? buildContinueCareSummaryFa({ symptomTrend, adherence, adverseFlagIds, parentNoteFa }, evaluation, context) : '',
    [symptomTrend, adherence, adverseFlagIds, parentNoteFa, evaluation, context],
  );

  const draftFingerprint = `${symptomTrend}|${adherence}|${[...adverseFlagIds].sort().join(',')}|${parentNoteFa.trim()}`;
  const alreadySentToQueue = sentQueueFingerprint === draftFingerprint;

  const buildPayload = (): CareFollowUpDraftPayload => {
    if (!symptomTrend || !adherence || !evaluation) throw Error('Follow-up answers required');
    return ({
    symptomTrend,
    adherence,
    adverseFlagIds: [...adverseFlagIds],
    parentNoteFa: parentNoteFa.trim(),
    actionLevel: evaluation.actionLevel,
    headlineFa: evaluation.headlineFa,
    handoffTextFa: handoffText,
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(handoffText);
      onCopySuccess('خلاصه «پیگیری منزل و ادامه مراقبت قبلی» کپی شد.');
    } catch {
      onCopySuccess('کپی خودکار فعال نبود؛ متن خلاصه را از کادر زیر بردارید.');
    }
  };

  const handlePrint = () => {
    if (!evaluation) return;
    const ok = openSafePrintableClinicalSheet({
      titleFa: 'خلاصه پیگیری منزل و ادامه مراقبت کودک',
      subtitleFa: context.childAliasFa ? `کودک: ${context.childAliasFa}` : 'گزارش پیگیری خانواده',
      badgeFa: evaluation.headlineFa,
      generatedAtFa: `امروز ${currentTimeFa()}`,
      sections: [
        {
          headingFa: 'گزارش ساختاریافته پیگیری منزل',
          linesFa: handoffText.split('\n'),
        },
      ],
      disclaimerFa: DEFAULT_PRINT_DISCLAIMER_FA,
    });
    if (!ok) {
      onCopySuccess('پنجره چاپ توسط مرورگر مسدود شد؛ لطفاً اجازه باز شدن پنجره چاپ را بدهید.');
    }
  };

  const handleSendQueue = () => {
    if (!evaluation || !onSendToPharmacistQueue || alreadySentToQueue) return;
    onSendToPharmacistQueue(buildPayload());
    setSentQueueFingerprint(draftFingerprint);
  };

  const urgentBeforeCompletion = !evaluation && (symptomTrend === 'WORSENING' || CARE_FOLLOWUP_ADVERSE_FLAGS.some(flag => flag.isRedFlag && adverseFlagIds.includes(flag.id)));

  const severity =
    evaluation?.actionLevel === 'URGENT_ESCALATION'
      ? 'danger'
      : evaluation?.actionLevel === 'PHARMACIST_REVIEW'
        ? 'caution'
        : 'success';

  return (
    <section
      data-testid="care-followup-panel"
      className={embedded ? 'no-print space-y-4' : 'no-print mano-card space-y-4 p-5'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-primary)]">
            <HeartPulse className="h-5 w-5" />
            <span>پیگیری وضعیت کودک در منزل و ادامه مراقبت قبلی</span>
          </div>
          <p className="mt-1 text-xs text-[var(--mano-muted)]">
            کارت مراقبت ← استفاده در منزل ← پیگیری خانواده ← بازبینی داروساز ← ادامه مراقبت
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] px-3 text-xs font-bold text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>شروع مجدد</span>
        </button>
      </div>

      {/* Symptom Trend */}
      <div className="space-y-1.5">
        <div className="text-xs font-extrabold text-[var(--mano-ink)]">
          ۱. روند کلی علائم کودک پس از شروع مراقبت:
        </div>
        <div className="flex flex-wrap gap-2">
          {SYMPTOM_TREND_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`followup-trend-${opt.id}`}
              aria-pressed={symptomTrend === opt.id}
              onClick={() => setSymptomTrend(opt.id)}
              className={`min-h-[48px] rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                symptomTrend === opt.id
                  ? opt.id === 'WORSENING'
                    ? 'border-[var(--mano-danger)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)]'
                    : 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
              }`}
            >
              {opt.labelFa}
            </button>
          ))}
        </div>
      </div>

      {/* Medication Adherence */}
      <div className="space-y-1.5">
        <div className="text-xs font-extrabold text-[var(--mano-ink)]">
          ۲. وضعیت مصرف دارو مطابق کارت مراقبت:
        </div>
        <div className="flex flex-wrap gap-2">
          {ADHERENCE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`followup-adherence-${opt.id}`}
              aria-pressed={adherence === opt.id}
              onClick={() => setAdherence(opt.id)}
              className={`min-h-[48px] rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                adherence === opt.id
                  ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
              }`}
            >
              {opt.labelFa}
            </button>
          ))}
        </div>
      </div>

      {/* Adverse Sign / Red-Flag Screening */}
      <div className="space-y-1.5">
        <div className="text-xs font-extrabold text-[var(--mano-ink)]">
          ۳. بررسی عوارض جدید یا نشانه‌های هشدار (در صورت وجود تیک بزنید):
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CARE_FOLLOWUP_ADVERSE_FLAGS.map((flag) => {
            const checked = adverseFlagIds.includes(flag.id);
            return (
              <label
                key={flag.id}
                className={`flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs leading-5 ${
                  checked
                    ? flag.isRedFlag
                      ? 'border-[var(--mano-danger)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)]'
                      : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)] dark:bg-[var(--mano-surface-soft)]'
                }`}
              >
                <input
                  type="checkbox"
                  data-testid={`followup-flag-${flag.id}`}
                  checked={checked}
                  onChange={() => toggleFlag(flag.id)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--mano-danger)]"
                />
                <span className="font-semibold">{flag.labelFa}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="care-followup-note" className="block text-xs font-bold">
          ۴. یادداشت والد برای بازبینی داروساز (اختیاری)
        </label>
        <input
          id="care-followup-note"
          type="text"
          value={parentNoteFa}
          onChange={(e) => setParentNoteFa(e.target.value)}
          placeholder="مثلاً نوبت عصر را نیم‌ساعت دیرتر خورد یا طعم شربت را سخت قبول می‌کند"
          className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-xs"
        />
      </div>

      {urgentBeforeCompletion && <p data-testid="care-followup-early-urgent" role="alert" className="font-bold text-[var(--mano-danger)]">نشانه هشدار یا بدتر شدن علائم ثبت شده است. منتظر تکمیل فرم یا پاسخ آنلاین نمانید؛ فوراً برای ارزیابی پزشکی اقدام کنید. در وضعیت اورژانسی به نزدیک‌ترین مرکز اورژانس مراجعه کنید.</p>}
      {!evaluation && <p role="status" className="text-sm">روند علائم و وضعیت مصرف دارو را مشخص کنید. در صورت وجود نشانه خطر، منتظر تکمیل فرم یا پاسخ داروساز نمانید و فوراً به پزشک یا اورژانس مراجعه کنید.</p>}
      {evaluation && <SeverityAlert
        severity={severity}
        title={evaluation.headlineFa}
        body={evaluation.guidanceFa}
        bullets={evaluation.nextStepsFa as string[]}
      />}

      {embedded ? (
        <DisclosureSection
          titleFa="مسیر بهبودی و علائم قابل انتظار"
          subtitleFa="نشانه‌های معمول پس از شروع مراقبت و زمان مراجعه مجدد"
          tone="sage"
          className="border-t border-b border-[var(--mano-hairline)] -mx-4 sm:-mx-6"
        >
          <ExpectedRecoveryCard embedded contextHint={context.activeCareCardTitleFa} />
        </DisclosureSection>
      ) : (
        <ExpectedRecoveryCard contextHint={context.activeCareCardTitleFa} />
      )}

      {evaluation && <div className="space-y-3">
        <p className="text-xs leading-6">این گزارش محلی است؛ ثبت در صف محلی به معنی دریافت توسط داروساز نیست. برای ارتباط واقعی از مسیر مشاوره آنلاین فعال یا مراجعه حضوری استفاده کنید.</p>
        <pre
          data-testid="care-followup-handoff-preview"
          className="whitespace-pre-wrap rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-3 font-sans text-xs leading-6 text-[var(--mano-ink)]"
        >
          {handoffText}
        </pre>
        <div className="flex flex-wrap gap-2">
          {onSendToPharmacistQueue ? (
            <button
              type="button"
              data-testid="care-followup-send-queue-btn"
              disabled={alreadySentToQueue}
              onClick={handleSendQueue}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[var(--mano-plum)] px-4 text-xs font-bold text-[var(--mano-on-plum)] hover:bg-[var(--mano-plum-ink)] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{alreadySentToQueue ? 'در صف محلی ثبت شد ✓' : 'ثبت در صف محلی (بدون ارسال آنلاین)'}</span>
            </button>
          ) : null}
          {onSaveFollowUp ? (
            <button
              type="button"
              data-testid="care-followup-save-btn"
              onClick={() => onSaveFollowUp(buildPayload())}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
            >
              <BookmarkCheck className="h-4 w-4" />
              <span>ذخیره پیگیری در پرونده</span>
            </button>
          ) : null}
          <button
            type="button"
            data-testid="care-followup-print-btn"
            onClick={handlePrint}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[var(--mano-info)] bg-[var(--mano-info-soft)] px-3.5 text-xs font-bold text-[var(--mano-info-ink)] hover:bg-[var(--mano-info-soft-hover)]"
          >
            <Printer className="h-4 w-4" />
            <span>چاپ / PDF</span>
          </button>
          <button
            type="button"
            data-testid="care-followup-copy-btn"
            onClick={handleCopy}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3.5 text-xs font-bold text-[var(--mano-ink)] hover:border-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]"
          >
            <ClipboardCopy className="h-4 w-4" />
            <span>کپی خلاصه</span>
          </button>

        </div>
      </div>}
      <button
            type="button"
            data-testid="care-followup-ask-pharmacist-btn"
            onClick={onAskPharmacist}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3.5 text-xs font-bold text-[var(--mano-ink)] hover:border-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]"
          >
            <Stethoscope className="h-4 w-4" />
            <span>صفحه مشاوره داروساز</span>
          </button>
    </section>
  );
};
