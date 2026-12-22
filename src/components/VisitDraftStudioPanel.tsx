import React, { useEffect, useRef, useState } from 'react';
import { Copy, FileText, Loader2, Save, XCircle } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { buildChildContextSummaryFa, buildDoctorVisitPrompt } from '../domain/promptBuilders.ts';
import { formatTempC } from '../domain/feverDoseTimelineEngine.ts';
import { resolveClinicalAge } from '../domain/clinicalAge.ts';
import {
  recommendCheckpointWindow,
  summarizeWindowCheckpoints,
} from '../domain/developmentalCheckpoints.ts';
import type { GatewayResponseMeta } from '../domain/aiGatewayContracts.ts';
import {
  ApiClientError,
  isRequestCancelledError,
  requestVisitDraftStream,
} from '../api/geminiClient.ts';
import { SeverityAlert } from './SeverityAlert.tsx';
import { GatewayMetaBanner } from './GatewayMetaBanner.tsx';

interface VisitDraftStudioPanelProps {
  defaultComplaintFa?: string;
  selectedSymptomsFa?: string[];
  embedded?: boolean;
}

export const VisitDraftStudioPanel: React.FC<VisitDraftStudioPanelProps> = ({
  defaultComplaintFa = '',
  selectedSymptomsFa = [],
  embedded = false,
}) => {
  const { childProfile, vaccineBirthDateEpochMs, timelineSnapshot, developmentalPreVisit, saveVisitDraft, notify } = useMano();
  const [complaint, setComplaint] = useState(defaultComplaintFa);
  const [parentNotes, setParentNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [gatewayMeta, setGatewayMeta] = useState<GatewayResponseMeta | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setErrorMsg('تولید پیش‌نویس توسط کاربر لغو شد.');
  };

  const handleGenerate = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMsg(null);
    setPolicyError(null);
    setGatewayMeta(null);
    setLoading(true);
    setDraftText('');

    try {
      const prompt = buildDoctorVisitPrompt({
        profile: childProfile,
        timelineSnapshot,
        chiefComplaintFa: complaint,
        selectedSymptomsFa,
        parentNotesFa: parentNotes,
      });

      const tempPointsFa = timelineSnapshot.tempPoints
        .slice(-8)
        .map((t) => `ساعت ${t.timeLabelFa}: ${formatTempC(t.tempCelsius)} (${t.siteFa}) — ${t.caregiverFa}`);
      const dosePointsFa = timelineSnapshot.dosePoints
        .slice(-8)
        .map(
          (d) =>
            `ساعت ${d.givenAtLabelFa}: ${d.medicationNameFa} ${d.volumeMlText}${d.noteFa ? ` (${d.noteFa})` : ''}`,
        );

      const result = await requestVisitDraftStream(
        {
          promptText: prompt,
          chiefComplaintFa: complaint,
          selectedSymptomsFa,
          parentNotesFa: parentNotes,
          childContextSummaryFa: buildChildContextSummaryFa(childProfile),
          tempPointsFa,
          dosePointsFa,
          signal: controller.signal,
        },
        (partial) => {
          setDraftText(partial);
        },
      );

      setDraftText(result.data.formattedDraftFa);
      setGatewayMeta(result.meta);
      setPolicyError(result.policyError ?? null);
    } catch (err) {
      if (isRequestCancelledError(err)) {
        setErrorMsg('درخواست خلاصه ویزیت لغو شد.');
      } else if (err instanceof ApiClientError || err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('خطا در آماده‌سازی خلاصه ویزیت پزشک.');
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setLoading(false);
    }
  };

  return (
    <section className={embedded ? '' : 'mano-card p-5'}>
      <div className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[var(--mano-ink)]">
        <FileText className="h-5 w-5 text-[var(--mano-primary)]" />
        <span>استودیو ساخت پیش‌نویس ویزیت پزشک یا داروساز</span>
      </div>
      <p className="mt-1 text-xs leading-5 text-[var(--mano-muted)]">
        Gemini صرفاً دستیار تنظیم ساختاریافته اطلاعات ثبت‌شده شما برای مرور پزشک/داروساز است؛ تشخیص یا دوز دارو صادر نمی‌کند.
      </p>

      <div className="mt-4 space-y-3">
        <div>
          <label className="block text-xs font-bold text-[var(--mano-ink)]">
            علت اصلی مراجعه یا دغدغه فعلی
          </label>
          <input
            type="text"
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="مثلاً تب از دیروز و بی‌اشتهایی..."
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[var(--mano-ink)]">
            پرسش‌ها یا یادداشت اضافی برای پزشک یا داروساز
          </label>
          <textarea
            rows={2}
            value={parentNotes}
            onChange={(e) => setParentNotes(e.target.value)}
            placeholder="مثلاً زمان شروع علائم، میزان ادرار یا سوال درباره تغییر شربت..."
            className="mt-1.5 w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-3 text-sm"
          />
          {Object.keys(developmentalPreVisit.statuses).length > 0 ||
          developmentalPreVisit.regressionConcern ? (
            <button
              type="button"
              onClick={() => {
                const age = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
                const summary = summarizeWindowCheckpoints(
                  recommendCheckpointWindow(age.ageMonths),
                  developmentalPreVisit,
                );
                const snippet = summary.summaryLinesFa.slice(0, 3).join(' | ');
                setParentNotes((prev) => (prev.trim() ? `${prev.trim()}\n${snippet}` : snippet));
                notify('خلاصه چک‌لیست تکامل به یادداشت ویزیت اضافه شد.', 'success');
              }}
              className="mt-2 inline-flex min-h-[38px] items-center rounded-xl border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] px-3 text-xs font-bold text-[var(--mano-info-ink)]"
            >
              درج خلاصه چک‌لیست تکامل ثبت‌شده در یادداشت
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            data-testid="visit-draft-generate-btn"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--mano-primary)] px-5 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            <span>{loading ? 'در حال تنظیم پیش‌نویس ویزیت...' : 'آماده‌سازی پیش‌نویس برای پزشک'}</span>
          </button>

          {loading ? (
            <button
              type="button"
              onClick={handleCancel}
              data-testid="visit-draft-cancel-btn"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-4 text-xs font-bold text-[var(--mano-danger)]"
            >
              <XCircle className="h-4 w-4" />
              <span>لغو درخواست</span>
            </button>
          ) : null}
        </div>

        {errorMsg ? <SeverityAlert severity="caution" title="وضعیت آماده‌سازی پیش‌نویس" body={errorMsg} /> : null}

        {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}

        {draftText ? (
          <div className="space-y-3 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-bg)] p-4 dark:bg-[var(--mano-surface-soft)]">
            <div className="whitespace-pre-line text-sm leading-7 text-[var(--mano-ink)]">
              {draftText}
            </div>
            <div className="flex flex-wrap gap-2 border-t border-[var(--mano-border)] pt-2">
              <button
                type="button"
                onClick={() => saveVisitDraft(complaint || 'پیش‌نویس ویزیت پزشک', draftText)}
                className="mano-btn-primary text-xs"
              >
                <Save className="h-4 w-4" />
                <span>ذخیره در پرونده</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(draftText);
                  notify('متن پیش‌نویس ویزیت کپی شد.', 'success');
                }}
                className="mano-btn-outline text-xs"
              >
                <Copy className="h-4 w-4" />
                <span>کپی متن</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
