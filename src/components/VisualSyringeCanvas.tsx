import React from 'react';
import { Eye, AlertCircle, Droplets } from 'lucide-react';
import type { LiquidDoseVisualizationResult, LiquidFormulation } from '../domain/liquidDoseVisualizerEngine.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

interface VisualSyringeCanvasProps {
  formulation: LiquidFormulation;
  result: LiquidDoseVisualizationResult | null;
  confirmedDoseMl?: number | null;
  showExactValues: boolean;
  embedded?: boolean;
}

export const VisualSyringeCanvas: React.FC<VisualSyringeCanvasProps> = ({
  formulation,
  result,
  confirmedDoseMl,
  showExactValues,
  embedded = false,
}) => {
  const maxScale = formulation.maxSyringeScaleMl;
  const displayMl = showExactValues
    ? confirmedDoseMl ?? (result && !result.isBlocked ? result.recommendedMl : 0)
    : 0;
  const clampedMl = Math.min(maxScale, Math.max(0, displayMl));
  const fillRatio = maxScale > 0 ? clampedMl / maxScale : 0;

  const isDrops = formulation.key === 'ACETAMINOPHEN_DROPS_100';
  const majorTickStep = maxScale <= 3 ? 0.5 : maxScale <= 10 ? 2 : 5;
  const majorTicks: number[] = [];
  for (let v = 0; v <= maxScale + 0.001; v += majorTickStep) {
    majorTicks.push(Math.round(v * 10) / 10);
  }

  const barrelX = 64;
  const barrelW = 290;
  const barrelY = 26;
  const barrelH = 56;
  const fillWidth = Math.max(0, Math.min(barrelW, barrelW * fillRatio));

  return (
    <div
      data-testid="visual-syringe-canvas"
      className={embedded ? 'mano-sheet-section space-y-3' : 'rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface-soft)] p-4'}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--mano-primary)]">
          <Droplets className="h-4 w-4" />
          <span>شبیه‌ساز سرنگ خوراکی مدرج ({formulation.shortLabelFa})</span>
        </div>
        <span className="tabular-nums text-xs font-semibold text-[var(--mano-muted)]">
          مقیاس سرنگ: ۰ تا {toPersianDigits(maxScale)} mL
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 420 124"
          className="h-28 w-full min-w-[300px]"
          role="img"
          aria-label={`سرنگ مدرج با حجم ${displayMl.toFixed(1)} میلی‌لیتر`}
        >
          {/* Tip / Nozzle on the left */}
          <rect
            x="24"
            y={barrelY + 18}
            width="40"
            height="20"
            rx="4"
            className="fill-[var(--mano-border)] stroke-[var(--mano-muted)] dark:fill-[var(--mano-surface-soft)]"
            strokeWidth="1.5"
          />
          <rect
            x="14"
            y={barrelY + 23}
            width="12"
            height="10"
            rx="2"
            className="fill-[var(--mano-primary)]"
          />

          {/* Outer Glass/Polymer Barrel */}
          <rect
            x={barrelX}
            y={barrelY}
            width={barrelW}
            height={barrelH}
            rx="10"
            className="fill-[var(--mano-surface)] stroke-[var(--mano-muted)] dark:fill-[var(--mano-bg)]"
            strokeWidth="2"
          />

          {/* Liquid Fill inside barrel */}
          {fillWidth > 0 ? (
            <rect
              x={barrelX + 2}
              y={barrelY + 4}
              width={Math.max(4, fillWidth - 2)}
              height={barrelH - 8}
              rx="6"
              className={
                result?.isBlocked
                  ? 'fill-[var(--mano-danger)]/65'
                  : isDrops
                    ? 'fill-[var(--mano-gold)]/75'
                    : 'fill-[var(--mano-primary)]/75'
              }
            />
          ) : null}

          {/* Plunger Stopper + Rod */}
          <rect
            x={barrelX + fillWidth}
            y={barrelY + 3}
            width="10"
            height={barrelH - 6}
            rx="2"
            className="fill-[var(--mano-ink)]"
          />
          <rect
            x={barrelX + fillWidth + 10}
            y={barrelY + 22}
            width={Math.max(18, 396 - (barrelX + fillWidth + 10))}
            height="12"
            rx="3"
            className="fill-[var(--mano-primary-border)]"
          />
          <rect
            x="396"
            y={barrelY + 8}
            width="10"
            height={barrelH - 16}
            rx="3"
            className="fill-[var(--mano-primary)]"
          />

          {/* Tick Marks & Numbers */}
          {majorTicks.map((tick) => {
            const x = barrelX + (tick / maxScale) * barrelW;
            return (
              <g key={tick}>
                <line
                  x1={x}
                  y1={barrelY + barrelH - 12}
                  x2={x}
                  y2={barrelY + barrelH}
                  className="stroke-[var(--mano-ink)]"
                  strokeWidth="1.6"
                />
                <text
                  x={x}
                  y={barrelY + barrelH + 17}
                  textAnchor="middle"
                  className="fill-[var(--mano-muted)] text-[10px] font-bold"
                >
                  {tick % 1 === 0 ? tick.toFixed(0) : tick.toFixed(1)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 grid grid-cols-1 divide-y divide-[var(--mano-hairline)] border-t border-[var(--mano-hairline)] pt-2 text-xs sm:grid-cols-3 sm:divide-y-0 sm:divide-x sm:divide-x-reverse">
        <div className="py-2 sm:pl-3">
          <div className="text-[var(--mano-muted)]">حجم نمایش‌داده‌شده روی سرنگ</div>
          <div className="mt-0.5 tabular-nums text-base font-extrabold text-[var(--mano-primary)]">
            {showExactValues ? `${toPersianDigits(displayMl.toFixed(1))} سی‌سی (mL)` : 'منتظر تأیید برچسب'}
          </div>
        </div>

        <div className="py-2 sm:px-3">
          <div className="text-[var(--mano-muted)]">واحد نمایش</div>
          <div className="mt-0.5 tabular-nums text-sm font-bold text-[var(--mano-ink)]">
            حجم mL را به تعداد قطره تبدیل نکنید؛ اندازه قطره به فرآورده و قطره‌چکان وابسته است.
          </div>
        </div>

        <div className="flex items-center gap-2 py-2 sm:pr-3">
          <Eye className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
          <span className="leading-5 text-[var(--mano-muted)]">
            سرنگ را در سطح چشم بگیرید و خط زیرین منیسک مایع را بخوانید.
          </span>
        </div>
      </div>

      {isDrops ? (
        <div className="mt-2.5 flex items-center gap-2 text-xs font-semibold text-[var(--mano-gold-ink)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>قطره غلیظ ۱۰۰mg/mL فقط با قطره‌چکان اختصاصی یا سرنگ کوچک ۱ تا ۳ سی‌سی کشیده شود.</span>
        </div>
      ) : null}
    </div>
  );
};
