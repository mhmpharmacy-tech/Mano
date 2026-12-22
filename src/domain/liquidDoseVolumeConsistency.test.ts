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
