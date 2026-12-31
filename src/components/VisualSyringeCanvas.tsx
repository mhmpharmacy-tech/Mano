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
  previewEmpty?: boolean;
}

export const VisualSyringeCanvas: React.FC<VisualSyringeCanvasProps> = ({
  formulation,
  result,
  confirmedDoseMl,
  showExactValues,
  embedded = false,
  previewEmpty = false,
}) => {
  const [zoom, setZoom] = React.useState(false);
  const viewport = React.useRef<HTMLDivElement>(null);
  const maxScale = formulation.maxSyringeScaleMl;
  const displayMl = showExactValues
    ? confirmedDoseMl ?? (result && !result.isBlocked ? result.recommendedMl : 0)
    : 0;
  // Never turn a blocked result into a zero dose or round a marker to another value.
  const canShowScale = showExactValues && result?.isBlocked === false &&
    Number.isFinite(displayMl) && Number.isFinite(maxScale) && maxScale > 0 &&
    displayMl > 0 && displayMl <= maxScale && Number(displayMl.toFixed(1)) === displayMl;
  const empty = previewEmpty && !showExactValues;
  const visibleGraduations = canShowScale || (empty && Number.isFinite(maxScale) && maxScale > 0);
  const fillRatio = canShowScale ? displayMl / maxScale : 0;
  const majorTickStep = maxScale <= 3 ? 0.5 : maxScale <= 10 ? 1 : 2;
  const majorTicks: number[] = [];
  for (let v = 0; visibleGraduations && v <= maxScale + 0.001; v += majorTickStep) {
    majorTicks.push(Math.round(v * 10) / 10);
  }

  const uid = React.useId().replace(/:/g, "");
  const barrelX = 113;
  const barrelW = 260;
  const barrelY = 30;
  const barrelH = 56;
  const targetX = barrelX + barrelW * (1 - fillRatio);
  React.useEffect(() => {
    const frame = viewport.current;
    if (frame && zoom) {
      const center = canShowScale ? (440 - targetX) / 440 : 0.5;
      frame.scrollLeft = frame.scrollWidth * center - frame.clientWidth / 2;
    }
  }, [zoom, targetX, canShowScale, visibleGraduations]);
  if (visibleGraduations && majorTicks[majorTicks.length - 1] !== maxScale) majorTicks.push(maxScale);

  const travel = targetX - (barrelX + barrelW);
  const gripTravel = -48 * fillRatio;
  const stemScale = (targetX - (58 + gripTravel)) / (barrelX + barrelW - 58);
  const stemStyle = { transform: `translateX(${gripTravel}px) scaleX(${stemScale})`, transformOrigin: "58px 0" };
  const pistonStyle = { transform: `translateX(${travel}px)` };
  const animate = previewEmpty && canShowScale;
  return (
    <div
      data-testid="visual-syringe-canvas"
      className={embedded ? 'mano-sheet-section space-y-3' : 'rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface-soft)] p-4'}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {!previewEmpty && <div className="flex items-center gap-2 text-xs font-bold text-[var(--mano-primary)]">
          <Droplets className="h-4 w-4" />
          <span>نمای شماتیک حجم دارو ({formulation.shortLabelFa})</span>
        </div>}
        {visibleGraduations && <span className="tabular-nums text-xs font-semibold text-[var(--mano-muted)]">
          مقیاس سرنگ: ۰ تا {toPersianDigits(maxScale)} mL
        </span>}
      </div>

      {canShowScale && <div className="text-center text-3xl font-extrabold text-[var(--mano-primary)]">{toPersianDigits(displayMl.toFixed(1))} میلی‌لیتر <bdi>(mL)</bdi></div>}
      {visibleGraduations && <button type="button" aria-pressed={zoom}
        className="syringe-zoom" onClick={() => setZoom(value => !value)}>
        {zoom ? 'نمای کامل سرنگ' : 'بزرگ‌نمایی درجه‌ها'}
      </button>}
      {visibleGraduations && <div ref={viewport} dir="ltr" data-magnified={zoom} className="w-full min-w-0 overflow-x-auto" data-testid={empty ? 'empty-oral-syringe' : 'educational-syringe-scale'}>
        <svg
          viewBox="0 0 440 144"
          className="h-auto w-full max-w-[580px] mx-auto"
          role="img"
          direction="ltr"
          aria-label={empty ? "سرنگ خوراکی مدرج، خالی و بدون مقدار پیشنهادی" : `خط شماتیک حجم آموزشی ${displayMl.toFixed(1)} میلی‌لیتر؛ صفر در سمت خروج مایع`}
        >
          <defs>
            <linearGradient id={uid+'liquid'}>
              <stop stopColor="#32c4b5"/><stop offset=".67" stopColor="#f3997d"/><stop offset="1" stopColor="#ffac92"/>
            </linearGradient>
            <linearGradient id={uid+'reflection'} x2="0" y2="1">
              <stop stopColor="#41556b" stopOpacity=".2"/>
              <stop offset=".19" stopColor="white" stopOpacity=".5"/>
              <stop offset=".48" stopColor="white" stopOpacity="0"/>
              <stop offset=".88" stopColor="#38516e" stopOpacity=".17"/>
              <stop offset="1" stopColor="white" stopOpacity=".45"/>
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
            <g className={animate ? "mano-syringe-piston-moving" : undefined} style={stemStyle}>
              <path d="M58 43H84Q95 43 112 39H373V77H112Q95 73 84 73H58Z"/>
              <rect x="58" y="55" width="315" height="6" rx="3"/>
            </g>
            <ellipse cx="58" cy="58" rx="7" ry="34" className={animate ? "mano-syringe-piston-moving" : undefined}
              style={{ transform: `translateX(${gripTravel}px)` }}/>
          </g>
          <g fill={`url(#${uid}glass)`} stroke="#aec3cc">
            <rect x="78" y={barrelY} width="302" height={barrelH} rx="9" fillOpacity=".78"/>
            <rect x="71" y="6" width="13" height="104" rx="6"/>
          </g>
          <g fill={`url(#${uid}glass)`} stroke="#93abbc">
            <path d="M378 31 L391 48 H399 V68 H391 L378 85 Z"/>
            <rect x="396" y="45" width="6" height="26" rx="2"/>
            <path d="M402 48L429 50Q433 58 429 66L402 68Z"/>
          </g>
          {canShowScale && <rect data-testid="oral-syringe-liquid" className={animate ? "mano-syringe-liquid-moving" : undefined}
            style={{ transform: `scaleX(${fillRatio})`, transformOrigin: `${barrelX + barrelW}px 0` }}
            fill={`url(#${uid}liquid)`} x={barrelX} y="33" width={barrelW} height="50"/>}
          <rect data-testid="oral-syringe-piston" className={animate ? "mano-syringe-piston-moving" : undefined} style={pistonStyle}
            x={barrelX+barrelW-13} y="33" width="13" height="50" opacity=".72" rx="2" fill={`url(#${uid}seal)`}/>
          <rect x="84" y="32" width="294" height="52" rx="5" fill={`url(#${uid}reflection)`}/>
          <path d="M90 40H370" stroke="white" opacity=".48" strokeWidth="6" strokeLinecap="round"/>
          <path d="M87 83H375" stroke="white" opacity=".65"/>
          {visibleGraduations && Array.from({length:maxScale <= 5 ? maxScale*10+1 : maxScale*5+1},(_,i)=>{
            const x=barrelX+barrelW*(1-i/(maxScale <= 5 ? maxScale*10 : maxScale*5));
            return <path key={i} d={`M${x} 80v-${i%5===0?16:9}`} stroke="#263e49" strokeWidth=".8"/>;
          })}
          {majorTicks.map(tick=>{
            const x=barrelX+barrelW*(1-tick/maxScale);
            return <g key={tick}>
              <path d={`M${x} 80V56`} stroke="#203641"/>
              <text data-testid="oral-syringe-graduation" transform={`translate(${2*x} 0) scale(-1 1)`} x={x} y="51" textAnchor="middle" stroke="#fff" strokeWidth="2" paintOrder="stroke" fontSize="13" fontWeight="700" fill="#162f38">{toPersianDigits(tick)}</text>
            </g>;
          })}
          {canShowScale && <path d={`M${targetX} 29V98m-18 -5q0 5 5 5h26q5 0 5 -5`} stroke="#009b89" strokeWidth="2"/>}
          </g>
          {canShowScale && <>
          <rect x={440-targetX-38} y="103" width="76" height="30" rx="12" fill="#c9f8ef" opacity=".65"/>
          <text x={440-targetX} y="124" textAnchor="middle" fill="#084941" fontSize="18" fontWeight="700">{toPersianDigits(displayMl.toFixed(1))} mL</text>
          </>}
        </svg>
      </div>}
      {!canShowScale && <p role="status" className="rounded-xl border border-[var(--mano-border)] p-3 text-sm leading-6">{showExactValues ? 'این حجم روی مقیاس شماتیک موجود قابل نمایش نیست؛ وسیله مناسب را با داروساز تطبیق دهید.' : 'پس از ورود سن و وزن و تأیید برچسب، حجم روی سرنگ نمایش داده می‌شود.'}</p>}

      {!empty && <>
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
            این نمایش شماتیک است؛ اندازهٔ واقعی سرنگ نیست. روش خواندن درجه‌های سرنگ خودتان را از داروساز بپرسید.
          </span>
        </div>
      </div>

      <OralVolumeUnitsGuide />
      </>}
    </div>
  );
};
