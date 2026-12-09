import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEVELOPMENTAL_AGE_WINDOWS,
  NON_DIAGNOSTIC_DEVELOPMENTAL_DISCLAIMER_FA,
  recommendCheckpointWindow,
  summarizeWindowCheckpoints,
} from './developmentalCheckpoints.ts';

test('recommendCheckpointWindow maps infant and preschool ages accurately across 12 windows', () => {
  assert.equal(DEVELOPMENTAL_AGE_WINDOWS.length, 12);
  assert.equal(recommendCheckpointWindow(2).months, 2);
  assert.equal(recommendCheckpointWindow(6).months, 6);
  assert.equal(recommendCheckpointWindow(18).months, 18);
  assert.equal(recommendCheckpointWindow(24).months, 24);
  assert.equal(recommendCheckpointWindow(60).months, 60);
  assert.equal(recommendCheckpointWindow(null).months, 12); // internal placeholder; not displayed without valid age
  assert.equal(recommendCheckpointWindow(3).months, 2);
  assert.equal(recommendCheckpointWindow(10).months, 9);
  assert.equal(recommendCheckpointWindow(20).months, 18);
  assert.equal(recommendCheckpointWindow(53).months, 36);
  for (let age = 2; age < 72; age += 0.5) assert.ok(recommendCheckpointWindow(age).months <= age);
});

test('summarizeWindowCheckpoints aggregates 3-state parent observations without diagnostic scoring', () => {
  const win18 = recommendCheckpointWindow(18);
  const summary = summarizeWindowCheckpoints(win18, {
    statuses: {
      [win18.items[0].id]: 'OBSERVED',
      [win18.items[1].id]: 'DISCUSS_WITH_DOCTOR',
      [win18.items[2].id]: 'NOT_YET',
    },
    regressionConcern: true,
    parentNotesFa: 'در خانه فقط با اشاره چیزها را می‌خواهد.',
  });

  assert.equal(summary.observedCount, 1);
  assert.equal(summary.discussCount, 1);
  assert.equal(summary.notYetCount, 1);
  assert.equal(summary.regressionConcern, true);
  assert.ok(summary.summaryLinesFa.some((line) => line.includes('منتظر ویزیت دوره‌ای بعدی نمانید')));
  assert.ok(summary.summaryLinesFa.some((line) => line.includes('افت یا از دست رفتن مهارت قبلی')));
  assert.ok(summary.summaryLinesFa.some((line) => line.includes(win18.items[1].promptFa)));
  assert.ok(summary.summaryLinesFa.some((line) => line.includes('یادداشت مشاهده والد:')));
  assert.equal(summary.nonDiagnosticDisclaimerFa, NON_DIAGNOSTIC_DEVELOPMENTAL_DISCLAIMER_FA);
});
