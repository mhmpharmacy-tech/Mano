import React from 'react';
import { Eye, Droplets } from 'lucide-react';
import { OralVolumeUnitsGuide } from './OralSyringeGuide.tsx';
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
  const canShowScale = showExactValues && Number.isFinite(displayMl) && Number.isFinite(maxScale) && maxScale > 0 && displayMl > 0 && displayMl <= maxScale;
  const fillRatio = canShowScale ? displayMl / maxScale : 0;
  const majorTickStep = maxScale <= 3 ? 0.5 : maxScale <= 10 ? 2 : 5;
  const majorTicks: number[] = [];
  for (let v = 0; canShowScale && v <= maxScale + 0.001; v += majorTickStep) {
    majorTicks.push(Math.round(v * 10) / 10);
  }

  const barrelX = 64;
  const barrelW = 290;
  const barrelY = 26;
  const barrelH = 56;
  const targetX = barrelX + barrelW * fillRatio;
  if (canShowScale && majorTicks[majorTicks.length - 1] !== maxScale) majorTicks.push(maxScale);

  return (
    <div
      data-testid="visual-syringe-canvas"
      className={embedded ? 'mano-sheet-section space-y-3' : 'rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface-soft)] p-4'}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--mano-primary)]">
          <Droplets className="h-4 w-4" />
          <span>نمای شماتیک حجم دارو ({formulation.shortLabelFa})</span>
        </div>
        <span className="tabular-nums text-xs font-semibold text-[var(--mano-muted)]">
          مقیاس سرنگ: ۰ تا {toPersianDigits(maxScale)} mL
        </span>
      </div>

      {canShowScale ? <div className="w-full min-w-0 overflow-x-auto" data-testid="educational-syringe-scale">
        <svg
          viewBox="0 0 420 124"
          className="h-auto w-full max-w-[540px] mx-auto"
          role="img"
          direction="ltr"
          aria-label={`خط شماتیک حجم آموزشی ${displayMl.toFixed(1)} میلی‌لیتر؛ صفر در سمت خروج مایع`}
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

          {/* Fixed outline and target marker; not a physical plunger instruction. */}
          <path d={`M${barrelX + barrelW} 20V88M${barrelX + barrelW} 54H396M396 39V69`} fill="none" strokeWidth="2" className="stroke-[var(--mano-muted)]" />
          <line x1={targetX} x2={targetX} y1="14" y2={barrelY + barrelH - 2} strokeWidth="3" className="stroke-[var(--mano-primary)]" />
          <path d={`M${targetX-5} 18L${targetX} 25L${targetX+5} 18`} fill="none" strokeWidth="2" className="stroke-[var(--mano-primary)]" />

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
                  className="fill-[var(--mano-muted)] text-[11px] font-bold tabular-nums"
                >
                  {tick % 1 === 0 ? tick.toFixed(0) : tick.toFixed(1)}
                </text>
              </g>
            );
          })}
        </svg>
      </div> : <p role="status" className="rounded-xl border border-[var(--mano-border)] p-3 text-sm leading-6">{showExactValues ? 'این حجم روی مقیاس شماتیک موجود قابل نمایش نیست؛ وسیله مناسب را با داروساز تطبیق دهید.' : 'نمایش حجم و تصویر پس از تأیید سن، وزن و برچسب امکان‌پذیر است.'}</p>}

      <div className="mt-2 grid grid-cols-1 divide-y divide-[var(--mano-hairline)] border-t border-[var(--mano-hairline)] pt-2 text-xs sm:grid-cols-3 sm:divide-y-0 sm:divide-x sm:divide-x-reverse">
        <div className="py-2 sm:pl-3">
          <div className="text-[var(--mano-muted)]">حجم محاسبه‌شده آموزشی</div>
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
            این تصویر فقط خط شماتیک حجم را نشان می‌دهد، نه اندازه واقعی یا موقعیت پیستون. روش خواندن درجات وسیله واقعی را از داروساز بپرسید.
          </span>
        </div>
      </div>

      <OralVolumeUnitsGuide />
    </div>
  );
};
