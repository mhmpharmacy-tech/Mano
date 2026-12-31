import test from 'node:test';
import assert from 'node:assert/strict';
import { PARENT_HEALTH_ARTICLES } from '../data/parentHealthArticles.ts';
import { ARTICLES_CATALOG } from '../data/articles.ts';
import { ALL_SOURCES } from '../data/sources.ts';
import { articleSeo } from './articleSeo.ts';

test('parent drafts have unique slugs, valid references and review-aware metadata', () => {
  const sources = new Set(ALL_SOURCES.map(source => source.id));
  const slugs = new Set(ARTICLES_CATALOG.map(article => article.slug));
  assert.equal(new Set(PARENT_HEALTH_ARTICLES.map(a => a.slug)).size, PARENT_HEALTH_ARTICLES.length);
  for (const article of PARENT_HEALTH_ARTICLES) {
    assert.ok(article.sourceIds.every(id => sources.has(id)), article.slug);
    assert.ok(article.relatedSlugs.every(slug => slugs.has(slug)), article.slug);
    if (article.reviewStatus !== 'VERIFIED') {
      assert.ok(!slugs.has(article.slug), 'Drafts must stay outside the public catalog');
      assert.equal(articleSeo(article).robots, 'noindex, follow');
    }
    assert.ok(articleSeo(article).description.length <= 160);
  }
});
