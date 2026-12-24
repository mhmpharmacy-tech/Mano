import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import registry from '../data/catalog-review/20261221-shelf-followup.json';
import { findActiveAtlasProduct, atlasProductPhotoState } from './publicAtlasProduct.ts';

test('new shelf photographs retain distinct package identities and original receipts', () => {
  for (const key of ['pack:shelf-attentin-3-jahan-24', 'pack:shelf-bili-stop-jahan-15', 'pack:shelf-babyland-toothbrush-378']) {
    const row = registry.items.find(item => item.key === key);
    const visual = registry.visuals.find(item => item.productKey === key);
    assert.ok(row?.photo && visual);
    assert.ok(findActiveAtlasProduct(key));
    assert.equal(atlasProductPhotoState(key).kind, 'available');
    assert.equal(visual.clinicalApprovalGranted, false);
    assert.equal(visual.labelTextVerified, false);
    for (const [path, expected] of [[visual.originalPath, visual.originalSha256], ['public' + row.photo.path, row.photo.sha256]]) {
      assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), expected);
    }
    const webp = readFileSync('public' + row.photo.path);
    assert.equal(webp.toString('ascii', 0, 4), 'RIFF');
    assert.equal(webp.toString('ascii', 8, 16), 'WEBPVP8L');
  }
});
