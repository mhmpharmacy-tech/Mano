import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const intake = JSON.parse(readFileSync(new URL('../../docs/review/catalog-photo-discovery/20261221-babyland-shelf-intake.json', import.meta.url), 'utf8'));

test('shelf intake keeps model candidates distinct and review-only', () => {
  const keys = new Set<string>();
  for (const row of intake.items) {
    if (row.modelCode) {
      const key = row.brand + ':' + row.modelCode;
      assert.ok(!keys.has(key), key);
      keys.add(key);
    }
    assert.equal(row.photoApproved, false);
    assert.equal(row.clinicalApproved, false);
    assert.equal(row.catalogComparison.exactModelFoundInCheckedCatalogs, false);
    if (row.sourceReview.url) assert.equal(new URL(row.sourceReview.url).protocol, 'https:');
    if (row.brandGuide) {
      assert.ok(row.brandGuide.page >= 1 && row.brandGuide.page <= 48);
      assert.equal(row.brandGuide.visualIdentityVerified, false);
    }
  }
  assert.equal(intake.clinicalApprovalGranted, false);
  assert.equal(intake.photoApproved, false);
  assert.equal(intake.reviewSummary.total, intake.items.length);
  assert.equal(intake.reviewSummary.brandGuideCodeMatches, intake.items.filter((r: { brandGuide?: unknown }) => r.brandGuide).length);
});
