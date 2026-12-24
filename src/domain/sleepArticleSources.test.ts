import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTICLES_CATALOG } from '../data/articles.ts';
import { ALL_SOURCES } from '../data/sources.ts';

test('safe sleep article cites sleep-specific primary sources', () => {
  const article = ARTICLES_CATALOG.find(item => item.slug === 'safe-sleep-and-routine');
  assert.ok(article);
  const sources = new Map(ALL_SOURCES.map(source => [source.id, source]));
  for (const id of ['cdc_safe_infant_sleep', 'aap_safe_infant_sleep', 'aap_sleep_duration']) {
    assert.ok(article.sourceIds.includes(id), id);
    assert.ok(sources.get(id)?.url?.startsWith('https://'), id);
  }
  assert.equal(new Set(ALL_SOURCES.map(source => source.id)).size, ALL_SOURCES.length);
});
