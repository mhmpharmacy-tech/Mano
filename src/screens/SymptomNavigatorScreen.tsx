import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  Loader2,
  Pill,
  Sparkles,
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
import { PediatricOrsTrackerCard } from '../components/PediatricOrsTrackerCard.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { VisitDraftStudioPanel } from '../components/VisitDraftStudioPanel.tsx';
import { GatewayMetaBanner } from '../components/GatewayMetaBanner.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';
import { ExpectedRecoveryCard } from '../components/ExpectedRecoveryCard.tsx';
import { DisclosureSection } from '../components/DisclosureSection.tsx';

// UI grouping only: each symptom keeps its existing triage rules and deep link.
const SYMPTOM_GROUPS = [
  { id: 'fever', titleFa: 'تب', ids: ['fever'] },
  { id: 'breathing', titleFa: 'سرفه، تنفس و بینی', ids: ['cough', 'wet_cough', 'runny_nose'] },
  { id: 'digestion', titleFa: 'گوارش', ids: ['diarrhea_vomiting', 'abdominal_pain', 'constipation'] },
  { id: 'skin', titleFa: 'پوست و پوشک', ids: ['skin_rash', 'diaper_rash'] },
  { id: 'eye-ear', titleFa: 'چشم و گوش', ids: ['eye', 'ear'] },
];
const assignedSymptoms = new Set(SYMPTOM_GROUPS.flatMap(group => group.ids));
const symptomGroups = [...SYMPTOM_GROUPS, {
  id: 'other', titleFa: 'سایر علائم', ids: SYMPTOM_FLOWS.filter(flow => !assignedSymptoms.has(flow.id)).map(flow => flow.id),
}].map(group => ({ ...group, flows: group.ids.flatMap(id => SYMPTOM_FLOWS.filter(flow => flow.id === id)) }))
  .filter(group => group.flows.length > 0);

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
  const [browseGroup, setBrowseGroup] = useState('all');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const triageQuestions = useRef<HTMLHeadingElement>(null);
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
    <div data-testid="symptom-navigator-screen" className="mano-reference-route">
      <div className="mano-sheet">
        <ManoPageHeader
          variant="sheet"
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
              className="mano-btn-danger text-xs font-extrabold"
            >
              <AlertOctagon aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>راهنمای فوری بحران</span>
            </button>
          }
        />

        {profileAgeBlocked ? (
          <div className="mano-sheet-section mano-sheet-band-warm">
            <SeverityAlert severity="caution" title="سن پرونده نیاز به اصلاح دارد" body={profileAge.messageFa ?? ''} testId="age-profile-conflict">
              <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[44px] font-bold underline">اصلاح سن در پرونده کودک</button>
            </SeverityAlert>
          </div>
        ) : null}

        {/* Step 1: Choose Symptom Flow */}
        <section className="mano-sheet-section space-y-4">
          <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">
            ۱. علامت اصلی کودک را انتخاب کنید
          </h2>
          <div role="group" aria-label="دسته‌بندی علائم" className="mano-reference-filter-row" data-testid="symptom-category-filters">
            {[{ id: 'all', titleFa: 'همه علائم' }, ...symptomGroups].map(group => (
              <button key={group.id} type="button" aria-pressed={browseGroup === group.id}
                data-testid={'symptom-category-' + group.id} onClick={() => setBrowseGroup(group.id)}>{group.titleFa}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--mano-border)] px-3 py-1.5">
            <p className="text-xs leading-6" role="status" data-testid="symptom-current-flow">در حال بررسی: <strong>{flow.titleFa}</strong></p>
            <button type="button" className="mano-btn-outline min-h-[44px]" data-testid="symptom-jump-to-questions"
              onClick={() => { triageQuestions.current?.focus({ preventScroll: true }); triageQuestions.current?.scrollIntoView({ block: 'start' }); }}>
              رفتن به پرسش‌های همین علامت
            </button>
          </div>
          {symptomGroups.filter(group => browseGroup === 'all' || browseGroup === group.id).map(group => (
            <section key={group.id} aria-labelledby={`symptom-group-${group.id}`} className="space-y-2">
              <h3 id={`symptom-group-${group.id}`} className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">{group.titleFa}</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {group.flows.map((f) => {
                  const active = f.id === flow.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      data-testid={`symptom-flow-btn-${f.id}`}
                      aria-pressed={active}
                      onClick={() => {
                        resetChecklist();
                        setSelectedFlowId(f.id);
                        setCheckedFlags(new Set());
                      }}
                      className={`mano-reference-symptom-tile flex min-h-[48px] min-w-0 items-start gap-3 rounded-[16px] border p-3.5 text-start transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                        active
                          ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] ring-1 ring-[var(--mano-primary)]'
                          : 'border-transparent bg-[var(--mano-surface-soft)]/55 hover:bg-[var(--mano-primary-soft)]/40'
                      }`}
                    >
                      <span aria-hidden="true" className="orbit-symbol">{({fever:"🌡️",constipation:"🍎",cough:"🫁",diaper_rash:"🧴",diarrhea_vomiting:"🤢",runny_nose:"🤧",wet_cough:"💧",eye:"👁️",ear:"👂",abdominal_pain:"🩹",skin_rash:"🩺"} as Record<string,string>)[f.id] ?? "🩺"}</span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="text-sm font-bold text-[var(--mano-ink)]">{f.titleFa}</span>
                          {active && <span aria-hidden="true" className="text-xs font-bold text-[var(--mano-primary)]">انتخاب‌شده</span>}
                        </div>
                        <div className="mt-0.5 break-words text-xs leading-6 text-[var(--mano-muted)]">
                          {f.shortDescFa}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </section>

        {flow.heroImageKey ? (
          <div key={`guide-${flow.id}`} className="mano-screening-outcome-enter">
            <DisclosureSection
              titleFa={`${flow.titleFa} — نکات دیداری و راهنمای تصویری والدین`}
              badgeFa="تصویر کمکی"
              tone="default"
            >
              <div
                data-testid={`symptom-visual-guide-${flow.id}`}
                className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12"
              >
                <div className="overflow-hidden rounded-2xl bg-[var(--mano-surface-soft)] sm:col-span-5">
                  <img
                    src={flow.heroImageKey}
                    alt={`راهنمای تصویری ${flow.titleFa}`}
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
                <div className="space-y-2 sm:col-span-7">
                  <p className="text-xs leading-6 text-[var(--mano-muted)]">
                    {flow.guideImageCaptionFa ?? flow.shortDescFa}
                  </p>
                  {flow.id === 'skin_rash' ? (
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'skin' })}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--mano-primary)]/30 bg-[var(--mano-surface)] px-3 text-xs font-bold text-[var(--mano-primary)] hover:bg-[var(--mano-primary-soft)]"
                    >
                      <span>مشاهده اطلس تصویری ۵ مشکل پوستی رایج</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </DisclosureSection>
          </div>
        ) : null}

        {/* Step 2 & 3: Connected Split Panel (Inputs & Red Flags | Clinical Evaluation Outcome) */}
        <section className="mano-split-grid">
          <div
            key={`screening-step-${flow.id}`}
            className="mano-sheet-section mano-sheet-band-warm mano-screening-step-enter space-y-4"
          >
            <h2 ref={triageQuestions} tabIndex={-1} className="scroll-mt-4 font-display-fa text-sm font-extrabold text-[var(--mano-primary)] focus-visible:outline-2" data-testid="symptom-questions-heading">
              ۲. سن کودک و بررسی نشانه‌های خطر
            </h2>

            <div>
              <label className="block text-xs font-bold text-[var(--mano-ink)]">بازه سنی کودک</label>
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
                    className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold transition-colors duration-200 ${
                      ageBand === b.id
                        ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
                    }`}
                  >
                    {b.labelFa}
                  </button>
                ))}
              </div>
              <p data-testid="triage-age-status" className="mt-2 text-xs text-[var(--mano-muted)]">
                {profileAgeMonths !== null
                  ? `سن واقعی ثبت‌شده در پرونده (${profileAgeMonths} ماه) برای ارزیابی استفاده می‌شود.`
                  : ageBand === null
                    ? 'سن کودک ثبت نشده است؛ بازه سنی واقعی را انتخاب کنید.'
                    : 'بازه سنی انتخاب‌شده برای این ارزیابی استفاده می‌شود.'}
              </p>
              {profileAgeMonths !== null ? (
                <button type="button" onClick={() => navigate({ name: 'my-child' })} className="mt-1 min-h-[44px] text-xs font-bold text-[var(--mano-primary)]">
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
                    className="mano-input mt-1.5 tabular-nums"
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
                  className="mano-input mt-1.5 tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--mano-hairline)] pt-3">
              <div className="text-xs font-bold text-[var(--mano-danger)]">
                آیا هیچ‌یک از این نشانه‌ها وجود دارد؟ (در صورت مشاهده تیک بزنید)
              </div>
              <div className="mano-list-divided">
                {flow.redFlags.map((rf) => (
                  <label
                    key={rf.id}
                    className="flex min-h-[44px] cursor-pointer items-start gap-2.5 py-1.5 text-xs leading-5"
                  >
                    <input
                      type="checkbox"
                      checked={checkedFlags.has(rf.id)}
                      onChange={() => toggleFlag(rf.id)}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--mano-danger)]"
                    />
                    <div>
                      <div className="font-bold text-[var(--mano-ink)]">{rf.labelFa}</div>
                      <div className="text-[var(--mano-muted)]">{rf.detailFa}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Step 3: Real-time Clinical Evaluation Outcome */}
          <div
            key={`outcome-${flow.id}-${evaluation.outcome}-${evaluation.triggeredRule.id}`}
            data-testid="triage-outcome-panel"
            className="mano-sheet-section mano-screening-outcome-enter space-y-4"
          >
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
                  <button
                    type="button"
                    onClick={() => setEmergencyOpen(true)}
                    className="mano-btn-danger text-xs"
                  >
                    <AlertOctagon className="h-4 w-4 shrink-0" />
                    <span>مراجعه فوری به نزدیک‌ترین مرکز اورژانس (راهنمای بحران)</span>
                  </button>
                </div>
              ) : null}
            </SeverityAlert>

            {evaluation.canShowSelfCare ? (
              <div className="space-y-3 border-t border-[var(--mano-hairline)] pt-4">
                <h3 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                  موارد نیازمند مراجعه و پیگیری پزشکی
                </h3>
                <ul className="list-disc space-y-1.5 pr-5 text-sm leading-6 text-[var(--mano-muted)]">
                  {evaluation.escalationCriteriaFa.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>

                {flow.avoidActionsFa.length > 0 ? (
                  <div className="rounded-2xl bg-[var(--mano-gold-soft)] p-3 text-xs leading-6 text-[var(--mano-gold-ink)]">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertOctagon className="h-4 w-4 shrink-0" />
                      <span>موارد پرهیز:</span>
                    </div>
                    <ul className="mt-1 list-disc pr-5">
                      {flow.avoidActionsFa.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2 pt-1">
                  {flow.id === 'fever' ? (
                    <a href="#/faq?guide=fever" className="mano-btn-outline text-xs" data-testid="symptom-fever-guide">راهنمای تب و درد</a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'topic-detail', slug: flow.relatedArticleSlug })}
                      className="mano-btn-outline text-xs"
                    >
                      <span>مطالعه مقاله مرتبط</span>
                    </button>
                  )}

                  {evaluation.showPharmacistOption ? (
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'ask-pharmacist', initialTopic: flow.titleFa })}
                      className="mano-btn-outline text-xs"
                    >
                      <span>ثبت پرسش برای داروساز</span>
                    </button>
                  ) : null}
                </div>

                {flow.id !== 'fever' && flow.relatedMedicationSlugs.length > 0 ? (
                  <div className="border-t border-[var(--mano-hairline)] pt-3">
                    <div className="mb-2 text-xs font-bold text-[var(--mano-muted)]">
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
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--mano-primary-border)] bg-[var(--mano-surface-soft)] px-3 text-xs font-bold text-[var(--mano-primary)] hover:border-[var(--mano-primary)] dark:border-[var(--mano-border)]"
                          >
                            <Pill className="h-4 w-4 shrink-0" />
                            <span>{med.nameFa}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>

        {evaluation.outcome !== 'URGENT_EMERGENCY' ? (
          <DisclosureSection
            titleFa="مسیر بهبودی و علائم قابل انتظار پس از شروع درمان"
            subtitleFa="راهنمای عمومی زمان بهبودی و نشانه‌های بازگشت به پزشک"
            tone="default"
          >
            <ExpectedRecoveryCard embedded contextHint={`${flow.id} ${flow.titleFa}`} />
          </DisclosureSection>
        ) : null}

        {canUseAi ? (
          <DisclosureSection
            titleFa="چک‌لیست پایش ایمنی هوشمند"
            subtitleFa="تهیه فهرست پایش خانگی و پرسش‌های مطب با هوش مصنوعی (غیرتشخیصی)"
            icon={<Sparkles className="h-4 w-4" />}
            tone="sage"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="triage-ai-checklist-btn"
                  disabled={aiLoading}
                  onClick={handleRequestChecklist}
                  className="mano-btn-primary text-xs disabled:opacity-60"
                >
                  {aiLoading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Sparkles className="h-4 w-4 shrink-0" />}
                  <span>توضیح چک‌لیست ایمنی</span>
                </button>
                {aiLoading ? (
                  <button
                    type="button"
                    onClick={handleCancelChecklist}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-3 text-xs font-bold text-[var(--mano-danger)]"
                  >
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>لغو</span>
                  </button>
                ) : null}
              </div>

              {aiError ? <SeverityAlert severity="caution" title="یادآوری" body={aiError} /> : null}
              {gatewayMeta ? <GatewayMetaBanner meta={gatewayMeta} policyError={policyError} /> : null}

              {aiChecklist ? (
                <div className="space-y-3 border-t border-[var(--mano-hairline)] pt-3 text-xs leading-6">
                  <div className="font-extrabold text-[var(--mano-primary)]">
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
                  <p className="text-xs text-[var(--mano-muted)]">
                    {aiChecklist.clinicalSourceCitationFa}
                  </p>
                </div>
              ) : null}
            </div>
          </DisclosureSection>
        ) : null}

        {canUseAi && profileAgeMonths !== null ? (
          <DisclosureSection
            titleFa="استودیو ساخت پیش‌نویس ویزیت پزشک یا داروساز"
            subtitleFa="خلاصه‌سازی منظم علائم و سوابق برای ویزیت حضوری"
            tone="default"
          >
            <VisitDraftStudioPanel
              embedded
              key={`${flow.id}:${ageBand}:${tempText}:${durationHoursText}:${selectedFlagLabels.join('|')}`}
              defaultComplaintFa={flow.titleFa}
              selectedSymptomsFa={selectedFlagLabels}
            />
          </DisclosureSection>
        ) : null}

        <DisclosureSection
          titleFa="ارزیاب کم‌آبی و راهنمای محلول ORS اطفال (WHO / AAP)"
          subtitleFa="پایش پوشک خیس، استفراغ و اسهال و هدف حجم محلول ORS"
          badgeFa={flow.id === 'vomiting_diarrhea' ? 'پیشنهادی برای این علامت' : undefined}
          defaultOpen={flow.id === 'vomiting_diarrhea'}
          tone="info"
          bodyClassName="!p-0"
        >
          <PediatricOrsTrackerCard embedded />
        </DisclosureSection>

        <SourceBadge embedded sourceIds={flow.sourceIds} reviewStatus={flow.reviewStatus} />
      </div>

      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
};
