import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckSquare, ClipboardCopy, Minus, Plus, Save, ShieldCheck } from 'lucide-react';
import {
  LIQUID_FORMULATION_LIST,
  evaluateLiquidDose,
  formatAgeFa,
  formatKg,
  initialAgeMonthsFromProfile,
  initialWeightKgFromProfile,
  type LiquidFormulation,
} from '../domain/liquidDoseVisualizerEngine.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { parseClinicalDecimal } from '../domain/clinicalNumberInput.ts';
import { resolveClinicalAge } from '../domain/clinicalAge.ts';
import { useMano } from '../state/ManoStore.tsx';
import { VisualSyringeCanvas } from '../components/VisualSyringeCanvas.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { FeverDoseTimelineCard } from '../components/FeverDoseTimelineCard.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';

export const FeverDoseCalculatorScreen: React.FC<{ prefillFormulationId?: string }> = ({
  prefillFormulationId,
}) => {
  const { childProfile, vaccineBirthDateEpochMs, addDoseLog, navigate, notify } = useMano();
  const profileAge = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  const profileAgeBlocked = profileAge.status === 'conflict' || profileAge.status === 'invalid';

  const initialFormulation =
    LIQUID_FORMULATION_LIST.find((f) => f.id === prefillFormulationId) ??
    LIQUID_FORMULATION_LIST[1];

  const [formulation, setFormulation] = useState<LiquidFormulation>(initialFormulation);
  const [ageInput, setAgeInput] = useState<string>(() => {
    const inferred = initialAgeMonthsFromProfile(childProfile, vaccineBirthDateEpochMs);
    return inferred === null ? '' : String(inferred);
  });
  const [weightInput, setWeightInput] = useState<string>(() => {
    const inferred = initialWeightKgFromProfile(childProfile);
    return inferred === null ? '' : String(inferred);
  });
  const [labelConfirmed, setLabelConfirmed] = useState(false);
  const [administeredConfirmed, setAdministeredConfirmed] = useState(false);
  const ageMonths = profileAge.status === 'known' ? profileAge.ageMonths : parseClinicalDecimal(ageInput);
  const weightKg = parseClinicalDecimal(weightInput);
  const canAdjustAge = profileAge.status === 'unknown' && ageMonths !== null && ageMonths >= 0 && ageMonths <= 144;
  const canAdjustWeight = weightKg !== null && weightKg >= 3 && weightKg <= 40;

  const updateAge = (value: string) => {
    setAgeInput(value);
    setLabelConfirmed(false);
    setAdministeredConfirmed(false);
  };
  const updateWeight = (value: string) => {
    setWeightInput(value);
    setLabelConfirmed(false);
    setAdministeredConfirmed(false);
  };

  const result = useMemo(
    () => evaluateLiquidDose(formulation, profileAgeBlocked ? null : ageMonths, weightKg),
    [formulation, ageMonths, weightKg, profileAgeBlocked],
  );

  const canRevealDose = labelConfirmed && !result.isBlocked;

  const handleSaveToTimeline = () => {
    if (!canRevealDose || !administeredConfirmed) return;
    addDoseLog({
      medicationSlug: formulation.key.startsWith('IBUPROFEN')
        ? 'ibuprofen'
        : formulation.key.startsWith('CETIRIZINE')
          ? 'cetirizine'
          : 'acetaminophen',
      medicationNameFa: formulation.shortLabelFa,
      dosageFormFa: formulation.concentrationLabelFa,
      volumeMlText: `${result.recommendedMl.toFixed(1)} mL (${Math.round(result.recommendedMg)} mg)`,
      noteFa: 'ثبت از محاسبه‌گر وزن مانو کید با سرنگ مدرج',
      administeredAtMs: Date.now(),
    });
    setAdministeredConfirmed(false);
  };

  const handleCopyCaregiverShare = async () => {
    if (!canRevealDose) return;
    const text = [
      `نمایش آموزشی حجم داروی مایع — مانو کید`,
      `فرآورده: ${formulation.titleFa}`,
      `سن: ${formatAgeFa(ageMonths)} | وزن: ${formatKg(weightKg)}`,
      `حجم پیشنهادی آموزشی: ${result.recommendedMl.toFixed(1)} mL (${Math.round(result.recommendedMg)} mg)`,
      `بازه محاسبه‌شده بر پایه وزن: ${result.minSafeMl.toFixed(1)} تا ${result.maxSafeMl.toFixed(1)} mL`,
      `فاصله مصرف: ${formulation.intervalFa}`,
      `هشدار: فقط با سرنگ مدرج mL و پس از تطبیق برچسب دارو مصرف شود.`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify('خلاصه محاسبه دوز برای مراقب یا همسر کپی شد.', 'success');
    } catch {
      notify('امکان کپی خودکار نبود.', 'danger');
    }
  };

  return (
    <div className="space-y-6" data-testid="fever-dose-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#BCE2DC]/75 bg-gradient-to-l from-[#E1F3F0]/80 via-white to-white p-4 dark:border-[#264148] dark:from-[#192F34]/80 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <h1 className="font-display-fa text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            نمایش آموزشی حجم داروی مایع کودک
          </h1>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
            نمایش حجم بر پایه اطلاعات واردشده؛ این پیش‌نمایش، توصیه مصرف یا جایگزین نسخه نیست.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3 text-xs font-bold hover:bg-[#F1F7F5] dark:border-[#264148] dark:bg-[#192F34]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      {/* Step 1: Select Formulation */}
      <section className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-3 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
        <h2 className="font-display-fa text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
          ۱. نوع و غلظت دقیق دارو روی بطری را انتخاب کنید
        </h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {LIQUID_FORMULATION_LIST.map((item) => {
            const active = item.id === formulation.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`formulation-btn-${item.id}`}
                onClick={() => {
                  setFormulation(item);
                  setLabelConfirmed(false);
                  setAdministeredConfirmed(false);
                }}
                className={`rounded-2xl border p-3.5 text-right transition-colors ${
                  active
                    ? 'border-[#0F5C58] bg-[#E1F3F0] dark:border-[#66DFD1] dark:bg-[#192F34]'
                    : 'border-[#E5E0D5] bg-[#FBF9F4]/60 hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34]'
                }`}
              >
                <div className="text-sm font-bold text-[#122B2A] dark:text-[#F6F4EE]">{item.shortLabelFa}</div>
                <div className="mt-1 text-xs font-semibold text-[#0F5C58] dark:text-[#66DFD1]">
                  {item.concentrationLabelFa}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Age & Weight Inputs */}
      {profileAgeBlocked ? (
        <SeverityAlert severity="caution" title="سن پرونده نیاز به اصلاح دارد" body={profileAge.messageFa ?? ''} testId="age-profile-conflict">
          <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[40px] font-bold underline">اصلاح سن در پرونده کودک</button>
        </SeverityAlert>
      ) : null}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-3 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
          <div className="flex items-center justify-between">
            <h2 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">۲. سن دقیق کودک (به ماه)</h2>
            <span data-testid="dose-age-display" className="tabular-nums text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
              {formatAgeFa(ageMonths)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              data-testid="dose-age-minus"
              aria-label="کاهش سن به ماه"
              disabled={!canAdjustAge || ageMonths === 0}
              onClick={() => {
                if (ageMonths !== null) updateAge(String(Math.max(0, ageMonths - 1)));
              }}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#264148] dark:bg-[#192F34]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="text"
              inputMode="decimal"
              dir="ltr"
              data-testid="dose-age-input"
              value={profileAge.status === 'known' ? String(profileAge.ageMonths) : ageInput}
              readOnly={profileAge.status !== 'unknown'}
              aria-label="سن دقیق کودک به ماه"
              aria-describedby="dose-age-help"
              placeholder="سن به ماه"
              onChange={(e) => updateAge(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] p-3 text-center tabular-nums dark:border-[#264148] dark:bg-[#192F34]"
            />
            <button
              type="button"
              data-testid="dose-age-plus"
              aria-label="افزایش سن به ماه"
              disabled={!canAdjustAge || ageMonths === 144}
              onClick={() => {
                if (ageMonths !== null) updateAge(String(Math.min(144, ageMonths + 1)));
              }}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#264148] dark:bg-[#192F34]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <p id="dose-age-help" className="text-xs text-[#476260] dark:text-[#A4BEB9]">
            {profileAge.status === 'known' ? 'سن از پرونده کودک خوانده می‌شود؛ برای تغییر سن، ابتدا پرونده را اصلاح کنید.' : 'سن واقعی کودک را از ۰ تا ۱۴۴ ماه وارد کنید. تا ثبت سن، محاسبه دوز قفل است.'}
          </p>
          {profileAge.status === 'known' ? <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[40px] text-xs font-bold underline">اصلاح سن در پرونده کودک</button> : null}
        </div>

        <div className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 space-y-3 shadow-xs dark:border-[#264148] dark:bg-[#122226]">
          <div className="flex items-center justify-between">
            <h2 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">۳. وزن واقعی کودک (کیلوگرم)</h2>
            <span data-testid="dose-weight-display" className="tabular-nums text-sm font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
              {formatKg(weightKg)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              data-testid="dose-weight-minus"
              aria-label="کاهش وزن"
              disabled={!canAdjustWeight || weightKg === 3}
              onClick={() => {
                if (weightKg !== null) updateWeight(String(Math.max(3.0, Math.round((weightKg - 0.5) * 10) / 10)));
              }}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#264148] dark:bg-[#192F34]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="text"
              inputMode="decimal"
              dir="ltr"
              data-testid="dose-weight-input"
              value={weightInput}
              aria-label="وزن اندازه‌گیری‌شده کودک به کیلوگرم"
              aria-describedby="dose-weight-help"
              placeholder="وزن به کیلوگرم"
              onChange={(e) => updateWeight(e.target.value)}
              className="min-w-0 flex-1 rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] p-3 text-center tabular-nums dark:border-[#264148] dark:bg-[#192F34]"
            />
            <button
              type="button"
              data-testid="dose-weight-plus"
              aria-label="افزایش وزن"
              disabled={!canAdjustWeight || weightKg === 40}
              onClick={() => {
                if (weightKg !== null) updateWeight(String(Math.min(40.0, Math.round((weightKg + 0.5) * 10) / 10)));
              }}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#264148] dark:bg-[#192F34]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <p id="dose-weight-help" className="text-xs text-[#476260] dark:text-[#A4BEB9]">
            وزن اندازه‌گیری‌شده از ۳ تا ۴۰ کیلوگرم را وارد کنید. در صورت نبود ترازو، وزن را حدس نزنید و به داروخانه یا مرکز بهداشت مراجعه کنید.
          </p>
        </div>
      </section>

      {/* Step 3: Age Lock or Mandatory Label Confirmation */}
      {result.isBlocked ? (
        <SeverityAlert
          severity={result.alertSeverity}
          title={result.alertTitleFa}
          body={result.alertBodyFa}
          testId="dose-blocked-alert"
        />
      ) : (
        <section className="rounded-[20px] border border-[#EAD19E] bg-[#FBF1DC] p-5 dark:border-[#5C4624] dark:bg-[#332714]">
          <label className="flex cursor-pointer items-start gap-3 text-sm font-bold text-[#74450A] dark:text-[#F8E3B8]">
            <input
              type="checkbox"
              data-testid="dose-label-confirm-checkbox"
              checked={labelConfirmed}
              onChange={(e) => {
                setLabelConfirmed(e.target.checked);
                setAdministeredConfirmed(false);
              }}
              className="mt-1 h-5 w-5 shrink-0 accent-[#0F5C58]"
            />
            <span>
              برچسب روی بطری دارو را خوانده‌ام و مطمئن هستم دقیقاً برابر «{formulation.titleFa}» ({formulation.concentrationLabelFa}) است.
            </span>
          </label>
        </section>
      )}

      {/* Step 4: Visual Syringe & Numeric Output */}
      <VisualSyringeCanvas
        formulation={formulation}
        result={result}
        showExactValues={canRevealDose}
      />

      {canRevealDose ? (
        <section
          data-testid="dose-calculated-result"
          className="rounded-[20px] border border-[#C4E0C7] bg-[#E7F3E8] p-5 space-y-4 dark:border-[#2B5C41] dark:bg-[#173224]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#266B45] dark:text-[#7ED4A3]">
                <ShieldCheck className="h-4 w-4" />
                <span>{result.alertTitleFa}</span>
              </div>
              <div className="font-display-fa mt-1 tabular-nums text-2xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                {toPersianDigits(result.recommendedMl.toFixed(1))} mL{' '}
                <span className="text-sm font-semibold text-[#476260] dark:text-[#A4BEB9]">
                  (معادل {toPersianDigits(Math.round(result.recommendedMg))} میلی‌گرم)
                </span>
              </div>
              <div className="mt-1 text-xs text-[#1D5436] dark:text-[#E7F3E8]">
                بازه مجاز بر پایه وزن: {toPersianDigits(result.minSafeMl.toFixed(1))} تا{' '}
                {toPersianDigits(result.maxSafeMl.toFixed(1))} mL · {formulation.intervalFa}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="dose-save-timeline-btn"
                disabled={!administeredConfirmed}
                onClick={handleSaveToTimeline}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F5C58] px-4 text-xs font-bold text-white hover:bg-[#0B4643] disabled:opacity-40 dark:bg-[#66DFD1] dark:text-[#0B1618]"
              >
                <Save className="h-4 w-4" />
                <span>ثبت این نوبت در خط زمانی ۲۴س</span>
              </button>
              <button
                type="button"
                onClick={handleCopyCaregiverShare}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F5C58] px-4 text-xs font-bold text-[#0F5C58] dark:border-[#66DFD1] dark:text-[#66DFD1]"
              >
                <ClipboardCopy className="h-4 w-4" />
                <span>کپی برای مراقب / همسر</span>
              </button>
            </div>
          </div>

          <label className="flex items-start gap-2 text-xs font-bold leading-6">
            <input type="checkbox" data-testid="dose-administered-confirm" checked={administeredConfirmed} onChange={(e) => setAdministeredConfirmed(e.target.checked)} className="mt-1 h-5 w-5 accent-[#0F5C58]" />
            <span>این مقدار همین اکنون به کودک داده شده است؛ فقط مصرف انجام‌شده در خط زمانی ثبت شود.</span>
          </label>

          <p className="text-xs leading-5 text-[#1D5436] dark:text-[#E7F3E8]">
            <CheckSquare className="ml-1 inline h-3.5 w-3.5" />
            {result.alertBodyFa}
          </p>
        </section>
      ) : null}

      <FeverDoseTimelineCard />

      <SourceBadge sourceIds={['aap_med_safety', 'aap_fever', 'applied12_medication']} />
    </div>
  );
};
