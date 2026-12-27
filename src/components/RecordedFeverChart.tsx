import { formatTempC, type FeverDoseTimelineSnapshot } from '../domain/feverDoseTimelineEngine.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

export function RecordedFeverChart({ snapshot }: { snapshot: FeverDoseTimelineSnapshot }) {
  const { windowStartMs, windowEndMs, tempPoints, dosePoints } = snapshot;
  const span = windowEndMs - windowStartMs;
  const inWindow = (ts: number) => Number.isFinite(ts) && ts >= windowStartMs && ts <= windowEndMs;
  const temps = tempPoints.filter(point => inWindow(point.timestampMs) && Number.isFinite(point.tempCelsius));
  const doses = dosePoints.filter(point => inWindow(point.timestampMs));
  const values = temps.map(point => point.tempCelsius);
  const low = Math.min(36, ...values);
  const high = Math.max(40, ...values);
  const x = (ts: number) => 38 + 332 * (ts - windowStartMs) / span;
  const y = (degrees: number) => 12 + 82 * (high - degrees) / (high - low);
  const grid = [high, (high + low) / 2, low];

  return (
    <figure className="mano-reference-chart" data-testid="recorded-fever-chart">
      <figcaption className="text-sm font-bold text-[var(--mano-ink)]">ثبت‌های واقعی ۲۴ ساعت گذشته</figcaption>
      {span > 0 && (temps.length > 0 || doses.length > 0) ? (
        <>
          <svg aria-hidden="true" viewBox="0 0 386 126" className="mt-2 block h-auto w-full max-h-[15rem]" style={{ direction: "ltr" }}>
            {temps.length > 0 ? grid.map(value => (
              <g key={value}>
                <path d={'M38 ' + y(value) + 'H370'} stroke="var(--mano-border)" />
                <text x="34" y={y(value) + 3} textAnchor="end" fill="var(--mano-muted)" fontSize="10">
                  {toPersianDigits(value.toFixed(1))}
                </text>
              </g>
            )) : null}
            {temps.map(point => <circle key={point.id} data-testid="recorded-temperature-dot" cx={x(point.timestampMs)} cy={y(point.tempCelsius)} r="3.5"
              fill="var(--mano-primary)" stroke="var(--mano-surface)" strokeWidth="1.5"><title>{formatTempC(point.tempCelsius)}، {point.timeLabelFa}</title></circle>)}
            {doses.length > 0 ? <path d="M38 110H370" stroke="var(--mano-border)" strokeDasharray="3 3" /> : null}
            {doses.map(point => <rect key={point.id} data-testid="recorded-dose-dot" x={x(point.timestampMs) - 2.5} y="107.5" width="5" height="5" rx="1" fill="var(--mano-plum)" />)}
          </svg>
          <div className="flex justify-between gap-2 text-xs text-[var(--mano-muted)]" dir="ltr"><span dir="rtl">۲۴ ساعت قبل</span><span>اکنون</span></div>
          <p className="mt-2 text-xs leading-6 text-[var(--mano-muted)]">نقطهٔ سبز: دمای ثبت‌شده (°C)؛ مربع بنفش: نوبت ثبت‌شدهٔ دارو. جزئیات در فهرست ثبت‌هاست.</p>
        </>
      ) : <p className="mt-2 text-xs leading-6 text-[var(--mano-muted)]" data-testid="recorded-fever-empty">هنوز ثبتی برای نمایش در نمودار نیست.</p>}
    </figure>
  );
}
