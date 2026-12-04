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

const miniField =
  'w-full min-h-[44px] rounded-xl border border-[#8BBFAD] bg-white px-3 text-sm text-[#143F3B] dark:border-[#2C6B5C] dark:bg-[#0F2421] dark:text-[#E9F6F2]';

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
    <div className="mt-2 border-t border-[#9ED0BF] pt-2 dark:border-[#24594C]" data-testid="inline-syringe-calculator">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="min-h-[44px] w-full rounded-xl bg-[#136F63] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#0E5B51]"
        aria-expanded={open}
        data-testid="inline-syringe-toggle"
      >
        {open ? 'بستن ماشین‌حساب سرنگ' : 'محاسبه مستقیم دوز روی سرنگ با وزن کودک'}
      </button>

      {open && (
        <div className="mt-2 space-y-2 rounded-xl bg-white/85 p-3 dark:bg-[#0D1E1B]">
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
                className="rounded-xl border border-[#DF8A7B] bg-[#FDF1EE] p-2.5 text-xs text-[#7D2618] dark:border-[#7B3A30] dark:bg-[#2F1A18] dark:text-[#F7C2B8]"
                data-testid="inline-syringe-blocked"
              >
                <p className="font-bold">{result.alertTitleFa}</p>
                <p className="mt-1 leading-6">{result.alertBodyFa}</p>
              </div>
            ) : (
              <div className="space-y-2 rounded-xl border border-[#7DBAA8] bg-[#ECF8F3] p-2.5 text-xs text-[#11483A] dark:border-[#2C6B5C] dark:bg-[#132B27] dark:text-[#B9EBDC]" data-testid="inline-syringe-result">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-extrabold" dir="ltr">
                    {formatMl(result.recommendedMl)}
                  </span>
                  <span className="font-semibold">
                    بازه ایمن: <bdi dir="ltr">{formatMl(result.minSafeMl)} – {formatMl(result.maxSafeMl)}</bdi> ({result.recommendedMg.toLocaleString('fa-IR')} mg)
                  </span>
                </div>
                <div aria-hidden="true" className="space-y-1">
                  <div className="h-3 w-full overflow-hidden rounded-full border border-[#5AA897] bg-white dark:bg-[#0D1E1B]">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-[#136F63] to-[#39A996] transition-all"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] opacity-80" dir="ltr">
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
  if (findings.length === 0) return null;

  return (
    <section
      role="alert"
      aria-label="چک‌لیست تجمیع و هم‌پوشانی پنهان"
      data-testid="catalog-hidden-overlap-audit"
      className="space-y-2 rounded-xl border border-[#DF8A7B] bg-[#FDF1EE] p-3 text-xs text-[#7D2618] dark:border-[#7B3A30] dark:bg-[#2F1A18] dark:text-[#F7C2B8]"
    >
      <h5 className="font-bold">هشدار هوشمند تجمیع و هم‌پوشانی پنهان ({findings.length.toLocaleString('fa-IR')} مورد)</h5>
      <ul className="space-y-2">
        {findings.map(f => (
          <li
            key={f.id}
            className={
              f.severity === 'danger'
                ? 'rounded-lg border border-[#D46250] bg-white/80 p-2 dark:bg-[#241312]'
                : 'rounded-lg border border-[#D6B986] bg-[#FFF8EB] p-2 text-[#6B4509] dark:border-[#6B5324] dark:bg-[#2B2214] dark:text-[#F4D599]'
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
