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
    <section className="rounded-[18px] border border-[#E3DFD3] bg-white p-5 dark:border-[#2A4244] dark:bg-[#172728]">
      <div className="flex items-center gap-2 text-base font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
        <FileText className="h-5 w-5 text-[#426B59] dark:text-[#A7E1DF]" />
        <span>استودیو ساخت پیش‌نویس ویزیت پزشک یا داروساز</span>
      </div>
      <p className="mt-1 text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">
        Gemini صرفاً دستیار تنظیم ساختاریافته اطلاعات ثبت‌شده شما برای مرور پزشک/داروساز است؛ تشخیص یا دوز دارو صادر نمی‌کند.
      </p>

      <div className="mt-4 space-y-3">
        <div>
          <label className="block text-xs font-bold text-[#243D35] dark:text-[#F8F7F2]">
            علت اصلی مراجعه یا دغدغه فعلی
          </label>
          <input
            type="text"
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="مثلاً تب از دیروز و بی‌اشتهایی..."
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E3DFD3] bg-[#EDF4EF] px-3 text-sm dark:border-[#2A4244] dark:bg-[#1F3436]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#243D35] dark:text-[#F8F7F2]">
            پرسش‌ها یا یادداشت اضافی برای پزشک یا داروساز
          </label>
          <textarea
            rows={2}
            value={parentNotes}
            onChange={(e) => setParentNotes(e.target.value)}
            placeholder="مثلاً زمان شروع علائم، میزان ادرار یا سوال درباره تغییر شربت..."
            className="mt-1.5 w-full rounded-xl border border-[#E3DFD3] bg-[#EDF4EF] p-3 text-sm dark:border-[#2A4244] dark:bg-[#1F3436]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            data-testid="visit-draft-generate-btn"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#426B59] px-5 text-sm font-bold text-white hover:bg-[#335547] disabled:opacity-60 dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            <span>{loading ? 'در حال تنظیم پیش‌نویس ویزیت...' : 'آماده‌سازی پیش‌نویس برای پزشک'}</span>
          </button>

          {loading ? (
            <button
              type="button"
              onClick={handleCancel}
              data-testid="visit-draft-cancel-btn"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#EABAC0] bg-[#FDECEE] px-4 text-xs font-bold text-[#B93838] dark:border-[#72443B] dark:bg-[#4A1D22] dark:text-[#F28B95]"
            >
              <XCircle className="h-4 w-4" />
              <span>لغو درخواست</span>
            </button>
          ) : null}
        </div>

        {errorMsg ? <SeverityAlert severity="caution" title="وضعیت آماده‌سازی پیش‌نویس" body={errorMsg} /> : null}

        {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}

        {draftText ? (
          <div className="space-y-3 rounded-2xl border border-[#E3DFD3] bg-[#F8F7F2] p-4 dark:border-[#2A4244] dark:bg-[#1F3436]">
            <div className="whitespace-pre-line text-sm leading-7 text-[#243D35] dark:text-[#F8F7F2]">
              {draftText}
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E3DFD3] dark:border-[#2A4244]">
              <button
                type="button"
                onClick={() => saveVisitDraft(complaint || 'پیش‌نویس ویزیت پزشک', draftText)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#426B59] px-3.5 text-xs font-bold text-white dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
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
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E3DFD3] px-3.5 text-xs font-bold text-[#243D35] dark:border-[#2A4244] dark:text-[#F8F7F2]"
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
