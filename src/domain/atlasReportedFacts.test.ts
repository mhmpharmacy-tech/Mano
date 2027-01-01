import assert from 'node:assert/strict';
import test from 'node:test';
import { atlasReportedFacts, atlasPackForDisplay } from './atlasReportedFacts.ts';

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

test('reviewed sizes fill only the exact empty package slot', () => {
  const row = {key:'family:nystatin-kimazi', status:'resolved_owner_confirmed', pack:'12 میلی‌لیتر'};
  assert.equal(atlasPackForDisplay(row.key, null, [row]), row.pack);
  assert.equal(atlasPackForDisplay(row.key, 'نامشخص', [{...row,status:'resolved_prior_review'}]), row.pack);
  assert.equal(atlasPackForDisplay(row.key, '15 mL', [row]), '15 mL');
  assert.equal(atlasPackForDisplay('family:nystatin-other', null, [row]), null);
  assert.equal(atlasPackForDisplay(row.key, null, [{...row,status:'pending'}]), null);
  assert.equal(atlasPackForDisplay(row.key, null, [row,row]), null);
});
