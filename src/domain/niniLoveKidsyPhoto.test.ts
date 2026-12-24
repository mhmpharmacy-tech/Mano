import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct } from './publicAtlasProduct.ts';

test('Kidsy cream rich body wash retains the pinned retailer media receipt', () => {
  const registry = JSON.parse(readFileSync('src/data/catalog-review/20261221-shelf-followup.json', 'utf8'));
  const key = 'pack:shelf-nini-love-kidsy-cream-rich-body-wash-300';
  const row = registry.items.find((item: { key: string }) => item.key === key);
  const visual = registry.visuals.find((item: { productKey: string }) => item.productKey === key);
  assert.ok(row?.photo && visual);
  const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha(readFileSync(visual.originalPath)), row.photo.originalSha256);
  assert.equal(sha(readFileSync('public' + row.photo.path)), row.photo.sha256);
  assert.equal(visual.clinicalApprovalGranted, false);
  assert.equal(visual.labelTextVerified, false);
  assert.equal(isAtlasOwnerPackageEntry(row), true);
  assert.equal(isAtlasOwnerPackageEntry({...row, photo:{...row.photo, originalSha256:'0'.repeat(64)}}), false);
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  assert.equal(atlasProductPhotoState(key).kind, 'available');
});
