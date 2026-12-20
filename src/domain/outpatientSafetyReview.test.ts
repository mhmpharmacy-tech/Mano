import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (name: string) => JSON.parse(fs.readFileSync(new URL('../../docs/review/'+name+'.json', import.meta.url), 'utf8'));
test('outpatient review candidates remain isolated and complete', () => {
  const index = read('outpatient-medication-gap-804');
  const first = read('outpatient-clindamycin-safety-cases-804');
  const rest = read('outpatient-remaining-safety-cases-804');
  for (const doc of [index, first, rest]) {
    assert.equal(doc.status, 'REVIEW_ONLY');
    assert.equal(doc.runtimeEnabled, false);
    assert.equal(doc.clinicalApproved, false);
  }
  const ids = [first.drug, ...rest.entries.map((entry: {drug:string}) => entry.drug)];
  assert.equal(new Set(ids).size, 11);
  assert.deepEqual(ids.slice().sort(), index.entries.map((entry: {id:string}) => entry.id).sort());
  const cases = [...first.proposedCases, ...rest.entries.flatMap((entry: {cases: {id:string}[]}) => entry.cases)];
  assert.equal(cases.length, 34);
  assert.equal(new Set(cases.map((entry: {id:string}) => entry.id)).size, 34);
  assert.equal(index.doseCalculationEligible, false);
  assert.equal(first.iranLabelVerified, false);
  for (const entry of [...index.entries, ...rest.entries]) assert.equal(entry.iranLabelVerified, false);
});
