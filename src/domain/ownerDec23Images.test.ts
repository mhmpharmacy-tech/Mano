import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import manifest from '../data/catalog-review/20261223-owner-package-images.json';
import {atlasProductPhotoState, findActiveAtlasProduct} from './publicAtlasProduct.ts';

const hash = (bytes:Buffer) => createHash('sha256').update(bytes).digest('hex');

test('owner package visuals retain sources and are available for identification only', () => {
  assert.equal(manifest.entries.length, 9);
  for (const row of manifest.entries) {
    assert.equal(hash(readFileSync(row.sourceOriginal)), row.sourceSha256);
    const image = readFileSync('public' + row.path);
    assert.equal(hash(image), row.sha256);
    assert.equal(image.toString('ascii', 12, 16), 'VP8L');
    assert.equal(row.clinicalApprovalGranted, false);
    const key = row.catalogKey ?? row.key;
    const state = atlasProductPhotoState(key);
    assert.ok(state.kind === 'available', key);
    assert.equal(state.entry.visual.path, row.path);
  }
});

test('different foreign strengths and obscured labels stay separate', () => {
  assert.equal(manifest.archived.length, 1);
  assert.equal(hash(readFileSync(manifest.archived[0].sourceOriginal)), manifest.archived[0].sourceSha256);
  assert.equal(findActiveAtlasProduct('family:flixotide-armad-mdi-125')?.reportedIdentity?.strength, '125 µg/dose');
  assert.equal(manifest.entries.find(r => r.key.includes('pulmicort'))?.identity.strength, '0.25 mg/mL');
  assert.equal(manifest.entries.find(r => r.key.includes('corizan-cold'))?.identity.strength, null);
});
