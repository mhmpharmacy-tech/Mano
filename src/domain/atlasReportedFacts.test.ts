import assert from 'node:assert/strict';
import test from 'node:test';
import { atlasReportedFacts } from './atlasReportedFacts.ts';

test('keeps explicitly recorded identity fields without deriving a concentration', () => {
  const facts = atlasReportedFacts({ active: 'Vitamin A', form: 'drops', strength: 'recorded', pack: '30 mL' },
    { ingredients: ['Vitamin A — reported value'] }, { pack:'15 mL', company:'Company' });
  assert.equal(facts.strength, 'recorded');
  assert.equal(facts.pack, '30 mL');
  assert.equal(facts.company, 'Company');
  assert.deepEqual(facts.ingredients, ['Vitamin A — reported value']);
});

test('preserves reported conflicts and never infers strength or form', () => {
  const facts = atlasReportedFacts(null, { ingredients: ['Source A 500 mg; source B 300 mg (conflict)', ''] });
  assert.equal(facts.strength, null);
  assert.equal(facts.form, null);
  assert.deepEqual(facts.ingredients, ['Source A 500 mg; source B 300 mg (conflict)']);
});

test('uses catalog facts only when composition evidence is absent', () => {
  const facts = atlasReportedFacts(undefined, undefined, { ingredients:['Vitamin A'], pack:'30 mL',
    sources:['https://example.org/product','javascript:alert(1)'] });
  assert.equal(facts.ingredientOrigin, 'catalog');
  assert.equal(facts.pack, '30 mL');
  assert.deepEqual(facts.ingredients,['Vitamin A']);
  assert.deepEqual(facts.sources,['https://example.org/product']);
  assert.equal(facts.strength,null);
});
