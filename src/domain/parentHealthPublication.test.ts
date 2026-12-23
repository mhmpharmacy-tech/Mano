import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTICLES_CATALOG } from '../data/articles.ts';
import { ALL_SOURCES } from '../data/sources.ts';
import { articleSeo } from './articleSeo.ts';

const publishedSlugs = ["antibiotics-child-cold","infant-formula-preparation-storage","air-pollution-children","children-cold-medicine-safety","influenza-children-warning-signs","child-diarrhea-ors","after-child-vaccination-care"];

test('owner-approved parent articles are public with transparent attribution and valid references', () => {
  const sources = new Set(ALL_SOURCES.map(source => source.id));
  const slugs = new Set(ARTICLES_CATALOG.map(article => article.slug));
  for (const slug of publishedSlugs) {
    const matches = ARTICLES_CATALOG.filter(article => article.slug === slug);
    assert.equal(matches.length, 1, slug);
    const article = matches[0];
    assert.equal(article.reviewStatus, 'VERIFIED', slug);
    assert.ok(article.reviewAttributionFa?.includes('مالک'), slug);
    assert.ok(article.sourceIds.length && article.sourceIds.every(id => sources.has(id)), slug);
    assert.ok(article.relatedSlugs.every(id => slugs.has(id)), slug);
    assert.equal(articleSeo(article).robots, null, slug);
  }
});
