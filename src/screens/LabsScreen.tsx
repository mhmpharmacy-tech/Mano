import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  FlaskConical,
  History,
  Info,
  Printer,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { AGE_BANDS } from '../domain/models.ts';
import {
  PEDIATRIC_LAB_PANELS,
  PEDIATRIC_LAB_RED_FLAGS,
  buildPediatricLabReviewBriefFa,
  evaluatePediatricLabReview,
  getPediatricLabPanel,
  type LabParameterEntryInput,
  type PediatricLabPanelId,
} from '../domain/pediatricLabReview.ts';
import { currentTimeFa } from '../domain/treatmentPlan.ts';
import { openSafePrintableClinicalSheet } from '../domain/printExport.ts';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { DisclosureSection } from '../components/DisclosureSection.tsx';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

function createInitialInputs(panelId: PediatricLabPanelId): Record<string, LabParameterEntryInput> {
  const panel = getPediatricLabPanel(panelId);
  const map: Record<string, LabParameterEntryInput> = {};
  for (const param of panel.parameters) {
    map[param.id] = {
      parameterId: param.id,
      measuredValueText: '',
      unitText: param.commonUnits[0] ?? '',
      refMinText: '',
      refMaxText: '',
    };
  }
  return map;
}

export const LabsScreen: React.FC = () => {
  const { childProfile, savedLabReviews, saveLabReview, deleteLabReview, navigate, notify } = useMano();
  const [selectedPanelId, setSelectedPanelId] = useState<PediatricLabPanelId>('cbc');
  const [entriesByParam, setEntriesByParam] = useState<Record<string, LabParameterEntryInput>>(() =>
    createInitialInputs('cbc'),
  );
  const [checkedRedFlagIds, setCheckedRedFlagIds] = useState<string[]>([]);
  const [labDateFa, setLabDateFa] = useState('');
  const [samplingOrNotesFa, setSamplingOrNotesFa] = useState('');
  const [showAgeContext, setShowAgeContext] = useState(false);

  const panel = useMemo(() => getPediatricLabPanel(selectedPanelId), [selectedPanelId]);
  const ageLabelFa = useMemo(
    () => AGE_BANDS.find((b) => b.id === childProfile.ageBand)?.labelFa ?? 'کودک',
    [childProfile.ageBand],
  );

  const handleSelectPanel = (panelId: PediatricLabPanelId) => {
    setSelectedPanelId(panelId);
    setEntriesByParam(createInitialInputs(panelId));
  };

  const updateEntry = (parameterId: string, patch: Partial<LabParameterEntryInput>) => {
    setEntriesByParam((prev) => {
      const existing = prev[parameterId] ?? {
        parameterId,
        measuredValueText: '',
        unitText: '',
        refMinText: '',
        refMaxText: '',
      };
      return {
        ...prev,
        [parameterId]: { ...existing, ...patch },
      };
    });
  };

  const toggleRedFlag = (flagId: string) => {
    setCheckedRedFlagIds((prev) =>
      prev.includes(flagId) ? prev.filter((id) => id !== flagId) : [...prev, flagId],
    );
  };

  const handleReset = () => {
    setEntriesByParam(createInitialInputs(selectedPanelId));
    setCheckedRedFlagIds([]);
    setLabDateFa('');
    setSamplingOrNotesFa('');
  };

  const reviewResult = useMemo(
    () => evaluatePediatricLabReview(selectedPanelId, Object.values(entriesByParam), checkedRedFlagIds),
    [selectedPanelId, entriesByParam, checkedRedFlagIds],
  );

  const briefText = useMemo(
    () =>
      buildPediatricLabReviewBriefFa(reviewResult, {
        childAliasFa: childProfile.aliasFa,
        childAgeLabelFa: ageLabelFa,
        childWeightKgText: childProfile.weightKgText,
        labDateFa,
        samplingOrNotesFa,
      }),
    [reviewResult, childProfile.aliasFa, ageLabelFa, childProfile.weightKgText, labDateFa, samplingOrNotesFa],
  );

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefText);
      notify('خلاصه ساختاریافته آزمایش برای پزشک یا داروساز کپی شد.', 'success');
    } catch {
      notify('امکان کپی خودکار در این مرورگر فعال نبود؛ متن را از کادر زیر بردارید.', 'info');
    }
  };

  const handleSaveToChildRecord = () => {
    const activeRedFlagsFa = checkedRedFlagIds.map(
      (id) => PEDIATRIC_LAB_RED_FLAGS.find((f) => f.id === id)?.labelFa ?? id,
    );
    saveLabReview({
      id: `lab_${Date.now()}`,
      panelId: panel.id,
      panelTitleFa: panel.titleFa,
      urgency: reviewResult.urgency,
      headlineFa: reviewResult.headlineFa,
      childAliasFa: childProfile.aliasFa,
      labDateFa: labDateFa.trim(),
      summaryTextFa: briefText,
      activeRedFlagsFa,
      createdAtMs: Date.now(),
      createdAtLabelFa: `امروز ${currentTimeFa()}`,
    });
  };

  const handlePrintSheet = (titleFa: string, bodyTextFa: string, badgeFa: string) => {
    const ok = openSafePrintableClinicalSheet({
      titleFa,
      subtitleFa: `پرونده کودک: ${childProfile.aliasFa} · رده سنی: ${ageLabelFa}`,
      badgeFa,
      childSummaryFa: childProfile.weightKgText ? `وزن ثبت‌شده: ${childProfile.weightKgText} کیلوگرم` : undefined,
      generatedAtFa: `امروز ${currentTimeFa()}`,
      sections: [
        {
          headingFa: 'خلاصه ساختاریافته آزمایش کودک',
          linesFa: bodyTextFa.split('\n'),
        },
      ],
      disclaimerFa: reviewResult.nonDiagnosticDisclaimerFa,
    });
    if (!ok) {
      notify('پنجره چاپ توسط مرورگر مسدود شد؛ لطفاً دسترسی Pop-up را بررسی کنید.', 'info');
    }
  };

  const urgencySeverity =
    reviewResult.urgency === 'URGENT_PHYSICIAN_OR_115'
      ? 'danger'
      : reviewResult.urgency === 'PHYSICIAN_REVIEW_RECOMMENDED' || reviewResult.urgency === 'NEEDS_REFERENCE_RANGE'
        ? 'caution'
        : 'success';

  return (
    <div className="mano-sheet" data-testid="labs-screen">
      <ManoPageHeader
        variant="sheet"
        accentTone="emerald"
        eyebrowFa="آزمایش‌های کودک · ثبت و آماده‌سازی برای پزشک"
        titleFa="سازمان‌دهی و مرور ساختاریافته آزمایش‌های کودک"
        descriptionFa="ثبت دقیق مقادیر و بازه مرجع چاپ‌شده آزمایشگاه برای آماده‌سازی خلاصه شفاف جهت بررسی پزشک اطفال و داروساز — بدون تشخیص خودکار"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {/* Non-diagnostic Clinical Safety Banner */}
      <div className="mano-sheet-section mano-sheet-band-warm py-3.5">
        <SeverityAlert
          severity="caution"
          title="ابزار ساختاریافته — جایگزین تفسیر پزشک نیست"
          body={reviewResult.nonDiagnosticDisclaimerFa}
        />
      </div>

      {/* Connected 2-column split on desktop */}
      <div className="grid grid-cols-1 divide-y divide-[var(--mano-hairline)] lg:grid-cols-12 lg:divide-x lg:divide-x-reverse lg:divide-y-0">
        <div className="mano-list-divided lg:col-span-7">
          {/* Step 1: Select Pediatric Lab Panel */}
          <section className="mano-sheet-section space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-info)]">
                <FlaskConical className="h-5 w-5 shrink-0" />
                <span>گام ۱ · انتخاب نوع آزمایش کودک</span>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--mano-border)] px-3 text-xs font-bold text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>پاک کردن فرم</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PEDIATRIC_LAB_PANELS.map((p) => {
                const active = p.id === selectedPanelId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`lab-panel-${p.id}`}
                    aria-pressed={active}
                    onClick={() => handleSelectPanel(p.id)}
                    className={`min-h-[48px] rounded-[14px] border p-3 text-right transition-colors ${
                      active
                        ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)] hover:border-[var(--mano-info)]/50 dark:bg-[var(--mano-surface-soft)]'
                    }`}
                  >
                    <div className="font-display-fa text-xs font-extrabold">{p.titleFa}</div>
                    <div className="mt-1 text-xs leading-5 opacity-85">{p.subtitleFa}</div>
                  </button>
                );
              })}
            </div>

            {/* Collapsible Age Context Guidance */}
            <div className="border-t border-[var(--mano-hairline)] pt-2">
              <button
                type="button"
                aria-expanded={showAgeContext}
                onClick={() => setShowAgeContext((v) => !v)}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 text-right text-xs font-extrabold text-[var(--mano-info-ink)] dark:text-[var(--mano-info)]"
              >
                <span className="flex items-center gap-2">
                  <Info className="h-4 w-4 shrink-0" />
                  <span>نکته سنی و آزمایشگاهی این پنل</span>
                </span>
                {showAgeContext ? <ChevronUp className="h-4 w-4 shrink-0" /> : <ChevronDown className="h-4 w-4 shrink-0" />}
              </button>
              {showAgeContext ? (
                <div className="pt-1 text-xs leading-6 text-[var(--mano-muted)]">
                  {panel.ageContextWarningFa}
                </div>
              ) : null}
            </div>
          </section>

          {/* Step 2: Urgent Red-Flag Screening — Always visible */}
          <section className="mano-sheet-section mano-sheet-band-coral space-y-3">
            <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-danger)]">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <span>گام ۲ · غربالگری نشانه‌های خطر (مقدم بر اعداد برگه آزمایش)</span>
            </div>
            <p className="text-xs leading-5 text-[var(--mano-danger-ink)]">
              اگر هر یک از شرایط زیر در کودک وجود دارد تیک بزنید؛ در این حالت منتظر تفسیر آنلاین یا آزمایشگاه نمانید.
            </p>
            <div className="space-y-2">
              {PEDIATRIC_LAB_RED_FLAGS.map((flag) => {
                const checked = checkedRedFlagIds.includes(flag.id);
                return (
                  <label
                    key={flag.id}
                    className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-[14px] border p-3 text-xs leading-5 ${
                      checked
                        ? 'border-[var(--mano-danger)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger-ink)] dark:bg-[var(--mano-danger-soft-hover)]'
                        : 'border-[var(--mano-danger-border)]/70 bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      data-testid={`lab-redflag-${flag.id}`}
                      checked={checked}
                      onChange={() => toggleRedFlag(flag.id)}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--mano-danger)]"
                    />
                    <div>
                      <div className="font-bold">{flag.labelFa}</div>
                      {checked ? <div className="mt-1 text-xs font-semibold">{flag.urgentAdviceFa}</div> : null}
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 3: Enter Printed Values & Printed Lab Reference Range */}
          <section className="mano-sheet-section mano-sheet-band-warm space-y-4">
            <div>
              <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
                گام ۳ · ثبت دقیق عدد و بازه مرجع چاپ‌شده روی برگه آزمایش ({panel.titleFa})
              </h2>
              <p className="mt-1 text-xs text-[var(--mano-muted)]">
                بازه مرجع (Reference Range) در ستون سمت راست برگه آزمایش چاپ شده است. بدون وارد کردن آن، مانو مقایسه عددی انجام نمی‌دهد.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="lab-date-input" className="block text-xs font-bold">
                  تاریخ نمونه‌گیری (اختیاری)
                </label>
                <input
                  id="lab-date-input"
                  type="text"
                  value={labDateFa}
                  onChange={(e) => setLabDateFa(e.target.value)}
                  placeholder="مثلاً ۱۴۰۵/۰۹/۱۲"
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs"
                />
              </div>
              <div>
                <label htmlFor="lab-notes-input" className="block text-xs font-bold">
                  روش نمونه‌گیری / دارو یا تب اخیر (اختیاری)
                </label>
                <input
                  id="lab-notes-input"
                  type="text"
                  value={samplingOrNotesFa}
                  onChange={(e) => setSamplingOrNotesFa(e.target.value)}
                  placeholder="مثلاً نمونه ادرار با کیسه، یا مصرف قطره آهن"
                  className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs"
                />
              </div>
            </div>

            <div className="mano-list-divided">
              {panel.parameters.map((param) => {
                const entry = entriesByParam[param.id] ?? {
                  parameterId: param.id,
                  measuredValueText: '',
                  unitText: param.commonUnits[0] ?? '',
                  refMinText: '',
                  refMaxText: '',
                };
                const evalItem = reviewResult.evaluations.find((e) => e.parameterId === param.id);
                const badgeClass =
                  evalItem?.comparison === 'BELOW_LAB_REF' || evalItem?.comparison === 'ABOVE_LAB_REF'
                    ? 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                    : evalItem?.comparison === 'WITHIN_LAB_REF'
                      ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                      : evalItem?.comparison === 'REQUIRES_LAB_RANGE'
                        ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                        : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]';

                return (
                  <div
                    key={param.id}
                    data-testid={`lab-param-${param.id}`}
                    className="space-y-2.5 py-4 first:pt-1 last:pb-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-display-fa text-xs font-extrabold text-[var(--mano-ink)]">
                          {param.labelFa}
                        </div>
                        <p className="text-xs text-[var(--mano-muted)]">{param.parentGuidanceFa}</p>
                      </div>
                      {evalItem ? (
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-extrabold ${badgeClass}`}>
                          {evalItem.statusLabelFa}
                        </span>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                      <div>
                        <label className="block text-xs font-bold text-[var(--mano-muted)]">
                          مقدار نتیجه (Result)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          dir="ltr"
                          aria-label={param.labelFa + ' — مقدار نتیجه'}
                          data-testid={`lab-val-${param.id}`}
                          value={entry.measuredValueText}
                          onChange={(e) => updateEntry(param.id, { measuredValueText: e.target.value })}
                          placeholder="مثلاً 11.2"
                          className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-2.5 text-xs tabular-nums dark:bg-[var(--mano-surface-soft)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[var(--mano-muted)]">
                          واحد (Unit)
                        </label>
                        <select
                          aria-label={param.labelFa + ' — واحد'}
                          dir="ltr"
                          value={entry.unitText}
                          onChange={(e) => updateEntry(param.id, { unitText: e.target.value })}
                          className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-2 text-xs dark:bg-[var(--mano-surface-soft)]"
                        >
                          {param.commonUnits.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[var(--mano-muted)]">
                          حداقل مرجع برگه (Min)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          dir="ltr"
                          aria-label={param.labelFa + ' — حداقل مرجع برگه'}
                          data-testid={`lab-min-${param.id}`}
                          value={entry.refMinText}
                          onChange={(e) => updateEntry(param.id, { refMinText: e.target.value })}
                          placeholder="از روی برگه"
                          className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-2.5 text-xs tabular-nums dark:bg-[var(--mano-surface-soft)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[var(--mano-muted)]">
                          حداکثر مرجع برگه (Max)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          dir="ltr"
                          aria-label={param.labelFa + ' — حداکثر مرجع برگه'}
                          data-testid={`lab-max-${param.id}`}
                          value={entry.refMaxText}
                          onChange={(e) => updateEntry(param.id, { refMaxText: e.target.value })}
                          placeholder="از روی برگه"
                          className="mt-1 min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-2.5 text-xs tabular-nums dark:bg-[var(--mano-surface-soft)]"
                        />
                      </div>
                    </div>

                    {evalItem && evalItem.comparison !== 'INCOMPLETE' ? (
                      <div className="flex items-start gap-1.5 text-xs leading-5 text-[var(--mano-muted)]">
                        {evalItem.comparison === 'WITHIN_LAB_REF' ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mano-success)]" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mano-gold)]" />
                        )}
                        <span>{evalItem.noteFa}</span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky Right Column: Deterministic Summary + Save + Print + History */}
        <div className="mano-list-divided lg:col-span-5">
          <section className="mano-sheet-section space-y-4 lg:sticky lg:top-4">
            <SeverityAlert
              severity={urgencySeverity}
              title={reviewResult.headlineFa}
              body={reviewResult.actionGuidanceFa}
              bullets={panel.pharmacistPreparationTipsFa as string[]}
            />

            <div className="space-y-3">
              <h3 className="font-display-fa text-xs font-extrabold text-[var(--mano-primary)]">
                پیش‌نویس خلاصه ساختاریافته برای ارائه به پزشک یا داروساز
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  data-testid="lab-save-history-btn"
                  onClick={handleSaveToChildRecord}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[var(--mano-primary)] px-3 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
                >
                  <BookmarkCheck className="h-4 w-4 shrink-0" />
                  <span>ذخیره در پرونده کودک</span>
                </button>
                <button
                  type="button"
                  data-testid="lab-print-pdf-btn"
                  onClick={() => handlePrintSheet(`گزارش آزمایش ${panel.titleFa}`, briefText, 'گزارش آزمایش کودک')}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[var(--mano-info)] bg-[var(--mano-info-soft)] px-3 text-xs font-bold text-[var(--mano-info-ink)] hover:bg-[var(--mano-info-soft-hover)]"
                >
                  <Printer className="h-4 w-4 shrink-0" />
                  <span>چاپ / خروجی PDF</span>
                </button>
                <button
                  type="button"
                  data-testid="lab-copy-brief-btn"
                  onClick={handleCopyBrief}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3 text-xs font-bold text-[var(--mano-ink)] hover:border-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]"
                >
                  <ClipboardCopy className="h-4 w-4 shrink-0" />
                  <span>کپی خلاصه</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'ask-pharmacist', initialTopic: 'symptoms' })}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3 text-xs font-bold text-[var(--mano-ink)] hover:border-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]"
                >
                  <Stethoscope className="h-4 w-4 shrink-0" />
                  <span>سؤال از داروساز</span>
                </button>
              </div>
              <pre
                data-testid="lab-brief-preview"
                className="whitespace-pre-wrap rounded-[14px] border border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)] p-3.5 font-sans text-xs leading-6 text-[var(--mano-ink)] dark:bg-[var(--mano-bg)]"
              >
                {briefText}
              </pre>
            </div>
          </section>

          {/* Persistent Child Lab History */}
          <DisclosureSection
            testId="lab-saved-history"
            titleFa="تاریخچه آزمایش‌های ذخیره‌شده"
            badgeFa={`${toPersianDigits(savedLabReviews.length)} مورد`}
            icon={<History className="h-4 w-4" />}
            defaultOpen={savedLabReviews.length > 0}
            tone="sage"
          >
            {savedLabReviews.length === 0 ? (
              <p className="text-xs text-[var(--mano-muted)]">
                هنوز گزارش آزمایش در پرونده ذخیره نشده است. با دکمه «ذخیره در پرونده کودک»، سوابق آزمایش برای پیگیری و ویزیت‌های بعدی محفوظ می‌ماند.
              </p>
            ) : (
              <div className="mano-list-divided">
                {savedLabReviews.map((item) => (
                  <article
                    key={item.id}
                    data-testid={`saved-lab-item-${item.id}`}
                    className="space-y-2 py-3 first:pt-0 last:pb-0 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[var(--mano-ink)]">{item.panelTitleFa}</div>
                        <div className="text-xs text-[var(--mano-muted)]">
                          {item.childAliasFa} · {item.createdAtLabelFa}
                          {item.labDateFa ? ` · تاریخ نمونه: ${item.labDateFa}` : ''}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          item.urgency === 'URGENT_PHYSICIAN_OR_115'
                            ? 'bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]'
                            : item.urgency === 'PHYSICIAN_REVIEW_RECOMMENDED'
                              ? 'bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)]'
                              : 'bg-[var(--mano-success-soft)] text-[var(--mano-success)]'
                        }`}
                      >
                        {item.activeRedFlagsFa.length > 0
                          ? `${item.activeRedFlagsFa.length} نشانه هشدار`
                          : item.headlineFa}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handlePrintSheet(`گزارش آزمایش ${item.panelTitleFa}`, item.summaryTextFa, 'سابقه آزمایش کودک')}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold hover:bg-[var(--mano-surface-soft)] dark:bg-[var(--mano-surface-soft)]"
                      >
                        <Printer className="h-4 w-4 shrink-0" />
                        <span>چاپ / PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(item.summaryTextFa);
                            notify('خلاصه آزمایش از تاریخچه کپی شد.', 'success');
                          } catch {
                            notify('امکان کپی خودکار فعال نبود.', 'info');
                          }
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-xs font-bold hover:bg-[var(--mano-surface-soft)] dark:bg-[var(--mano-surface-soft)]"
                      >
                        <ClipboardCopy className="h-4 w-4 shrink-0" />
                        <span>کپی</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLabReview(item.id)}
                        aria-label="حذف گزارش آزمایش"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--mano-danger-border)] text-[var(--mano-danger)]"
                      >
                        <Trash2 className="h-4 w-4 shrink-0" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </DisclosureSection>
        </div>
      </div>
    </div>
  );
};
