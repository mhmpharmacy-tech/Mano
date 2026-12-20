import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import crosswalk from '../data/catalog-review/atlas-family-visual-crosswalk.json';
import { atlasProductPhotoState, findActiveAtlasProduct, findPublicAtlasProduct } from './publicAtlasProduct.ts';
import { compareAtlasField } from './atlasComparison.ts';

test('family references retain exact identity evidence and existing source bytes', () => {
  assert.equal(crosswalk.scope, 'family_visual_reference_only');
  assert.equal(crosswalk.clinicalApprovalGranted, false);
  assert.equal(crosswalk.labelTextVerified, false);
  assert.equal(new Set(crosswalk.entries.map(row => row.targetKey)).size, crosswalk.entries.length);
  for (const row of crosswalk.entries) {
    const target = findActiveAtlasProduct(row.targetKey);
    const source = findPublicAtlasProduct(row.sourceKey);
    assert.equal(target?.group, 'medicine', row.targetKey);
    assert.ok(source && !source.representative && !source.visual.identityConflictReferenceOnly, row.sourceKey);
    assert.equal(source.visual.path, row.sourcePath);
    for (const [i, field] of (['active','form','strength'] as const).entries()) {
      assert.equal(compareAtlasField(target?.reportedIdentity?.[field], row.identity[i]), 'same_text', row.targetKey);
      assert.equal(compareAtlasField(source.product.reportedIdentity?.[field], row.identity[i]), 'same_text', row.sourceKey);
    }
    const asset = readFileSync(fileURLToPath(new URL('../../public' + row.sourcePath, import.meta.url)));
    assert.equal(createHash('sha256').update(asset).digest('hex'), row.sourceSha256);
    const state = atlasProductPhotoState(row.targetKey);
    assert.ok(state.kind === 'available' && state.entry.representative && state.entry.familyIdentityReference, row.targetKey);
    assert.equal(findPublicAtlasProduct(row.targetKey), undefined, 'Family references never become exact-package images');
  }
});
