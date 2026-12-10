import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPECTED_RECOVERY_GUIDES,
  resolveSuggestedRecoveryIds,
} from './expectedRecovery.ts';
import { MEDICATIONS_CATALOG } from '../data/medications.ts';
import { DEVICE_GUIDES } from '../data/symptomFlows.ts';
import { ARTICLES_CATALOG } from '../data/articles.ts';
import {
  FORMULA_CATEGORY_FILTERS,
  filterInfantFormulaGroups,
} from '../data/pediatricSuspensionsAndFormulas.ts';
import { SUPPLEMENTS_AND_HYGIENE_GUIDES } from '../data/supplementsHygiene.ts';
import {
  DAILY_SUPPLEMENT_TIMING_SLOTS,
  HYGIENE_TOPIC_FILTERS,
  SUPPLEMENT_TOPIC_FILTERS,
} from './supplementTimingCatalog.ts';

test('ExpectedRecovery covers 5 pediatric pathways and deterministically matches treatment/symptom hints', () => {
  assert.equal(EXPECTED_RECOVERY_GUIDES.length, 5);
  for (const guide of EXPECTED_RECOVERY_GUIDES) {
    assert.ok(guide.shortTitleFa.trim().length > 0);
    assert.ok(guide.titleFa.trim().length > 0);
    assert.ok(guide.typicalTimelineFa.trim().length > 0);
    assert.ok(guide.expectedCourseFa.length >= 2);
    assert.ok(guide.courseCompletionRuleFa.trim().length > 0);
    assert.ok(guide.normalVsConcerningFa.mildExpectedFa.trim().length > 0);
    assert.ok(guide.normalVsConcerningFa.redFlagEscalationFa.trim().length > 0);
    assert.ok(guide.doNotDoFa.trim().length > 0);
  }

  assert.deepEqual(resolveSuggestedRecoveryIds('آموکسی‌سیلین و تب کودک'), [
    'ANTIBIOTIC_COURSE',
    'ANTIPYRETIC_EXPECTATION',
  ]);
  assert.deepEqual(resolveSuggestedRecoveryIds('سرفه ویروسی و اسپری بینی'), [
    'POST_VIRAL_COUGH',
  ]);
  assert.deepEqual(resolveSuggestedRecoveryIds('اسهال حاد و محلول ORS'), [
    'ACUTE_GASTROENTERITIS_ORS',
  ]);
  assert.deepEqual(resolveSuggestedRecoveryIds('قطره آهن کودک'), [
    'IRON_SUPPLEMENT_EXPECTATION',
  ]);
  assert.deepEqual(resolveSuggestedRecoveryIds(undefined), []);
  assert.deepEqual(resolveSuggestedRecoveryIds('آنتی‌هیستامین و آسم'), []);
  assert.deepEqual(resolveSuggestedRecoveryIds('ویتامین D'), []);
});

test('Phase 2 parent medication guards, device administration guides, and safe sleep guide are complete', () => {
  assert.equal(MEDICATIONS_CATALOG.length, 10);
  const rxSlugs = new Set([
    'otc-cough-cold-caution',
    'antibiotic-suspensions-pediatric',
    'cetirizine-antihistamine-pediatric',
  ]);
  for (const med of MEDICATIONS_CATALOG) {
    assert.ok(
      med.parentPracticalTipFa && med.parentPracticalTipFa.trim().length > 10,
      `Missing parentPracticalTipFa on ${med.slug}`,
    );
    assert.equal(
      med.prescriptionClass,
      rxSlugs.has(med.slug) ? 'RX_REQUIRED' : 'SUPPORTIVE_PHARMACIST',
      `Unexpected prescriptionClass on ${med.slug}`,
    );
  }

  const deviceIds = new Set(DEVICE_GUIDES.map((g) => g.id));
  assert.ok(deviceIds.has('nasal_oral_inhaler_spacer'));
  assert.ok(deviceIds.has('dropper_and_iron_dental_care'));

  const safeSleep = ARTICLES_CATALOG.find((a) => a.slug === 'safe-sleep-and-routine');
  assert.ok(safeSleep, 'Missing safe-sleep-and-routine article');
  const safeSleepText = [
    safeSleep.subtitleFa,
    ...safeSleep.keyTakeawaysFa,
    ...safeSleep.sections.flatMap((s) => [s.headingFa, s.bodyFa, ...(s.bulletsFa ?? [])]),
  ].join('\n');
  assert.match(safeSleepText, /ABC/);
  assert.match(safeSleepText, /دیفن‌هیدرامین|شربت سرماخوردگی|آرام‌بخش/);
});

