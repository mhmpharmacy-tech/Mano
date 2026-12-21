import { describe, it, expect } from 'vitest';
import audit from '../data/catalog-review/20261221-reconstruction-authorization.json';
import thymex from '../data/catalog-review/thymex-public-reconstruction.json';
describe('owner reconstruction authorization', () => {
  it('preserves visual-only approval and distinct product keys', () => {
    expect(new Set(audit.entries.map(e => e.productKey)).size).toBe(audit.entries.length);
    expect(audit.entries.every(e => e.ownerVisualApproved && !e.clinicalApprovalGranted && !e.labelTextVerified)).toBe(true);
    expect(audit.entries.find(e => e.productKey === thymex.productKey)?.disposition).toBe('supplemental_visual');
    expect(thymex.clinicalApprovalGranted).toBe(false);
  });
});
