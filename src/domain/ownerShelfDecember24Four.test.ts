import test from 'node:test';
import assert from 'node:assert/strict';
import { atlasShelfPackageEntries } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates } from './publicAtlasProduct.ts';
import notes from '../data/catalog-review/owner-intake-label-facts.json';
test('four checked shelf packs remain exact and visual-only', () => {
  for (const [slug, group, pack] of [["thymian-mina-120ml","cough","۱۲۰ میلی‌لیتر"],["behestamol-behestan-100mgml-15ml","medicine","۱۵ میلی‌لیتر"],["najo-tears-gel-5g","medicine","۵ گرم"],["najo-tears-gel-10g","medicine","۱۰ گرم"]]) {
    const key = 'pack:' + slug;
    const r = atlasShelfPackageEntries.find(item => item.key === key);
    assert.ok(r?.photo, key);
    assert.equal(r.group, group);
    assert.equal(r.pack, pack);
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.ok(!findLensLabelCandidates(r.nameEn).candidates.some(p => p.product.key === key));
    const label = notes.items.find(x => x.key === key);
    assert.ok(label);
    assert.equal(label.labelPopulationFa, null);
    assert.equal(label.handlingFa, null);
    if (slug.includes('najo')) {
      assert.equal(label.compositionFa.length, 0);
      assert.match(label.storageFa ?? '', /۱۴ روز پس از اولین بازکردن/);
      assert.match(label.storageFa ?? '', /طبق گزارش داروساز/);
      assert.match(label.storageFa ?? '', /دمای نگهداری در این بررسی تأیید نشده/);
    } else {
      assert.equal(label.storageFa, null);
    }
  }
  assert.ok(findActiveAtlasProduct('family:allegrax-omid-100'));
  assert.ok(!atlasShelfPackageEntries.some(x => x.key.includes('allegrax-omid')));
});
