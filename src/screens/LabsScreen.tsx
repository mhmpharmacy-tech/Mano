import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  FlaskConical,
  Info,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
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
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';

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
  const { childProfile, navigate, notify } = useMano();
  const [selectedPanelId, setSelectedPanelId] = useState<PediatricLabPanelId>('cbc');
  const [entriesByParam, setEntriesByParam] = useState<Record<string, LabParameterEntryInput>>(() =>
    createInitialInputs('cbc'),
  );
  const [checkedRedFlagIds, setCheckedRedFlagIds] = useState<string[]>([]);
  const [labDateFa, setLabDateFa] = useState('');
  const [samplingOrNotesFa, setSamplingOrNotesFa] = useState('');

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

  const urgencySeverity =
    reviewResult.urgency === 'URGENT_PHYSICIAN_OR_115'
      ? 'urgent'
      : reviewResult.urgency === 'PHYSICIAN_REVIEW_RECOMMENDED' || reviewResult.urgency === 'NEEDS_REFERENCE_RANGE'
        ? 'caution'
        : 'safe';

  return (
    <div className="space-y-6" data-testid="labs-screen">
      <ManoPageHeader
        accentTone="lagoon"
        eyebrowFa="MANO Labs · بررسی ساختاریافته آزمایش کودک"
        titleFa="سازمان‌دهی و مرور ساختاریافته آزمایش‌های کودک"
        descriptionFa="ثبت دقیق مقادیر و بازه مرجع چاپ‌شده آزمایشگاه برای آماده‌سازی خلاصه شفاف جهت بررسی پزشک اطفال و داروساز — بدون تشخیص خودکار"
        onBackHome={() => navigate({ name: 'home' })}
      />

      {/* Non-diagnostic Clinical Safety Banner */}
      <SeverityAlert
        severity="caution"
        title="ابزار ساختاریافته — جایگزین تفسیر پزشک نیست"
        body={reviewResult.nonDiagnosticDisclaimerFa}
      />

      {/* Step 1: Select Pediatric Lab Panel */}
      <section className="space-y-3 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[#165E7D] dark:text-[#75C9EE]">
            <FlaskConical className="h-5 w-5" />
            <span>گام ۱ · انتخاب نوع آزمایش کودک</span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] px-3 text-xs font-bold text-[#476260] hover:bg-[#F1F7F5] dark:border-[#264148] dark:text-[#A4BEB9] dark:hover:bg-[#192F34]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>پاک کردن فرم</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {PEDIATRIC_LAB_PANELS.map((p) => {
            const active = p.id === selectedPanelId;
            return (
              <button
                key={p.id}
                type="button"
                data-testid={`lab-panel-${p.id}`}
                onClick={() => handleSelectPanel(p.id)}
                className={`min-h-[48px] rounded-[14px] border p-3 text-right transition-colors ${
                  active
                    ? 'border-[#165E7D] bg-[#E1F1F7] text-[#124C66] dark:border-[#75C9EE] dark:bg-[#142E3D] dark:text-[#D8F1FC]'
                    : 'border-[#E5E0D5] bg-[#FBF9F4] text-[#122B2A] hover:border-[#165E7D]/50 dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]'
                }`}
              >
                <div className="font-display-fa text-xs font-extrabold">{p.titleFa}</div>
                <div className="mt-1 text-[11px] leading-5 opacity-85">{p.subtitleFa}</div>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2 rounded-[14px] border border-[#BCDCE9] bg-[#E1F1F7]/70 p-3 text-xs leading-6 text-[#124C66] dark:border-[#28536B] dark:bg-[#142E3D] dark:text-[#D8F1FC]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong className="font-extrabold">نکته سنی و آزمایشگاهی این پنل: </strong>
            {panel.ageContextWarningFa}
          </div>
        </div>
      </section>

      {/* Step 2: Urgent Red-Flag Screening */}
      <section className="space-y-3 rounded-[20px] border border-[#F2C9BE] bg-[#FCECE7]/60 p-5 dark:border-[#6B3934] dark:bg-[#3A201E]/55">
        <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[#B84231] dark:text-[#F49586]">
          <ShieldAlert className="h-5 w-5" />
          <span>گام ۲ · غربالگری نشانه‌های خطر (مقدم بر اعداد برگه آزمایش)</span>
        </div>
        <p className="text-xs leading-5 text-[#8E2B1E] dark:text-[#FCECE7]">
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
                    ? 'border-[#B84231] bg-[#FCECE7] text-[#8E2B1E] dark:border-[#F49586] dark:bg-[#4A2522] dark:text-[#FCECE7]'
                    : 'border-[#F2C9BE]/80 bg-white text-[#122B2A] dark:border-[#6B3934] dark:bg-[#122226] dark:text-[#F6F4EE]'
                }`}
              >
                <input
                  type="checkbox"
                  data-testid={`lab-redflag-${flag.id}`}
                  checked={checked}
                  onChange={() => toggleRedFlag(flag.id)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#B84231]"
                />
                <div>
                  <div className="font-bold">{flag.labelFa}</div>
                  {checked ? <div className="mt-1 text-[11px] font-semibold">{flag.urgentAdviceFa}</div> : null}
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Step 3: Enter Printed Values & Printed Lab Reference Range */}
      <section className="space-y-4 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <div>
          <h2 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            گام ۳ · ثبت دقیق عدد و بازه مرجع چاپ‌شده روی برگه آزمایش ({panel.titleFa})
          </h2>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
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
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-xs dark:border-[#264148] dark:bg-[#192F34]"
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
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-xs dark:border-[#264148] dark:bg-[#192F34]"
            />
          </div>
        </div>

        <div className="space-y-3">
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
                ? 'border-[#EAD19E] bg-[#FBF1DC] text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]'
                : evalItem?.comparison === 'WITHIN_LAB_REF'
                  ? 'border-[#C4E0C7] bg-[#E7F3E8] text-[#266B45] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#7ED4A3]'
                  : evalItem?.comparison === 'REQUIRES_LAB_RANGE'
                    ? 'border-[#F2C9BE] bg-[#FCECE7] text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]'
                    : 'border-[#E5E0D5] bg-[#F1F7F5] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]';

            return (
              <div
                key={param.id}
                data-testid={`lab-param-${param.id}`}
                className="space-y-2.5 rounded-[16px] border border-[#E5E0D5] bg-[#FBF9F4] p-3.5 dark:border-[#264148] dark:bg-[#0F1D21]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display-fa text-xs font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                      {param.labelFa}
                    </div>
                    <p className="text-[11px] text-[#476260] dark:text-[#A4BEB9]">{param.parentGuidanceFa}</p>
                  </div>
                  {evalItem ? (
                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${badgeClass}`}>
                      {evalItem.statusLabelFa}
                    </span>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div>
                    <label className="block text-[11px] font-bold text-[#476260] dark:text-[#A4BEB9]">
                      مقدار نتیجه (Result)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      data-testid={`lab-val-${param.id}`}
                      value={entry.measuredValueText}
                      onChange={(e) => updateEntry(param.id, { measuredValueText: e.target.value })}
                      placeholder="مثلاً 11.2"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-white px-2.5 text-xs tabular-nums dark:border-[#264148] dark:bg-[#192F34]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#476260] dark:text-[#A4BEB9]">
                      واحد (Unit)
                    </label>
                    <select
                      value={entry.unitText}
                      onChange={(e) => updateEntry(param.id, { unitText: e.target.value })}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-white px-2 text-xs dark:border-[#264148] dark:bg-[#192F34]"
                    >
                      {param.commonUnits.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#476260] dark:text-[#A4BEB9]">
                      حداقل مرجع برگه (Min)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      data-testid={`lab-min-${param.id}`}
                      value={entry.refMinText}
                      onChange={(e) => updateEntry(param.id, { refMinText: e.target.value })}
                      placeholder="از روی برگه"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-white px-2.5 text-xs tabular-nums dark:border-[#264148] dark:bg-[#192F34]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#476260] dark:text-[#A4BEB9]">
                      حداکثر مرجع برگه (Max)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      data-testid={`lab-max-${param.id}`}
                      value={entry.refMaxText}
                      onChange={(e) => updateEntry(param.id, { refMaxText: e.target.value })}
                      placeholder="از روی برگه"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-white px-2.5 text-xs tabular-nums dark:border-[#264148] dark:bg-[#192F34]"
                    />
                  </div>
                </div>

                {evalItem && evalItem.comparison !== 'INCOMPLETE' ? (
                  <div className="flex items-start gap-1.5 text-[11px] leading-5 text-[#476260] dark:text-[#A4BEB9]">
                    {evalItem.comparison === 'WITHIN_LAB_REF' ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#266B45] dark:text-[#7ED4A3]" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#945B10] dark:text-[#F0C674]" />
                    )}
                    <span>{evalItem.noteFa}</span>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 4: Deterministic Summary + Clinician/Pharmacist Brief */}
      <section className="space-y-4 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <SeverityAlert
          severity={urgencySeverity}
          title={reviewResult.headlineFa}
          body={reviewResult.actionGuidanceFa}
          bullets={panel.pharmacistPreparationTipsFa as string[]}
        />

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display-fa text-xs font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
              پیش‌نویس خلاصه ساختاریافته برای ارائه به پزشک یا داروساز
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="lab-copy-brief-btn"
                onClick={handleCopyBrief}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F5C58] px-4 text-xs font-bold text-white hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618]"
              >
                <ClipboardCopy className="h-4 w-4" />
                <span>کپی خلاصه آزمایش</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'ask-pharmacist', initialTopic: 'symptoms' })}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-[#FBF9F4] px-4 text-xs font-bold text-[#122B2A] hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
              >
                <Stethoscope className="h-4 w-4" />
                <span>ارسال پرسش برای داروساز</span>
              </button>
            </div>
          </div>
          <pre
            data-testid="lab-brief-preview"
            className="whitespace-pre-wrap rounded-[14px] border border-[#E5E0D5] bg-[#F1F7F5] p-3.5 font-sans text-xs leading-6 text-[#122B2A] dark:border-[#264148] dark:bg-[#0F1D21] dark:text-[#F6F4EE]"
          >
            {briefText}
          </pre>
        </div>
      </section>
    </div>
  );
};
