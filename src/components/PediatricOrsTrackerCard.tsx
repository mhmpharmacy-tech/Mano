import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Droplets,
  PhoneCall,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  DEHYDRATION_SIGN_OPTIONS,
  type DehydrationSignId,
  evaluatePediatricDehydration,
  saveLatestOrsAssessment,
} from '../domain/pediatricOrsEngine.ts';
import { toPersianDigits } from '../domain/suspensionDiscardTracker.ts';
import { useMano } from '../state/ManoStore.tsx';
import { initialAgeMonthsFromProfile, initialWeightKgFromProfile } from '../domain/liquidDoseVisualizerEngine.ts';

export const PediatricOrsTrackerCard: React.FC = () => {
  const { childProfile, vaccineBirthDateEpochMs, notify } = useMano();
  const [weightInput, setWeightInput] = useState<string>(() => {
    const weight = initialWeightKgFromProfile(childProfile);
    return weight === null ? '' : String(weight);
  });
  const [ageUnder2, setAgeUnder2] = useState<boolean | null>(() => {
    const age = initialAgeMonthsFromProfile(childProfile, vaccineBirthDateEpochMs);
    return age === null ? null : age < 24;
  });
  const [wetDiapers, setWetDiapers] = useState<number>(2);
  const [vomitingCount, setVomitingCount] = useState<number>(0);
  const [diarrheaCount, setDiarrheaCount] = useState<number>(1);
  const [selectedSigns, setSelectedSigns] = useState<DehydrationSignId[]>([]);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const parsedWeight = useMemo(() => {
    const normalized = weightInput
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace('٫', '.')
      .replace(',', '.')
      .trim();
    if (!normalized) return null;
    const val = Number(normalized);
    return Number.isFinite(val) ? val : null;
  }, [weightInput]);

  const assessment = useMemo(
    () =>
      evaluatePediatricDehydration({
        weightKg: parsedWeight,
        ageUnder2Years: ageUnder2 ?? true,
        wetDiapersLast8Hours: wetDiapers,
        vomitingEpisodes24h: vomitingCount,
        diarrheaEpisodes24h: diarrheaCount,
        selectedSigns,
      }),
    [parsedWeight, ageUnder2, wetDiapers, vomitingCount, diarrheaCount, selectedSigns],
  );

  const toggleSign = (id: DehydrationSignId) => {
    setSavedNotice(false);
    setSelectedSigns((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSave = () => {
    if (ageUnder2 === null) return;
    saveLatestOrsAssessment(assessment);
    setSavedNotice(true);
    notify('ارزیابی کم‌آبی و برنامه ORS امروز در کارت خلاصه مطب و صفحه اصلی ثبت شد.', 'success');
  };

  const tierStyles =
    assessment.tier === 'SEVERE_RED_FLAG'
      ? {
          box: 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]',
          badge: 'bg-[var(--mano-danger)] text-white',
          title: 'text-[var(--mano-danger)]',
        }
      : assessment.tier === 'MILD_MODERATE'
        ? {
            box: 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)]',
            badge: 'bg-[var(--mano-gold)] text-[var(--mano-ink)]',
            title: 'text-[var(--mano-gold-ink)]',
          }
        : {
            box: 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]',
            badge: 'bg-[var(--mano-success)] text-white',
            title: 'text-[var(--mano-success-ink)]',
          };

  return (
    <section
      data-testid="pediatric-ors-tracker-card"
      className="space-y-4 rounded-[22px] border border-[var(--mano-info-border)] bg-[var(--mano-surface)] p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]">
            <Droplets className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
              ارزیاب کم‌آبی و راهنمای محلول ORS اطفال (WHO / AAP)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
              ابزار اولیه پایش اسهال و استفراغ؛ نتیجه جایگزین معاینه، تشخیص کم‌آبی یا دستور درمان پزشک نیست.
            </p>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${tierStyles.badge}`}>
          {ageUnder2 === null && assessment.tier !== 'SEVERE_RED_FLAG' ? 'بازه سنی را مشخص کنید' : assessment.badgeFa}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="ors-weight-input"
            className="block text-xs font-bold text-[var(--mano-ink)]"
          >
            وزن کودک (کیلوگرم — برای محاسبه حجم ۴ ساعته برنامه B)
          </label>
          <input
            id="ors-weight-input"
            type="text"
            inputMode="decimal"
            value={weightInput}
            onChange={(e) => {
              setSavedNotice(false);
              setWeightInput(e.target.value);
            }}
            data-testid="ors-weight-input"
            placeholder="مثلاً ۱۲.۵"
            className="min-h-[44px] w-full rounded-[12px] border border-[var(--mano-border)] bg-[var(--mano-bg)] px-3 text-xs text-[var(--mano-ink)]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-[var(--mano-ink)]">بازه سنی کودک</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAgeUnder2(true)}
              data-testid="ors-age-under2"
              className={`min-h-[44px] flex-1 rounded-[12px] border px-3 text-xs font-bold ${
                ageUnder2
                  ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
              }`}
            >
              زیر ۲ سال
            </button>
            <button
              type="button"
              onClick={() => setAgeUnder2(false)}
              data-testid="ors-age-2plus"
              className={`min-h-[44px] flex-1 rounded-[12px] border px-3 text-xs font-bold ${
                ageUnder2 === false
                  ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-bg)] text-[var(--mano-ink)]'
              }`}
            >
              ۲ سال و بیشتر
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)]/60 p-3">
          <div className="text-[11px] font-bold text-[var(--mano-ink)]">پوشک خیس در ۸ ساعت اخیر</div>
          <div className="flex flex-wrap gap-1.5">
            {[0, 1, 2, 3].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setWetDiapers(val)}
                data-testid={`ors-diapers-${val}`}
                className={`min-h-[40px] min-w-[44px] rounded-[10px] border px-2.5 text-xs font-bold ${
                  wetDiapers === val
                    ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                }`}
              >
                {val === 3 ? '۳+' : toPersianDigits(val)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)]/60 p-3">
          <div className="text-[11px] font-bold text-[var(--mano-ink)]">نوبت استفراغ در ۲۴ ساعت</div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { v: 0, label: '۰' },
              { v: 2, label: '۱ تا ۲' },
              { v: 4, label: '۳ تا ۵' },
              { v: 6, label: '۶+' },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setVomitingCount(opt.v)}
                data-testid={`ors-vomit-${opt.v}`}
                className={`min-h-[40px] rounded-[10px] border px-2.5 text-xs font-bold ${
                  vomitingCount === opt.v
                    ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-bg)]/60 p-3">
          <div className="text-[11px] font-bold text-[var(--mano-ink)]">نوبت اسهال در ۲۴ ساعت</div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { v: 0, label: '۰' },
              { v: 2, label: '۱ تا ۳' },
              { v: 4, label: '۴ تا ۶' },
              { v: 7, label: '۷+' },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setDiarrheaCount(opt.v)}
                data-testid={`ors-diarrhea-${opt.v}`}
                className={`min-h-[40px] rounded-[10px] border px-2.5 text-xs font-bold ${
                  diarrheaCount === opt.v
                    ? 'border-[var(--mano-info)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-xs font-bold text-[var(--mano-ink)]">
          علائم قابل مشاهده یا هشدار (هر موردی که وجود دارد انتخاب کنید):
        </div>
        <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
          {DEHYDRATION_SIGN_OPTIONS.map((opt) => {
            const active = selectedSigns.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleSign(opt.id)}
                data-testid={`ors-sign-${opt.id}`}
                className={`flex min-h-[46px] items-center gap-2 rounded-[12px] border px-3 py-2 text-right text-xs font-medium transition ${
                  active
                    ? opt.isImmediateRedFlag
                      ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] font-bold text-[var(--mano-danger)]'
                      : 'border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] font-bold text-[var(--mano-gold-ink)]'
                    : 'border-[var(--mano-border)] bg-[var(--mano-bg)]/50 text-[var(--mano-ink)]'
                }`}
              >
                {active ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-[var(--mano-muted)]" />
                )}
                <span>{opt.labelFa}</span>
              </button>
            );
          })}
        </div>
      </div>

      {ageUnder2 === null && assessment.tier !== 'SEVERE_RED_FLAG' ? (
        <p role="status" className="text-xs font-bold">برای نمایش ارزیابی، ابتدا بازه سنی واقعی کودک را مشخص کنید.</p>
      ) : <div
        data-testid={`ors-result-${assessment.tier}`}
        className={`space-y-2.5 rounded-[16px] border p-4 ${tierStyles.box}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className={`flex items-center gap-2 text-sm font-extrabold ${tierStyles.title}`}>
            {assessment.tier === 'SEVERE_RED_FLAG' ? (
              <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
            ) : (
              <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
            )}
            <span>{assessment.headlineFa}</span>
          </div>
          {assessment.tier === 'SEVERE_RED_FLAG' ? (
            <a
              href="tel:115"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[var(--mano-danger)] px-3.5 text-xs font-extrabold text-white"
            >
              <PhoneCall className="h-4 w-4" />
              <span>تماس فوری ۱۱۵</span>
            </a>
          ) : null}
        </div>

        <p className="text-xs leading-6 text-[var(--mano-ink)]">{assessment.summaryFa}</p>

        {assessment.fourHourMinMl !== null && assessment.fourHourMaxMl !== null ? (
          <div className="flex flex-wrap gap-2 text-xs font-extrabold">
            <span className="rounded-[10px] bg-[var(--mano-surface)] px-3 py-1.5 text-[var(--mano-ink)]">
              هدف ۴ ساعته: {toPersianDigits(assessment.fourHourMinMl)} تا{' '}
              {toPersianDigits(assessment.fourHourMaxMl)} میلی‌لیتر
            </span>
            {assessment.syringeSipMlEvery5Min !== null ? (
              <span className="rounded-[10px] bg-[var(--mano-surface)] px-3 py-1.5 text-[var(--mano-info-ink)]">
                سرنگ دهانی: {toPersianDigits(assessment.syringeSipMlEvery5Min)} میلی‌لیتر هر ۵ دقیقه
              </span>
            ) : null}
          </div>
        ) : null}

        <ul className="list-disc space-y-1 pr-5 text-xs leading-6 text-[var(--mano-ink)]">
          {assessment.actionBulletsFa.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>

        <div className="rounded-[10px] border border-[var(--mano-border)] bg-[var(--mano-surface)]/85 px-3 py-2 text-[11px] leading-5 text-[var(--mano-muted)]">
          <strong className="font-bold text-[var(--mano-ink)]">نکته آماده‌سازی ساشه ORS ایران: </strong>
          {assessment.orsPreparationWarningFa}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[10px] font-medium text-[var(--mano-muted)]" dir="ltr">
            {assessment.citationFa}
          </span>
          <button
            type="button"
            onClick={handleSave}
            disabled={ageUnder2 === null}
            data-testid="ors-save-assessment-btn"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[12px] bg-[var(--mano-primary)] px-3.5 text-xs font-bold text-[var(--mano-on-primary)]"
          >
            <Save className="h-4 w-4" />
            <span>{savedNotice ? 'در خلاصه امروز ثبت شد' : 'ثبت وضعیت کم‌آبی در گزارش امروز'}</span>
          </button>
        </div>
      </div>}
    </section>
  );
};
