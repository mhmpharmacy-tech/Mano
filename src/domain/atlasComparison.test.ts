import assert from 'node:assert/strict';
import test from 'node:test';
import { comparisonName, reviewedComparisonIdentity, compareAtlasField, compareAtlasIdentities, summarizeAtlasComparison, toggleAtlasSelection, atlasComparisonTip } from './atlasComparison.ts';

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

test('selection caps at four unique eligible products from one group', () => {
  const items = Array.from({length: 5}, (_, i) => ({ key: String(i), group: 'medicine' }));
  const full = items.reduce<readonly (typeof items)[number][]>((selection, item) => toggleAtlasSelection(selection, item), []);
  assert.equal(full.length, 4);
  assert.equal(toggleAtlasSelection(full, items[0]).length, 3);
  assert.equal(toggleAtlasSelection([items[1]], { key: 'x', group: 'formula' }).length, 1);
  assert.equal(toggleAtlasSelection([], items[1], 'formula').length, 0);
  assert.equal(toggleAtlasSelection([], { ...items[1], packageIdentificationOnly: true }).length, 0);
});

test('a field can have both a known difference and an unknown value', () => {
  const rows = summarizeAtlasComparison([{ strength: '0.25 mg/mL' }, {}, { strength: '0.5 mg/mL' }, { strength: 'نامشخص' }]);
  assert.deepEqual(rows.filter(row => row.differs).map(row => row.key), ['strength']);
  assert.ok(rows.every(row => row.incomplete));
  assert.match(atlasComparisonTip('medicine', {}), /غلظت ثبت نشده/);
  assert.match(atlasComparisonTip('formula', {}), /همین بسته/);
});

test('two same-category medicine cards use reviewed size without inferred strength or water', () => {
  const reviews = [{key:'family:nystatin-kimazi', status:'resolved_owner_confirmed', pack:'12 میلی‌لیتر'}];
  const cards = [
    {group:'medicine', key:'family:nystatin-kimazi', reportedIdentity:{pack:'نامشخص'}},
    {group:'medicine', key:'family:nystatin-other', reportedIdentity:{pack:'15 میلی‌لیتر'}},
  ];
  const fields = summarizeAtlasComparison(cards.map(card=>reviewedComparisonIdentity(card,reviews)));
  assert.deepEqual(fields.find(f=>f.key==='pack')?.values, ['12 میلی‌لیتر','15 میلی‌لیتر']);
  assert.ok(fields.find(f=>f.key==='strength')?.incomplete);
  assert.equal(cards[0].reportedIdentity.pack,'نامشخص');
});

test('comparison titles only replace the unknown pack suffix for one matching review', () => {
  const name = 'نیستاتین کیمازی؛ حجم بسته نامعلوم';
  const product = {name, key:'family:nystatin-kimazi'};
  const review = {key:product.key, status:'resolved_owner_confirmed', pack:'12 میلی‌لیتر'};
  assert.equal(comparisonName(product, [review]), 'نیستاتین کیمازی؛ 12 میلی‌لیتر');
  assert.equal(comparisonName(product, [review, review]), name);
  assert.equal(comparisonName({...product,key:'family:nystatin-other'}, [review]), name);
  assert.equal(comparisonName({...product,reportedIdentity:{pack:'15 میلی‌لیتر'}}, [review]), name);
});

test('equally sized Kimazi and Jaber packs keep original labels without a false volume difference', () => {
  const values = ['12 میلی‌لیتر', '12 mL', '۱۲ میلی لیتر'];
  const row = summarizeAtlasComparison(values.map(pack=>({pack}))).find(f=>f.key==='pack');
  assert.equal(row?.differs, false);
  assert.deepEqual(row?.values, values);
  for (const pack of ['15 mL','12 mg','2 × 12 mL']) {
    assert.equal(compareAtlasIdentities({pack:values[0]}, {pack}).find(f=>f.key==='pack')?.status, 'different_text');
  }
});
