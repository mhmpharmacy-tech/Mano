import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { ARTICLES_CATALOG } from '../data/articles.ts';
import { ALL_SOURCES } from '../data/sources.ts';
import { PARENT_ILLUSTRATED_ARTICLES } from '../data/parentIllustratedArticles.ts';
import { IllustratedCareGuides } from '../components/IllustratedCareGuides.tsx';

test('approved general caregiver guides are public once, with sources and distinct illustrations', () => {
  assert.equal(PARENT_ILLUSTRATED_ARTICLES.length, 5);
  const sources = new Set(ALL_SOURCES.map(s => s.id));
  for (const article of PARENT_ILLUSTRATED_ARTICLES) {
    assert.equal(ARTICLES_CATALOG.filter(a => a.slug === article.slug).length, 1);
    assert.equal(article.reviewStatus, 'VERIFIED');
    assert.ok(article.sourceIds.every(id => sources.has(id)));
    assert.ok(article.redFlagsBoxFa.length);
    const svg = readFileSync('public/assets/education/' + article.illustrationGuideId + '.svg', 'utf8');
    assert.equal((svg.match(/<svg /g) ?? []).length, 5);
    const html = renderToStaticMarkup(createElement(IllustratedCareGuides, { guideId: article.illustrationGuideId }));
    assert.ok((html.match(/<svg /g) ?? []).length >= 4);
  }
});
