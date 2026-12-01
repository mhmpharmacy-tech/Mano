import React from 'react';
import {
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
}

export const WhoGrowthChartCard: React.FC<WhoGrowthChartCardProps> = ({
  metricId,
  sex,
  assessment,
  historyPoints,
}) => {
  const curves = buildWhoCurves(metricId, sex, 0, 60, 2);

  const width = 620;
  const height = 280;
  const padLeft = 46;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allVals = [...curves.p3, ...curves.p97];
  if (assessment) allVals.push(assessment.measuredValue);
  historyPoints
    .filter((h) => h.metricId === metricId && h.sex === sex)
    .forEach((h) => allVals.push(h.measuredValue));

  const minVal = Math.floor(Math.min(...allVals) * 0.92);
  const maxVal = Math.ceil(Math.max(...allVals) * 1.05);
  const valRange = Math.max(1, maxVal - minVal);

  const xForMonth = (m: number) => padLeft + (m / 60) * plotW;
  const yForVal = (v: number) => padTop + plotH - ((v - minVal) / valRange) * plotH;

  const buildPath = (arr: number[]) =>
    arr
      .map((v, idx) => {
        const m = curves.agesMonths[idx];
        return `${idx === 0 ? 'M' : 'L'} ${xForMonth(m).toFixed(1)} ${yForVal(v).toFixed(1)}`;
      })
      .join(' ');

  const areaP15P85 = [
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
  const xMonthsTicks = [0, 12, 24, 36, 48, 60];

  const matchingHistory = historyPoints.filter((h) => h.metricId === metricId && h.sex === sex);

  return (
    <div
      data-testid="who-growth-chart-card"
      className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-[0_3px_16px_rgba(18,43,42,0.035)] dark:border-[#264148] dark:bg-[#122226]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display-fa text-sm font-bold text-[#122B2A] dark:text-[#F6F4EE]">
            منحنی استاندارد سازمان جهانی بهداشت (WHO) — {metricId === 'weight_for_age' ? 'وزن برای سن' : 'قد برای سن'} (
            {sex === 'boy' ? 'پسر' : 'دختر'})
          </h3>
          <p className="text-xs text-[#476260] dark:text-[#A4BEB9]">
            خطوط P3 تا P97 · ناحیه سبز: محدوده میانی P15–P85 · قضاوت رشد بر پایه روند چندنوبته است
          </p>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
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
                  className="stroke-[#E5E0D5] dark:stroke-[#264148]"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 6}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#476260] text-[10px] tabular-nums dark:fill-[#A4BEB9]"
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
                className="stroke-[#945B10]/70 dark:stroke-[#F0C674]/70"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              <text
                x={xForMonth(24)}
                y={padTop + 12}
                textAnchor="middle"
                className="fill-[#74450A] text-[9px] font-bold dark:fill-[#F0C674]"
              >
                ۲۴ ماه (ایستاده)
              </text>
            </g>
          ) : null}

          {/* P15-P85 Shaded Band */}
          <path d={areaP15P85} className="fill-[#266B45]/14 dark:fill-[#7ED4A3]/14" />

          {/* Curves P3, P50, P97 */}
          <path
            d={buildPath(curves.p3)}
            fill="none"
            className="stroke-[#B84231]/65 dark:stroke-[#F49586]/70"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <path
            d={buildPath(curves.p50)}
            fill="none"
            className="stroke-[#266B45] dark:stroke-[#7ED4A3]"
            strokeWidth="2.2"
          />
          <path
            d={buildPath(curves.p97)}
            fill="none"
            className="stroke-[#945B10]/75 dark:stroke-[#F0C674]/80"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />

          {/* X-axis months */}
          {xMonthsTicks.map((m) => (
            <text
              key={m}
              x={xForMonth(m)}
              y={height - 10}
              textAnchor="middle"
              className="fill-[#476260] text-[10px] tabular-nums dark:fill-[#A4BEB9]"
            >
              {m}m
            </text>
          ))}

          {/* Saved History Points */}
          {matchingHistory.map((pt) => (
            <circle
              key={pt.id}
              cx={xForMonth(pt.ageMonths)}
              cy={yForVal(pt.measuredValue)}
              r="4.5"
              className="fill-[#165E7D] stroke-white dark:fill-[#75C9EE] dark:stroke-[#0B1618]"
              strokeWidth="1.5"
            />
          ))}

          {/* Active Assessment Point */}
          {assessment ? (
            <g>
              <circle
                cx={xForMonth(assessment.ageMonths)}
                cy={yForVal(assessment.measuredValue)}
                r="7.5"
                className="fill-[#0F5C58]/25 dark:fill-[#66DFD1]/25"
              />
              <circle
                cx={xForMonth(assessment.ageMonths)}
                cy={yForVal(assessment.measuredValue)}
                r="4.5"
                className="fill-[#0F5C58] stroke-white dark:fill-[#66DFD1] dark:stroke-[#0B1618]"
                strokeWidth="2"
              />
            </g>
          ) : null}
        </svg>
      </div>

      {assessment ? (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#C4E0C7] bg-[#E7F3E8] p-3 dark:border-[#2B5C41] dark:bg-[#173224]">
            <div className="text-xs text-[#476260] dark:text-[#A4BEB9]">محدوده روی نمودار WHO</div>
            <div className="mt-1 text-sm font-extrabold text-[#266B45] dark:text-[#7ED4A3]">
              {assessment.bandLabelFa}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E5E0D5] bg-[#F1F7F5] p-3 dark:border-[#264148] dark:bg-[#192F34]">
            <div className="text-xs text-[#476260] dark:text-[#A4BEB9]">صدک تقریبی</div>
            <div className="mt-1 tabular-nums text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
              {Math.abs(assessment.zScore) >= 3
                ? 'خارج از محدوده میانی (|Z| ≥ ۳ — نیازمند بررسی پزشک)'
                : `حدود صدک ${toPersianDigits(assessment.percentile.toFixed(0))}`}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E5E0D5] bg-[#F1F7F5] p-3 dark:border-[#264148] dark:bg-[#192F34]">
            <div className="text-xs text-[#476260] dark:text-[#A4BEB9]">میانه سن (P50)</div>
            <div className="mt-1 tabular-nums text-sm font-bold text-[#122B2A] dark:text-[#F6F4EE]">
              {toPersianDigits(assessment.p50.toFixed(1))} {assessment.metric.unitFa}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
