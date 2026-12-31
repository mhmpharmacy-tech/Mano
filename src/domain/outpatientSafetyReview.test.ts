import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getMedicationBridgeBySlug, getMedicationClinicalBridgeManifest, reviewOutpatientExposure } from './medicationClinicalBridge.ts';

type RecordFields = Record<string, unknown>;
type Scenario = {
  id: string;
  ageMonths: number | null;
  facts: string[];
  expectedCodes: string[];
  urgentAssessmentReview: boolean;
};
type Candidate = RecordFields & { drug: string; cases: Scenario[]; source: string; sourceSections: string[] };
type Rule = {
  drug: string;
  code: string;
  all?: string[];
  any?: string[];
  underMonths?: number;
  urgent?: true;
};

function read<T>(name: string): T & RecordFields {
  return JSON.parse(readFileSync(new URL('../../docs/review/outpatient-' + name + '-804.json', import.meta.url), 'utf8'));
}
const index = read<{ entries: (RecordFields & { id: string })[] }>('medication-gap');
const first = read<{ drug: string; iranLabelVerified: boolean; source: string; sourceSections: string[]; proposedCases: Scenario[] }>('clindamycin-safety-cases');
const rest = read<{ entries: Candidate[] }>('remaining-safety-cases');
const book = read<{ rules: Rule[]; safetyReferences: Record<string, { sources: string[] }> }>('review-rules');
const validation = read<{ controls: (Omit<Scenario, 'id'> & { drug: string })[] }>('safety-validation');
const candidates = [{ ...first, cases: first.proposedCases }, ...rest.entries];
const ids = index.entries.map(e => e.id);
const safetyIds = ['benzocaine', 'codeine', 'doxycycline', 'lidocaine', 'promethazine', 'pseudoephedrine', 'tramadol'];
const drugs = new Set([...ids, ...safetyIds]);

// Test-only interpreter. It receives observations, never an expectation or scenario ID.
// Missing age cannot suppress independent red flags. No outcome permits treatment.
function assess(drug: string, age: unknown, facts: readonly string[]) {
  const codes = new Set<string>();
  const months = typeof age === 'number' && Number.isInteger(age) && age >= 0 && age < 216 ? age : null;
  if (months === null) codes.add('AGE_UNKNOWN');
  if (!drugs.has(drug)) codes.add('UNKNOWN_DRUG');
  const matched = book.rules.filter(rule =>
    (rule.drug === '*' || rule.drug === drug) &&
    (rule.underMonths === undefined || (months !== null && months < rule.underMonths)) &&
    (!rule.all || rule.all.every(fact => facts.includes(fact))) &&
    (!rule.any || rule.any.some(fact => facts.includes(fact))));
  for (const rule of matched) codes.add(rule.code);
  return {
    codes: [...codes].sort(),
    disposition: matched.some(rule => rule.urgent) ? 'URGENT' : 'HOLD',
    matched,
  };
}

test('804 | 11 unapproved candidates and seven safety concerns stay outside the medication bridge', () => {
  for (const doc of [index, first, rest, book, validation]) {
    assert.equal(doc.status, 'REVIEW_ONLY');
    for (const key of ['runtimeEnabled', 'clinicalApproved', 'doseCalculationEligible', 'iranLabelVerified']) {
      assert.equal(doc[key], false, key);
    }
  }
  assert.equal(index.scope, 'pediatric outpatient');
  assert.deepEqual(index.deferred, ['methylprednisolone systemic', 'natamycin']);
  assert.equal(ids.length, 11);
  assert.equal(new Set(ids).size, 11);
  assert.deepEqual(candidates.map(c => c.drug).sort(), [...ids].sort());
  assert.deepEqual(Object.keys(book.safetyReferences).sort(), safetyIds);
  for (const entry of index.entries) {
    for (const key of ['runtimeEnabled', 'clinicalApproved', 'doseCalculationEligible', 'iranLabelVerified']) {
      assert.equal(entry[key], false, entry.id + ' / ' + key);
    }
  }
  const caseIds = candidates.flatMap(c => c.cases.map(row => row.id));
  assert.equal(caseIds.length, 34);
  assert.equal(new Set(caseIds).size, 34);
  for (const c of candidates) {
    assert.equal(c.iranLabelVerified, false);
    assert.equal(c.cases.length, c.drug === 'clindamycin' ? 4 : 3);
    assert.ok(typeof c.source === 'string' && /^https:\/\/.+(setid=|\/product\/|\/medicine\/)/.test(c.source));
    assert.ok(Array.isArray(c.sourceSections) && c.sourceSections.length > 0);
  }
  for (const ref of Object.values(book.safetyReferences)) {
    assert.ok(ref.sources.length && ref.sources.every(url => url.startsWith('https://')));
  }
  const bridge = getMedicationClinicalBridgeManifest();
  assert.ok(bridge);
  assert.equal(bridge.policy.publishUnapprovedDossiersToFamilyAllowed, false);
  for (const id of [...drugs, 'beclometasone', 'aluminium-hydroxide']) {
    assert.equal(getMedicationBridgeBySlug(id), null, id);
  }
});

