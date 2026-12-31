import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MEDICATION_ACADEMY_GROUPS,
  MEDICATION_ACADEMY_GUIDES,
  createOpenedBottleTracker,
  decodeAcademyChecklists,
  encodeAcademyChecklists,
  evaluateOpenedBottleTracker,
  formatCountdownMmSsFa,
  mapInitialGuideToAcademyId,
} from './medicationUseAcademy.ts';

test('medication academy splits sprays, suspensions, eye/ear drops, and multivitamins clearly', () => {
  const groupIds = new Set(MEDICATION_ACADEMY_GROUPS.map((g) => g.id));
  assert.ok(groupIds.has('sprays'));
  assert.ok(groupIds.has('suspensions'));
  assert.ok(groupIds.has('eye_ear'));
  assert.ok(groupIds.has('vitamins'));
  assert.ok(groupIds.has('measuring'));

  const ids = new Set(MEDICATION_ACADEMY_GUIDES.map((g) => g.id));
  assert.ok(ids.has('inhaler_spacer'));
  assert.ok(ids.has('nasal_spray'));
  assert.ok(ids.has('antibiotic_suspension'));
  assert.ok(ids.has('eye_drops'));
  assert.ok(ids.has('ear_drops'));
  assert.ok(ids.has('multivitamin_drops'));
  assert.ok(ids.has('vitamin_ad_d3'));
  assert.ok(ids.has('oral_syringe_dropper'));

  assert.equal(mapInitialGuideToAcademyId('nasal_oral_inhaler_spacer'), 'inhaler_spacer');
  assert.equal(mapInitialGuideToAcademyId('eye_drops'), 'eye_drops');
  assert.equal(mapInitialGuideToAcademyId('multivitamin'), 'multivitamin_drops');
});

test('countdown formatter outputs Persian mm:ss safely', () => {
  assert.equal(formatCountdownMmSsFa(5), '۰۰:۰۵');
  assert.equal(formatCountdownMmSsFa(60), '۰۱:۰۰');
  assert.equal(formatCountdownMmSsFa(300), '۰۵:۰۰');
  assert.equal(formatCountdownMmSsFa(-2), '۰۰:۰۰');
});

test('opened bottle discard tracker requires leaflet confirmation and evaluates statuses', () => {
  assert.equal(
    createOpenedBottleTracker({
      category: 'eye_drops',
      nameFa: 'قطره چشمی',
      daysAgo: 0,
      shelfLifeDays: 28,
      leafletConfirmed: false,
    }),
    null,
  );

  const nowMs = Date.UTC(2026, 11, 19, 12, 0, 0);
  const active = createOpenedBottleTracker({
    category: 'eye_drops',
    nameFa: 'قطره چشمی استریل',
    daysAgo: 0,
    shelfLifeDays: 28,
    leafletConfirmed: true,
  });
  assert.ok(active);
  const activeWithFixedDate = { ...active, openedAtEpochMs: nowMs - 2 * 86_400_000 };
  const activeEval = evaluateOpenedBottleTracker(activeWithFixedDate, nowMs);
  assert.equal(activeEval.status, 'active');
  assert.equal(activeEval.remainingDays, 26);

  const expiredWithFixedDate = { ...active, shelfLifeDays: 7, openedAtEpochMs: nowMs - 9 * 86_400_000 };
  const expiredEval = evaluateOpenedBottleTracker(expiredWithFixedDate, nowMs);
  assert.equal(expiredEval.status, 'expired');
  assert.ok(expiredEval.remainingDays < 0);
});

test('generic suspension guide leaves water, shaking and discard to the exact package', () => {
  const guide = MEDICATION_ACADEMY_GUIDES.find(g => g.id === 'antibiotic_suspension');
  assert.ok(guide);
  assert.equal(guide.trackerMode, 'suspension');
  assert.deepEqual(guide.timers, []);
  assert.ok(guide.checklistStepsFa.some(s => s.includes('دوباره آب اضافه نکنید')));
  assert.match(guide.storageSummaryFa, /همین بطری/);
  assert.doesNotMatch(guide.checklistStepsFa.join(' '), /دو مرحله|خط نشان|۱۵ ثانیه/);
});

test('masked spacer seals before actuation and does not offer universal timers', () => {
  const guide = MEDICATION_ACADEMY_GUIDES.find(item => item.id === 'inhaler_spacer');
  assert.ok(guide);
  const seal = guide.checklistStepsFa.findIndex(step => step.includes('بدون نشت'));
  const puff = guide.checklistStepsFa.findIndex(step => step.includes('یک پاف بزنید'));
  assert.ok(seal >= 0 && puff > seal);
  assert.deepEqual(guide.timers, []);
  assert.ok(guide.cautionsFa.some(note => note.includes('ارزیابی فوری')));
});

test('spacer checklist migration drops old indexes but preserves other guides', () => {
  assert.deepEqual(decodeAcademyChecklists({ inhaler_spacer: [true], eye_drops: [true] }), { eye_drops: [true] });
  const next = { inhaler_spacer: [false, true], eye_drops: [true] };
  assert.deepEqual(decodeAcademyChecklists(encodeAcademyChecklists(next)), next);
});
