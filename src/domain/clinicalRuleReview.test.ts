import assert from 'node:assert/strict';
import test from 'node:test';
import registry from '../data/clinical-rules/fever-rule-review.json';
import {clinicalRuleReviewStatus, validateDraftRuleRegistry, clinicalReviewWorksheet, buildClinicalReviewWorksheetText} from './clinicalRuleReview.ts';

test('all candidate clinical rules are locked and traceable without numeric thresholds', () => {
  assert.equal(validateDraftRuleRegistry(registry), true);
  assert.equal(clinicalRuleReviewStatus().pendingCount, 8);
  assert.equal(clinicalRuleReviewStatus().activeCount, 0);
});
test('tampered, incomplete or prematurely approved registries fail closed', () => {
  for (const edit of [
    {...registry, releaseMode:'ACTIVE'},
    {...registry, rules:[]},
    {...registry,rules:registry.rules.map((r,i)=>i===0?{...r,status:'APPROVED'}:r)},
    {...registry,rules:registry.rules.map((r,i)=>i===0?{...r,thresholds:{value:1}}:r)},
    {...registry,rules:registry.rules.map((r,i)=>i===0?{...r,sourceIds:['missing']}:r)},
    {...registry,rules:registry.rules.map((r,i)=>i===0?{...r,reviewers:[{name:'synthetic'}]}:r)},
    null
  ]) {
    assert.equal(clinicalRuleReviewStatus(edit).mode,'INVALID_REGISTRY');
    assert.equal(clinicalRuleReviewStatus(edit).activeCount,0);
  }
});

test('review worksheet lists every rule, reference and release blocker without approval or patient data', () => {
  const desk = clinicalReviewWorksheet();
  assert.equal(desk?.rules.length,8);
  assert.equal(desk?.revision,registry.revision);
  for (const rule of desk?.rules ?? []) {
    const raw = registry.rules.find(r=>r.id===rule.id)!;
    assert.deepEqual(rule.sources.map(s=>s.id),raw.sourceIds);
    assert.equal(rule.inputsFa.length,raw.requiredInputs.length);
    assert.equal(rule.gapsFa.length,5);
    const draft = buildClinicalReviewWorksheetText(rule.id);
    assert.match(draft ?? '',/NEEDS_CLINICAL_REVIEW/);
    assert.match(draft ?? '',/فعال‌سازی: ممنوع/);
    assert.match(draft ?? '',/بازبین مستقل/);
  }
  assert.equal(buildClinicalReviewWorksheetText('missing'),null);
  assert.equal(clinicalReviewWorksheet({...registry,releaseMode:'ACTIVE'}),null);
});
