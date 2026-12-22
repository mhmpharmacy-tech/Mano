import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEDICATION_CLINICAL_CATEGORIES,
  resolveAssetProvenance,
  resolveMedicationClinicalCategory,
} from './productDisambiguation.ts';
import {
  getMedscapeReferenceUrl,
  pharmacotherapyKbData,
} from './pharmacotherapyKb.ts';
import { MEDICATIONS_CATALOG } from '../data/medications.ts';

test('resolveAssetProvenance cleanly separates verified packshots, educational illustrations, and pending SKUs', () => {
  const verified = resolveAssetProvenance(
    'supp_iron_sideral',
    '/assets/images/products/sideral-gocce.webp',
  );
  assert.equal(verified.kind, 'VERIFIED_PACKAGING');
  assert.equal(verified.assetId, 'var_iron_sideral');
  assert.equal(resolveAssetProvenance('unknown-product', '/assets/images/products/sideral-gocce.webp').kind, 'PENDING_VERIFICATION');
  assert.equal(resolveAssetProvenance('supp_iron_sideral', '/assets/images/unknown.webp').kind, 'PENDING_VERIFICATION');

  const educational = resolveAssetProvenance(
    'acetaminophen-pediatric',
    '/assets/images/img_med_acetaminophen_ir.jpg',
  );
  assert.equal(educational.kind, 'EDUCATIONAL_ILLUSTRATION');
  assert.doesNotMatch(educational.labelFa, /بسته‌بندی اصلی تأییدشده/);

  const pendingFormula = resolveAssetProvenance('bebelac-3', null);
  assert.equal(pendingFormula.kind, 'PENDING_VERIFICATION');

  const quarantinedFerrofort = resolveAssetProvenance(
    'var_iron_ferrofort',
    '/assets/images/products/ferro-fort-children.webp',
  );
  assert.equal(quarantinedFerrofort.kind, 'PENDING_VERIFICATION');
  assert.match(quarantinedFerrofort.detailFa, /واترمارک/);

  const quarantinedPediabest = resolveAssetProvenance(
    'supp_iron_pediabest',
    '/assets/images/products/pediabest-iron.webp',
  );
  assert.equal(quarantinedPediabest.kind, 'PENDING_VERIFICATION');

  const pendingCatalogSku = resolveAssetProvenance('var_vit_ad_drops', null);
  assert.equal(pendingCatalogSku.kind, 'PENDING_VERIFICATION');

  assert.equal(MEDICATION_CLINICAL_CATEGORIES.length, 7);
  const coveredCats = new Set(
    MEDICATIONS_CATALOG.map((m) => resolveMedicationClinicalCategory(m.categoryFa, m.slug)),
  );
  for (const cat of MEDICATION_CLINICAL_CATEGORIES) {
    if (cat.id !== 'all') {
      assert.ok(coveredCats.has(cat.id), `No medication mapped to clinical category ${cat.id}`);
    }
  }
});

test('Pharmacotherapy KB provides valid Medscape links for all 30 pharmacist drugs while preserving REVIEW_ONLY', () => {
  const kb = pharmacotherapyKbData();
  assert.ok(kb);
  assert.equal(kb.mode, 'REVIEW_ONLY');
  assert.equal(kb.publishToFamilyAllowed, false);
  assert.equal(kb.entries.length, 30);

  for (const entry of kb.entries) {
    const medscapeUrl = getMedscapeReferenceUrl(entry.id);
    assert.ok(
      medscapeUrl && medscapeUrl.startsWith('https://reference.medscape.com/drug/'),
      `Missing valid Medscape URL for ${entry.id}`,
    );
  }
  assert.equal(getMedscapeReferenceUrl('non-existent-drug-id'), null);
});
