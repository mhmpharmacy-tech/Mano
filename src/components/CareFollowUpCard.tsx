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
}

export const CareFollowUpCard: React.FC<CareFollowUpCardProps> = ({
  context,
  onCopySuccess,
  onAskPharmacist,
  onSaveFollowUp,
  onSendToPharmacistQueue,
}) => {
  const [symptomTrend, setSymptomTrend] = useState<SymptomTrendId>('IMPROVING');
  const [adherence, setAdherence] = useState<MedicationAdherenceId>('TAKEN_AS_DIRECTED');
  const [adverseFlagIds, setAdverseFlagIds] = useState<string[]>([]);
  const [parentNoteFa, setParentNoteFa] = useState('');
  const [sentQueueFingerprint, setSentQueueFingerprint] = useState('');

  const toggleFlag = (id: string) => {
    setAdverseFlagIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleReset = () => {
    setSymptomTrend('IMPROVING');
    setAdherence('TAKEN_AS_DIRECTED');
    setAdverseFlagIds([]);
    setParentNoteFa('');
    setSentQueueFingerprint('');
  };

  const evaluation = useMemo(
    () => evaluateCareFollowUp({ symptomTrend, adherence, adverseFlagIds, parentNoteFa }),
    [symptomTrend, adherence, adverseFlagIds, parentNoteFa],
  );

  const handoffText = useMemo(
    () => buildContinueCareSummaryFa({ symptomTrend, adherence, adverseFlagIds, parentNoteFa }, evaluation, context),
    [symptomTrend, adherence, adverseFlagIds, parentNoteFa, evaluation, context],
  );

  const draftFingerprint = `${symptomTrend}|${adherence}|${[...adverseFlagIds].sort().join(',')}|${parentNoteFa.trim()}`;
  const alreadySentToQueue = sentQueueFingerprint === draftFingerprint;

  const buildPayload = (): CareFollowUpDraftPayload => ({
    symptomTrend,
    adherence,
    adverseFlagIds: [...adverseFlagIds],
    parentNoteFa: parentNoteFa.trim(),
    actionLevel: evaluation.actionLevel,
    headlineFa: evaluation.headlineFa,
    handoffTextFa: handoffText,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(handoffText);
      onCopySuccess('خلاصه «پیگیری منزل و ادامه مراقبت قبلی» کپی شد.');
    } catch {
      onCopySuccess('کپی خودکار فعال نبود؛ متن خلاصه را از کادر زیر بردارید.');
    }
  };

  const handlePrint = () => {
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
    if (!onSendToPharmacistQueue || alreadySentToQueue) return;
    onSendToPharmacistQueue(buildPayload());
    setSentQueueFingerprint(draftFingerprint);
  };

  const severity =
    evaluation.actionLevel === 'URGENT_ESCALATION'
      ? 'urgent'
      : evaluation.actionLevel === 'PHARMACIST_REVIEW'
        ? 'caution'
        : 'safe';

  return (
    <section
      data-testid="care-followup-panel"
      className="no-print space-y-4 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
            <HeartPulse className="h-5 w-5" />
            <span>پیگیری وضعیت کودک در منزل و ادامه مراقبت قبلی</span>
          </div>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
            کارت مراقبت ← استفاده در منزل ← پیگیری خانواده ← بازبینی داروساز ← ادامه مراقبت
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] px-3 text-xs font-bold text-[#476260] hover:bg-[#F1F7F5] dark:border-[#264148] dark:text-[#A4BEB9] dark:hover:bg-[#192F34]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>شروع مجدد</span>
        </button>
      </div>

      {/* Symptom Trend */}
      <div className="space-y-1.5">
        <div className="text-xs font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
          ۱. روند کلی علائم کودک پس از شروع مراقبت:
        </div>
        <div className="flex flex-wrap gap-2">
          {SYMPTOM_TREND_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`followup-trend-${opt.id}`}
              onClick={() => setSymptomTrend(opt.id)}
              className={`min-h-[48px] rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                symptomTrend === opt.id
                  ? opt.id === 'WORSENING'
                    ? 'border-[#B84231] bg-[#FCECE7] text-[#8E2B1E] dark:border-[#F49586] dark:bg-[#3A201E] dark:text-[#FCECE7]'
                    : 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#143232] dark:text-[#66DFD1]'
                  : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
              }`}
            >
              {opt.labelFa}
            </button>
          ))}
        </div>
      </div>

      {/* Medication Adherence */}
      <div className="space-y-1.5">
        <div className="text-xs font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
          ۲. وضعیت مصرف دارو مطابق کارت مراقبت:
        </div>
        <div className="flex flex-wrap gap-2">
          {ADHERENCE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`followup-adherence-${opt.id}`}
              onClick={() => setAdherence(opt.id)}
              className={`min-h-[48px] rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                adherence === opt.id
                  ? 'border-[#165E7D] bg-[#E1F1F7] text-[#124C66] dark:border-[#75C9EE] dark:bg-[#142E3D] dark:text-[#D8F1FC]'
                  : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
              }`}
            >
              {opt.labelFa}
            </button>
          ))}
        </div>
      </div>

      {/* Adverse Sign / Red-Flag Screening */}
      <div className="space-y-1.5">
        <div className="text-xs font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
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
                      ? 'border-[#B84231] bg-[#FCECE7] text-[#8E2B1E] dark:border-[#F49586] dark:bg-[#3A201E] dark:text-[#FCECE7]'
                      : 'border-[#EAD19E] bg-[#FBF1DC] text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]'
                    : 'border-[#E5E0D5] bg-[#FBF9F4] text-[#122B2A] dark:border-[#264148] dark:bg-[#0F1D21] dark:text-[#F6F4EE]'
                }`}
              >
                <input
                  type="checkbox"
                  data-testid={`followup-flag-${flag.id}`}
                  checked={checked}
                  onChange={() => toggleFlag(flag.id)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#B84231]"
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
          className="mt-1 min-h-[48px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-xs dark:border-[#264148] dark:bg-[#192F34]"
        />
      </div>

      <SeverityAlert
        severity={severity}
        title={evaluation.headlineFa}
        body={evaluation.guidanceFa}
        bullets={evaluation.nextStepsFa as string[]}
      />

      <div className="space-y-3">
        <pre
          data-testid="care-followup-handoff-preview"
          className="whitespace-pre-wrap rounded-[14px] border border-[#E5E0D5] bg-[#F1F7F5] p-3 font-sans text-xs leading-6 text-[#122B2A] dark:border-[#264148] dark:bg-[#0F1D21] dark:text-[#F6F4EE]"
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
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#5B458B] px-4 text-xs font-bold text-white hover:bg-[#493673] disabled:opacity-60 dark:bg-[#C4B3F0] dark:text-[#1D1631]"
            >
              <Send className="h-4 w-4" />
              <span>{alreadySentToQueue ? 'به صف داروساز ارسال شد ✓' : 'ارسال مستقیم به صف داروساز'}</span>
            </button>
          ) : null}
          {onSaveFollowUp ? (
            <button
              type="button"
              data-testid="care-followup-save-btn"
              onClick={() => onSaveFollowUp(buildPayload())}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#0F5C58] px-4 text-xs font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
            >
              <BookmarkCheck className="h-4 w-4" />
              <span>ذخیره پیگیری در پرونده</span>
            </button>
          ) : null}
          <button
            type="button"
            data-testid="care-followup-print-btn"
            onClick={handlePrint}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#165E7D] bg-[#E1F1F7] px-3.5 text-xs font-bold text-[#124C66] hover:bg-[#D1EAF4] dark:border-[#75C9EE] dark:bg-[#142E3D] dark:text-[#D8F1FC]"
          >
            <Printer className="h-4 w-4" />
            <span>چاپ / PDF</span>
          </button>
          <button
            type="button"
            data-testid="care-followup-copy-btn"
            onClick={handleCopy}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] px-3.5 text-xs font-bold text-[#122B2A] hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
          >
            <ClipboardCopy className="h-4 w-4" />
            <span>کپی خلاصه</span>
          </button>
          <button
            type="button"
            data-testid="care-followup-ask-pharmacist-btn"
            onClick={onAskPharmacist}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] px-3.5 text-xs font-bold text-[#122B2A] hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
          >
            <Stethoscope className="h-4 w-4" />
            <span>صفحه مشاوره داروساز</span>
          </button>
        </div>
      </div>
    </section>
  );
};
