import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AtlasReferenceProfileSections } from '../components/AtlasReferenceProfileSections.tsx';
import { readFileSync } from 'node:fs';
import { ATLAS_AFTER_OPENING_UNVERIFIED_FA, atlasAfterOpeningDisplayNoteFa } from './catalogReferenceProfiles.ts';

test('Atlas quarantines exactly 246 known Batch F after-opening templates', () => {
  const { profiles } = JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-reference-profiles.json', import.meta.url), 'utf8')) as {
    profiles: Array<{ afterOpeningNoteFa?: string }>;
  };
  const display = profiles.map(row => atlasAfterOpeningDisplayNoteFa(row.afterOpeningNoteFa ?? null));
  assert.equal(display.filter(value => value === ATLAS_AFTER_OPENING_UNVERIFIED_FA).length, 246);
  assert.equal(display.filter((value, i) => value !== null && value === profiles[i].afterOpeningNoteFa).length, 465);
  assert.equal(display.filter(value => value === null).length, 21);

  const exactPackage = 'برچسب همین بسته: اطلاعات تأییدشده برای همین بسته.';
  assert.equal(atlasAfterOpeningDisplayNoteFa(exactPackage), exactPackage);
  assert.equal(atlasAfterOpeningDisplayNoteFa(null), null);
});

test('family Atlas product detail shows an exact-package notice instead of the Batch F formula default', () => {
  const html = renderToStaticMarkup(createElement(AtlasReferenceProfileSections, { productKey: 'base:aptamil-1' }));
  assert.match(html, /مدت و شرایط نگهداری پس از بازشدن یا آماده‌سازی برای همین بسته تأیید نشده است/);
  assert.doesNotMatch(html, /۳ تا ۴ هفته|نه یخچال/);
  assert.match(html, /ماندگاری و نکات پس از بازشدن/);
});
