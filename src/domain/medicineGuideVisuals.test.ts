import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import orsBox from '../data/catalog-review/ors-guide-example.json' with { type: 'json' };
import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_MEDICATIONS } from '../data/contentRepository.ts';
import { medicineGuides, guidePacks, exactProfilePack, profilePacks, profileGroups, type ProfileGroup } from './medicineGuideVisuals.ts';

test('each guide declares its own forms and only published normalized examples', () => {
  assert.deepEqual(Object.keys(medicineGuides).sort(), ALL_MEDICATIONS.map(m=>m.slug).sort());
  for (const [slug,guide] of Object.entries(medicineGuides)) {
    assert.ok(guide.forms.length);
    const examples = guidePacks(slug);
    assert.equal(examples.length,new Set(Object.values(guide.examples)).size);
    for (const example of examples) {
      if (slug === 'ors-oral-rehydration') assert.equal(example.path, orsBox.path);
      else assert.match(example.path,/^\/assets\/images\/normalized-display\/[a-f0-9]{64}\.webp$/);
    }
  }
});

test('filtering by formulation keeps only the corresponding package', () => {
  assert.equal(guidePacks('acetaminophen-pediatric','drops')[0].key,'family:acetagrophen-drops-100');
  assert.equal(guidePacks('acetaminophen-pediatric','syrup_suspension')[0].key,'family:tylofen-exir');
  assert.equal(guidePacks('saline-nasal-drops-spray','spray')[0].key,'family:rhinop-spray-09');
  assert.deepEqual(guidePacks('ibuprofen-pediatric','drops'),[]);
  assert.deepEqual(guidePacks('ors-oral-rehydration', 'drops'), []);
  assert.equal(guidePacks('ors-oral-rehydration', 'sachet_powder')[0].key, orsBox.key);
});

test('free text and different strengths cannot select a profile pack', () => {
  const [sample] = guidePacks('ibuprofen-pediatric');
  assert.equal(exactProfilePack(sample.name)?.path,sample.path);
  assert.equal(exactProfilePack('ایبوپروفن'),undefined);
  assert.equal(exactProfilePack(sample.name+' 200'),undefined);
});

test('sachet filtering excludes bottles for reconstitution', () => {
  assert.deepEqual(Object.keys(medicineGuides).filter(k => medicineGuides[k].forms.includes('sachet_powder')), ['ors-oral-rehydration']);
  assert.deepEqual(guidePacks('antibiotic-suspensions-pediatric', 'sachet_powder'), []);
  assert.deepEqual(guidePacks('saline-nasal-drops-spray').map(p => p.form), ['drops', 'spray']);
});

test('approved representative resolves only by full display name in the profile', () => {
  const [iron] = guidePacks('vitamin-d3-iron-drops');
  assert.equal(exactProfilePack(iron.name)?.key, 'base:bsk-liposofer');
  assert.equal(exactProfilePack('آهن'), undefined);
});

test('profile search separates groups and retains the exact selected package', () => {
  const results = profilePacks('supplement', 'ليپوزوفر');
  assert.ok(results.length > 1);
  for (const photo of results) assert.equal(exactProfilePack(photo.name)?.key, photo.key);
  assert.deepEqual(profilePacks('medicine', 'لیپوزوفر'), []);
});

test('all selectable packages retain their exact photo through a multiline profile round trip', () => {
  const packs = (Object.keys(profileGroups) as ProfileGroup[]).flatMap(group => profilePacks(group, ''));
  assert.ok(packs.length > 0);
  const saved = JSON.stringify({ currentMedsFa: packs.map(p => p.name).join('\n') });
  const lines: string[] = JSON.parse(saved).currentMedsFa.split(/\r?\n/);
  assert.deepEqual(lines.map(name => exactProfilePack(name)?.key), packs.map(p => p.key));
});

test('ORS identification example retains both source and display and stays out of profile matching', () => {
  const digest = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
  assert.equal(digest(orsBox.sourceArchive), orsBox.sourceSha256);
  assert.equal(digest('public' + orsBox.path), orsBox.displaySha256);
  assert.equal(orsBox.clinicalApprovalGranted, false);
  assert.equal(exactProfilePack(orsBox.name), undefined);
});
