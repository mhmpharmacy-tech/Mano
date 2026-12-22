import assert from 'node:assert/strict';
import test from 'node:test';
import { compareAtlasField, compareAtlasIdentities } from './atlasComparison.ts';

test('different concentrations and dosage forms are never collapsed', () => {
  const result = compareAtlasIdentities(
    { active: 'Oseltamivir', strength: '30 mg/5 mL', form: 'سوسپانسیون', pack: '60 mL' },
    { active: 'oseltamivir', strength: '60 mg/5 mL', form: 'کپسول', pack: '75 mL' },
  );
  assert.deepEqual(result.map(row => row.status), ['same_text','different_text','different_text','different_text','unknown']);
});
test('same text is not equivalence; missing information is unknown', () => {
  assert.equal(compareAtlasField('۳۰ mg/5 mL', '30 mg/5 mL'), 'same_text');
  assert.equal(compareAtlasField(undefined, undefined), 'unknown');
  assert.equal(compareAtlasField('نامشخص', 'نامشخص'), 'unknown');
  assert.equal(compareAtlasField('125 mg/5 mL', '250 mg/5 mL'), 'different_text');
  assert.equal(compareAtlasField('0.1%', '1%'), 'different_text');
  assert.equal(compareAtlasField('کرم', 'پماد'), 'different_text');
});
