import test from 'node:test';
import assert from 'node:assert/strict';
import guide from '../data/catalog-review/nonmedicine-text-guide-scope.json';
import reconciliation from '../../docs/review/catalog-photo-discovery/20261214-v112-private-reconciliation.json';
import { nonMedicineTextGuideKeys, nonMedicineTextGuideScope } from './nonMedicineTextGuide.ts';
import { medicineTextGuideScope } from './medicineTextGuide.ts';
import { unifiedProductReview, searchUnifiedProducts, ownerCatalogVisibleProducts } from './unifiedProductReview.ts';

test('48 active non-medicine records reuse live identities and preserve independent review gates', () => {
  const original = JSON.stringify(unifiedProductReview.items);
  assert.equal(guide.scope, 'pharmacist_review_only');
  assert.equal(guide.clinicalApprovalGranted, false);
  assert.equal(guide.photoPublicationGranted, false);
  assert.equal(new Set(guide.productKeys).size, 49);
  assert.deepEqual(new Set(guide.productKeys), new Set(reconciliation.rows.map(r => r.key)));
  const rows = nonMedicineTextGuideScope(ownerCatalogVisibleProducts(unifiedProductReview.items));
  assert.deepEqual(new Set(rows.map(p => p.key)), new Set(nonMedicineTextGuideKeys));
  assert.deepEqual(new Set(nonMedicineTextGuideKeys), new Set(guide.productKeys.filter(k => k !== 'base:nan-al110')));
  assert.equal(rows.length, 48);
  assert.equal(medicineTextGuideScope(rows).length, 0);
  assert.ok(rows.every(p => !p.clinicalApproved && !p.photoApproved && !p.labelVerified));
  assert.equal(JSON.stringify(unifiedProductReview.items), original);
  const medicine = unifiedProductReview.items.find(p => p.group === 'medicine')!;
  assert.deepEqual(nonMedicineTextGuideScope([{ ...medicine, key: guide.productKeys[0] }]), []);
});

test('non-medicine guide keeps category, search and gap filters and unrelated records excluded', () => {
  const all = nonMedicineTextGuideScope(searchUnifiedProducts('', 'all', 'all', 'all'));
  const supplements = nonMedicineTextGuideScope(searchUnifiedProducts('', 'supplement', 'all', 'all'));
  assert.ok(supplements.length > 0 && supplements.length < all.length);
  assert.ok(supplements.every(p => p.group === 'supplement'));
  assert.ok(nonMedicineTextGuideScope(searchUnifiedProducts('بیوگایا', 'all', 'all', 'all')).some(p => p.key === 'base:biogaia-drops'));
  assert.deepEqual(nonMedicineTextGuideScope(searchUnifiedProducts('unmatched-guide-query', 'all', 'all', 'all')), []);
  const missing = nonMedicineTextGuideScope(searchUnifiedProducts('', 'all', 'all', 'all', 'missing_photo'));
  assert.ok(missing.every(p => !p.photoReference));
  const unrelated = unifiedProductReview.items.find(p => !guide.productKeys.includes(p.key))!;
  assert.deepEqual(nonMedicineTextGuideScope([unrelated]), []);
});
