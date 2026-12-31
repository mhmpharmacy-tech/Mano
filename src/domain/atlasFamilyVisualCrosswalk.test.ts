import owner6755 from '../data/catalog-review/20261223-owner-6755.json';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import crosswalk from '../data/catalog-review/atlas-family-visual-crosswalk.json';
import regional from '../data/catalog-review/atlas-regional-photo-references.json';
import { atlasProductPhotoState, findActiveAtlasProduct, findPublicAtlasProduct } from './publicAtlasProduct.ts';
import { atlasVisualIdentityText } from './atlasVisualIdentity.ts';

test('family references retain exact identity evidence and existing source bytes', () => {
  assert.equal(crosswalk.scope, 'family_visual_reference_only');
  assert.equal(crosswalk.clinicalApprovalGranted, false);
  assert.equal(crosswalk.labelTextVerified, false);
  assert.equal(new Set(crosswalk.entries.map(row => row.targetKey)).size, crosswalk.entries.length);
  for (const row of crosswalk.entries) {
    const target = findActiveAtlasProduct(row.targetKey);
    const source = findPublicAtlasProduct(row.sourceKey);
    assert.equal(target?.group, 'medicine', row.targetKey);
    assert.ok(source && (!source.representative || source.visual.regionalPhotographicReference) && !source.visual.identityConflictReferenceOnly, row.sourceKey);
    if (source.representative) {
      const evidence = regional.entries.find(item => item.productKey === row.sourceKey);
      assert.ok(evidence?.visualReviewed && evidence.sha256 === row.sourceSha256 && evidence.path === row.sourcePath, row.sourceKey);
    }
    assert.equal(source.visual.path, row.sourcePath);
    for (const [i, field] of (['active','form','strength'] as const).entries()) {
      assert.ok(atlasVisualIdentityText(row.identity[i]), row.targetKey);
      assert.equal(atlasVisualIdentityText(target?.reportedIdentity?.[field]), atlasVisualIdentityText(row.identity[i]), row.targetKey);
      assert.equal(atlasVisualIdentityText(source.product.reportedIdentity?.[field]), atlasVisualIdentityText(row.identity[i]), row.sourceKey);
    }
    const asset = readFileSync(fileURLToPath(new URL('../../public' + row.sourcePath, import.meta.url)));
    assert.equal(createHash('sha256').update(asset).digest('hex'), row.sourceSha256);
    const state = atlasProductPhotoState(row.targetKey);
    const legacy = findPublicAtlasProduct(row.targetKey);
    const exactOwner = owner6755.entries.find(item => item.catalogKey === row.targetKey &&
      item.ownerVisualApproved && !item.watermarkOnLabel && !item.clinicalApprovalGranted &&
      !item.labelTextVerified && item.path === legacy?.visual.path &&
      item.sha256 === legacy?.visual.sha256);
    if (exactOwner) {
      assert.equal(state.kind, 'available', row.targetKey);
      assert.ok(legacy && !legacy.representative, row.targetKey);
      assert.equal(atlasVisualIdentityText(exactOwner.identity.strength),
        atlasVisualIdentityText(target?.reportedIdentity?.strength), row.targetKey);
      assert.equal(createHash('sha256').update(readFileSync(fileURLToPath(
        new URL('../../public' + exactOwner.path, import.meta.url)))).digest('hex'), exactOwner.sha256);
    } else {
      assert.ok(state.kind === 'available' && state.entry.representative && state.entry.familyIdentityReference, row.targetKey);
      assert.ok(!legacy || legacy.representative, 'Family references never become exact-package images');
    }
  }
});

test('visual matching tolerates spacing only and never converts strengths', () => {
  assert.equal(atlasVisualIdentityText('100 mg/5 mL'), atlasVisualIdentityText('100 mg/5mL'));
  assert.notEqual(atlasVisualIdentityText('100 mg/5 mL'), atlasVisualIdentityText('200 mg/5 mL'));
  assert.notEqual(atlasVisualIdentityText('0.25 mg/mL'), atlasVisualIdentityText('0.5 mg/mL'));
  assert.equal(atlasVisualIdentityText('1 0 mg'), undefined);
});

test('validated oral syrup reference takes precedence over a legacy representative', () => {
  const state = atlasProductPhotoState('family:salbutamol-kharazmi-120');
  assert.ok(state.kind === 'available' && state.entry.familyIdentityReference);
  assert.equal(state.entry.visual.sourceProductKey, 'family:salbutamol-emad-120');
  assert.equal(state.entry.representative, true);
});

test('owner-approved mapped family images remain labeled and checksum-bound', () => {
  for (const key of ['family:azithromycin-farabi','family:ondansetron-asa','family:domperidone-nona-100',
    'family:hydrocortisone-toliddaru-cream-15','family:mebendazole-mehr-100','family:loratadine-nixada-60',
    'family:motilomid-omid-100','family:astalin-rayan-neb-2p5','family:betamethasone-behsa-cream-15',
    'family:pimoderm-tehranchemie-cream-15','family:pimoderm-tehranchemie-cream-30']) {
    const state = atlasProductPhotoState(key);
    assert.ok(state.kind === 'available' && state.entry.familyIdentityReference && state.entry.representative, key);
    assert.ok(state.entry.visual.sourceName && state.entry.visual.clinicalApprovalGranted === false, key);
    const path = state.entry.visual.path;
    const hash = path.match(/([a-f0-9]{64})\.webp$/)?.[1];
    assert.ok(hash, key);
    assert.equal(createHash('sha256').update(readFileSync(fileURLToPath(new URL('../../public' + path, import.meta.url)))).digest('hex'), hash, key);
  }
  const albendazole = atlasProductPhotoState('family:albendazole-cipla-400');
  assert.ok(albendazole.kind === 'available' && albendazole.entry.visual.regionalPhotographicReference);
  assert.match(albendazole.entry.visual.sourceName ?? '', /Bendex-400 Cipla/);
});

test('Actolukast granules never display the Loterix brand package', () => {
  const key = 'family:actolukast-4-gran';
  assert.ok(!crosswalk.entries.some(row => row.targetKey === key && row.sourceKey === 'family:loterix-kimazi-4-gran'));
  const state = atlasProductPhotoState(key);
  if (state.kind === 'available') {
    assert.notEqual(state.entry.visual.sourceProductKey, 'family:loterix-kimazi-4-gran');
    assert.notEqual(state.entry.visual.productKey, 'family:loterix-kimazi-4-gran');
  }
});

test('Emad nystatin never displays the Kimazi brand package', () => {
  const key = 'family:nystatin-emad';
  assert.ok(!crosswalk.entries.some(row => row.targetKey === key && row.sourceKey === 'family:nystatin-kimazi'));
  const state = atlasProductPhotoState(key);
  if (state.kind === 'available') {
    assert.notEqual(state.entry.visual.sourceProductKey, 'family:nystatin-kimazi');
    assert.notEqual(state.entry.visual.productKey, 'family:nystatin-kimazi');
  }
});
