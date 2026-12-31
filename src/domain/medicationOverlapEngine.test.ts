import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDICATIONS_CATALOG } from '../data/medications.ts';
import { evaluateMedicationOverlap } from './medicationOverlapEngine.ts';
const select = (slug: string) => {
  const drug = MEDICATIONS_CATALOG.find(x => x.slug === slug);
  assert.ok(drug, slug);
  return drug;
};
const antibiotic = select('antibiotic-suspensions-pediatric');
const supplement = select('vitamin-d3-iron-drops');
const ors = select('ors-oral-rehydration');

test('generic antibiotic and supplement do not imply fixed timing, in either order', () => {
  const result = evaluateMedicationOverlap(antibiotic, supplement);
  assert.deepEqual(result, evaluateMedicationOverlap(supplement, antibiotic));
  assert.equal(result.severity, 'caution');
  assert.match(result.summaryFa, /برای تعیین تداخل یا فاصلهٔ مصرف کافی نیست/);
  assert.doesNotMatch(JSON.stringify(result), /[۲2۶6] ساعت/);
});

test('generic antibiotic and ORS do not imply clearance or change diarrhea red flags', () => {
  const result = evaluateMedicationOverlap(antibiotic, ors);
  assert.deepEqual(result, evaluateMedicationOverlap(ors, antibiotic));
  assert.equal(result.severity, 'caution');
  assert.match(result.summaryFa, /نبود تداخل.*تأیید نمی‌کند/);
  assert.ok(result.actionStepsFa.some(s => s.includes('خونی')));
});

test('duplicate ingredient and dehydration alerts are preserved', () => {
  const acet = select('acetaminophen-pediatric');
  assert.equal(evaluateMedicationOverlap(acet, acet).severity, 'danger');
  assert.equal(evaluateMedicationOverlap(acet, select('otc-cough-cold-caution')).severity, 'danger');
  const ibuprofen = evaluateMedicationOverlap(ors, select('ibuprofen-pediatric'));
  assert.equal(ibuprofen.severity, 'caution');
  assert.match(ibuprofen.summaryFa, /کم‌آبی/);
});
