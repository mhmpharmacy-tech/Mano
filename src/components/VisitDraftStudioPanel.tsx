import React, { useEffect, useRef, useState } from 'react';
import { Copy, FileText, Loader2, Save, XCircle } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { buildChildContextSummaryFa, buildDoctorVisitPrompt } from '../domain/promptBuilders.ts';
import { formatTempC } from '../domain/feverDoseTimelineEngine.ts';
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
}

export const VisitDraftStudioPanel: React.FC<VisitDraftStudioPanelProps> = ({
  defaultComplaintFa = '',
  selectedSymptomsFa = [],
}) => {
  const { childProfile, timelineSnapshot, saveVisitDraft, notify } = useMano();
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
    <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
      <div className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
        <FileText className="h-5 w-5 text-[#0F5C58] dark:text-[#66DFD1]" />
        <span>استودیو ساخت پیش‌نویس ویزیت پزشک یا داروساز</span>
      </div>
      <p className="mt-1 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
        Gemini صرفاً دستیار تنظیم ساختاریافته اطلاعات ثبت‌شده شما برای مرور پزشک/داروساز است؛ تشخیص یا دوز دارو صادر نمی‌کند.
      </p>

      <div className="mt-4 space-y-3">
        <div>
          <label className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">
            علت اصلی مراجعه یا دغدغه فعلی
          </label>
          <input
            type="text"
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="مثلاً تب از دیروز و بی‌اشتهایی..."
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-sm dark:border-[#264148] dark:bg-[#192F34]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">
            پرسش‌ها یا یادداشت اضافی برای پزشک یا داروساز
          </label>
          <textarea
            rows={2}
            value={parentNotes}
            onChange={(e) => setParentNotes(e.target.value)}
            placeholder="مثلاً زمان شروع علائم، میزان ادرار یا سوال درباره تغییر شربت..."
            className="mt-1.5 w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] p-3 text-sm dark:border-[#264148] dark:bg-[#192F34]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            data-testid="visit-draft-generate-btn"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0F5C58] px-5 text-sm font-bold text-white hover:bg-[#0B4643] disabled:opacity-60 dark:bg-[#66DFD1] dark:text-[#0B1618]"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            <span>{loading ? 'در حال تنظیم پیش‌نویس ویزیت...' : 'آماده‌سازی پیش‌نویس برای پزشک'}</span>
          </button>

          {loading ? (
            <button
              type="button"
              onClick={handleCancel}
              data-testid="visit-draft-cancel-btn"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#F2C9BE] bg-[#FCECE7] px-4 text-xs font-bold text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]"
            >
              <XCircle className="h-4 w-4" />
              <span>لغو درخواست</span>
            </button>
          ) : null}
        </div>

        {errorMsg ? <SeverityAlert severity="caution" title="وضعیت آماده‌سازی پیش‌نویس" body={errorMsg} /> : null}

        {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}

        {draftText ? (
          <div className="space-y-3 rounded-2xl border border-[#E5E0D5] bg-[#FBF9F4] p-4 dark:border-[#264148] dark:bg-[#192F34]">
            <div className="whitespace-pre-line text-sm leading-7 text-[#122B2A] dark:text-[#F6F4EE]">
              {draftText}
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E5E0D5] dark:border-[#264148]">
              <button
                type="button"
                onClick={() => saveVisitDraft(complaint || 'پیش‌نویس ویزیت پزشک', draftText)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F5C58] px-3.5 text-xs font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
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
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] px-3.5 text-xs font-bold text-[#122B2A] hover:bg-[#F1F7F5] dark:border-[#264148] dark:text-[#F6F4EE] dark:hover:bg-[#122226]"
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
