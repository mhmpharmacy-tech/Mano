import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import orsBox from '../data/catalog-review/ors-guide-example.json' with { type: 'json' };
import assert from 'node:assert/strict';
import test from 'node:test';
import published from '../data/catalog-review/published-product-photos.json';
import displayRegistry from '../data/catalog-review/normalized-display-photos.json';
import upgrades from '../data/catalog-review/approved-packshot-upgrades.json';
import { approvedFamilyBrowseVisuals, reviewOnlyFamilyVisualKeys } from './familyVisualRegistry.ts';
import { atlasProductPhotoState } from './publicAtlasProduct.ts';
import { ALL_MEDICATIONS } from '../data/contentRepository.ts';
import { medicineGuides, additionalGuideExamples, guidePacks, exactProfilePack, profilePacks, profileGroups, type ProfileGroup } from './medicineGuideVisuals.ts';

test('each guide declares its own forms and only published normalized examples', () => {
  assert.deepEqual(Object.keys(medicineGuides).sort(), ALL_MEDICATIONS.map(m=>m.slug).sort());
  for (const [slug,guide] of Object.entries(medicineGuides)) {
    assert.ok(guide.forms.length);
    const examples = guidePacks(slug);
    const expected = [...Object.values(guide.examples), ...(additionalGuideExamples[slug] ?? []).map(p=>p.key)];
    assert.equal(new Set(expected).size,expected.length);
    assert.deepEqual(examples.map(p=>p.key), expected);
    for (const example of examples) {
      if (slug === 'ors-oral-rehydration') assert.equal(example.path, orsBox.path);
      else assert.match(example.path,/^\/assets\/images\/(normalized-display|packshot-upgrades)\/[a-f0-9]{64}\.webp$/);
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

test('historical alias collisions recover direct packages without equating different strengths or volumes', () => {
  for (const key of ['family:bromhexine-kharazmi-60','variant:var_multi_fefol_kids_immunity']) {
    const direct = published.entries.find(p=>p.productKey===key);
    assert.ok(direct, key);
    assert.equal(exactProfilePack(direct.name)?.key,key);
  }
  const mahbaflu75 = published.entries.find(p=>p.productKey==='family:mahbaflu-75');
  assert.ok(mahbaflu75?.visualKind==='reference_reconstruction');
  assert.equal(exactProfilePack(mahbaflu75.name), undefined, 'Reconstruction cannot become an exact profile photo');
  assert.equal(exactProfilePack('مهبافلو ۳۰ — طرح مرجع کپسول ۳۰ میلی‌گرم'), undefined);
  const updated = approvedFamilyBrowseVisuals.find(p=>p.productKey==='family:mahbaflu-30');
  assert.match(updated?.sourceName ?? '', /۳۰/);
  assert.equal(approvedFamilyBrowseVisuals.filter(p=>p.productKey==='family:mahbaflu-30').length,1);
});

test('unapproved family references never enter the default visual shelf or exact profile picker', () => {
  assert.ok(reviewOnlyFamilyVisualKeys.has('family:asmavit-vitabiotics'));
  assert.ok(reviewOnlyFamilyVisualKeys.has('family:clobiotic-sina-10'));
  assert.ok(approvedFamilyBrowseVisuals.every(p=>!reviewOnlyFamilyVisualKeys.has(p.productKey)));
  const asmavit = atlasProductPhotoState('family:asmavit-vitabiotics');
  assert.ok(asmavit.kind === 'available' && asmavit.entry.representative);
  assert.equal(asmavit.entry.visual.sha256, 'c6b8fdf30839b270cda6f83dec39f3a1506e6e176cef04feb84c942710ae84c4');
  assert.equal(asmavit.entry.visual.clinicalApprovalGranted, false);
  assert.ok(!profilePacks('medicine','کلوبیوتیک سینا — قطره چشمی ۰٫۵٪، ۱۰ میلی‌لیتر').some(p=>p.key==='family:clobiotic-sina-5'));
  for (const group of Object.keys(profileGroups) as ProfileGroup[]) {
    for (const pack of profilePacks(group,'')) assert.ok(published.entries.some(row=>row.productKey===pack.key && row.name===pack.name));
  }
});

test('corrected direct packaging cannot fall back to an older photo in the profile', () => {
  const product = published.entries.find(p=>p.productKey==='base:alhavi-vitokid');
  assert.ok(product);
  const selected = exactProfilePack(product.name);
  if(selected) assert.ok(!selected.path.includes(product.sha256));
});


test('every guide visual exists with its registered display digest, including ORS', () => {
  const all = Object.keys(medicineGuides).flatMap(slug=>guidePacks(slug));
  assert.equal(all.length,17);
  for (const photo of all) {
    const row = displayRegistry.entries.find(r=>r.sourcePath===photo.sourcePath && r.sourceSha256===photo.sourceSha256 && r.displayAllowed);
    const approved = upgrades.entries.find(r=>r.sourcePath===photo.sourcePath && r.sourceSha256===photo.sourceSha256 && r.displayPath===photo.path);
    const digest = photo.key===orsBox.key ? orsBox.displaySha256 : approved?.displaySha256 ?? row?.displaySha256;
    assert.ok(digest,photo.key);
    if (photo.key!==orsBox.key) assert.equal(photo.path,approved?.displayPath ?? row?.displayPath);
    assert.equal(createHash('sha256').update(readFileSync('public'+photo.path)).digest('hex'),digest,photo.key);
  }
});

test('compound subject guides show distinct named examples without broadening formulation filters', () => {
  assert.deepEqual(guidePacks('vitamin-d3-iron-drops','drops').map(p=>p.key), ['base:bsk-liposofer','family:pediabest-d3-30','base:vivakids-ad-drops']);
  assert.deepEqual(guidePacks('antibiotic-suspensions-pediatric','syrup_suspension').map(p=>p.key), ['family:loprax-exir','family:faramox-bd-200','family:zimexir-exir']);
  const azithro = guidePacks('antibiotic-suspensions-pediatric').find(p=>p.key==='family:zimexir-exir');
  assert.match(azithro?.name ?? '', /آزیروسین/);
  assert.equal(exactProfilePack(azithro?.name ?? ''),undefined);
  const steroid=guidePacks('topical-zinc-vs-steroid-cream','topical').find(p=>p.key==='family:hydrocortisone-irandarou-oint-15');
  assert.match(steroid?.caption ?? '', /هشدار/);
  assert.deepEqual(guidePacks('topical-zinc-vs-steroid-cream','drops'),[]);
});
