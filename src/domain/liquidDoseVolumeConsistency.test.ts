import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateLiquidDose, LIQUID_FORMULATIONS, LIQUID_FORMULATION_LIST } from './liquidDoseVisualizerEngine.ts';

test('represented volume and mass stay within declared syringe and reference boundaries', () => {
  for (const form of LIQUID_FORMULATION_LIST) {
    for (let weight = 3; weight <= 40; weight++) {
      const result = evaluateLiquidDose(form, 72, weight);
      if (result.isBlocked) continue;
      assert.ok(Math.abs(result.recommendedMl * form.mgPerMl - result.recommendedMg) < 0.11);
      assert.ok(result.minSafeMl <= result.recommendedMl);
      assert.ok(result.recommendedMl <= result.maxSafeMl);
      assert.ok(result.maxSafeMl <= form.maxSyringeScaleMl);
      assert.ok(result.recommendedMg <= form.maxSingleDoseMg);
    }
  }
});

test('existing age-based educational target does not imply unsupervised escalation', () => {
  for (const age of [36, 72]) {
    const result = evaluateLiquidDose(LIQUID_FORMULATIONS.CETIRIZINE_SYRUP_5_5, age, 12);
    assert.equal(result.isBlocked, false);
    assert.equal(result.maxSafeMl, result.recommendedMl);
    assert.equal(result.minSafeMl, result.recommendedMl);
    assert.equal(result.recommendedMg, result.recommendedMl);
  }
});

test('100 mg/mL drops use exact tenth-mL ticks and reject ambiguous inputs or altered concentration', () => {
  const drops = LIQUID_FORMULATIONS.ACETAMINOPHEN_DROPS_100;
  for (const [age, kg] of [[2,5],[3.5,5],[12,8.04],[12,24.1]]) {
    assert.equal(evaluateLiquidDose(drops,age,kg).isBlocked,true);
  }
  assert.equal(evaluateLiquidDose({...drops,mgPerMl:24},12,8).isBlocked,true);
  for (let n=30;n<=240;n++) {
    const kg=n/10;
    const dose=evaluateLiquidDose(drops,36,kg);
    assert.equal(dose.isBlocked,false);
    assert.equal(dose.recommendedMg,Math.round(kg*12.5/10)*10);
    assert.equal(dose.recommendedMl,dose.recommendedMg/100);
    assert.ok(dose.recommendedMg>=kg*10 && dose.recommendedMg<=kg*15);
  }
});
