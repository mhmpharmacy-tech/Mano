import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTimelineSnapshot } from './feverDoseTimelineEngine.ts';
import { evaluateHomeCarePriority, matchesConservativeAtlasAgeCue } from './homePriority.ts';

const NOW = new Date('2026-12-20T15:00:00').getTime();

test('elevates Home priority when temp >= 38.0 or dose window is active', () => {
  const calm = evaluateHomeCarePriority(buildTimelineSnapshot([], [], NOW), NOW);
  assert.equal(calm.isActiveFeverMode, false);

  const febrile = evaluateHomeCarePriority(
    buildTimelineSnapshot(
      [{ id: 't1', tempCelsius: 38.4, timestampMs: NOW - 15 * 60_000, timeLabelFa: '14:45', siteFa: 'زیر بغل', caregiverFa: 'مادر', noteFa: '' }],
      [],
      NOW,
    ),
    NOW,
  );
  assert.equal(febrile.isActiveFeverMode, true);
  assert.ok(febrile.badgeFa.includes('تب'));

  const doseActive = evaluateHomeCarePriority(
    buildTimelineSnapshot(
      [],
      [{ id: 'd1', timestampMs: NOW - 60 * 60_000, givenAtLabelFa: '14:00', medicationSlug: 'acetaminophen', medicationNameFa: 'شربت استامینوفن', dosageFormFa: '120mg/5mL', volumeMlText: '4mL', noteFa: '' }],
      NOW,
    ),
    NOW,
  );
  assert.equal(doseActive.isActiveFeverMode, true);
  assert.equal(doseActive.hasActiveDoseWindow, true);
});

test('conservative Atlas age filter keeps matching stages and excludes unmarked/conflicting products', () => {
  assert.equal(matchesConservativeAtlasAgeCue('شیرخشک شماره 1 آپتامیل', 4), true);
  assert.equal(matchesConservativeAtlasAgeCue('شیرخشک شماره 1 آپتامیل', 14), false);
  assert.equal(matchesConservativeAtlasAgeCue('شیرخشک شماره 2 ببلاک', 8), true);
  assert.equal(matchesConservativeAtlasAgeCue('شیرخشک شماره 3 نان', 18), true);
  assert.equal(matchesConservativeAtlasAgeCue('شربت نامشخص بدون برچسب سنی', 6), false);
  assert.equal(matchesConservativeAtlasAgeCue('مکمل بالای ۲ سال', 12), false);
  assert.equal(matchesConservativeAtlasAgeCue('مکمل بالای ۲ سال', 30), true);
});
