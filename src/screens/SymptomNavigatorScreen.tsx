import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  Calculator,
  Loader2,
  PhoneCall,
  Pill,
  Sparkles,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { SYMPTOM_FLOWS, getMedicationBySlug } from '../data/contentRepository.ts';
import { AGE_BANDS, type AgeBandId, type SafetyChecklistReport } from '../domain/models.ts';
import type { GatewayResponseMeta } from '../domain/aiGatewayContracts.ts';
import { ageBandFromMonths, evaluateTriage } from '../domain/triageEngine.ts';
import { resolveClinicalAge } from '../domain/clinicalAge.ts';
import { parseClinicalDecimal } from '../domain/clinicalNumberInput.ts';
import { buildChildContextSummaryFa } from '../domain/promptBuilders.ts';
import {
  ApiClientError,
  isRequestCancelledError,
  requestSafetyChecklist,
} from '../api/geminiClient.ts';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { VisitDraftStudioPanel } from '../components/VisitDraftStudioPanel.tsx';
import { GatewayMetaBanner } from '../components/GatewayMetaBanner.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';

export const SymptomNavigatorScreen: React.FC<{ initialFlowId?: string }> = ({ initialFlowId }) => {
  const { childProfile, vaccineBirthDateEpochMs, navigate } = useMano();
  const profileAge = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  const profileAgeMonths = profileAge.ageMonths;
  const profileAgeBlocked = profileAge.status === 'conflict' || profileAge.status === 'invalid';
  const [selectedFlowId, setSelectedFlowId] = useState<string>(initialFlowId || SYMPTOM_FLOWS[0].id);
  const [ageBand, setAgeBand] = useState<AgeBandId | null>(() => ageBandFromMonths(profileAgeMonths));
  const [tempText, setTempText] = useState('');
  const [durationHoursText, setDurationHoursText] = useState('');
  const [checkedFlags, setCheckedFlags] = useState<Set<string>>(new Set());

  const [aiChecklist, setAiChecklist] = useState<SafetyChecklistReport | null>(null);
  const [gatewayMeta, setGatewayMeta] = useState<GatewayResponseMeta | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const flow = useMemo(
    () => SYMPTOM_FLOWS.find((f) => f.id === selectedFlowId) ?? SYMPTOM_FLOWS[0],
    [selectedFlowId],
  );

  const parsedTemp = useMemo(() => {
    if (!flow.asksTemperature) return null;
    if (!tempText.trim()) return null;
    return parseClinicalDecimal(tempText);
  }, [flow.asksTemperature, tempText]);

  const parsedDuration = useMemo(() => {
    if (!durationHoursText.trim()) return null;
    return parseClinicalDecimal(durationHoursText);
  }, [durationHoursText]);

  const evaluation = useMemo(
    () =>
      evaluateTriage({
        flow,
        ageBand: profileAgeBlocked ? null : ageBand,
        temperatureCelsius: parsedTemp,
        durationHours: parsedDuration,
        selectedRedFlagIds: checkedFlags,
        ageMonthsExact: profileAgeMonths,
      }),
    [flow, ageBand, parsedTemp, parsedDuration, checkedFlags, profileAgeMonths, profileAgeBlocked],
  );

  const canUseAi =
    !profileAgeBlocked && ageBand !== null &&
    evaluation.outcome !== 'URGENT_EMERGENCY' &&
    evaluation.triggeredRule.id !== 'rule_incomplete_input' &&
    evaluation.triggeredRule.id !== 'rule_invalid_input';

  const resetChecklist = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setAiChecklist(null);
    setGatewayMeta(null);
    setPolicyError(null);
    setAiError(null);
    setAiLoading(false);
  };

  const toggleFlag = (id: string) => {
    resetChecklist();
    setCheckedFlags((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCancelChecklist = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setAiLoading(false);
    setAiError('تولید توضیح چک‌لیست ایمنی توسط کاربر لغو شد.');
  };

  const handleRequestChecklist = async () => {
    if (!canUseAi || ageBand === null) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAiLoading(true);
    setAiError(null);
    setPolicyError(null);
    setGatewayMeta(null);
    try {
      const selectedLabels = flow.redFlags
        .filter((r) => checkedFlags.has(r.id))
        .map((r) => r.labelFa);
      const result = await requestSafetyChecklist({
        flowId: flow.id,
        flowTitleFa: flow.titleFa,
        urgencyLevel: evaluation.outcome,
        evaluationSummaryFa: evaluation.summaryFa,
        selectedSymptomsFa: selectedLabels,
        childContextSummaryFa: buildChildContextSummaryFa({
          ...childProfile,
          ageBand,
          ageMonthsExact: profileAgeMonths,
          birthDateOrAgeFa: profileAgeMonths === null ? '' : childProfile.birthDateOrAgeFa,
        }),
        signal: controller.signal,
      });
      if (abortRef.current !== controller) return;
      setAiChecklist(result.data);
      setGatewayMeta(result.meta);
      setPolicyError(result.policyError ?? null);
    } catch (err) {
      if (abortRef.current !== controller) return;
      if (isRequestCancelledError(err)) {
        setAiError('درخواست توسط کاربر لغو شد.');
      } else {
        setAiError(
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : 'خطا در دریافت توضیح چک‌لیست ایمنی.',
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setAiLoading(false);
      }
    }
  };

  const selectedFlagLabels = flow.redFlags.filter((r) => checkedFlags.has(r.id)).map((r) => r.labelFa);

  return (
    <div className="space-y-6" data-testid="symptom-navigator-screen">
      <ManoPageHeader
        accentTone="coral"
        eyebrowFa="غربالگری و هشدارهای خطر"
        titleFa="راهنمای بررسی علائم و نشانه‌های خطر کودک"
        descriptionFa="غربالگری علائم فوری پیش از هر توصیه مراقبت خانگی · ابزار تشخیصی نیست"
        onBackHome={() => navigate({ name: 'home' })}
        backLabelFa="بازگشت به خانه"
        actions={
          <button
            type="button"
            onClick={() => setEmergencyOpen(true)}
            data-testid="symptom-emergency-guide-btn"
            aria-haspopup="dialog"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] bg-[#B84231] px-3.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#9E3526]"
          >
            <AlertOctagon aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>راهنمای فوری بحران و ۱۱۵</span>
          </button>
        }
      />

      {/* Step 1: Choose Symptom Flow */}
      {profileAgeBlocked ? (
        <SeverityAlert severity="caution" title="سن پرونده نیاز به اصلاح دارد" body={profileAge.messageFa ?? ''} testId="age-profile-conflict">
          <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[40px] font-bold underline">اصلاح سن در پرونده کودک</button>
        </SeverityAlert>
      ) : null}
      <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <h2 className="font-display-fa mb-3 text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
          ۱. علامت اصلی کودک را انتخاب کنید
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {SYMPTOM_FLOWS.map((f) => {
            const active = f.id === flow.id;
            return (
              <button
                key={f.id}
                type="button"
                data-testid={`symptom-flow-btn-${f.id}`}
                onClick={() => {
                  resetChecklist();
                  setSelectedFlowId(f.id);
                  setCheckedFlags(new Set());
                }}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 text-right transition-colors ${
                  active
                    ? 'border-[#B84231] bg-[#FCECE7] dark:border-[#F49586] dark:bg-[#3A201E]'
                    : 'border-[#E5E0D5] bg-[#FBF9F4]/60 hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34]'
                }`}
              >
                <Stethoscope className={`mt-0.5 h-5 w-5 shrink-0 ${active ? 'text-[#B84231] dark:text-[#F49586]' : 'text-[#0F5C58] dark:text-[#66DFD1]'}`} />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#122B2A] dark:text-[#F6F4EE]">{f.titleFa}</div>
                  <div className="mt-0.5 line-clamp-2 text-xs text-[#476260] dark:text-[#A4BEB9]">
                    {f.shortDescFa}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {flow.heroImageKey ? (
          <div
            data-testid={`symptom-visual-guide-${flow.id}`}
            className="mt-4 grid grid-cols-1 items-center gap-4 rounded-2xl border border-[#BCE2DC]/80 bg-[#F1F7F5]/75 p-4 sm:grid-cols-12 dark:border-[#264148] dark:bg-[#192F34]/80"
          >
            <div className="overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white sm:col-span-5 dark:border-[#264148] dark:bg-[#122226]">
              <img
                src={flow.heroImageKey}
                alt={`راهنمای تصویری ${flow.titleFa}`}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="space-y-2 sm:col-span-7">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E1F3F0] px-2.5 py-0.5 text-[11px] font-bold text-[#0F5C58] dark:bg-[#143232] dark:text-[#66DFD1]">
                راهنمای تصویری کمکی والدین
              </span>
              <h3 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                {flow.titleFa} — نکات دیداری بررسی اولیه
              </h3>
              <p className="text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">
                {flow.guideImageCaptionFa ?? flow.shortDescFa}
              </p>
              {flow.id === 'skin_rash' ? (
                <button
                  type="button"
                  onClick={() => navigate({ name: 'skin' })}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0F5C58]/30 bg-white px-3 text-xs font-bold text-[#0F5C58] hover:bg-[#E1F3F0] dark:border-[#66DFD1]/30 dark:bg-[#122226] dark:text-[#66DFD1]"
                >
                  <span>مشاهده اطلس تصویری ۵ مشکل پوستی رایج</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>

      {/* Step 2: Child Age Band, Temperature & Red Flags */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs lg:col-span-6 dark:border-[#264148] dark:bg-[#122226]">
          <h2 className="font-display-fa text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
            ۲. سن کودک و بررسی نشانه‌های خطر
          </h2>

          <div>
            <label className="block text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">بازه سنی کودک</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {AGE_BANDS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  data-testid={`triage-age-${b.id}`}
                  aria-pressed={ageBand === b.id}
                  disabled={profileAgeMonths !== null || profileAgeBlocked}
                  onClick={() => {
                    resetChecklist();
                    setAgeBand(b.id);
                  }}
                  className={`min-h-[40px] rounded-xl border px-3 text-xs font-bold ${
                    ageBand === b.id
                      ? 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#192F34] dark:text-[#66DFD1]'
                      : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
                  }`}
                >
                  {b.labelFa}
                </button>
              ))}
            </div>
            <p data-testid="triage-age-status" className="mt-2 text-xs text-[#476260] dark:text-[#A4BEB9]">
              {profileAgeMonths !== null
                ? `سن واقعی ثبت‌شده در پرونده (${profileAgeMonths} ماه) برای ارزیابی استفاده می‌شود.`
                : ageBand === null
                  ? 'سن کودک ثبت نشده است؛ بازه سنی واقعی را انتخاب کنید.'
                  : 'بازه سنی انتخاب‌شده برای این ارزیابی استفاده می‌شود.'}
            </p>
            {profileAgeMonths !== null ? (
              <button type="button" onClick={() => navigate({ name: 'my-child' })} className="mt-2 min-h-[40px] text-xs font-bold text-[#0F5C58] dark:text-[#66DFD1]">
                اصلاح سن در پرونده کودک
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {flow.asksTemperature ? (
              <div>
                <label htmlFor="triage-temp-input" className="block text-xs font-bold">
                  دمای ثبت‌شده (°C)
                </label>
                <input
                  id="triage-temp-input"
                  data-testid="triage-temp-input"
                  type="text"
                  inputMode="decimal"
                  value={tempText}
                  onChange={(e) => {
                    resetChecklist();
                    setTempText(e.target.value);
                  }}
                  placeholder="مثلاً 38.3"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-sm tabular-nums dark:border-[#264148] dark:bg-[#192F34]"
                />
              </div>
            ) : null}

            <div>
              <label htmlFor="triage-duration-input" className="block text-xs font-bold">
                مدت زمان علامت (ساعت)
              </label>
              <input
                id="triage-duration-input"
                data-testid="triage-duration-input"
                type="text"
                inputMode="numeric"
                value={durationHoursText}
                onChange={(e) => {
                  resetChecklist();
                  setDurationHoursText(e.target.value);
                }}
                placeholder="مثلاً 12"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-sm tabular-nums dark:border-[#264148] dark:bg-[#192F34]"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E5E0D5] dark:border-[#264148]">
            <div className="text-xs font-bold text-[#B84231] dark:text-[#F49586]">
              آیا هیچ‌یک از این نشانه‌ها وجود دارد؟ (در صورت مشاهده تیک بزنید)
            </div>
            {flow.redFlags.map((rf) => (
              <label
                key={rf.id}
                className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#E5E0D5] bg-[#FBF9F4]/60 p-3 text-xs leading-5 dark:border-[#264148] dark:bg-[#192F34]"
              >
                <input
                  type="checkbox"
                  checked={checkedFlags.has(rf.id)}
                  onChange={() => toggleFlag(rf.id)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#B84231]"
                />
                <div>
                  <div className="font-bold text-[#122B2A] dark:text-[#F6F4EE]">{rf.labelFa}</div>
                  <div className="text-[#476260] dark:text-[#A4BEB9]">{rf.detailFa}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Step 3: Real-time Clinical Evaluation Outcome */}
        <div className="space-y-4 lg:col-span-6">
          <div data-testid="triage-outcome-panel" className="space-y-4">
            <SeverityAlert
              severity={
                evaluation.outcome === 'URGENT_EMERGENCY'
                  ? 'danger'
                  : evaluation.outcome === 'NEEDS_TIMELY_REVIEW'
                    ? 'caution'
                    : 'success'
              }
              title={evaluation.titleFa}
              body={evaluation.summaryFa}
              bullets={evaluation.immediateActionsFa}
              testId={`triage-result-${evaluation.outcome}`}
            >
              {evaluation.outcome === 'URGENT_EMERGENCY' ? (
                <div className="flex flex-wrap gap-2 pt-2">
                  <a
                    href="tel:115"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#B84231] px-4 text-xs font-bold text-white hover:bg-[#993527]"
                  >
                    <PhoneCall className="h-4 w-4" />
                    <span>تماس فوری با اورژانس ۱۱۵</span>
                  </a>
                </div>
              ) : null}
            </SeverityAlert>

            {evaluation.canShowSelfCare ? (
              <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-3 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
                <h3 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                  موارد نیازمند مراجعه و پیگیری پزشکی
                </h3>
                <ul className="list-disc space-y-1.5 pr-5 text-sm leading-6 text-[#476260] dark:text-[#A4BEB9]">
                  {evaluation.escalationCriteriaFa.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>

                {flow.avoidActionsFa.length > 0 ? (
                  <div className="rounded-2xl border border-[#EAD19E]/60 bg-[#FBF1DC] p-3 text-xs leading-6 text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F8E3B8]">
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertOctagon className="h-4 w-4" />
                      <span>موارد پرهیز:</span>
                    </div>
                    <ul className="mt-1 list-disc pr-5">
                      {flow.avoidActionsFa.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2 pt-2">
                  {flow.id === 'fever' && ageBand !== 'NEWBORN' ? (
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'fever-dose' })}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0F5C58] px-4 text-xs font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
                    >
                      <Calculator className="h-4 w-4" />
                      <span>محاسبه دوز ایمن تب‌بر</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => navigate({ name: 'topic-detail', slug: flow.relatedArticleSlug })}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] px-4 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:hover:bg-[#192F34]"
                  >
                    <span>مطالعه مقاله مرتبط</span>
                  </button>

                  {evaluation.showPharmacistOption ? (
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'ask-pharmacist', initialTopic: flow.titleFa })}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] px-4 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:hover:bg-[#192F34]"
                    >
                      <span>ثبت پرسش برای داروساز</span>
                    </button>
                  ) : null}
                </div>

                {flow.relatedMedicationSlugs.length > 0 ? (
                  <div className="border-t border-[#E5E0D5] pt-3 dark:border-[#264148]">
                    <div className="mb-2 text-xs font-bold text-[#476260] dark:text-[#A4BEB9]">
                      داروها و راهنماهای دارویی مرتبط (با عکس نمونه‌های ایران):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {flow.relatedMedicationSlugs.map((slug) => {
                        const med = getMedicationBySlug(slug);
                        if (!med) return null;
                        return (
                          <button
                            key={slug}
                            type="button"
                            onClick={() => navigate({ name: 'medicine-detail', slug: med.slug })}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#BCE2DC] bg-[#F1F7F5] px-3 text-xs font-bold text-[#0F5C58] hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#66DFD1]"
                          >
                            <Pill className="h-3.5 w-3.5" />
                            <span>{med.nameFa}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </section>
            ) : null}

            {/* AI Safety Checklist Add-on (disabled during immediate emergency bypass) */}
            {canUseAi ? (
              <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-3 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                      چک‌لیست پایش ایمنی هوشمند
                    </h3>
                    <p className="text-xs text-[#476260] dark:text-[#A4BEB9]">
                      تهیه فهرست پایش خانگی و پرسش‌های مطب با هوش مصنوعی
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-testid="triage-ai-checklist-btn"
                      disabled={aiLoading}
                      onClick={handleRequestChecklist}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F5C58] px-4 text-xs font-bold text-white hover:bg-[#0B4643] disabled:opacity-60 dark:bg-[#66DFD1] dark:text-[#0B1618]"
                    >
                      {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      <span>توضیح چک‌لیست ایمنی</span>
                    </button>
                    {aiLoading ? (
                      <button
                        type="button"
                        onClick={handleCancelChecklist}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#F2C9BE] bg-[#FCECE7] px-3 text-xs font-bold text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>لغو</span>
                      </button>
                    ) : null}
                  </div>
                </div>

                {aiError ? <SeverityAlert severity="caution" title="یادآوری" body={aiError} /> : null}
                {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}

                {aiChecklist ? (
                  <div className="space-y-3 rounded-2xl bg-[#F1F7F5] p-4 text-xs leading-6 dark:bg-[#192F34]">
                    <div className="font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
                      {aiChecklist.checklistTitleFa}
                    </div>
                    <p>{aiChecklist.urgencySummaryFa}</p>
                    <div>
                      <div className="font-bold">نکات پایش در منزل:</div>
                      <ul className="list-disc pr-5">
                        {aiChecklist.homeMonitoringChecklistFa.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-bold">پرسش‌های پیشنهادی برای پزشک:</div>
                      <ul className="list-disc pr-5">
                        {aiChecklist.questionsForPediatricianFa.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <p className="text-[11px] text-[#476260] dark:text-[#A4BEB9]">
                      {aiChecklist.clinicalSourceCitationFa}
                    </p>
                  </div>
                ) : null}
              </section>
            ) : null}

            {canUseAi && profileAgeMonths !== null ? (
              <VisitDraftStudioPanel
                key={`${flow.id}:${ageBand}:${tempText}:${durationHoursText}:${selectedFlagLabels.join('|')}`}
                defaultComplaintFa={flow.titleFa}
                selectedSymptomsFa={selectedFlagLabels}
              />
            ) : null}
          </div>

          <SourceBadge sourceIds={flow.sourceIds} reviewStatus={flow.reviewStatus} />
        </div>
      </section>

      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
};
