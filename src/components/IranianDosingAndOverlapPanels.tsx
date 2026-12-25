import { useState } from 'react';
import {
  evaluateLiquidDose,
  formatMl,
  type LiquidFormulation,
} from '../domain/liquidDoseVisualizerEngine.ts';
import { parseClinicalDecimal } from '../domain/clinicalNumberInput.ts';
import { toAsciiDigits } from '../domain/persianNormalizer.ts';
import {
  evaluateCatalogHiddenOverlap,
} from '../domain/catalogHiddenOverlapAudit.ts';
import type { UnifiedProduct } from '../domain/unifiedProductReview.ts';

const miniField = 'mano-input';

export function InlineIranianSyringeCalculator({
  formulation,
}: {
  formulation: LiquidFormulation;
}) {
  const [open, setOpen] = useState(false);
  const [weightText, setWeightText] = useState('');
  const [ageMonthsText, setAgeMonthsText] = useState('');

  const parsedWeight = parseClinicalDecimal(weightText);
  const cleanAge = toAsciiDigits(ageMonthsText).trim();
  const parsedAge = /^\d+$/.test(cleanAge) ? Number(cleanAge) : null;
  const hasInput = weightText.trim().length > 0 || ageMonthsText.trim().length > 0;
  const result = hasInput
    ? evaluateLiquidDose(formulation, parsedAge, parsedWeight)
    : null;
  const fillPct =
    result && !result.isBlocked
      ? Math.min(100, Math.max(4, (result.recommendedMl / formulation.maxSyringeScaleMl) * 100))
      : 0;

  return (
    <div className="mt-2 border-t border-[var(--mano-primary-border)] pt-2" data-testid="inline-syringe-calculator">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="mano-btn-primary w-full text-xs"
        aria-expanded={open}
        data-testid="inline-syringe-toggle"
      >
        {open ? 'بستن ماشین‌حساب سرنگ' : 'محاسبه مستقیم دوز روی سرنگ با وزن کودک'}
      </button>

      {open && (
        <div className="mt-2 space-y-2 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-medium">
              وزن کودک (کیلوگرم)
              <input
                dir="ltr"
                inputMode="decimal"
                placeholder="مثلاً 12"
                maxLength={6}
                value={weightText}
                onChange={e => setWeightText(e.target.value)}
                className={miniField}
                data-testid="inline-syringe-weight"
              />
            </label>
            <label className="text-xs font-medium">
              سن کودک (ماه)
              <input
                dir="ltr"
                inputMode="numeric"
                placeholder="مثلاً 24"
                maxLength={3}
                value={ageMonthsText}
                onChange={e => setAgeMonthsText(e.target.value)}
                className={miniField}
                data-testid="inline-syringe-age"
              />
            </label>
          </div>

          {result && (
            result.isBlocked ? (
              <div
                role="alert"
                className="rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-2.5 text-xs text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]"
                data-testid="inline-syringe-blocked"
              >
                <p className="font-bold">{result.alertTitleFa}</p>
                <p className="mt-1 leading-6">{result.alertBodyFa}</p>
              </div>
            ) : (
              <div className="space-y-2 rounded-[14px] border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-2.5 text-xs text-[var(--mano-ink)]" data-testid="inline-syringe-result">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-extrabold text-[var(--mano-primary)]" dir="ltr">
                    {formatMl(result.recommendedMl)}
                  </span>
                  <span className="font-semibold">
                    بازه ایمن: <bdi dir="ltr">{formatMl(result.minSafeMl)} – {formatMl(result.maxSafeMl)}</bdi> ({result.recommendedMg.toLocaleString('fa-IR')} mg)
                  </span>
                </div>
                <div aria-hidden="true" className="space-y-1">
                  <div className="h-3 w-full overflow-hidden rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-surface)]">
                    <div
                      className="h-full rounded-full bg-[var(--mano-primary)] transition-all"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] tabular-nums opacity-85" dir="ltr">
                    <span>0 mL</span>
                    <span>{(formulation.maxSyringeScaleMl / 2).toFixed(1)} mL</span>
                    <span>{formulation.maxSyringeScaleMl.toFixed(1)} mL</span>
                  </div>
                </div>
                <p className="leading-5">{result.alertBodyFa}</p>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

export function CatalogHiddenOverlapPanel({
  products,
}: {
  products: UnifiedProduct[];
}) {
  if (products.length < 2) return null;
  const findings = evaluateCatalogHiddenOverlap(products);
  if (new Set(products.map(p=>p.key).filter(k=>k.trim())).size < 2) return null;

  return (
    <section
      role="alert"
      aria-label="چک‌لیست تجمیع و هم‌پوشانی پنهان"
      data-testid="catalog-hidden-overlap-audit"
      className="space-y-2 rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-xs text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]"
    >
      <h5 className="font-bold">هشدار هوشمند تجمیع و هم‌پوشانی پنهان ({findings.length.toLocaleString('fa-IR')} مورد)</h5>
      <p className="leading-6">این غربالگری احتمالی بر پایه نام و داده‌های گزارش‌شده است؛ نبود هشدار به معنی بی‌خطر بودن مصرف هم‌زمان نیست. ترکیب واقعی هر بسته و نظر داروساز لازم است.</p>
      <ul className="space-y-2">
        {findings.map(f => (
          <li
            key={f.id}
            className={
              f.severity === 'danger'
                ? 'rounded-lg border border-[var(--mano-danger-border)] bg-[var(--mano-surface)] p-2'
                : 'rounded-lg border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-2 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]'
            }
          >
            <p className="font-bold">{f.titleFa}</p>
            <p className="mt-0.5 leading-6">{f.detailFa}</p>
            <p className="mt-0.5 font-semibold leading-6">{f.actionFa}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
