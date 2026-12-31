import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AtlasCategoryBrowser } from '../components/AtlasCategoryBrowser.tsx';
import { ATLAS_CATEGORY_SHELVES } from './atlasBrowseTaxonomy.ts';

test('visual browser opens the selected category shelf with accessible controls', () => {
  const html = renderToStaticMarkup(createElement(AtlasCategoryBrowser, {
    selected: 'formula', counts: new Map([['formula', 12]]), mappedCounts: new Map([['formula', 4]]),
    previews: new Map([['formula', '/example.webp']]), onSelect: () => {},
  }));
  assert.match(html, /مرور تصویری دسته‌ها/);
  assert.match(html, /aria-label="تغذیه و رشد"/);
  assert.match(html, /aria-pressed="true"[^>]*><span[^]*?شیر خشک معمولی/);
  assert.match(html, /src="\/example.webp"/);
  assert.match(html, /۱۲ محصول/);
  assert.equal(ATLAS_CATEGORY_SHELVES.flatMap(s => s.categories).filter(id => id === 'formula').length, 1);
});

test('neutral landing presses only all products; main shelf has a distinct selected state', () => {
  const props = {counts: new Map([['medicine', 12]]), mappedCounts: new Map([['medicine', 4]]), previews: new Map<string,string>(), onSelect: () => {}};
  const neutral = renderToStaticMarkup(createElement(AtlasCategoryBrowser, {...props, selected:''}));
  const shelf = renderToStaticMarkup(createElement(AtlasCategoryBrowser, {...props, selected:'shelf:medicine-supplements'}));
  assert.equal((neutral.match(/aria-pressed="true"/g) ?? []).length, 1);
  assert.equal((shelf.match(/aria-pressed="true"/g) ?? []).length, 1);
  assert.match(neutral, /۴ دارای مرجع تصویری/);
  assert.match(neutral, /نمونه تصویری موجود نیست/);
});
