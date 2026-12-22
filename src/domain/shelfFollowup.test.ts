import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct } from './publicAtlasProduct.ts';

const registry = JSON.parse(readFileSync('src/data/catalog-review/20261221-shelf-followup.json', 'utf8'));
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

test('shelf follow-up preserves sources and distinguishes missing imagery', () => {
  assert.equal(registry.clinicalApprovalGranted, false);
  assert.equal(registry.labelTextVerified, false);
  const itemKeys: string[] = registry.items.map((row: { key: string }) => row.key);
  const visualKeys: string[] = registry.visuals.map((row: { productKey: string }) => row.productKey);
  const excludedKeys: string[] = registry.excludedFromPediatricIntake.map((row: { key: string }) => row.key);
  assert.equal(new Set(itemKeys).size, itemKeys.length, 'duplicate shelf product');
  assert.equal(new Set(visualKeys).size, visualKeys.length, 'duplicate shelf visual');
  assert.equal(new Set(excludedKeys).size, excludedKeys.length, 'duplicate exclusion');
  for (const key of ["pack:shelf-peponen-zardband-30","pack:shelf-mucolin-toliddaru-8-tablet","pack:shelf-firooz-nappy-liners-50","pack:shelf-firooz-lilium-breast-pump","pack:shelf-wee-care-u201-spoon-fork","pack:shelf-wee-care-p110-pacifier-holder","pack:shelf-wee-care-807-scissors-nail-file"]) {
    assert.ok(itemKeys.includes(key), 'missing previously registered shelf product: ' + key);
  }
  for (const key of ["pack:shelf-peponen-zardband-30","pack:shelf-firooz-nappy-liners-50","pack:shelf-firooz-lilium-breast-pump","pack:shelf-wee-care-u201-spoon-fork","pack:shelf-wee-care-p110-pacifier-holder","pack:shelf-wee-care-807-scissors-nail-file"]) {
    assert.ok(visualKeys.includes(key), 'missing previously registered shelf image: ' + key);
  }
  for (const key of ["pack:shelf-urtica-zb-250","pack:shelf-vitagnus-pursina-30","pack:shelf-shirafza-goldaru-30"]) {
    assert.ok(excludedKeys.includes(key), 'missing pediatric exclusion: ' + key);
  }
  const photoKeys: string[] = registry.items.filter((row: { photo: unknown }) => Boolean(row.photo)).map((row: { key: string }) => row.key);
  assert.deepEqual([...visualKeys].sort(), [...photoKeys].sort(), 'visual records must bind exactly to products with photos');
  for (const key of excludedKeys) assert.ok(!itemKeys.includes(key), 'excluded product in active registry: ' + key);
  for (const excluded of registry.excludedFromPediatricIntake) {
    assert.equal(findActiveAtlasProduct(excluded.key), undefined);
    assert.equal(atlasProductPhotoState(excluded.key).kind, 'missing');
  }
  for (const row of registry.items) {
    assert.ok(isAtlasOwnerPackageEntry(row), row.key);
    assert.ok(findActiveAtlasProduct(row.key), row.key);
    const state = atlasProductPhotoState(row.key);
    if (!row.photo) {
      assert.equal(state.kind, row.key === 'pack:shelf-mucolin-toliddaru-8-tablet' ? 'available' : 'missing');
      continue;
    }
    assert.equal(state.kind, 'available');
    const visual = registry.visuals.find((v: { productKey: string }) => v.productKey === row.key);
    assert.ok(visual);
    assert.equal(visual.originalSha256, row.photo.originalSha256);
    assert.equal(visual.displaySha256, row.photo.sha256);
    assert.equal(visual.displayPath, row.photo.path);
    assert.equal(visual.clinicalApprovalGranted, false);
    assert.equal(visual.labelTextVerified, false);
    assert.equal(hash(readFileSync(visual.originalPath)), row.photo.originalSha256);
    assert.equal(hash(readFileSync('public' + row.photo.path)), row.photo.sha256);
    assert.equal(visual.sourceImageUrl, row.photo.sourceImageUrl);
  }
});


test('Mucolin uses the owner photo without claiming clinical label verification', () => {
  const row = registry.items.find((item: { key: string }) => item.key === 'pack:shelf-mucolin-toliddaru-8-tablet');
  assert.ok(row);
  assert.equal(row.pack, '۱۰۰ قرص در ۱۰ بلیستر (گزارش پیلیکس؛ بسته فعلی تأیید نشده)');
  assert.equal(row.sourceUrl, 'https://pillix.ir/medicine/med-9ifg');
  assert.equal(row.photo, null);
  const state = atlasProductPhotoState(row.key);
  assert.equal(state.kind, 'available');
  if (state.kind === 'available') {
    assert.equal(state.entry.visual.visualKind, 'photographic_reference');
    assert.equal(state.entry.visual.clinicalApprovalGranted, false);
    assert.equal(state.entry.visual.labelTextVerified, false);
    assert.equal(state.entry.visual.sha256, '0c541b14314b5455702a4ea1cc13606917d1065d85918e42dfddd4e1e7180e3d');
  }
});
