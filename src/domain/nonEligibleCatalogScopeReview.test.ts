import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unifiedProductReview } from './unifiedProductReview.ts';
import { ingredientReviewRegistry } from './ingredientClinicalReview.ts';
import storageRegistry from '../data/clinical-rules/catalog-storage-brand-review.json';

type NonEligibleRow = {
  productKey: string;
  group: string;
  sourceStatus: string;
  governanceTrack: string;
  ageRestrictionReviewGate: string;
  legacyGroupNeedsSpecialtyReclassification: boolean;
  clinicalApproved: boolean;
  labelVerified: boolean;
  dose: null;
};

type ScopeReviewDoc = {
  schemaVersion: number;
  mode: string;
  reviewDate: string;
  counts: {
    totalCatalog: number;
    ingredientLinkageEligible: number;
    ingredientLinkageCompleted: number;
    ingredientLinkagePending: number;
    nonEligibleReviewed: number;
    legacySpecialtyFormulasInStandardGroup: number;
    nonEligibleSourceConflicts: number;
    byGroup: Record<string, number>;
    byGovernanceTrack: Record<string, number>;
  };
  conflictReconciliations: {
    fefolKids: {
      productKey: string;
      status: string;
      clinicalApproved: boolean;
      labelVerified: boolean;
      dose: null;
    };
    asmavit: {
      productKey: string;
      currentCatalogGroup: string;
      candidateReclassificationGroup: string;
      status: string;
      clinicalApproved: boolean;
      labelVerified: boolean;
      dose: null;
    };
  };
  lactoseFreeFormulaReconciliation: {
    al110RecordKey: string;
    al110CurrentGroup: string;
    al110NeedsSpecialtyReclassification: boolean;
    nanLfPresentInCatalog: boolean;
    nanLfRecordKey: string;
    otherLactoseFreeFormulaKeys: string[];
    mergeOrSubstitutionAuthorized: boolean;
    clinicalApproved: boolean;
    labelVerified: boolean;
    dose: null;
  };
  iranStorageStatusSummary: {
    provisionalStorageRecords: number;
    iranLeafletVerifiedStorageRecords: number;
    reconstitutionQueueTotal: number;
    reconstitutionWithoutIranManufacturerLeaflet: number;
    clinicalApproved: boolean;
    labelVerified: boolean;
  };
  specializedAgeRestrictionSummary: {
    ingredientProfilesTotal: number;
    ingredientProfilesWithPediatricAgeWarnings: number;
    unresolvedAgeIdentityConflictKeys: string[];
    sleepAndNighttimeBlockedKeys: string[];
    nonEligibleHighRiskAgeGateCounts: Record<string, number>;
    clinicalApproved: boolean;
    labelVerified: boolean;
    dose: null;
  };
  items: NonEligibleRow[];
};

const doc = JSON.parse(
  readFileSync(new URL('../../docs/review/non-eligible-catalog-scope-review-20261204.json', import.meta.url), 'utf8'),
) as ScopeReviewDoc;

const ELIGIBLE_GROUPS = new Set(['medicine', 'supplement', 'cough']);

test('non-eligible scope review reconciles all 139 out-of-scope catalog records without clinical approval', () => {
  assert.equal(doc.schemaVersion, 1);
  assert.equal(doc.mode, 'non_eligible_catalog_scope_review_only');

  const catalog = unifiedProductReview.items;
  const byKey = new Map(catalog.map(item => [item.key, item]));
  const eligible = catalog.filter(item => ELIGIBLE_GROUPS.has(item.group));
  const nonEligible = catalog.filter(item => !ELIGIBLE_GROUPS.has(item.group));
  const linkedKeys = new Set(ingredientReviewRegistry.profiles.flatMap(profile => profile.productKeys));

  assert.equal(doc.counts.totalCatalog, catalog.length);
  assert.equal(doc.counts.ingredientLinkageEligible, eligible.length);
  assert.equal(doc.counts.ingredientLinkageCompleted, linkedKeys.size);
  assert.equal(doc.counts.ingredientLinkagePending, eligible.length - linkedKeys.size);
  assert.equal(doc.counts.nonEligibleReviewed, nonEligible.length);

  assert.equal(new Set(doc.items.map(row => row.productKey)).size, doc.items.length);
  assert.deepEqual(
    doc.items.map(row => row.productKey).sort(),
    nonEligible.map(item => item.key).sort(),
  );

  const byGroup: Record<string, number> = {};
  const byTrack: Record<string, number> = {};
  let legacySpecialtyCount = 0;
  let conflictCount = 0;

  for (const row of doc.items) {
    const item = byKey.get(row.productKey);
    assert.ok(item, row.productKey);
    assert.equal(row.group, item.group, row.productKey);
    assert.equal(row.sourceStatus, item.sourceStatus, row.productKey);
    assert.equal(row.clinicalApproved, false, row.productKey);
    assert.equal(row.labelVerified, false, row.productKey);
    assert.equal(row.dose, null, row.productKey);
    assert.equal(item.clinicalApproved, false, row.productKey);
    assert.equal(item.labelVerified, false, row.productKey);
    assert.ok(row.ageRestrictionReviewGate.trim().length > 0, row.productKey);

    byGroup[row.group] = (byGroup[row.group] ?? 0) + 1;
    byTrack[row.governanceTrack] = (byTrack[row.governanceTrack] ?? 0) + 1;
    if (row.legacyGroupNeedsSpecialtyReclassification) legacySpecialtyCount++;
    if (row.sourceStatus === 'conflict') {
      conflictCount++;
      assert.equal(row.ageRestrictionReviewGate, 'SOURCE_CONFLICT_BLOCKED_PENDING_LABEL', row.productKey);
    }
  }

  assert.deepEqual(doc.counts.byGroup, byGroup);
  assert.deepEqual(doc.counts.byGovernanceTrack, byTrack);
  assert.equal(doc.counts.legacySpecialtyFormulasInStandardGroup, legacySpecialtyCount);
  assert.equal(doc.counts.nonEligibleSourceConflicts, conflictCount);
});

