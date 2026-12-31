import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, access } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { buildArticlePages, publicOrigin, publishedArticles } from '../scripts/build-article-pages.mjs';

const article = {
  slug: 'sample', titleFa: '<عنوان>', subtitleFa: 'خلاصه', categoryFa: 'سلامت',
  ageRelevanceFa: 'کودکان', keyTakeawaysFa: ['نکته'], caregiverMistakesFa: [],
  sections: [{ headingFa: 'بخش', bodyFa: 'متن' }], redFlagsBoxFa: [],
  sourceIds: ['source'], lastReviewedFa: 'بازبینی', reviewStatus: 'VERIFIED',
};

test('only reviewed articles receive crawlable pages and sitemap entries', async () => {
  const outputDir = await mkdtemp(path.join(os.tmpdir(), 'mano-articles-'));
  try {
    const count = await buildArticlePages({ outputDir, origin: 'https://example.org',
      articles: [article, { ...article, slug: 'draft', reviewStatus: 'NEEDS_CLINICAL_REVIEW' }],
      sources: [{ id: 'source', titleFa: 'منبع', organization: 'WHO', url: 'https://www.who.int/' }] });
    assert.equal(count, 1);
    const html = await readFile(path.join(outputDir, 'magazine/sample/index.html'), 'utf8');
    assert.match(html, /&lt;عنوان&gt;/);
    assert.match(html, /rel="canonical" href="https:\/\/example.org\/magazine\/sample\/"/);
    assert.match(html, /https:\/\/www.who.int\//);
    const sitemap = await readFile(path.join(outputDir, 'sitemap.xml'), 'utf8');
    assert.match(sitemap, /\/magazine\/sample\//);
    assert.doesNotMatch(sitemap, /draft/);
    await assert.rejects(access(path.join(outputDir, 'magazine/draft/index.html')));
  } finally { await rm(outputDir, { recursive: true, force: true }); }
});

test('reject unsafe origins and duplicate or unsafe published slugs', () => {
  for (const origin of ['http://example.org', 'https://example.org/path', 'https://user@example.org']) {
    assert.throws(() => publicOrigin(origin));
  }
  assert.throws(() => publishedArticles([article, article]));
  assert.throws(() => publishedArticles([{ ...article, slug: '../private' }]));
});

test('illustrated caregiver pages include only known schematic assets', async () => {
  const { ARTICLES_CATALOG } = await import('../src/data/articles.ts');
  const { ALL_SOURCES } = await import('../src/data/sources.ts');
  const { renderArticle } = await import('../scripts/build-article-pages.mjs');
  const guides = ARTICLES_CATALOG.filter(a => a.illustrationGuideId);
  assert.equal(guides.length, 5);
  for (const article of guides) {
    const html = renderArticle(article, ALL_SOURCES, 'https://example.org');
    assert.ok(html.includes('/assets/education/' + article.illustrationGuideId + '.svg'));
    assert.match(html, /<figcaption>/);
  }
});
