import React from 'react';
import {
  GROWTH_METRICS,
  buildWhoCurves,
  type ChildSexId,
  type GrowthMetricId,
  type WhoGrowthAssessment,
} from '../domain/whoGrowthStandardsEngine.ts';
import type { GrowthMeasurementEntry } from '../domain/models.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

interface WhoGrowthChartCardProps {
  metricId: GrowthMetricId;
  sex: ChildSexId;
  assessment: WhoGrowthAssessment | null;
  historyPoints: GrowthMeasurementEntry[];
  embedded?: boolean;
}

export const WhoGrowthChartCard: React.FC<WhoGrowthChartCardProps> = ({
  metricId,
  sex,
  assessment,
  historyPoints,
  embedded = false,
}) => {
  const maxAge = GROWTH_METRICS[metricId].maxAgeMonths;
  // Separate supine length and standing height so no line or band bridges the method change.
  const segments = metricId === 'height_for_age'
    ? [buildWhoCurves(metricId, sex, 0, 23.999999, 2), buildWhoCurves(metricId, sex, 24, 60, 2)]
    : [buildWhoCurves(metricId, sex, 0, maxAge, metricId === 'head_circumference_for_age' ? 1 : 2)];

  const width = 620;
  const height = 280;
  const padLeft = 46;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const matchingHistory = historyPoints
    .filter((h) => h.metricId === metricId && h.sex === sex && h.ageMonths >= 0 && h.ageMonths <= maxAge)
    .sort((a, b) => a.ageMonths - b.ageMonths);

  const allVals = segments.flatMap(curves => [...curves.p3, ...curves.p97]);
  if (assessment) allVals.push(assessment.measuredValue);
  matchingHistory.forEach((h) => allVals.push(h.measuredValue));

  const minVal = Math.floor(Math.min(...allVals) * 0.92);
  const maxVal = Math.ceil(Math.max(...allVals) * 1.05);
  const valRange = Math.max(1, maxVal - minVal);

  const xForMonth = (m: number) => padLeft + (m / maxAge) * plotW;
  const yForVal = (v: number) => padTop + plotH - ((v - minVal) / valRange) * plotH;

  const buildPath = (curves: ReturnType<typeof buildWhoCurves>, arr: number[]) =>
    arr
      .map((v, idx) => {
        const m = curves.agesMonths[idx];
        return `${idx === 0 ? 'M' : 'L'} ${xForMonth(m).toFixed(1)} ${yForVal(v).toFixed(1)}`;
      })
      .join(' ');

  const areaP15P85 = (curves: ReturnType<typeof buildWhoCurves>) => [
    ...curves.p85.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xForMonth(curves.agesMonths[i]).toFixed(1)} ${yForVal(v).toFixed(1)}`),
    ...[...curves.p15]
      .reverse()
      .map((v, ri) => {
        const i = curves.agesMonths.length - 1 - ri;
        return `L ${xForMonth(curves.agesMonths[i]).toFixed(1)} ${yForVal(v).toFixed(1)}`;
      }),
    'Z',
  ].join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minVal + t * valRange);
  const xMonthsTicks = metricId === 'head_circumference_for_age'
    ? [0, 6, 12, 18, 24]
    : [0, 12, 24, 36, 48, 60];

  const trendSegments = metricId === 'height_for_age'
    ? [
        matchingHistory.filter((h) => h.ageMonths < 24),
        matchingHistory.filter((h) => h.ageMonths >= 24),
      ].filter((seg) => seg.length >= 2)
    : matchingHistory.length >= 2
      ? [matchingHistory]
      : [];

  const metricTitleFa = metricId === 'weight_for_age'
    ? 'وزن برای سن'
    : metricId === 'head_circumference_for_age'
      ? 'دور سر برای سن (۰ تا ۲۴ ماه)'
      : 'قد برای سن';

  return (
    <div
      data-testid="who-growth-chart-card"
      className={embedded ? '' : 'mano-card p-5'}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">
            منحنی استاندارد سازمان جهانی بهداشت (WHO) — {metricTitleFa} (
            {sex === 'boy' ? 'پسر' : 'دختر'})
          </h3>
          <p className="text-xs text-[var(--mano-muted)]">
            تقریب آموزشی جداول ماهانه LMS · خطوط P3 تا P97 · ناحیه سبز: P15–P85 · قضاوت رشد بر پایه روند چندنوبته است
          </p>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          direction="ltr"
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[440px]"
          role="img"
          aria-label="نمودار صدک رشد استاندارد WHO"
        >
          {/* Horizontal gridlines */}
          {yTicks.map((val, idx) => {
            const y = yForVal(val);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  className="stroke-[var(--mano-border)]"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 6}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[var(--mano-muted)] text-[11px] tabular-nums"
                >
                  {val.toFixed(0)}
                </text>
              </g>
            );
          })}

          {/* 24-month transition line for Height-for-Age (Supine -> Standing) */}
          {metricId === 'height_for_age' ? (
            <g>
              <line
                x1={xForMonth(24)}
                y1={padTop}
                x2={xForMonth(24)}
                y2={height - padBottom}
                className="stroke-[var(--mano-gold)]/75"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              <text
                x={xForMonth(24)}
                y={padTop + 12}
                textAnchor="middle"
                className="fill-[var(--mano-gold-ink)] text-[11px] font-bold"
              >
                ۲۴ ماه (ایستاده)
              </text>
            </g>
          ) : null}

          {segments.map((curves, index) => (
            <g key={index} data-testid="who-growth-reference-segment">
              {/* P15-P85 Shaded Band */}
              <path d={areaP15P85(curves)} className="fill-[var(--mano-success)]/15" />
    
              {/* Curves P3, P50, P97 */}
              <path
                d={buildPath(curves, curves.p3)}
                fill="none"
                className="stroke-[var(--mano-danger)]/70"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <path
                d={buildPath(curves, curves.p50)}
                fill="none"
                className="stroke-[var(--mano-success)]"
                strokeWidth="2.2"
              />
              <path
                d={buildPath(curves, curves.p97)}
                fill="none"
                className="stroke-[var(--mano-gold)]/75"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
            </g>
          ))}

          {/* X-axis months */}
          {xMonthsTicks.map((m) => (
            <text
              key={m}
              x={xForMonth(m)}
              y={height - 10}
              textAnchor="middle"
              className="fill-[var(--mano-muted)] text-[11px] tabular-nums"
            >
              {m}m
            </text>
          ))}

          {/* Chronological Trend Polyline */}
          {trendSegments.map((seg, sIdx) => (
            <polyline
              key={`trend-${sIdx}`}
              data-testid="who-growth-trend-line"
              fill="none"
              points={seg.map((pt) => `${xForMonth(pt.ageMonths).toFixed(1)},${yForVal(pt.measuredValue).toFixed(1)}`).join(' ')}
              className="stroke-[var(--mano-info)]"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Saved History Points */}
          {matchingHistory.map((pt) => (
            <g key={pt.id}>
              <circle
                cx={xForMonth(pt.ageMonths)}
                cy={yForVal(pt.measuredValue)}
                r="4.5"
                className="fill-[var(--mano-info)] stroke-[var(--mano-surface)]"
                strokeWidth="1.5"
              >
                <title>{`${toPersianDigits(pt.ageMonths)} ماه — ${toPersianDigits(pt.measuredValue)} ${GROWTH_METRICS[metricId].unitFa}`}</title>
              </circle>
            </g>
          ))}

          {/* Active Assessment Point */}
          {assessment ? (
            <g>
              <circle
                cx={xForMonth(assessment.ageMonths)}
                cy={yForVal(assessment.measuredValue)}
                r="7.5"
                className="fill-[var(--mano-primary)]/25"
              />
              <circle
                cx={xForMonth(assessment.ageMonths)}
                cy={yForVal(assessment.measuredValue)}
                r="4.5"
                className="fill-[var(--mano-primary)] stroke-[var(--mano-surface)]"
                strokeWidth="2"
              />
            </g>
          ) : null}
        </svg>
      </div>

      {assessment ? (
        <div
          data-testid="who-growth-assessment"
          className="mt-4 grid grid-cols-1 divide-y divide-[var(--mano-hairline)] border-t border-b border-[var(--mano-hairline)] sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0"
        >
          <div className="bg-[var(--mano-success-soft)]/55 p-3">
            <div className="text-xs text-[var(--mano-muted)]">محدوده روی نمودار WHO</div>
            <div className="mt-1 text-sm font-extrabold text-[var(--mano-success)]">
              {assessment.bandLabelFa}
            </div>
          </div>
          <div className="p-3">
            <div className="text-xs text-[var(--mano-muted)]">صدک تقریبی</div>
            <div className="mt-1 tabular-nums text-sm font-extrabold text-[var(--mano-ink)]">
              {Math.abs(assessment.zScore) >= 3
                ? 'خارج از محدوده میانی (|Z| ≥ ۳ — نیازمند بررسی پزشک)'
                : `حدود صدک ${toPersianDigits(assessment.percentile.toFixed(0))}`}
            </div>
          </div>
          <div className="p-3">
            <div className="text-xs text-[var(--mano-muted)]">میانه سن (P50)</div>
            <div className="mt-1 tabular-nums text-sm font-bold text-[var(--mano-ink)]">
              {toPersianDigits(assessment.p50.toFixed(1))} {assessment.metric.unitFa}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
