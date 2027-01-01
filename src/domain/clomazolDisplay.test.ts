import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { clomazolKey, clomazolDisplay } from './clomazolDisplay.ts';
import { atlasProductPhotoState } from './publicAtlasProduct.ts';
import { approvedFamilyBrowseVisuals, resolvedFamilyVisuals } from './familyVisualRegistry.ts';

test('approved Clomazol art is scoped to the Tehran Chemie 1% 15g card, never Pars Darou', () => {
  const prior = resolvedFamilyVisuals.find(r => r.productKey === clomazolKey);
  assert.ok(prior);
  assert.equal(clomazolDisplay('family:clotrimazole-parsdaru-cream-15', prior), undefined);
  assert.equal(clomazolDisplay(clomazolKey, {...prior, sha256:'0'.repeat(64)}), undefined);
  const state = atlasProductPhotoState(clomazolKey);
  assert.ok(state.kind === 'available');
  assert.equal(state.entry.visual.path, '/assets/images/packshot-upgrades/e25286f35b89dfaf58a924ebcc532fc4b0e5480e5efc73861ce5b6c2fbab779a.webp');
  assert.equal(state.entry.visual.labelTextVerified, false);
  assert.equal(state.entry.visual.clinicalApprovalGranted, false);
  assert.equal(approvedFamilyBrowseVisuals.find(r => r.productKey === clomazolKey)?.path, state.entry.visual.path);
  const other = atlasProductPhotoState('family:clotrimazole-parsdaru-cream-15');
  if (other.kind === 'available') assert.notEqual(other.entry.visual.path, state.entry.visual.path);
  const bytes = readFileSync(new URL('../../public' + state.entry.visual.path, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), 'e25286f35b89dfaf58a924ebcc532fc4b0e5480e5efc73861ce5b6c2fbab779a');
});
