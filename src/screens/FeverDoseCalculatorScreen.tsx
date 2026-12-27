import React, { useEffect, useMemo, useState } from 'react';
import { CheckSquare, ClipboardCopy, Clock, Minus, Plus, Save, ShieldCheck, Syringe } from 'lucide-react';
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
import { validateActualLiquidAdministration, formatTimelineDateTimeInput, parseReportedLiquidLabel } from '../domain/timelineEntryInput.ts';
import { resolveClinicalAge } from '../domain/clinicalAge.ts';
import { useMano } from '../state/ManoStore.tsx';
import { VisualSyringeCanvas } from '../components/VisualSyringeCanvas.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { evaluateDoseCountdown } from '../domain/feverDoseCountdown.ts';

export const FeverDoseCalculatorScreen: React.FC<{ prefillFormulationId?: string }> = ({ prefillFormulationId }) => {
  const { childProfile, vaccineBirthDateEpochMs } = useMano();
  const profileAge = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  // Remount the entire draft when the child, saved measurements or scanner prefill changes.
  // A prior label or administration confirmation must never follow a different child.
  const profileKey = JSON.stringify([
    childProfile.id, childProfile.birthDateEpochMs, childProfile.birthDateOrAgeFa,
    childProfile.ageMonthsExact, childProfile.weightKgText, vaccineBirthDateEpochMs,
    profileAge.status, profileAge.ageMonths, prefillFormulationId,
  ]);
  return <FeverDoseCalculatorForProfile key={profileKey} prefillFormulationId={prefillFormulationId} />;
};