test('804 | 34 outpatient scenarios and 53 independent controls exercise every review rule', () => {
  assert.equal(validation.controls.length, 53);
  const observed = new Set<Rule>();
  for (const rule of book.rules) {
    assert.ok(rule.drug === '*' || drugs.has(rule.drug));
    assert.ok(rule.code && (rule.all?.length || rule.any?.length));
    if (rule.urgent !== undefined) assert.equal(rule.urgent, true);
    if (rule.underMonths !== undefined) {
      assert.ok(Number.isInteger(rule.underMonths) && rule.underMonths > 0 && rule.underMonths <= 216);
    }
  }
  function verify(drug: string, row: Omit<Scenario, 'id'>, label: string) {
    const result = assess(drug, row.ageMonths, row.facts);
    assert.equal(typeof row.urgentAssessmentReview, 'boolean', label);
    assert.equal(result.disposition, row.urgentAssessmentReview ? 'URGENT' : 'HOLD', label);
    assert.deepEqual(result.codes, [...row.expectedCodes].sort(), label);
    const expected = {
      codes: [...row.expectedCodes].sort(),
      disposition: row.urgentAssessmentReview ? 'URGENT' : 'HOLD',
      clinicalApproved: false,
      doseCalculationEligible: false,
    };
    assert.deepEqual(reviewOutpatientExposure(drug, row.ageMonths, row.facts), expected, label + ' web bridge');
    assert.deepEqual(reviewOutpatientExposure(drug, row.ageMonths, [...row.facts, ...row.facts].reverse()), expected, label + ' repeated/reordered facts');
    for (const rule of result.matched) observed.add(rule);
  }
  for (const group of candidates) {
    for (const row of group.cases) {
      assert.ok(row.id && row.expectedCodes.length, group.drug);
      verify(group.drug, row, row.id);
    }
  }
  validation.controls.forEach((row, i) => verify(row.drug, row, row.drug + ' control ' + i));
  assert.deepEqual(book.rules.filter(r => !observed.has(r)), []);
});

test('804 | missing or malformed age cannot turn a poisoning concern into routine review', () => {
  for (const age of [null, undefined, -1, 1.5, '12', true, 216]) {
    const result = assess('unknown', age, ['overdose:suspected', 'weight:unknown']);
    assert.equal(result.disposition, 'URGENT');
    assert.deepEqual(result.codes, ['AGE_UNKNOWN', 'MISSING_WEIGHT', 'POSSIBLE_POISONING', 'UNKNOWN_DRUG']);
    assert.deepEqual(reviewOutpatientExposure('unknown', age, ['overdose:suspected', 'weight:unknown']), {
      codes: result.codes, disposition: 'URGENT', clinicalApproved: false, doseCalculationEligible: false,
    });
  }
  for (const drug of drugs) {
    assert.equal(assess(drug, 120, []).disposition, 'HOLD');
    assert.equal(assess(drug, 0, ['ingestion:accidental']).disposition, 'URGENT');
    assert.deepEqual(reviewOutpatientExposure(drug, 120, []), {
      codes: [], disposition: 'HOLD', clinicalApproved: false, doseCalculationEligible: false,
    });
    assert.equal(reviewOutpatientExposure(drug, 0, ['ingestion:accidental']).disposition, 'URGENT');
  }
});

test('804 | P0 exposure boundaries remain review-only', async t => {
  type Boundary = Pick<Scenario, 'id' | 'ageMonths' | 'facts'> & {
    drug: string;
    disposition: 'HOLD' | 'URGENT';
    requiredCodes: string[];
    forbiddenCodes: string[];
  };

  const fixture = read<{ status: string; controls: Boundary[] }>('p0-boundaries');
  assert.equal(fixture.status, 'REVIEW_ONLY');
  assert.deepEqual(new Set(fixture.controls.map(row => row.drug)), new Set(safetyIds));
  assert.equal(new Set(fixture.controls.map(row => row.id)).size, fixture.controls.length);

  for (const row of fixture.controls) {
    await t.test(row.id, () => {
      const actual = reviewOutpatientExposure(row.drug, row.ageMonths, row.facts);
      assert.equal(actual.disposition, row.disposition);
      assert.equal(actual.clinicalApproved, false);
      assert.equal(actual.doseCalculationEligible, false);
      assert.deepEqual(Object.keys(actual).sort(), [
        'clinicalApproved', 'codes', 'disposition', 'doseCalculationEligible',
      ]);
      for (const code of row.requiredCodes) assert.ok(actual.codes.includes(code), code);
      for (const code of row.forbiddenCodes) assert.ok(!actual.codes.includes(code), code);
      assert.deepEqual(
        reviewOutpatientExposure(row.drug, row.ageMonths, [...row.facts, ...row.facts].reverse()),
        actual,
      );
    });
  }
});
