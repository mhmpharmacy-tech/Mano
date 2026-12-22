import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { findActiveAtlasProduct, atlasProductPhotoState } from './publicAtlasProduct.ts';

const registry = JSON.parse(readFileSync('src/data/catalog-review/20261221-shelf-followup.json', 'utf8'));
const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

test('December shelf batch binds distinct photographed packages and retains clinical gates', () => {
  for (const [key, pack] of [
    ['pack:shelf-adkim-hakim-15', '۱۵ میلی‌لیتر'],
    ['pack:shelf-baby-first-urea-3-100', '۱۰۰ میلی‌لیتر'],
    ['pack:shelf-baby-first-urea-6-100', '۱۰۰ میلی‌لیتر'],
    ['pack:shelf-jute-baby-nappy-70', '۷۰ میلی‌لیتر'],
  ]) {
    const row = registry.items.find((item: { key: string }) => item.key === key);
    const visual = registry.visuals.find((item: { productKey: string }) => item.productKey === key);
    assert.ok(row?.photo && visual, key);
    assert.equal(row.pack, pack);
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
