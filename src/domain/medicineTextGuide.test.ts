import test from 'node:test';
import assert from 'node:assert/strict';
import guide from '../data/catalog-review/medicine-text-guide-scope.json';
import { medicineTextGuideGroups, medicineTextGuideScope } from './medicineTextGuide.ts';
import { unifiedProductReview, searchUnifiedProducts, ownerCatalogVisibleProducts } from './unifiedProductReview.ts';

test('private text-first guide preserves exact snapshot and independent review gates', () => {
 assert.equal(guide.scope, 'pharmacist_review_only');
 assert.equal(guide.clinicalApprovalGranted, false);
 assert.equal(guide.photoPublicationGranted, false);
 assert.equal(medicineTextGuideGroups.length, 63);
 const keys = medicineTextGuideGroups.flatMap(group => {
  assert.ok(group.memberKeys.includes(group.representativeKey));
  return group.memberKeys;
 });
 assert.equal(keys.length, 146);
 assert.equal(new Set(keys).size, 146);
 const rows = medicineTextGuideScope(ownerCatalogVisibleProducts(unifiedProductReview.items));
 assert.ok(keys.includes('family:tobradex-reza-5')); // Historical review snapshot remains intact.
 assert.equal(rows.length,137);
 assert.deepEqual(new Set(rows.map(p => p.key)), new Set(keys.filter(key => key !== 'family:tobradex-reza-5' && key !== 'family:famotidine-shayegan' && !['family:flutizox-jaber-mdi-50','family:carbomer-sina-gel-10','family:picolaxin-behsa-15','family:picodrop-nona-15','family:oseltamivir-mahhakim-60','family:acetaminophen-daroupakhsh-rectal-325','family:salbutamol-daroupakhsh-120'].includes(key))));
 assert.ok(!rows.some(p => p.key === 'family:tobradex-reza-5'));
 assert.ok(rows.every(p => (p.group === 'medicine' || p.group === 'cough') && !p.clinicalApproved && !p.photoApproved && !p.labelVerified));
 assert.ok(rows.every(p => p === rows.find(q => q.key === p.key)));
});

test('guide scope composes with existing search, category and empty-result filters', () => {
 const all = medicineTextGuideScope(searchUnifiedProducts('', 'all', 'all', 'all'));
 const cough = medicineTextGuideScope(searchUnifiedProducts('', 'cough', 'all', 'all'));
 assert.ok(cough.length > 0 && cough.length < all.length);
 assert.ok(cough.every(p => p.group === 'cough'));
 assert.ok(medicineTextGuideScope(searchUnifiedProducts('125', 'medicine', 'all', 'all')).some(p => p.key === 'family:amorax-dana-125'));
 assert.deepEqual(medicineTextGuideScope(searchUnifiedProducts('unmatched-guide-query', 'all', 'all', 'all')), []);
});
