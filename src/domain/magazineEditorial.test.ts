import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTICLES_CATALOG } from '../data/articles.ts';
import { selectMagazineSpotlight } from './magazineEditorial.ts';

test('spotlight excludes material awaiting clinical review', () => {
  const pending = { ...ARTICLES_CATALOG[0], reviewStatus: 'NEEDS_CLINICAL_REVIEW' as const };
  const verified = { ...ARTICLES_CATALOG[0], slug: 'reviewed', reviewStatus: 'VERIFIED' as const };
  assert.equal(selectMagazineSpotlight([pending, verified])?.slug, 'reviewed');
  assert.equal(selectMagazineSpotlight([pending]), undefined);
  assert.equal(selectMagazineSpotlight([]), undefined);
});

test('catalog spotlight, when available, is reviewed', () => {
  const selected = selectMagazineSpotlight(ARTICLES_CATALOG);
  if (selected) assert.equal(selected.reviewStatus, 'VERIFIED');
});
