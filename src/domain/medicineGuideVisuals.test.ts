import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_MEDICATIONS } from '../data/contentRepository.ts';
import { medicineGuides, guidePacks, exactProfilePack } from './medicineGuideVisuals.ts';

test('each guide declares its own forms and only published normalized examples', () => {
  assert.deepEqual(Object.keys(medicineGuides).sort(), ALL_MEDICATIONS.map(m=>m.slug).sort());
  for (const [slug,guide] of Object.entries(medicineGuides)) {
    assert.ok(guide.forms.length);
    const examples = guidePacks(slug);
    assert.equal(examples.length,new Set(Object.values(guide.examples)).size);
    for (const example of examples) assert.match(example.path,/^\/assets\/images\/normalized-display\/[a-f0-9]{64}\.webp$/);
  }
});

test('filtering by formulation keeps only the corresponding package', () => {
  assert.equal(guidePacks('acetaminophen-pediatric','drops')[0].key,'family:acetagrophen-drops-100');
  assert.equal(guidePacks('acetaminophen-pediatric','syrup_suspension')[0].key,'family:tylofen-exir');
  assert.equal(guidePacks('saline-nasal-drops-spray','spray')[0].key,'family:rhinop-spray-09');
  assert.deepEqual(guidePacks('ibuprofen-pediatric','drops'),[]);
  assert.deepEqual(guidePacks('ors-oral-rehydration'),[]);
});

test('free text and different strengths cannot select a profile pack', () => {
  const [sample] = guidePacks('ibuprofen-pediatric');
  assert.equal(exactProfilePack(sample.name)?.path,sample.path);
  assert.equal(exactProfilePack('ایبوپروفن'),undefined);
  assert.equal(exactProfilePack(sample.name+' 200'),undefined);
});
