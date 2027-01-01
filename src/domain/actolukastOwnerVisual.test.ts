import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { atlasProductPhotoState } from './publicAtlasProduct.ts';
import { publishedPackageVisualFor, publishedPackageVisualCaption } from './publishedPackageVisual.ts';

test('owner supplied Actolukast granules remain a labeled nonclinical visual', () => {
  const visual = publishedPackageVisualFor('family', 'actolukast-4-gran');
  assert.ok(visual);
  assert.equal(visual.visualKind, 'reference_reconstruction');
  assert.equal(visual.clinicalApprovalGranted, false);
  assert.doesNotMatch(publishedPackageVisualCaption(visual), /بازسازی/);
  const bytes = readFileSync(new URL('../../public' + visual.path, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), visual.sha256);
  const state = atlasProductPhotoState('family:actolukast-4-gran');
  assert.ok(state.kind === 'available' && !state.entry.representative);
  assert.equal(state.entry.visual.path, visual.path);
});
