import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateDoseCountdown,
  formatCountdownHhMm,
  formatCountdownHhMmSs,
} from './feverDoseCountdown.ts';
import type { TimelineDosePoint } from './feverDoseTimelineEngine.ts';

const NOW = new Date('2026-12-20T14:00:00').getTime();

function makeDose(overrides: Partial<TimelineDosePoint> = {}): TimelineDosePoint {
  return {
    id: 'd1',
    timestampMs: NOW - 2 * 3600 * 1000,
    givenAtLabelFa: '12:00',
    medicationSlug: 'acetaminophen',
    medicationNameFa: 'شربت استامینوفن ۱۲۰mg/5mL',
    dosageFormFa: '120 mg / 5 mL',
    volumeMlText: '5 mL',
    noteFa: '',
    ...overrides,
  };
}

test('formatCountdownHhMm and Ss format remaining durations accurately', () => {
  assert.equal(formatCountdownHhMm(2 * 3600 * 1000), '02:00');
  assert.equal(formatCountdownHhMm(65 * 60 * 1000), '01:05');
  assert.equal(formatCountdownHhMmSs(3723 * 1000), '01:02:03');
  assert.equal(formatCountdownHhMm(0), '00:00');
});

test('acetaminophen enforces 4-hour minimum interval countdown and flags cross-formulation overlap', () => {
  const res = evaluateDoseCountdown(
    'acetaminophen_drops_100',
    'قطره استامینوفن ۱۰۰mg/1mL',
    [makeDose({ timestampMs: NOW - 90 * 60 * 1000, givenAtLabelFa: '12:30' })],
    NOW,
  );
  assert.equal(res.state, 'waiting');
  assert.equal(res.minIntervalHours, 4);
  assert.equal(res.countdownHhMmFa, '۰۲:۳۰');
  assert.ok(res.crossFormulationWarningFa?.includes('تداخل غلظت'));
  assert.ok(res.sublineFa.includes('مجوز مصرف نیست'));
});

test('ibuprofen enforces 6-hour minimum interval countdown', () => {
  const res = evaluateDoseCountdown(
    'ibuprofen_syrup_100_5',
    'سوسپانسیون ایبوپروفن ۱۰۰mg/5mL',
    [
      makeDose({
        medicationSlug: 'ibuprofen',
        medicationNameFa: 'سوسپانسیون ایبوپروفن',
        dosageFormFa: '100 mg / 5 mL',
        timestampMs: NOW - 2 * 3600 * 1000,
        givenAtLabelFa: '12:00',
      }),
    ],
    NOW,
  );
  assert.equal(res.state, 'waiting');
  assert.equal(res.minIntervalHours, 6);
  assert.equal(res.countdownHhMmFa, '۰۴:۰۰');
  assert.equal(res.crossFormulationWarningFa, null);
});

test('cap reached and elapsed states trigger deterministically', () => {
  const fiveDoses: TimelineDosePoint[] = [0, 1, 2, 3, 4].map((i) =>
    makeDose({ id: `d${i}`, timestampMs: NOW - (i + 1) * 4 * 3600 * 1000 }),
  );
  const capped = evaluateDoseCountdown('acetaminophen_syrup_120_5', 'شربت ۱۲۰mg/5mL', fiveDoses, NOW);
  assert.equal(capped.state, 'cap_reached');
  assert.equal(capped.dosesLast24h, 5);

  const elapsed = evaluateDoseCountdown(
    'acetaminophen_syrup_120_5',
    'شربت ۱۲۰mg/5mL',
    [makeDose({ timestampMs: NOW - 5 * 3600 * 1000 })],
    NOW,
  );
  assert.equal(elapsed.state, 'elapsed');
  assert.equal(elapsed.remainingMs, 0);
});


test('an empty dose log is not evidence that no medicine was given', () => {
  const result = evaluateDoseCountdown('acetaminophen_syrup_120_5', 'شربت ۱۲۰mg/5mL', [], NOW);
  assert.equal(result.state, 'no_recent_log');
  assert.equal(result.dosesLast24h, 0);
  assert.equal(result.earliestNextTimeMs, null);
  assert.match(result.sublineFa, /نبود ثبت به معنی مصرف‌نشدن نیست/);
});
