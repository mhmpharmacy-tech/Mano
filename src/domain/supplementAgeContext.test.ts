import assert from 'node:assert/strict';
import test from 'node:test';
import {
  careBracketFromAgeMonths,
  evaluateVariantAgeSuitability,
  formulaSubFilterFromAgeMonths,
  resolveEffectiveChildAgeMonths,
} from './supplementAgeContext.ts';

test('maps child age in months to care brackets and infant formula stages', () => {
  assert.equal(careBracketFromAgeMonths(4), '0_6m');
  assert.equal(careBracketFromAgeMonths(10), '6_24m');
  assert.equal(careBracketFromAgeMonths(30), '2_6y');

  assert.equal(formulaSubFilterFromAgeMonths(2), 'STAGE_1_0_6M');
  assert.equal(formulaSubFilterFromAgeMonths(8), 'STAGE_2_6_12M');
  assert.equal(formulaSubFilterFromAgeMonths(14), 'STAGE_3_12M_PLUS');
});

test('flags Feroglobin honey warning and Sanostol under 12 months', () => {
  const feroglobin8m = evaluateVariantAgeSuitability('var_iron_feroglobin', 8);
  assert.equal(feroglobin8m?.status, 'avoid_under_12m');
  assert.ok(feroglobin8m?.badgeFa.includes('عسل'));

  const sanostol9m = evaluateVariantAgeSuitability('var_zinc_sanostol', 9);
  assert.equal(sanostol9m?.status, 'avoid_under_12m');

  const sideral8m = evaluateVariantAgeSuitability('var_iron_sideral', 8);
  assert.equal(sideral8m, null, 'No warning is not evidence of age suitability');

  const iron4m = evaluateVariantAgeSuitability('var_iron_sideral', 4);
  assert.equal(iron4m?.status, 'caution');
});

test('resolves exact age months or falls back cleanly to ageBand', () => {
  const months = resolveEffectiveChildAgeMonths({
    ageBand: 'INFANT_3_12M',
    ageMonthsExact: 9,
    birthDateOrAgeFa: '۹ ماه',
    birthDateEpochMs: null,
  });
  assert.equal(months, 9);

  const fallback = resolveEffectiveChildAgeMonths({
    ageBand: 'NEWBORN',
    ageMonthsExact: null,
    birthDateOrAgeFa: '',
    birthDateEpochMs: null,
  });
  assert.equal(fallback, 1);
});

import {
  detectConcentrationMismatchFa,
  IRANIAN_GUIDE_CATALOGS,
} from '../data/iranianPediatricCatalog.ts';

test('detects elemental concentration mismatch between 7mg/mL and 15mg/mL iron drops', () => {
  const iron = IRANIAN_GUIDE_CATALOGS.supp_iron.variants;
  const sideral = iron.find((v) => v.id === 'var_iron_sideral')!;
  const liposofer = iron.find((v) => v.id === 'var_iron_liposofer')!;
  const pediabest = iron.find((v) => v.id === 'var_iron_pediabest')!;
  const ferrofort = iron.find((v) => v.id === 'var_iron_ferrofort')!;
  assert.equal(detectConcentrationMismatchFa(liposofer, pediabest), null);
  const mismatch = detectConcentrationMismatchFa(sideral, ferrofort);
  assert.ok(mismatch && mismatch.includes('تفاوت غلظت'));
});

test('attaches opened-bottle shelf-life pills to refrigerated and sensitive drops/syrups', () => {
  const sideral = IRANIAN_GUIDE_CATALOGS.supp_iron.variants.find((v) => v.id === 'var_iron_sideral');
  const pedilact = IRANIAN_GUIDE_CATALOGS.supp_probiotic.variants.find((v) => v.id === 'var_prob_pedilact');
  const prokid = IRANIAN_GUIDE_CATALOGS.supp_probiotic.variants.find((v) => v.id === 'var_prob_prokid_drop');
  const omega3 = IRANIAN_GUIDE_CATALOGS.supp_omega3.variants.find((v) => v.id === 'var_omega3_syrup');
  assert.ok(sideral?.openedShelfLifeFa?.includes('۳۰ روز'));
  assert.ok(pedilact?.openedShelfLifeFa?.includes('۲ ماه'));
  assert.ok(prokid?.openedShelfLifeFa?.includes('۲۵°C'));
  assert.ok(omega3?.openedShelfLifeFa?.includes('یخچال'));
});

test('does not imply approval for unverified or unknown product identities',()=>{
  assert.equal(evaluateVariantAgeSuitability('unknown-product',24),null);
  assert.equal(evaluateVariantAgeSuitability('var_multi_dearbear_gummies',3),null);
  assert.equal(evaluateVariantAgeSuitability('var_food_cerelac_wheat_honey',11)?.status,'avoid_under_12m');
  assert.equal(evaluateVariantAgeSuitability('var_food_cerelac_rice',4)?.status,'caution');
  assert.equal(evaluateVariantAgeSuitability('var_food_gainup_pediatric',18)?.status,'caution');
  assert.equal(evaluateVariantAgeSuitability('var_food_pediasure_complete',8)?.status,'avoid_under_12m');
  assert.equal(evaluateVariantAgeSuitability('var_form_nan_ha_1',4)?.status,'caution');
  assert.equal(evaluateVariantAgeSuitability('var_form_aptamil_2',4)?.status,'caution');
  assert.equal(evaluateVariantAgeSuitability('var_form_aptamil_1',8)?.status,'caution');
  assert.equal(evaluateVariantAgeSuitability('var_form_aptamil_1',4),null);
});
