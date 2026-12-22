import test from 'node:test';
import assert from 'node:assert/strict';
import { compareCarePackage } from './carePackageMatch.ts';

const expected = { medicine:'نمونه', strength:'30 mg/5 mL', form:'سوسپانسیون' };
test('same text is never an authorization', () => {
  assert.equal(compareCarePackage(expected,{...expected,strength:'۳۰ mg/5 mL'}).outcome,'same_text_only');
});
test('different strength or form requires review even with missing fields', () => {
  assert.equal(compareCarePackage(expected,{medicine:'',strength:'60 mg/5 mL'}).outcome,'review_difference');
  assert.equal(compareCarePackage(expected,{...expected,form:'کپسول'}).outcome,'review_difference');
});
test('missing information remains incomplete', () => {
  assert.equal(compareCarePackage(expected,{medicine:'نمونه',strength:'30 mg/5 mL'}).outcome,'incomplete');
  assert.equal(compareCarePackage({medicine:'نمونه',strength:''},{medicine:'نمونه',strength:''}).outcome,'incomplete');
});
