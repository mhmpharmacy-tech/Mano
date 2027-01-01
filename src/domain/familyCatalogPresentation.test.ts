import test from 'node:test';
import assert from 'node:assert/strict';
import { familyGuidanceRows } from '../components/FamilyProductFacts.tsx';
import { toggleAtlasSelection } from './atlasComparison.ts';

test('unknown products have no inferred family guidance', () => {
  assert.deepEqual(familyGuidanceRows('missing:family-product'), []);
});

test('held storage guidance remains restricted in family comparison', () => {
  const rows = familyGuidanceRows('base:vitabiotics-osteocare');
  assert.ok(rows.length > 0);
  assert.match(rows.find(row => row.label === 'نگهداری')?.value ?? '', /تأیید نشده/);
  assert.match(rows.find(row => row.label === 'پس از بازکردن یا آماده‌سازی')?.value ?? '', /تأیید نشده/);
});

test('family comparison rejects unrelated groups and identification-only records', () => {
  const first: { key: string; group: string; packageIdentificationOnly?: boolean } = { key: 'one', group: 'medicine' };
  assert.deepEqual(toggleAtlasSelection([first], { key: 'two', group: 'supplement' }, 'medicine'), [first]);
  assert.deepEqual(toggleAtlasSelection([first], { key: 'three', group: 'medicine', packageIdentificationOnly: true }), [first]);
});

test('family comparison allows removing a selected product and caps selection at four', () => {
  const selected = ['a', 'b', 'c', 'd'].map(key => ({ key, group: 'medicine' }));
  assert.deepEqual(toggleAtlasSelection(selected, selected[0]), selected.slice(1));
  assert.deepEqual(toggleAtlasSelection(selected, { key: 'e', group: 'medicine' }), selected);
});

test('different strengths remain distinct in a family comparison', async () => {
  const { compareAtlasField } = await import('./atlasComparison.ts');
  assert.equal(compareAtlasField('120 mg/5 mL', '60 mg/5 mL'), 'different_text');
  assert.equal(compareAtlasField(null, '120 mg/5 mL'), 'unknown');
});

test('shared criteria leave unknown products unverified', async () => {
  const { productCriteria } = await import('../components/ProductCriteria.tsx');
  assert.deepEqual(productCriteria('missing:family-product', 0), [['وضعیت', 'برای این بسته تأیید نشده']]);
});

test('shared storage criterion respects package holds', async () => {
  const { productCriteria } = await import('../components/ProductCriteria.tsx');
  assert.match(String(productCriteria('base:vitabiotics-osteocare', 4)), /تأیید نشده|داروساز/);
});
