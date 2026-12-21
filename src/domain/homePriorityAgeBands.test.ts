import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageBandFromExactMonths } from './homePriority.ts';

test('age band boundaries use the canonical profile identifiers', () => {
  for (const [months, expected] of [
    [0, 'NEWBORN'], [2, 'NEWBORN'], [3, 'INFANT_3_12M'], [11, 'INFANT_3_12M'],
    [12, 'TODDLER_1_3Y'], [35, 'TODDLER_1_3Y'], [36, 'PRESCHOOL_3_6Y'],
    [71, 'PRESCHOOL_3_6Y'], [72, 'SCHOOL_6_12Y'],
  ] as const) assert.equal(ageBandFromExactMonths(months), expected);
});