test('Supplement topic filters, unified daily timing slots, and Base 1-3 vs Specialty formula filters stay consistent', () => {
  assert.equal(SUPPLEMENT_TOPIC_FILTERS.length, 6);
  assert.equal(HYGIENE_TOPIC_FILTERS.length, 9);
  assert.equal(new Set(SUPPLEMENT_TOPIC_FILTERS.map((t) => t.iconKey)).size, 6);
  assert.equal(new Set(HYGIENE_TOPIC_FILTERS.map((t) => t.iconKey)).size, 9);

  const guideIds = new Set(SUPPLEMENTS_AND_HYGIENE_GUIDES.map((g) => g.id));
  for (const topic of SUPPLEMENT_TOPIC_FILTERS) {
    if (topic.id !== 'all') {
      assert.ok(guideIds.has(topic.id), `Supplement filter ${topic.id} missing matching guide`);
    }
  }
  for (const topic of HYGIENE_TOPIC_FILTERS) {
    if (topic.id !== 'all') {
      assert.ok(guideIds.has(topic.id), `Hygiene filter ${topic.id} missing matching guide`);
    }
  }

  assert.equal(DAILY_SUPPLEMENT_TIMING_SLOTS.length, 4);
  assert.equal(new Set(DAILY_SUPPLEMENT_TIMING_SLOTS.map((s) => s.iconKey)).size, 4);
  const coveredTopics = new Set(DAILY_SUPPLEMENT_TIMING_SLOTS.flatMap((s) => s.relatedTopicIds));
  for (const topic of SUPPLEMENT_TOPIC_FILTERS) {
    if (topic.id !== 'all') {
      assert.ok(coveredTopics.has(topic.id), `Timing matrix missing topic ${topic.id}`);
    }
  }
  const ironSlot = DAILY_SUPPLEMENT_TIMING_SLOTS.find((s) => s.id === 'between_meals_iron');
  assert.ok(ironSlot);
  assert.match(ironSlot.interactionRuleFa, /شیر.*زینک/);
  const probioticSlot = DAILY_SUPPLEMENT_TIMING_SLOTS.find((s) => s.id === 'warm_food_probiotic');
  assert.ok(probioticSlot);
  assert.match(probioticSlot.interactionRuleFa, /آنتی‌بیوتیک/);

  assert.equal(FORMULA_CATEGORY_FILTERS.length, 3);
  assert.equal(filterInfantFormulaGroups('all').length, 5);
  const baseGroups = filterInfantFormulaGroups('base_1_3');
  assert.equal(baseGroups.length, 3);
  assert.ok(baseGroups.every((g) => g.requiresClinicianOrder === false));
  const specialtyGroups = filterInfantFormulaGroups('specialty');
  assert.equal(specialtyGroups.length, 2);
  assert.ok(specialtyGroups.every((g) => g.requiresClinicianOrder === true));
});

 test('Recovery topics match whole normalized words and reject unrelated substrings',()=>{
 for (const hint of ['تبدیل واحد','آهنگ کودک','horses','ironic','آنتی‌هیستامین','تبریک']) assert.deepEqual(resolveSuggestedRecoveryIds(hint),[]);
 assert.deepEqual(resolveSuggestedRecoveryIds('آنتي‌بيوتيك'),['ANTIBIOTIC_COURSE']);
 assert.deepEqual(resolveSuggestedRecoveryIds('ibuprofen'),['ANTIPYRETIC_EXPECTATION']);
 assert.deepEqual(resolveSuggestedRecoveryIds('آموکسی‌سیلین و تب'),['ANTIBIOTIC_COURSE','ANTIPYRETIC_EXPECTATION']);
 const iron=EXPECTED_RECOVERY_GUIDES.find(g=>g.id==='IRON_SUPPLEMENT_EXPECTATION')!;
 assert.match(iron.expectedCourseFa.join(' '),/داخل گونه/);
 assert.doesNotMatch(iron.expectedCourseFa.join(' '),/عقب دهان|عقب زبان/);
 });
