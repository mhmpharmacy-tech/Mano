import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { resolveAssetProvenance } from '../domain/productDisambiguation.ts';
import { supplementPublishedVisualFor } from '../domain/supplementPublishedVisual.ts';

test('a pinned product reference does not inherit the obsolete photo badge', () => {
  const productId = 'var_iron_ferrofort';
  assert.equal(resolveAssetProvenance(productId).kind, 'PENDING_VERIFICATION');
  const current = supplementPublishedVisualFor(productId);
  assert.ok(current?.caption.includes('تطابق بسته، فرمول و غلظت تأیید نشده است'));
  assert.equal(current?.visual.clinicalApprovalGranted, false);
  const component = readFileSync(new URL('../components/IranianProductVariantsSection.tsx', import.meta.url), 'utf8');
  assert.match(component, /const publishedReference = supplementPublishedVisualFor\(variant.id\);/);
  assert.match(component, /const hasOwnerPhoto = ownerSupplementCardPackshotsFor\(variant.id\)\.some\(photo => photo.primary\);/);
  assert.match(component, /!publishedReference && !hasOwnerPhoto && <span\s+data-testid=\{\x60variant-provenance-/);
});