test('Fefol Kids, Asmavit, AL 110 vs NAN LF, Iranian storage and pediatric age gates remain explicit and non-executable', () => {
  const byKey = new Map(unifiedProductReview.items.map(item => [item.key, item]));

  const fefol = byKey.get(doc.conflictReconciliations.fefolKids.productKey);
  assert.ok(fefol);
  assert.equal(fefol.reportedIdentity?.strength, null);
  assert.equal(doc.conflictReconciliations.fefolKids.clinicalApproved, false);
  assert.equal(doc.conflictReconciliations.fefolKids.labelVerified, false);
  assert.equal(doc.conflictReconciliations.fefolKids.dose, null);

  const asmavit = byKey.get(doc.conflictReconciliations.asmavit.productKey);
  assert.ok(asmavit);
  assert.equal(asmavit.group, doc.conflictReconciliations.asmavit.currentCatalogGroup);
  assert.equal(doc.conflictReconciliations.asmavit.clinicalApproved, false);
  assert.equal(doc.conflictReconciliations.asmavit.labelVerified, false);
  assert.equal(doc.conflictReconciliations.asmavit.dose, null);

  const lf = doc.lactoseFreeFormulaReconciliation;
  const al110 = byKey.get(lf.al110RecordKey);
  assert.ok(al110);
  assert.equal(al110.group, lf.al110CurrentGroup);
  const nanLf = byKey.get(lf.nanLfRecordKey);
  assert.equal(lf.nanLfPresentInCatalog, Boolean(nanLf));
  assert.ok(nanLf);
  assert.equal(nanLf.group, 'special_formula');
  assert.notEqual(nanLf.key, al110.key);
  assert.equal(nanLf.clinicalApproved, false);
  assert.equal(nanLf.labelVerified, false);
  const fefolSyrup = byKey.get('family:fefol-kids-immunity-120');
  assert.ok(fefolSyrup);
  assert.notEqual(fefolSyrup.key, fefol.key);
  assert.equal(fefolSyrup.clinicalApproved, false);
  assert.equal(fefolSyrup.labelVerified, false);
  assert.equal(lf.mergeOrSubstitutionAuthorized, false);
  assert.equal(lf.clinicalApproved, false);
  assert.equal(lf.labelVerified, false);
  assert.equal(lf.dose, null);
  for (const key of lf.otherLactoseFreeFormulaKeys) {
    assert.ok(byKey.has(key), key);
  }

  assert.equal(doc.iranStorageStatusSummary.provisionalStorageRecords, storageRegistry.storage.length);
  assert.equal(doc.iranStorageStatusSummary.iranLeafletVerifiedStorageRecords, 0);
  assert.equal(doc.iranStorageStatusSummary.clinicalApproved, false);
  assert.equal(doc.iranStorageStatusSummary.labelVerified, false);

  const age = doc.specializedAgeRestrictionSummary;
  assert.equal(age.ingredientProfilesTotal, ingredientReviewRegistry.profiles.length);
  assert.equal(age.clinicalApproved, false);
  assert.equal(age.labelVerified, false);
  assert.equal(age.dose, null);
  for (const key of age.unresolvedAgeIdentityConflictKeys) {
    assert.ok(storageRegistry.identityConflicts.some(c => c.key === key && c.status === 'unresolved'), key);
  }
  for (const key of age.sleepAndNighttimeBlockedKeys) {
    const product = byKey.get(key);
    assert.ok(product, key);
    assert.equal(product.clinicalApproved, false, key);
  }

  const honeyCount = doc.items.filter(r => r.ageRestrictionReviewGate === 'HONEY_UNDER_12M_BOTULISM_GATE').length;
  const growingUpCount = doc.items.filter(r => r.ageRestrictionReviewGate === 'GROWING_UP_MILK_NOT_INFANT_FORMULA_GATE').length;
  const sunscreenCount = doc.items.filter(r => r.ageRestrictionReviewGate === 'INFANT_UNDER_6M_SUN_AVOIDANCE_GATE').length;
  const specialtyPhysicianCount = doc.items.filter(r => r.ageRestrictionReviewGate === 'PHYSICIAN_AGE_AND_INDICATION_REQUIRED').length;

  assert.equal(age.nonEligibleHighRiskAgeGateCounts.honeyUnder12MonthsBotulismGate, honeyCount);
  assert.equal(age.nonEligibleHighRiskAgeGateCounts.growingUpMilkNotInfantFormulaGate, growingUpCount);
  assert.equal(age.nonEligibleHighRiskAgeGateCounts.sunscreenUnder6MonthsAvoidanceGate, sunscreenCount);
  assert.equal(age.nonEligibleHighRiskAgeGateCounts.specialtyFormulaAndFsmpPhysicianGate, specialtyPhysicianCount);
});
