import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { getCatalogReferenceProfile } from './catalogReferenceProfiles.ts';

const display = JSON.parse(readFileSync(new URL('../data/clinical-rules/supplement-counseling-display.json', import.meta.url), 'utf8')) as {
  schemaVersion: number;
  scope: string;
  entries: Record<string, { topic: string; indicationFa: string; timingFa: string; toothFa: string; doseNoteFa: string; sources: string[] }>;
};

test('supplement guidance is educational and contains no executable dose', () => {
  assert.equal(display.schemaVersion, 1);
  assert.equal(display.scope, 'educational_only');
  for (const [key, entry] of Object.entries(display.entries)) {
    assert.match(key, /^(base|family|pack|variant):/);
    for (const field of ['topic', 'indicationFa', 'timingFa', 'toothFa', 'doseNoteFa'] as const) assert.ok(entry[field].trim(), key);
    assert.ok(entry.sources.every(url => url.startsWith('https://')), key);
    assert.ok(!('doseMl' in entry) && !('clinicalApproved' in entry), key);
  }
});

test('held and owner-resolved packages are not overridden', () => {
  for (const key of ['base:eurhovital-ferrokids', 'base:eurhovital-osteo-juice', 'family:alltone-folimax-30']) {
    assert.equal(display.entries[key], undefined, key);
  }
});

test('exact-key guidance is attached only to supplement profiles', () => {
  const key = 'base:bsk-liposofer';
  const profile = getCatalogReferenceProfile(key);
  assert.ok(profile, 'existing product profile');
  assert.equal(profile.group, 'supplement');
  assert.equal(profile.supplementCounseling?.topic, 'iron');
  assert.equal(getCatalogReferenceProfile('missing:product'), null);
});

test('label-grounded entries remain educational only', () => {
  assert.equal(display.entries['pack:biofant-baby-15']?.topic, 'probiotic');
  assert.equal(display.entries['pack:osteo-healthimin-200']?.topic, 'calcium');
  for (const key of ['pack:biofant-baby-15', 'pack:osteo-healthimin-200']) {
    assert.ok(display.entries[key].sources.length > 0);
    assert.ok(!('doseMl' in display.entries[key]));
  }
});

test('remaining products have educational cautions without executable doses', () => {
  for (const [key, topic] of [['pack:simosed-sleep-120', 'sleep'], ['pack:calciren-kharazmi-200', 'calcium'], ['pack:arti-cold-kids-artiman-60', 'herbal']]) {
    assert.equal(display.entries[key]?.topic, topic);
    assert.ok(!('doseMl' in display.entries[key]));
  }
});

test('family-facing iron counseling never provides a numerical dose', () => {
  const ironEntries = Object.entries(display.entries).filter(([, entry]) => entry.topic === 'iron' || entry.topic === 'ironMulti');
  assert.ok(ironEntries.length >= 25, 'iron counseling entries');
  for (const [key, entry] of ironEntries) {
    assert.doesNotMatch(entry.doseNoteFa, /[0-9۰-۹٠-٩]/u, key);
  }
  for (const key of ['base:sanostol-plus-iron', 'base:bsk-liposofer']) {
    const note = getCatalogReferenceProfile(key)?.supplementCounseling?.doseNoteFa ?? '';
    assert.match(note, /آهن المنتال روی همین بسته/);
    assert.match(note, /داروساز/);
  }
});
