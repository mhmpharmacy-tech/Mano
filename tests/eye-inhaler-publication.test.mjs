import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTICLES_CATALOG } from '../src/data/articles.ts';
import { ALL_SOURCES } from '../src/data/sources.ts';
import { publishedArticles } from '../scripts/build-article-pages.mjs';

test('eye and inhaler guides are public with unique sourced identities', () => {
  const slugs = ['child-eye-drops-how-to', 'child-eye-ointment-drops-order', 'artificial-tears-child-safety', 'child-fluticasone-inhaler-technique'];
  const published = publishedArticles(ARTICLES_CATALOG);
  const sources = new Set(ALL_SOURCES.map(s => s.id));
  assert.equal(sources.size, ALL_SOURCES.length);
  for (const slug of slugs) {
    const matches = published.filter(a => a.slug === slug);
    assert.equal(matches.length, 1, slug);
    assert.ok(matches[0].sourceIds.length > 0);
    for (const id of matches[0].sourceIds) assert.ok(sources.has(id), id);
  }
});
