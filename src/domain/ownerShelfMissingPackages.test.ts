import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import followup from '../data/catalog-review/20261221-shelf-followup.json';
import { findActiveAtlasProduct, atlasProductPhotoState } from './publicAtlasProduct.ts';

const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
test('new shelf packages retain distinct identities and source-bound photographs', () => {
  for (const [key, pack, group] of [
    ['pack:shelf-firooz-aloe-vera-cream-50', '۵۰ گرم', 'skin_care'],
  ]) {
    const row = followup.items.find(x => x.key === key);
    const visual = followup.visuals.find(x => x.productKey === key);
    assert.ok(row?.photo && visual);
    assert.equal(row.pack, pack);
    assert.equal(row.group, group);
    assert.equal(visual.clinicalApprovalGranted, false);
    assert.equal(visual.labelTextVerified, false);
    assert.equal(digest(readFileSync(visual.originalPath)), row.photo.originalSha256);
    const bytes = readFileSync('public' + row.photo.path);
    assert.equal(digest(bytes), row.photo.sha256);
    assert.equal(bytes.subarray(8, 16).toString(), 'WEBPVP8L');
    assert.equal(bytes.readUInt32LE(21) & 0x3fff, 1599);
    assert.equal((bytes.readUInt32LE(21) >>> 14) & 0x3fff, 1599);
    assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
    assert.equal(atlasProductPhotoState(key).kind, 'available');
  }
});

test('owner-excluded adult Pelargin is absent while Kids remains', () => {
  const key = 'pack:shelf-pelargin-adult-120';
  assert.ok(!followup.items.some(row => row.key === key));
  assert.ok(!followup.visuals.some(row => row.productKey === key));
  assert.equal(findActiveAtlasProduct(key), undefined);
  assert.equal(atlasProductPhotoState(key).kind, 'missing');
  assert.ok(findActiveAtlasProduct('family:pelargin-kids'));
  assert.ok(findActiveAtlasProduct('family:pelargin-drops'));
});
