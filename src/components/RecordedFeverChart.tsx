import { useEffect, useId, useRef, useState } from 'react';
import { formatTempC, type FeverDoseTimelineSnapshot } from '../domain/feverDoseTimelineEngine.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

export function RecordedFeverChart({ snapshot }: { snapshot: FeverDoseTimelineSnapshot }) {
  const { windowStartMs, windowEndMs, tempPoints, dosePoints } = snapshot;
  const shade = useId();
  const figure = useRef<HTMLElement>(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (!figure.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= 820));
    observer.observe(figure.current);
    return () => observer.disconnect();
  }, []);
  const plotEnd = wide ? 690 : 370;
  const intervals = wide ? 12 : 6;
  const span = windowEndMs - windowStartMs;
  const inWindow = (ts: number) => Number.isFinite(ts) && ts >= windowStartMs && ts <= windowEndMs;
  const temps = tempPoints.filter(point => inWindow(point.timestampMs) && Number.isFinite(point.tempCelsius));
  const doses = dosePoints.filter(point => inWindow(point.timestampMs));
  temps.sort((a,b)=>a.timestampMs-b.timestampMs);
  doses.sort((a,b)=>a.timestampMs-b.timestampMs);
  const latest = temps.at(-1);
  const values = temps.map(point => point.tempCelsius);
  const low = Math.min(36, ...values);
  const high = Math.max(40, ...values);
  const x = (ts: number) => 38 + (plotEnd - 38) * (ts - windowStartMs) / span;
  const y = (degrees: number) => 12 + 82 * (high - degrees) / (high - low);
  const grid = Array.from({length:5},(_,i)=>high-i*(high-low)/4);
  // Horizontal tangents keep each segment within its two observed temperatures.
  const trace = temps.map((point,i)=>{
    const end = x(point.timestampMs);
    const level = y(point.tempCelsius);
    if (!i) return `M${end} ${level}`;
    const prev = temps[i-1];
    const mid = (end+x(prev.timestampMs))/2;
    return `C${mid} ${y(prev.tempCelsius)} ${mid} ${level} ${end} ${level}`;
  }).join(' ');
  // Share one coordinate system across the curve and every point, including partial days.
  const firstTime = temps[0]?.timestampMs ?? windowStartMs;
  const lastTime = latest?.timestampMs ?? firstTime;
  const traceColor = lastTime > firstTime && new Set(values).size > 1
    ? `url(#${shade}line)` : '#239a98';
  const times = Array.from({length:intervals+1},(_,i)=>windowStartMs+i*span/intervals);

  return (
    <figure ref={figure} className="mano-reference-chart" data-testid="recorded-fever-chart">
      <figcaption className="text-sm font-bold text-[var(--mano-ink)]">ثبت‌های واقعی ۲۴ ساعت گذشته</figcaption>
      {span > 0 && (temps.length > 0 || doses.length > 0) ? (
        <>
          <div className="orbit-chart-summary">
            {latest && <span className="orbit-last-temperature">آخرین دما <b>{formatTempC(latest.tempCelsius)}</b> · {latest.timeLabelFa}</span>}
            {doses.slice(-2).reverse().map(d=><span key={d.id}><b>{d.medicationNameFa}</b> · <bdi>{toPersianDigits(d.volumeMlText)}</bdi> · {toPersianDigits(d.givenAtLabelFa)}</span>)}
          </div>
          <svg aria-hidden="true" viewBox={wide ? "0 0 716 138" : "0 0 396 138"} className="mt-2 block h-auto w-full max-h-[15rem]" style={{ direction: "ltr" }}>
            <defs>
              <linearGradient id={shade} x2="0" y2="1">
                <stop stopColor="#f38475" stopOpacity=".32"/>
                <stop offset="1" stopColor="#498cd7" stopOpacity=".04"/>
              </linearGradient>
              <linearGradient id={shade+'line'} gradientUnits="userSpaceOnUse" x1={x(firstTime)} x2={x(lastTime)}>
                <stop stopColor="#239a98"/><stop offset=".5" stopColor="#ec7868"/><stop offset="1" stopColor="#3486c9"/>
              </linearGradient>
            </defs>
            {times.map(ts=><g key={ts}>
              <path d={'M'+x(ts)+' 12V114'} stroke="var(--mano-border)" strokeDasharray="2 3" strokeWidth=".6"/>
              <text x={x(ts)} y="130" textAnchor="middle" fill="var(--mano-muted)" fontSize="9">
                {new Date(ts).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',hour12:false})}
              </text>
            </g>)}
            {temps.length > 1 && <path d={trace+' L'+x(temps[temps.length-1].timestampMs)+' 94 H'+x(temps[0].timestampMs)+' Z'} fill={`url(#${shade})`}/>}
            {temps.length > 0 ? grid.map(value => (
              <g key={value}>
                <path d={'M38 ' + y(value) + 'H' + plotEnd} stroke="var(--mano-border)" />
                <text x="34" y={y(value) + 3} textAnchor="end" fill="var(--mano-muted)" fontSize="10">
                  {toPersianDigits(value.toFixed(1))}
                </text>
              </g>
            )) : null}
            {temps.length > 1 && <path d={trace} fill="none" stroke={traceColor} strokeWidth="2.4" strokeLinejoin="round"/>}
            {temps.map(point => <circle key={point.id} data-testid="recorded-temperature-dot" cx={x(point.timestampMs)} cy={y(point.tempCelsius)} r="4.2"
              fill={traceColor} stroke="var(--mano-surface)" strokeWidth="1.5"><title>{formatTempC(point.tempCelsius)}، {point.timeLabelFa}</title></circle>)}
            {temps.map((point,i)=>{
              const cx = x(point.timestampMs);
              if (i+1 < temps.length && x(temps[i+1].timestampMs)-cx < 45) return null;
              const cy = y(point.tempCelsius);
              return <g key={point.id} transform={`translate(${cx} ${cy < 28 ? cy+14 : cy-14})`}>
                <rect x="-20" y="-8" width="40" height="16" rx="5" fill="var(--mano-surface)" stroke="var(--mano-border)"/>
                <text textAnchor="middle" y="3" fontSize="9" fontWeight="bold" fill="var(--mano-ink)">{toPersianDigits(point.tempCelsius.toFixed(1))}°C</text>
              </g>;
            })}
            {doses.length > 0 ? <path d={"M38 110H"+plotEnd} stroke="var(--mano-border)" strokeDasharray="3 3" /> : null}
            {doses.map(point => <rect key={point.id} data-testid="recorded-dose-dot" x={x(point.timestampMs) - 2.5} y="107.5" width="5" height="5" rx="1.5" fill="var(--mano-plum)"><title>{point.medicationNameFa} · {point.givenAtLabelFa}</title></rect>)}
          </svg>
          <div className="flex justify-between gap-2 text-xs text-[var(--mano-muted)]" dir="ltr"><span dir="rtl">۲۴ ساعت قبل</span><span>اکنون</span></div>
          <p className="mt-2 text-xs leading-6 text-[var(--mano-muted)]">نقطهٔ سبز: دمای ثبت‌شده (°C)؛ مربع بنفش: نوبت ثبت‌شدهٔ دارو. خط رابط فقط روند ثبت‌ها را نشان می‌دهد. جزئیات در فهرست ثبت‌هاست.</p>
        </>
      ) : <p className="mt-2 text-xs leading-6 text-[var(--mano-muted)]" data-testid="recorded-fever-empty">هنوز ثبتی برای نمایش در نمودار نیست.</p>}
    </figure>
  );
}
