import { test } from 'node:test';
import assert from 'node:assert/strict';
import audit from '../data/catalog-review/20261221-reconstruction-authorization.json';
import thymex from '../data/catalog-review/thymex-public-reconstruction.json';

test('owner reconstruction authorization preserves visual-only scope and distinct product keys', () => {
  assert.equal(new Set(audit.entries.map(e => e.productKey)).size, audit.entries.length);
  assert.ok(audit.entries.every(e => e.ownerVisualApproved && !e.clinicalApprovalGranted && !e.labelTextVerified));
  assert.equal(audit.entries.find(e => e.productKey === thymex.productKey)?.disposition, 'supplemental_visual');
  assert.equal(thymex.clinicalApprovalGranted, false);
});
