import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AtlasCategoryBrowser } from '../components/AtlasCategoryBrowser.tsx';
import { ATLAS_CATEGORY_SHELVES } from './atlasBrowseTaxonomy.ts';

test('visual browser opens the selected category shelf with accessible controls', () => {
  const html = renderToStaticMarkup(createElement(AtlasCategoryBrowser, {
    selected: 'formula', counts: new Map([['formula', 12]]),
    previews: new Map([['formula', '/example.webp']]), onSelect: () => {},
  }));
  assert.match(html, /مرور تصویری دسته‌ها/);
  assert.match(html, /aria-label="تغذیه و رشد"/);
  assert.match(html, /aria-pressed="true"[^>]*><span[^]*?شیر خشک معمولی/);
  assert.match(html, /src="\/example.webp"/);
  assert.match(html, /۱۲ محصول/);
  assert.equal(ATLAS_CATEGORY_SHELVES.flatMap(s => s.categories).filter(id => id === 'formula').length, 1);
});
