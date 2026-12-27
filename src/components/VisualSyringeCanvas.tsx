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
  showNeutralPreview?: boolean;
}

export const VisualSyringeCanvas: React.FC<VisualSyringeCanvasProps> = ({
  formulation,
  result,
  confirmedDoseMl,
  showExactValues,
  embedded = false,
  showNeutralPreview = false,
}) => {
  const maxScale = formulation.maxSyringeScaleMl;
  const displayMl = showExactValues
    ? confirmedDoseMl ?? (result && !result.isBlocked ? result.recommendedMl : 0)
    : 0;
  // Never turn a blocked result into a zero dose or round a marker to another value.
  const canShowScale = showExactValues && result?.isBlocked === false &&
    Number.isFinite(displayMl) && Number.isFinite(maxScale) && maxScale > 0 &&
    displayMl > 0 && displayMl <= maxScale && Number(displayMl.toFixed(1)) === displayMl;
  const fillRatio = canShowScale ? displayMl / maxScale : 0;
  const majorTickStep = maxScale <= 3 ? 0.5 : maxScale <= 10 ? 1 : 2;
  const majorTicks: number[] = [];
  for (let v = 0; canShowScale && v <= maxScale + 0.001; v += majorTickStep) {
    majorTicks.push(Math.round(v * 10) / 10);
  }

  const uid = React.useId().replace(/:/g, "");
  const barrelX = 113;
  const barrelW = 260;
  const barrelY = 30;
  const barrelH = 56;
  const targetX = barrelX + barrelW * (1 - fillRatio);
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

      {canShowScale && <div className="text-center text-3xl font-extrabold text-[var(--mano-primary)]">{toPersianDigits(displayMl.toFixed(1))} میلی‌لیتر <bdi>(mL)</bdi></div>}
      {canShowScale ? <div className="w-full min-w-0 overflow-x-auto" data-testid="educational-syringe-scale">
        <svg
          viewBox="0 0 440 144"
          className="h-auto w-full max-w-[580px] mx-auto"
          role="img"
          direction="ltr"
          aria-label={`خط شماتیک حجم آموزشی ${displayMl.toFixed(1)} میلی‌لیتر؛ صفر در سمت خروج مایع`}
        >
          <defs>
            <linearGradient id={uid+'liquid'}>
              <stop stopColor="#47c7b8"/><stop offset="1" stopColor="#ff9374"/>
            </linearGradient>
            {[
              ['glass','#b5c6ce','#ffffff','#dbe5ec','#aebbc8','#f3f9fc'],
              ['fluid','#3bafa5','#cef5ee','#86dad0','#56bdb5','#bce6df'],
              ['seal','#435563','#99aab4','#455862','#192f3a','#56707b'],
            ].map(([name,...colors])=><linearGradient key={name} id={uid+name} x2="0" y2="1">
              {colors.map((color,i)=><stop key={i} offset={i/4} stopColor={color}/>)}
            </linearGradient>)}
          </defs>
          <g transform="translate(440 0) scale(-1 1)">
          <g fill={`url(#${uid}glass)`} stroke="#aec3cc">
            <rect x="9" y="43" width={targetX-9} height="30" rx="4"/>
            <ellipse cx="10" cy="58" rx="7" ry="34"/>
            <rect x="78" y={barrelY} width="302" height={barrelH} rx="9" fillOpacity=".78"/>
            <rect x="72" y="8" width="11" height="100" rx="5"/>
          </g>
          <g fill={`url(#${uid}fluid)`}>
            <path d="M378 37 L391 48 H399 V68 H391 L378 79 Z"/>
            <rect x="396" y="45" width="6" height="26" rx="2"/>
            <rect x="401" y="50" width="30" height="16" rx="4"/>
            <rect fill={`url(#${uid}liquid)`} x={targetX} y="33" width={barrelX+barrelW-targetX} height="50"/>
          </g>
          <rect x={targetX-13} y="33" width="13" height="50" opacity=".72" rx="2" fill={`url(#${uid}seal)`}/>
          <path d="M86 37H373" stroke="white" opacity=".65" strokeWidth="4"/>
          {Array.from({length:maxScale <= 5 ? maxScale*10+1 : maxScale*5+1},(_,i)=>{
            const x=barrelX+barrelW*(1-i/(maxScale <= 5 ? maxScale*10 : maxScale*5));
            return <path key={i} d={`M${x} 80v-${i%5===0?16:9}`} stroke="#263e49" strokeWidth=".8"/>;
          })}
          {majorTicks.map(tick=>{
            const x=barrelX+barrelW*(1-tick/maxScale);
            return <g key={tick}>
              <path d={`M${x} 80V56`} stroke="#203641"/>
              <text transform={`translate(${2*x} 0) scale(-1 1)`} x={x} y="51" textAnchor="middle" stroke="#fff" strokeWidth="2" paintOrder="stroke" fontSize="12" fill="#162f38">{tick}</text>
            </g>;
          })}
          <path d={`M${targetX} 26V106`} stroke="#007d76" strokeWidth="1.6"/>
          </g>
          <rect x={440-targetX-38} y="103" width="76" height="30" rx="6" fill="white" stroke="#60bcb4"/>
          <text x={440-targetX} y="123" textAnchor="middle" fill="#144b50" fontSize="15" fontWeight="700">{toPersianDigits(displayMl.toFixed(1))} mL</text>
        </svg>
      </div> : <>
        {showNeutralPreview && !showExactValues && (
          <svg data-testid="neutral-syringe-outline" aria-hidden="true" focusable="false"
            viewBox="0 0 250 58" className="mx-auto h-16 w-full max-w-[17rem] text-[var(--mano-primary)]"
            fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M72 10v38M173 14H72v30h101a7 7 0 0 0 7-7V21a7 7 0 0 0-7-7ZM180 23h24l13 3h23v6h-23l-13 3h-24M72 29H23M22 18v22M15 18h14m-14 22h14" />
          </svg>
        )}
        <p role="status" className="rounded-xl border border-[var(--mano-border)] p-3 text-sm leading-6">{showExactValues ? 'این حجم روی مقیاس شماتیک موجود قابل نمایش نیست؛ وسیله مناسب را با داروساز تطبیق دهید.' : showNeutralPreview ? 'علامت حجم پس از تأیید سن، وزن و برچسب دارو روی سرنگ نمایش داده می‌شود.' : 'نمایش حجم و تصویر پس از تأیید سن، وزن و برچسب امکان‌پذیر است.'}</p>
      </>}

      <div className="mt-2 grid grid-cols-1 divide-y divide-[var(--mano-hairline)] border-t border-[var(--mano-hairline)] pt-2 text-xs sm:grid-cols-3 sm:divide-y-0 sm:divide-x sm:divide-x-reverse">
        <div className="py-2 sm:pl-3">
          <div className="text-[var(--mano-muted)]">حجم محاسبه‌شده آموزشی</div>
          <div className="mt-0.5 tabular-nums text-base font-extrabold text-[var(--mano-primary)]">
            {canShowScale ? `${toPersianDigits(displayMl.toFixed(1))} سی‌سی (mL)` : 'حجم تأیید نشده'}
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
