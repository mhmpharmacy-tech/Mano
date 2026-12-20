import { test } from 'node:test';
import assert from 'node:assert/strict';
import facts from '../data/catalog-review/owner-intake-label-facts.json';
import { atlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';

test('product-specific label notes do not apply outside their exact package key', () => {
  assert.equal(facts.scope, 'label_facts_only_not_clinical_approval');
  assert.equal(new Set(facts.items.map(f => f.key)).size, facts.items.length);
  for (const row of facts.items) {
    assert.ok(atlasOwnerPackageEntry(row.key));
    assert.match(row.sourceUrl, /^https:\/\//);
  }
  const get = (key: string) => facts.items.find(row => row.key === 'pack:' + key)!;
  assert.match(get('vitabiotics-wellbaby-multivitamin-liquid-150').storageFa!, /۸ تا ۱۰ هفته/);
  assert.match(get('vitabiotics-wellkid-multivitamin-liquid-150').storageFa!, /۶ هفته/);
  assert.match(get('bioformula-osteokid-chocolate-200').reviewHoldFa!, /یکسان نیستند/);
  assert.equal(get('biocol-kids-ctr-orange-150').compositionFa.length, 0);
  assert.equal(get('neo-peques-probiotic-eight-vials').storageFa, null);
  assert.ok(get('avival-mirabel-roll-on-40').visibleWarningsFa.some(warning => warning.includes('موضعی')));
  assert.equal(atlasOwnerPackageEntry('pack:eurho-vital-argizink-plus-30')?.market, 'foreign');
});

test('latest split keeps salt, package, and preparation boundaries distinct', () => {
  const by = new Map(facts.items.map(f => [f.key, f]));
  assert.match(by.get('pack:behestan-zinc-gluconate-orange-120')!.compositionFa[0], /روی عنصری.*هر ۵ میلی/);
  assert.match(by.get('pack:vitane-liquid-orange-200')!.compositionFa[2], /نه آهن عنصری/);
  assert.match(by.get('pack:natures-plenty-kids-multi-effervescent-strawberry-20')!.reviewHoldFa!, /اختلاف/);
  const orix = atlasOwnerPackageEntry('pack:hihealth-orix-ors-orange-12');
  assert.equal(orix?.group, 'oral_rehydration');
  assert.equal(orix?.pack, '۱۲ عدد');
  assert.equal(orix?.photo, null);
  assert.match(by.get('pack:hihealth-orix-ors-orange-12')!.reviewHoldFa!, /مقدار آب.*منتشر نمی‌شود/);
  assert.equal(by.get('pack:hihealth-orix-ors-orange-12')!.handlingFa, null);
  assert.match(by.get('pack:barij-appetizer-elephant-120')!.visibleWarningsFa[0], /زیر ۱۲ ماه/);
});
