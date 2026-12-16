export type ConfirmedDailyPlan = { version: string; zone: string; startDate: string; endDate: string; times: string[] };
export type CareToday = { date: string; state: 'before' | 'today' | 'after'; times: string[] };

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Use only the explicit, pharmacist-confirmed reminder plan. No dose inference,
// catch-up advice, adherence status, or automatic treatment extension.
export function careToday(plan: ConfirmedDailyPlan, now: Date): CareToday | null {
  if (plan.version !== 'daily-check-v1' || plan.zone !== 'Asia/Tehran' ||
      !validDate(plan.startDate) || !validDate(plan.endDate) || plan.endDate < plan.startDate ||
      Date.parse(plan.endDate) - Date.parse(plan.startDate) > 29 * 86400000 ||
      !Array.isArray(plan.times) || plan.times.length < 1 || plan.times.length > 4 ||
      new Set(plan.times).size !== plan.times.length ||
      plan.times.some(t => typeof t !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)) ||
      !Number.isFinite(now.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const date = ['year', 'month', 'day'].map(k => parts.find(p => p.type === k)?.value ?? '').join('-');
  if (!validDate(date)) return null;
  const state = date < plan.startDate ? 'before' : date > plan.endDate ? 'after' : 'today';
  return {date, state, times: state === 'today' ? [...plan.times].sort() : []};
}
