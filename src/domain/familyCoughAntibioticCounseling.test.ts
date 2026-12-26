import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDICATIONS_CATALOG } from '../data/medications.ts';
import { SYMPTOM_FLOWS } from '../data/symptomFlows.ts';

test('both family cough routes discourage restarting or sharing antibiotics without changing triage', () => {
  for (const id of ['cough', 'wet_cough']) {
    const flow = SYMPTOM_FLOWS.find(row => row.id === id);
    assert.ok(flow, id);
    assert.ok(flow.avoidActionsFa.some(t => /آنتی‌بیوتیک.*خودسرانه.*نسخهٔ قبلی.*فرد دیگر/.test(t)), id);
    assert.ok(flow.sourceIds.includes('cdc_antibiotic_use'), id);
    assert.ok(flow.redFlags.some(f => f.id === 'breathing_effort' && f.isImmediateEmergency), id);
    assert.equal(flow.reviewStatus, 'NEEDS_CLINICAL_REVIEW', id);
  }
  assert.ok(SYMPTOM_FLOWS.filter(f => f.avoidActionsFa.some(t => t.includes('باقی‌ماندهٔ نسخهٔ قبلی'))).every(f => ['cough', 'wet_cough'].includes(f.id)));
});

test('antibiotic class overview never assumes recipe or discard time from name alone', () => {
  const row = MEDICATIONS_CATALOG.find(item => item.slug === 'antibiotic-suspensions-pediatric');
  assert.ok(row);
  assert.match(row.shortSummaryFa, /دوباره آب اضافه نکنید/);
  assert.ok(row.keyPrecautionsFa.some(t => t.includes('حجم آب را حدس نزنید')));
  assert.match(row.storageAndShelfLifeFa, /همین بسته/);
  const guidance = [row.shortSummaryFa, row.storageAndShelfLifeFa, ...row.keyPrecautionsFa].join(' ');
  assert.doesNotMatch(guidance, /خط نشان|دو مرحله|۷ تا ۱۴ روز/);
});