const FeverDoseCalculatorForProfile: React.FC<{ prefillFormulationId?: string }> = ({
  prefillFormulationId,
}) => {
  const { childProfile, vaccineBirthDateEpochMs, doseLogs, addDoseLog, navigate, notify } = useMano();
  const [countdownNowMs, setCountdownNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setCountdownNowMs(Date.now()), 1_000);
    return () => window.clearInterval(id);
  }, []);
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
  const [confirmedInputKey, setConfirmedInputKey] = useState<string | null>(null);
  const [administeredConfirmed, setAdministeredConfirmed] = useState(false);
  const [actualVolume, setActualVolume] = useState('');
  const [actualTime, setActualTime] = useState('');
  const [entryNowMs, setEntryNowMs] = useState(() => Date.now());
  const clearAdministration = () => {
    setAdministeredConfirmed(false);
    setActualVolume('');
    setActualTime('');
    setEntryNowMs(Date.now());
  };
  const ageMonths = profileAge.status === 'known' ? profileAge.ageMonths : parseClinicalDecimal(ageInput);
  const weightKg = parseClinicalDecimal(weightInput);
  const canAdjustAge = profileAge.status === 'unknown' && ageMonths !== null && ageMonths >= 0 && ageMonths <= 144;
  const canAdjustWeight = weightKg !== null && weightKg >= 3 && weightKg <= 40;

  const updateAge = (value: string) => {
    setAgeInput(value);
    setConfirmedInputKey(null);
    clearAdministration();
  };
  const updateWeight = (value: string) => {
    setWeightInput(value);
    setConfirmedInputKey(null);
    clearAdministration();
  };

  const result = useMemo(
    () => evaluateLiquidDose(formulation, profileAgeBlocked ? null : ageMonths, weightKg),
    [formulation, ageMonths, weightKg, profileAgeBlocked],
  );
  const countdown = useMemo(
    () => evaluateDoseCountdown(formulation.id, formulation.titleFa, doseLogs, countdownNowMs),
    [formulation.id, formulation.titleFa, doseLogs, countdownNowMs],
  );

  const inputKey = JSON.stringify([formulation.id, ageMonths, weightKg]);
  const labelConfirmed = confirmedInputKey === inputKey && !result.isBlocked;
  const canRevealDose = labelConfirmed;
  const setLabelConfirmed = (confirmed: boolean) => setConfirmedInputKey(confirmed ? inputKey : null);

  const actualAdministration = validateActualLiquidAdministration(actualVolume, actualTime, entryNowMs);
  const handleSaveToTimeline = () => {
    const validated = validateActualLiquidAdministration(actualVolume, actualTime);
    if (!canRevealDose || !administeredConfirmed || !validated) return;
    const medicationSlug = formulation.key.startsWith('IBUPROFEN')
      ? 'ibuprofen'
      : formulation.key.startsWith('CETIRIZINE')
        ? 'cetirizine'
        : 'acetaminophen';
    addDoseLog({
      medicationSlug,
      medicationNameFa: formulation.shortLabelFa,
      dosageFormFa: formulation.concentrationLabelFa,
      volumeMlText: validated.amountText,
      // The label is caregiver-confirmed; current weight is not necessarily weight at administration.
      reportedLiquidLabel: parseReportedLiquidLabel({
        medication: medicationSlug, strengthMg: String(formulation.mgPerMl), perMl: '1', confirmed: labelConfirmed,
      }),
      noteFa: 'مقدار و زمان واقعی مصرف به گزارش مراقب؛ نه حجم پیشنهادی محاسبه‌گر',
      administeredAtMs: validated.administeredAtMs,
    });
    clearAdministration();
  };

  const copyBlocked = ['waiting', 'overlap_review', 'cap_reached'].includes(countdown.state);
  const handleCopyCaregiverShare = async () => {
    if (!canRevealDose || copyBlocked) return;
    const text = [
      `نمایش آموزشی حجم داروی مایع — مانو کید؛ مجوز مصرف نیست.`,
      `وضعیت هنگام کپی: ${countdown.headlineFa} — ${countdown.sublineFa}`,
      `فرآورده: ${formulation.titleFa}`,
      `سن: ${formatAgeFa(ageMonths)} | وزن: ${formatKg(weightKg)}`,
      `حجم پیشنهادی آموزشی: ${result.recommendedMl.toFixed(1)} mL (${result.recommendedMg} mg)`,
      `بازه محاسبه‌شده آموزشی: ${result.minSafeMl.toFixed(1)} تا ${result.maxSafeMl.toFixed(1)} mL`,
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
    <div className="mano-sheet mano-reference-route" data-testid="fever-dose-screen">
      <ManoPageHeader
        variant="sheet"
        accentTone="emerald"
        eyebrowFa="سرنگ دوز وزن/سن · کنترل برچسب"
        titleFa="نمایش آموزشی حجم داروی مایع کودک"
        descriptionFa="نمایش حجم بر پایه اطلاعات واردشده؛ این محاسبه صرفاً آموزشی است و توصیه مصرف یا جایگزین نسخه نیست."
        onBackHome={() => navigate({ name: 'home' })}
        actions={
          <button
            type="button"
            data-testid="dose-profile-timeline-link"
            onClick={() => navigate({ name: 'my-child' })}
            className="mano-secondary-action inline-flex min-h-[44px] items-center gap-2 px-3 text-sm font-bold"
          >
            <Clock aria-hidden="true" className="size-4 shrink-0" />
            <span>سوابق تب و دارو</span>
          </button>
        }
      />

      <section
        data-testid={canRevealDose ? "dose-calculated-result" : "dose-syringe-preview"}
        className={canRevealDose && !copyBlocked ? "mano-sheet-section space-y-3 bg-[var(--mano-success-soft)]/55" : "mano-sheet-section space-y-3"}
        aria-labelledby="dose-syringe-heading"
      >
        <h2 id="dose-syringe-heading" className="flex items-center gap-2 text-sm font-extrabold text-[var(--mano-primary)]">
          <Syringe aria-hidden="true" className="size-4 shrink-0" />
          سرنگ مدرج و حجم دارو
        </h2>
        {copyBlocked ? (
          <div className="orbit-dose-hold" role="alert">
            <strong>{countdown.headlineFa}</strong>
            <p>{countdown.sublineFa}</p>
            <p>برای بررسی نوبت مصرف با داروساز تماس بگیرید.</p>
          </div>
        ) : canRevealDose ? (
            <div data-testid="dose-visual-result" className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
              <VisualSyringeCanvas formulation={formulation} result={result} showExactValues />
              <div className="min-w-0 self-start">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--mano-success)]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>{result.alertTitleFa}</span>
                </div>
                <div className="font-display-fa mt-1 flex flex-wrap items-baseline gap-2 tabular-nums text-3xl font-extrabold text-[var(--mano-ink)]">
                  <bdi>{toPersianDigits(result.recommendedMl.toFixed(1))} mL</bdi>{' '}
                  <span className="text-sm font-semibold text-[var(--mano-muted)]">
                    (معادل {toPersianDigits(result.recommendedMg)} میلی‌گرم)
                  </span>
                </div>
                <div className="mt-1 text-xs text-[var(--mano-success-ink)]">
                  بازه محاسبه‌شده آموزشی: {toPersianDigits(result.minSafeMl.toFixed(1))} تا{' '}
                  {toPersianDigits(result.maxSafeMl.toFixed(1))} mL · {formulation.intervalFa}
                </div>
              </div>
            </div>
        ) : (
          <VisualSyringeCanvas formulation={formulation} result={result} showExactValues={false} embedded />
        )}
      </section>

      {/* Step 1: Select Formulation */}
      <section className="mano-sheet-section space-y-3">
        <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-primary)]">
          ۱. نوع و غلظت دقیق دارو روی بطری را انتخاب کنید
        </h2>
        <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 lg:grid-cols-3">
          {LIQUID_FORMULATION_LIST.map((item) => {
            const active = item.id === formulation.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`formulation-btn-${item.id}`}
                aria-pressed={active}
                onClick={() => {
                  setFormulation(item);
                  setConfirmedInputKey(null);
                  clearAdministration();
                }}
                className={`min-h-[56px] min-w-0 rounded-[14px] p-2.5 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
                  active
                    ? 'bg-[var(--mano-primary-soft)] ring-1 ring-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]'
                    : 'bg-[var(--mano-surface-soft)]/55 hover:bg-[var(--mano-primary-soft)]/45'
                }`}
              >
                <div className="text-sm font-bold text-[var(--mano-ink)]">{item.shortLabelFa}</div>
                <div className="mt-1 break-words text-sm font-bold tabular-nums text-[var(--mano-primary)]" dir="auto">
                  {item.concentrationLabelFa}
                </div>
                {active && <span aria-hidden="true" className="mt-1 block text-xs font-bold text-[var(--mano-primary)]">انتخاب‌شده</span>}
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Next-Dose Interval Countdown & Cross-Formulation Overlap Guard */}
      <section
        data-testid="dose-countdown-card"
        data-review-required={copyBlocked}
        className={`mano-sheet-section space-y-3 border-y ${
          countdown.state === 'waiting' || countdown.state === 'cap_reached' || countdown.state === 'overlap_review'
            ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/55'
            : 'border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)]/50'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--mano-primary)]">
              <Clock className="h-4 w-4 shrink-0" />
              <span>شمارشگر زنده فاصله نوبت بعدی ({countdown.familyLabelFa})</span>
            </div>
            <div className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">
              {countdown.headlineFa}
            </div>
            <p className="text-xs leading-6 text-[var(--mano-muted)]">{countdown.sublineFa}</p>
            {countdown.lastDoseLabelFa ? (
              <p className="text-xs font-semibold text-[var(--mano-ink)]">
                آخرین نوبت ثبت‌شده: {countdown.lastDoseLabelFa} · {toPersianDigits(String(countdown.dosesLast24h))} از{' '}
                {toPersianDigits(String(countdown.maxDoses24h))} نوبت در ۲۴ ساعت
              </p>
            ) : null}
          </div>
          {countdown.family !== 'other' ? (
            <div
              dir="ltr"
              data-testid="dose-countdown-timer"
              className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-4 py-2 text-center"
            >
              <div className="font-display-fa text-2xl font-extrabold tabular-nums text-[var(--mano-ink)]">
                {countdown.remainingMs > 0 ? countdown.countdownHhMmSsFa : countdown.countdownHhMmFa}
              </div>
              <div className="text-[11px] font-bold text-[var(--mano-muted)]">
                {countdown.state === 'waiting' ? 'تا پایان فاصله' : countdown.minIntervalHours > 0 ? `فاصله ${toPersianDigits(String(countdown.minIntervalHours))} ساعته` : 'ثبت نشده'}
              </div>
            </div>
          ) : null}
        </div>
        <p data-testid="dose-countdown-safety-note" className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-xs font-semibold leading-6 text-[var(--mano-ink)]">
          این شمارشگر فقط نوبت‌های ثبت‌شده را می‌بیند و پایان فاصله یا تعداد نوبت‌ها به‌تنهایی ایمنی مصرف بعدی را تأیید نمی‌کند. مقدار مصرف‌شده، همه داروهای حاوی همان ماده و دستور اختصاصی کودک را با پزشک یا داروساز بررسی کنید. اگر به مصرف بیش‌ازحد شک دارید، منتظر شمارشگر نمانید و فوراً با اورژانس یا مرکز اطلاع‌رسانی مسمومیت‌ها تماس بگیرید.
        </p>
        {countdown.family !== 'other' && countdown.dosesLast24h > 0 ? (
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--mano-border)]/60">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                countdown.state === 'waiting' || countdown.state === 'cap_reached' || countdown.state === 'overlap_review'
                  ? 'bg-[var(--mano-danger)]'
                  : 'bg-[var(--mano-success)]'
              }`}
              style={{ width: `${Math.round(countdown.elapsedFraction * 100)}%` }}
            />
          </div>
        ) : null}
        {countdown.crossFormulationWarningFa ? (
          <SeverityAlert
            severity="danger"
            title="هشدار تداخل فرم یا غلظت دارو"
            body={countdown.crossFormulationWarningFa}
            testId="dose-cross-formulation-warning"
          />
        ) : null}
      </section>

      {/* Step 2: Age & Weight Inputs */}
      {profileAgeBlocked ? (
        <div className="mano-sheet-section mano-sheet-band-warm">
          <SeverityAlert severity="caution" title="سن پرونده نیاز به اصلاح دارد" body={profileAge.messageFa ?? ''} testId="age-profile-conflict">
            <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[44px] font-bold underline">اصلاح سن در پرونده کودک</button>
          </SeverityAlert>
        </div>
      ) : null}

      <section className="mano-sheet-band-sage grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="mano-sheet-section space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">۲. سن دقیق کودک (به ماه)</h2>
            <span data-testid="dose-age-display" className="tabular-nums text-sm font-extrabold text-[var(--mano-primary)]">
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
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-[18px] w-[18px] shrink-0" />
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
              className="min-w-0 flex-1 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-center tabular-nums"
            />
            <button
              type="button"
              data-testid="dose-age-plus"
              aria-label="افزایش سن به ماه"
              disabled={!canAdjustAge || ageMonths === 144}
              onClick={() => {
                if (ageMonths !== null) updateAge(String(Math.min(144, ageMonths + 1)));
              }}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-[18px] w-[18px] shrink-0" />
            </button>
          </div>
          <p id="dose-age-help" className="text-xs text-[var(--mano-muted)]">
            {profileAge.status === 'known' ? 'سن از پرونده کودک خوانده می‌شود؛ برای تغییر سن، ابتدا پرونده را اصلاح کنید.' : 'سن واقعی کودک را از ۰ تا ۱۴۴ ماه وارد کنید. تا ثبت سن، محاسبه دوز قفل است.'}
          </p>
          {profileAge.status === 'known' ? <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[44px] text-xs font-bold underline">اصلاح سن در پرونده کودک</button> : null}
        </div>

        <div className="mano-sheet-section space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)]">۳. وزن واقعی کودک (کیلوگرم)</h2>
            <span data-testid="dose-weight-display" className="tabular-nums text-sm font-extrabold text-[var(--mano-primary)]">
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
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-[18px] w-[18px] shrink-0" />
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
              className="min-w-0 flex-1 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-center tabular-nums"
            />
            <button
              type="button"
              data-testid="dose-weight-plus"
              aria-label="افزایش وزن"
              disabled={!canAdjustWeight || weightKg === 40}
              onClick={() => {
                if (weightKg !== null) updateWeight(String(Math.min(40.0, Math.round((weightKg + 0.5) * 10) / 10)));
              }}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-[18px] w-[18px] shrink-0" />
            </button>
          </div>
          <p id="dose-weight-help" className="text-xs text-[var(--mano-muted)]">
            وزن اندازه‌گیری‌شده از ۳ تا ۴۰ کیلوگرم را وارد کنید. در صورت نبود ترازو، وزن را حدس نزنید و به داروخانه یا مرکز بهداشت مراجعه کنید.
          </p>
        </div>
      </section>

      {/* Step 3: Age Lock or Mandatory Label Confirmation */}
      {result.isBlocked ? (
        <div className="mano-sheet-section">
          <SeverityAlert
            severity={result.alertSeverity}
            title={result.alertTitleFa}
            body={result.alertBodyFa}
            testId="dose-blocked-alert"
          />
        </div>
      ) : (
        <section className="mano-sheet-section bg-[var(--mano-gold-soft)]">
          <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-[var(--mano-gold-border)] p-3 text-sm font-bold leading-7 text-[var(--mano-gold-ink)]">
            <input
              type="checkbox"
              data-testid="dose-label-confirm-checkbox"
              checked={labelConfirmed}
              onChange={(e) => {
                setLabelConfirmed(e.target.checked);
                clearAdministration();
              }}
              className="mt-1 h-5 w-5 shrink-0 accent-[var(--mano-primary)]"
            />
            <span>
              سن ({formatAgeFa(ageMonths)}) و وزن اندازه‌گیری‌شده ({formatKg(weightKg)}) کودک را تأیید می‌کنم. برچسب روی بطری را خوانده‌ام و مطمئن هستم دقیقاً برابر «{formulation.titleFa}» ({formulation.concentrationLabelFa}) است.
            </span>
          </label>
        </section>
      )}

      {canRevealDose ? (
        <section className="mano-sheet-section space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="dose-save-timeline-btn"
                disabled={!administeredConfirmed || !actualAdministration}
                onClick={handleSaveToTimeline}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)] disabled:opacity-40"
              >
                <Save className="h-4 w-4" />
                <span>ثبت این نوبت در خط زمانی ۲۴س</span>
              </button>
              <button
                type="button"
                disabled={copyBlocked}
                onClick={handleCopyCaregiverShare}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-primary)]"
              >
                <ClipboardCopy className="h-4 w-4" />
                <span>{copyBlocked ? 'کپی متوقف است؛ هشدار نوبت‌ها را بررسی کنید' : 'کپی برای مراقب / همسر'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 border-t border-[var(--mano-hairline)] pt-4">
            <h3 className="text-sm font-bold">ثبت مصرف انجام‌شده (مستقل از محاسبه آموزشی)</h3>
            <p className="text-xs leading-5">فقط مقدار واقعاً داده‌شده و زمان واقعی مصرف را وارد کنید؛ حتی اگر با مقدار محاسبه‌شده متفاوت باشد. ثبت مصرف به معنی تأیید ایمنی آن نیست.</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-xs font-bold">
                <span>حجم واقعی مصرف‌شده (mL)</span>
                <input data-testid="dose-actual-volume" type="text" inputMode="decimal" dir="ltr" value={actualVolume}
                  onChange={(e) => { setEntryNowMs(Date.now()); setActualVolume(e.target.value); setAdministeredConfirmed(false); }}
                  className="mano-input w-full min-w-0" placeholder="مقدار واقعی به میلی‌لیتر" />
              </label>
              <label className="block space-y-1 text-xs font-bold">
                <span>تاریخ و ساعت واقعی مصرف (زمان محلی)</span>
                <input data-testid="dose-actual-time" type="datetime-local" dir="ltr" value={actualTime}
                  max={formatTimelineDateTimeInput(entryNowMs)}
                  onFocus={() => setEntryNowMs(Date.now())}
                  onChange={(e) => { setEntryNowMs(Date.now()); setActualTime(e.target.value); setAdministeredConfirmed(false); }}
                  className="mano-input w-full min-w-0" />
              </label>
            </div>
            <label className="flex items-start gap-2 text-xs font-bold leading-6">
              <input type="checkbox" data-testid="dose-administered-confirm" checked={administeredConfirmed} disabled={!actualAdministration}
                onChange={(e) => setAdministeredConfirmed(e.target.checked)} className="mt-1 h-5 w-5 accent-[var(--mano-primary)]" />
              <span>تأیید می‌کنم این حجم در تاریخ و ساعت واردشده واقعاً به همین کودک داده شده است.</span>
            </label>
          </div>

          {!copyBlocked && <p className="text-xs leading-5 text-[var(--mano-success-ink)]">
            <CheckSquare className="ml-1 inline h-4 w-4 shrink-0" />
            {result.alertBodyFa}
          </p>}
        </section>
      ) : null}

      <SourceBadge embedded sourceIds={['aap_med_safety', 'aap_fever', 'applied12_medication']} />
    </div>
  );
};
