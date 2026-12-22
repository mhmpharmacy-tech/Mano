import {test} from 'node:test';
import assert from 'node:assert/strict';
import {snapshotWeightGrams,tehranDate,validateCarePatientSnapshot} from './carePatientSnapshot.ts';

const today='2026-12-16';
const snapshot={ageMonths:18,weightGrams:12345,weightDate:'2026-12-15',ageDate:today};
test('exact gram conversion accepts Persian decimals without rounding',()=>{
  assert.equal(snapshotWeightGrams('۱۲٫۳۴۵'),12345);
  assert.equal(snapshotWeightGrams('١٢٫٣٤٥'),12345);
  for(const raw of ['0','12.3456','301','1e2','-1',''])assert.equal(snapshotWeightGrams(raw),null);
});
test('review snapshot validates dates, age and exact liquid review weight',()=>{
  assert.deepEqual(validateCarePatientSnapshot(snapshot,today,'12.345'),snapshot);
  assert.deepEqual(validateCarePatientSnapshot(snapshot,today),snapshot);
  for(const invalid of [{...snapshot,ageMonths:216},{...snapshot,ageMonths:1.5},{...snapshot,weightGrams:0},{...snapshot,weightDate:'2026-02-30'},{...snapshot,ageDate:'2026-12-17'},{...snapshot,extra:true}])assert.equal(validateCarePatientSnapshot(invalid,today),null);
  assert.equal(validateCarePatientSnapshot(snapshot,today,'12.34'),null);
});
test('Tehran calendar changes at the local midnight',()=>{
  assert.equal(tehranDate(new Date('2026-12-15T20:29:59Z')),'2026-12-15');
  assert.equal(tehranDate(new Date('2026-12-15T20:30:00Z')),today);
});
