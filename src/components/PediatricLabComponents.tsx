import React, { useState } from 'react';
import { SlidersHorizontal, Thermometer } from 'lucide-react';
import {
  LIQUID_FORMULATION_LIST,
  evaluateLiquidDose,
  formatAgeFa,
  formatKg,
  type LiquidFormulation,
} from '../domain/liquidDoseVisualizerEngine.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { VisualSyringeCanvas } from './VisualSyringeCanvas.tsx';
import { SeverityAlert } from './SeverityAlert.tsx';

export const InteractiveOralSyringeLabCard: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [formulation, setFormulation] = useState<LiquidFormulation>(LIQUID_FORMULATION_LIST[1]);
  const [ageMonths, setAgeMonths] = useState(18);
  const [weightKg, setWeightKg] = useState(11);
  const [confirmedLabel, setConfirmedLabel] = useState(false);

  const result = evaluateLiquidDose(formulation, ageMonths, weightKg);

  return (
    <section className={embedded ? 'space-y-4' : 'mano-card space-y-4 p-5'}>
      <div>
        <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-ink)]">
          <SlidersHorizontal className="h-4 w-4 text-[var(--mano-primary)]" />
          <span>آزمایشگاه بصری سرنگ خوراکی و غلظت مایعات</span>
        </div>
        <p className="mt-1 text-xs leading-5 text-[var(--mano-muted)]">
          تفاوت چشمگیر حجم در قطره غلیظ و شربت‌ها را روی سرنگ مدرج مقایسه کنید.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {LIQUID_FORMULATION_LIST.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => {
              setFormulation(f);
              setConfirmedLabel(false);
            }}
            className={`min-h-[44px] rounded-[12px] border px-3 text-xs font-bold transition-colors ${
              f.key === formulation.key
                ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-[var(--mano-surface-soft)]'
                : 'border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]'
            }`}
          >
            {f.shortLabelFa}
          </button>
        ))}
      </div>

      <div className="mano-split-grid border-t border-b border-[var(--mano-hairline)]">
        <div className="py-3 lg:pe-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>سن تمرینی:</span>
            <span className="tabular-nums text-[var(--mano-primary)]">{formatAgeFa(ageMonths)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={96}
            step={1}
            value={ageMonths}
            aria-label="سن تمرینی به ماه"
            onChange={(e) => {
              setAgeMonths(Number(e.target.value));
              setConfirmedLabel(false);
            }}
            className="mt-2 w-full accent-[var(--mano-primary)]"
          />
        </div>

        <div className="py-3 lg:ps-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>وزن تمرینی:</span>
            <span className="tabular-nums text-[var(--mano-primary)]">{formatKg(weightKg)}</span>
          </div>
          <input
            type="range"
            min={3}
            max={35}
            step={0.5}
            value={weightKg}
            aria-label="وزن تمرینی به کیلوگرم"
            onChange={(e) => {
              setWeightKg(Number(e.target.value));
              setConfirmedLabel(false);
            }}
            className="mt-2 w-full accent-[var(--mano-primary)]"
          />
        </div>
      </div>

      <label className="flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[var(--mano-band-warm)] px-3.5 py-2.5 text-xs font-semibold text-[var(--mano-ink)]">
        <input
          type="checkbox"
          checked={confirmedLabel}
          onChange={(e) => setConfirmedLabel(e.target.checked)}
          className="h-5 w-5 accent-[var(--mano-primary)]"
        />
        <span>
          تأیید می‌کنم غلظت بطری ({formulation.concentrationLabelFa}) را با برچسب واقعی مطابقت داده‌ام تا عدد تمرینی سرنگ نمایش داده شود.
        </span>
      </label>

      <div className="space-y-3">
        <VisualSyringeCanvas
          formulation={formulation}
          result={result}
          showExactValues={confirmedLabel}
          previewEmpty
          embedded={embedded}
        />
        {confirmedLabel ? (
          <SeverityAlert severity={result.alertSeverity} title={result.alertTitleFa} body={result.alertBodyFa} />
        ) : null}
      </div>
    </section>
  );
};

export const InteractiveThermometerLabCard: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [temp, setTemp] = useState(38.1);
  const [under3Months, setUnder3Months] = useState(false);

  const isUrgentNewborn = under3Months && temp >= 38.0;
  const isHighFever = temp >= 39.0;

  return (
    <section className={embedded ? 'space-y-3' : 'mano-card space-y-3 p-5'}>
      <div className="font-display-fa flex items-center gap-2 text-sm font-extrabold text-[var(--mano-ink)]">
        <Thermometer className="h-4 w-4 text-[var(--mano-gold)]" />
        <span>آزمایشگاه خوانش دماسنج و آستانه سن</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--mano-hairline)] pb-3">
        <div>
          <span className="text-xs text-[var(--mano-muted)]">دمای شبیه‌سازی‌شده:</span>
          <div className="font-display-fa tabular-nums text-2xl font-extrabold text-[var(--mano-ink)]">
            {toPersianDigits(temp.toFixed(1))}°C
          </div>
        </div>
        <label className="flex min-h-[44px] items-center gap-2 text-xs font-bold text-[var(--mano-ink)]">
          <input
            type="checkbox"
            checked={under3Months}
            onChange={(e) => setUnder3Months(e.target.checked)}
            className="h-5 w-5 accent-[var(--mano-danger)]"
          />
          <span>شیرخوار زیر ۳ ماه</span>
        </label>
      </div>

      <div className="practice-thermometer" dir="ltr">
        <div className="practice-tube" aria-hidden="true">
          <span style={{ transform: `scaleX(${(temp - 35.5) / 5.5})` }} />
        </div>
        <div className="flex justify-between tabular-nums text-xs" aria-hidden="true">
          <span>۳۵٫۵°C</span><span>۴۱°C</span>
        </div>
        <input
          type="range"
          min={35.5}
          max={41.0}
          step={0.1}
          value={temp}
          aria-label="دمای تمرینی"
          aria-valuetext={toPersianDigits(temp.toFixed(1)) + ' درجه سانتی‌گراد'}
          onChange={(e) => setTemp(Number(e.target.value))}
          className="w-full min-h-[44px] accent-[var(--mano-primary)]"
        />
      </div>

      <div>
        {isUrgentNewborn ? (
          <SeverityAlert
            severity="danger"
            title="آستانه اورژانس نوزاد زیر ۳ ماه (۳۸٫۰°C یا بالاتر)"
            body="در نوزاد زیر ۳ ماه، عدد ۳۸ درجه سانتی‌گراد یا بالاتر نیازمند ارزیابی فوری حضوری در اورژانس است."
          />
        ) : isHighFever ? (
          <SeverityAlert
            severity="danger"
            title="تب بالا (۳۹٫۰°C یا بیشتر)"
            body="علاوه بر پایش دقیق هوشیاری و تنفس، برای ارزیابی علت تب و معاینه حضوری اقدام کنید."
          />
        ) : temp >= 38.0 ? (
          <SeverityAlert
            severity="caution"
            title="تب خفیف تا متوسط در کودک بالای ۳ ماه"
            body="حال عمومی کودک، شیر خوردن و ادرار مهم‌تر از عدد دماسنج هستند؛ لباس سبک و مایعات فراوان کمک‌کننده است."
          />
        ) : (
          <SeverityAlert
            severity="info"
            title="محدوده دمای طبیعی یا لب‌مرزی"
            body="اگر دماسنج زیر بغل بوده، عدد را همراه زمان ثبت و با توجه به وضعیت عمومی کودک دنبال کنید."
          />
        )}
      </div>
    </section>
  );
};
