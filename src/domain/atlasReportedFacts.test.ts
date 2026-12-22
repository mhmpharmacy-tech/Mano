import assert from 'node:assert/strict';
import test from 'node:test';
import { atlasReportedFacts } from './atlasReportedFacts.ts';

test('keeps explicitly recorded identity fields without deriving a concentration', () => {
  const facts = atlasReportedFacts({ active: 'Vitamin A', form: 'drops', strength: 'recorded', pack: '30 mL' },
    { ingredients: ['Vitamin A — reported value'], reportedStrength: null });
  assert.equal(facts.strength, 'recorded');
  assert.equal(facts.form, 'drops');
  assert.deepEqual(facts.ingredients, ['Vitamin A — reported value']);
});

test('preserves reported ingredient conflicts and never infers strength from them', () => {
  const facts = atlasReportedFacts(null, { ingredients: ['Source A 500 mg; source B 300 mg (conflict)', ''], reportedStrength: null });
  assert.equal(facts.strength, null);
  assert.equal(facts.form, null);
  assert.deepEqual(facts.ingredients, ['Source A 500 mg; source B 300 mg (conflict)']);
});

test('missing evidence remains unknown', () => {
  assert.deepEqual(atlasReportedFacts(undefined), { active: null, form: null, strength: null, pack: null, ingredients: [] });
});
