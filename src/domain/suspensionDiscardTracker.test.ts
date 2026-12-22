import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RECONSTITUTION_CHECKLIST_STEPS_FA,
  createTrackedSuspensionBottle,
  evaluateSuspensionBottle,
  formatJalaliLongFa,
  formatJalaliNumericFa,
  gregorianToJalali,
} from './suspensionDiscardTracker.ts';

test('gregorianToJalali converts known dates accurately offline', () => {
  const nowruz1405 = gregorianToJalali(2026, 3, 21);
  assert.deepEqual(nowruz1405, { year: 1405, month: 1, day: 1 });
  assert.equal(formatJalaliNumericFa(nowruz1405), '۱۴۰۵/۰۱/۰۱');
  assert.equal(formatJalaliLongFa(nowruz1405), '۱ فروردین ۱۴۰۵');

  const azar13 = gregorianToJalali(2026, 12, 4);
  assert.deepEqual(azar13, { year: 1405, month: 9, day: 13 });
  assert.equal(formatJalaliNumericFa(azar13), '۱۴۰۵/۰۹/۱۳');
  assert.equal(formatJalaliLongFa(azar13), '۱۳ آذر ۱۴۰۵');
});

test('createTrackedSuspensionBottle enforces Iranian leaflet confirmation and safe bounds', () => {
  const mixedAt = new Date(2026, 11, 1, 12, 0, 0).getTime();

  // Unconfirmed leaflet must be rejected
  assert.equal(
    createTrackedSuspensionBottle({
      drugNameFa: 'آموکسی‌سیلین',
      mixedAtEpochMs: mixedAt,
      shelfLifeDays: 7,
      storageMode: 'fridge',
      leafletConfirmed: false,
      checklistCompleted: true,
    }),
    null,
  );

  // Invalid shelf-life (0 or >30) must be rejected
  assert.equal(
    createTrackedSuspensionBottle({
      drugNameFa: 'آموکسی‌سیلین',
      mixedAtEpochMs: mixedAt,
      shelfLifeDays: 0,
      storageMode: 'fridge',
      leafletConfirmed: true,
      checklistCompleted: true,
    }),
    null,
  );
  assert.equal(
    createTrackedSuspensionBottle({
      drugNameFa: 'آموکسی‌سیلین',
      mixedAtEpochMs: mixedAt,
      shelfLifeDays: 45,
      storageMode: 'fridge',
      leafletConfirmed: true,
      checklistCompleted: true,
    }),
    null,
  );

  // Valid leaflet-confirmed bottle succeeds
  const valid = createTrackedSuspensionBottle({
    drugNameFa: '  کوآموکسی‌کلاو ۳۱۲  ',
    mixedAtEpochMs: mixedAt,
    shelfLifeDays: 7,
    storageMode: 'fridge',
    leafletConfirmed: true,
    checklistCompleted: true,
    id: 'test-bottle-1',
  });
  assert.ok(valid);
  assert.equal(valid.drugNameFa, 'کوآموکسی‌کلاو ۳۱۲');
  assert.equal(valid.shelfLifeDays, 7);
});

test('evaluateSuspensionBottle classifies active, expiring_soon, expiring_today, and expired accurately', () => {
  const mixedAt = new Date(2026, 11, 1, 12, 0, 0).getTime(); // 2026-12-01 (10 Azar 1405)
  const bottle = createTrackedSuspensionBottle({
    drugNameFa: 'کوآموکسی‌کلاو ۳۱۲',
    mixedAtEpochMs: mixedAt,
    shelfLifeDays: 7,
    storageMode: 'fridge',
    leafletConfirmed: true,
    checklistCompleted: true,
    id: 'b1',
  });
  assert.ok(bottle);

  // Day 2 -> 5 days remaining (active)
  const activeEval = evaluateSuspensionBottle(bottle, new Date(2026, 11, 3, 12, 0, 0).getTime());
  assert.equal(activeEval.status, 'active');
  assert.equal(activeEval.elapsedDays, 2);
  assert.equal(activeEval.remainingDays, 5);
  assert.equal(activeEval.mixedJalaliFa, '۱۰ آذر ۱۴۰۵');
  assert.equal(activeEval.discardJalaliFa, '۱۷ آذر ۱۴۰۵');

  // Day 6 -> 1 day remaining (expiring_soon)
  const soonEval = evaluateSuspensionBottle(bottle, new Date(2026, 11, 7, 12, 0, 0).getTime());
  assert.equal(soonEval.status, 'expiring_soon');
  assert.equal(soonEval.remainingDays, 1);

  // Day 7 -> 0 days remaining (expiring_today)
  const todayEval = evaluateSuspensionBottle(bottle, new Date(2026, 11, 8, 12, 0, 0).getTime());
  assert.equal(todayEval.status, 'expiring_today');
  assert.equal(todayEval.remainingDays, 0);

  // Day 9 -> -2 days remaining (expired)
  const expiredEval = evaluateSuspensionBottle(bottle, new Date(2026, 11, 10, 12, 0, 0).getTime());
  assert.equal(expiredEval.status, 'expired');
  assert.equal(expiredEval.remainingDays, -2);
  assert.match(expiredEval.guidanceFa, /دور بریزید/);
});

test('reconstitution checklist never hardcodes generic fill-to-line wording', () => {
  for (const step of RECONSTITUTION_CHECKLIST_STEPS_FA) {
    assert.equal(step.includes('تا خط نشانه'), false);
  }
});

test('suspension tracker rejects fractional shelf life and unknown storage', () => {
  const valid = { drugNameFa: 'synthetic', mixedAtEpochMs: new Date(2026, 11, 1, 12).getTime(), shelfLifeDays: 7, storageMode: 'fridge' as const, leafletConfirmed: true, checklistCompleted: false };
  assert.equal(createTrackedSuspensionBottle({...valid, shelfLifeDays: 7.5}), null);
  assert.equal(createTrackedSuspensionBottle({...valid, storageMode: 'unknown' as unknown as 'fridge'}), null);
  assert.equal(createTrackedSuspensionBottle({...valid, leafletConfirmed: 'false' as unknown as boolean}), null);
});
test('date tracking does not claim medicine remains usable or prescribe universal preparation', () => {
  const mixedAtEpochMs = new Date(2026, 11, 1, 12).getTime();
  const bottle = createTrackedSuspensionBottle({drugNameFa:'synthetic',mixedAtEpochMs,shelfLifeDays:7,storageMode:'fridge',leafletConfirmed:true,checklistCompleted:true});
  assert.ok(bottle);
  for (const day of [3,7,8]) {
    const result = evaluateSuspensionBottle(bottle,new Date(2026,11,day,12).getTime());
    assert.doesNotMatch(result.statusBadgeFa+' '+result.guidanceFa,/قابل مصرف|آخرین روز مجاز|۲۰ ثانیه|پس از پایان امروز|پس از فردا/);
  }
  assert.doesNotMatch(RECONSTITUTION_CHECKLIST_STEPS_FA.join(' '),/۲۰ ثانیه|دو مرحله|آب جوشیده/);
});
