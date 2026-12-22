import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { atlasProductPhotoState } from './publicAtlasProduct.ts';
import registry from '../data/catalog-review/owner-visual-reference-three.json';

test('owner-approved references remain representative and preserve independent safety gates', () => {
  const cases = [
    ['family:clobiotic-sina-5', 'real_photograph'],
    ['family:mahbaflu-30', 'reference_artwork'],
    ['family:dex-debet-alhavi-120', 'reference_artwork'],
  ];
  for (const [key, origin] of cases) {
    const rows = registry.entries.filter(row => row.productKey === key);
    assert.equal(rows.length, 1);
    const row = rows[0];
    assert.equal(row.ownerVisualApproved, true);
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
    assert.equal('imageOrigin' in row ? row.imageOrigin : undefined, origin);
    const bytes = readFileSync(new URL('../../public' + row.path, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256);
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8L');
    assert.match(row.path, /family-representatives\/[a-f0-9]{64}\.webp$/);
    const state = atlasProductPhotoState(key);
    assert.equal(state.kind, 'available');
    if (state.kind === 'available') assert.equal(state.entry.representative, key !== 'family:dex-debet-alhavi-120');
    if (state.kind === 'available' && key === 'family:dex-debet-alhavi-120') {
      assert.equal(state.entry.visual.visualKind, 'manufacturer_visual');
      assert.equal(state.entry.visual.labelTextVerified, false);
      assert.equal(state.entry.visual.clinicalApprovalGranted, false);
      assert.equal(state.entry.visual.path, '/assets/images/published-products/98d950db4769fd376f44a3ab576c9910003b3196edfd5528c87e58e8dff25d67.jpg');
    }
  }
  assert.equal(atlasProductPhotoState('family:picodrop-nona-15').kind,'missing');
  const pico = registry.entries.find(row => row.productKey === 'family:picodrop-nona-15');
  assert.ok(pico);
  assert.match(pico.limitation, /۳۰ میلی‌لیتری.*۱۵ میلی‌لیتر/);
  const pulmicort=atlasProductPhotoState('family:pulmicort-cobel-neb-025');
  assert.ok(pulmicort.kind==='available' && pulmicort.entry.visual.regionalPhotographicReference);
});

test('owner confirms the two general references without pediatric or clinical approval',()=>{
  for (const key of ['family:alltone-folimax-30','family:vitabiotics-feroglobin-plus-liquid-200']) {
    const row=JSON.parse(readFileSync(new URL('../data/catalog-review/family-representative-visuals.json',import.meta.url),'utf8')).entries.find((r:{productKey:string})=>r.productKey===key);
    assert.ok(row);
    assert.equal(row.ownerVisualApproved,true);
    assert.equal(row.displayScope,'general_reference');
    assert.equal(row.ownerGeneralGalleryAuthorized,true);
    assert.equal(row.clinicalApprovalGranted,false);
    assert.equal(row.labelTextVerified,false);
  }
});
