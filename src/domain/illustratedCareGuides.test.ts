import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DIAPER_SITUATIONS, ILLUSTRATED_CARE_GUIDES, IllustratedCareGuides } from '../components/IllustratedCareGuides.tsx';

test('care guides include all requested topics and sources', () => {
  assert.deepEqual(ILLUSTRATED_CARE_GUIDES.map(g => g.id), ['inhaler','spacer','eye-care','nasal-drops','nasal-spray','diaper']);
  for (const guide of ILLUSTRATED_CARE_GUIDES) {
    assert.equal(guide.steps.length, 4);
    assert.ok(guide.note.length > 0);
    assert.ok(guide.steps.every(step => step.title && step.text && step.art));
    assert.ok(guide.sources.every(source => source.url.startsWith('https://')));
  }
  assert.equal(DIAPER_SITUATIONS.length, 5);
});

test('care guides render Persian controls and schematic steps', () => {
  const html = renderToStaticMarkup(createElement(IllustratedCareGuides));
  assert.match(html, /آموزش تصویری برای والدین/);
  assert.match(html, /aria-pressed="true"/);
  assert.equal((html.match(/<svg /g) ?? []).length, 4);
  assert.match(html, /https:\/\/www\.medlineplus\.gov/);
});

test('diaper-only view contains five illustrated situations', () => {
  const html = renderToStaticMarkup(createElement(IllustratedCareGuides, { onlyDiaper: true }));
  assert.equal((html.match(/<details /g) ?? []).length, 5);
  assert.equal((html.match(/<svg /g) ?? []).length, 9);
  assert.match(html, /قرمزی شدید یا زخم/);
});

test('diaper guidance distinguishes possible fungal rash and urgent signs', () => {
  assert.ok(DIAPER_SITUATIONS.some(([title]) => title.includes('چین‌ها')));
  assert.ok(DIAPER_SITUATIONS.some(([title, text]) => title.includes('زخم') && text.includes('۳ ماه')));
});

test('eye guide explains clean application and drop-before-ointment timing', () => {
  const guide = ILLUSTRATED_CARE_GUIDES.find(g => g.id === 'eye-care');
  assert.ok(guide);
  assert.match(guide.steps[1].text, /پلک پایین/);
  assert.match(guide.steps[1].text, /مژه یا پوست نخورد/);
  assert.match(guide.steps[3].text, /ابتدا قطره/);
  assert.match(guide.steps[3].text, /۵ دقیقه/);
  assert.ok(guide.sources.some(source => source.url.includes('moorfields.nhs.uk')));
});
