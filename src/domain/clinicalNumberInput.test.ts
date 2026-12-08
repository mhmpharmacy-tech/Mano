import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseClinicalDecimal, parseClinicalInteger } from './clinicalNumberInput.ts';
import { evaluateLiquidDose, LIQUID_FORMULATIONS } from './liquidDoseVisualizerEngine.ts';

describe('Clinical number safety — no digit concatenation', () => {
  it('rejects internal whitespace in all numeric inputs', () => {
    for (const raw of ['1 8', '۱ ۸', '١ ٨', '1\t8', '1\n8', '1\u00a08', '1\u202f8', '1\u200b8', '1 .5', '- 2', '1, 5', '', '   ']) {
      assert.equal(parseClinicalDecimal(raw), null, raw);
      assert.equal(parseClinicalInteger(raw), null, raw);
    }
  });

  it('preserves valid Persian, Arabic and ASCII inputs and outer whitespace', () => {
    for (const raw of ['12.5', '۱۲٫۵', '١٢٫٥', '12,5', ' ۱۲٫۵ ']) {
      assert.equal(parseClinicalDecimal(raw), 12.5, raw);
    }
    for (const raw of ['18', '۱۸', '١٨', ' ۱۸ ']) {
      assert.equal(parseClinicalInteger(raw), 18, raw);
    }
    assert.equal(parseClinicalInteger('1.5'), null);
  });

  it('keeps the existing liquid dose engine blocked for ambiguous age or weight', () => {
    const formulation = LIQUID_FORMULATIONS.ACETAMINOPHEN_SYRUP_120_5;
    for (const [age, weight] of [['1 8', '11'], ['18', '1 1'], ['۱۸', '۱ ۱'], ['18', '1\u00a01']]) {
      const result = evaluateLiquidDose(formulation, parseClinicalDecimal(age), parseClinicalDecimal(weight));
      assert.equal(result.isBlocked, true);
      assert.equal(result.recommendedMl, 0);
    }
  });
});
