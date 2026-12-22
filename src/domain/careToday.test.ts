import { test } from 'node:test';
import assert from 'node:assert/strict';
import { careToday } from './careToday.ts';

const plan = {version:'daily-check-v1',zone:'Asia/Tehran',startDate:'2026-12-16',endDate:'2026-12-17',times:['20:00','08:00']};

test('Tehran midnight and inclusive dates determine the displayed checks', () => {
  assert.deepEqual(careToday(plan,new Date('2026-12-15T20:29:59Z')), {date:'2026-12-15',state:'before',times:[]});
  assert.deepEqual(careToday(plan,new Date('2026-12-15T20:30:00Z')), {date:'2026-12-16',state:'today',times:['08:00','20:00']});
  assert.equal(careToday(plan,new Date('2026-12-17T20:29:59Z'))?.state,'today');
  assert.deepEqual(careToday(plan,new Date('2026-12-17T20:30:00Z')), {date:'2026-12-18',state:'after',times:[]});
  assert.deepEqual(plan.times,['20:00','08:00']);
});

test('invalid or unsupported reminder plans do not produce checks', () => {
  for (const invalid of [
    {...plan,zone:'UTC'}, {...plan,version:'unknown'}, {...plan,startDate:'2026-02-30'},
    {...plan,endDate:'2027-03-01'}, {...plan,endDate:'2026-12-15'}, {...plan,times:[]},
    {...plan,times:['08:00','08:00']}, {...plan,times:['24:00']},
  ]) assert.equal(careToday(invalid,new Date('2026-12-16T12:00:00Z')),null);
  assert.equal(careToday(plan,new Date('invalid')),null);
});
