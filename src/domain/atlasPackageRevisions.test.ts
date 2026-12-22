import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { atlasPackageRevisionsFor } from './atlasPackageRevisions.ts';
import { findActiveAtlasProduct } from './publicAtlasProduct.ts';

test('alternate MCT packaging remains bound to its own product and source', () => {
  const key = 'pack:simorgh-mct-oil-120';
  assert.ok(findActiveAtlasProduct(key));
  const rows = atlasPackageRevisionsFor(key);
  assert.equal(rows.length, 1);
  assert.equal(atlasPackageRevisionsFor('pack:norm-life-mct-oil-250').length, 0);
  const row = rows[0];
  const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
  assert.equal(hash(readFileSync(row.originalPath)), row.originalSha256);
  const display = readFileSync('public' + row.path);
  assert.equal(hash(display), row.sha256);
  assert.equal(display.toString('ascii',12,16), 'VP8L');
  const size = display.readUInt32LE(21);
  assert.deepEqual([1+(size&0x3fff),1+((size>>>14)&0x3fff)],[1600,1600]);
  assert.equal(row.clinicalApprovalGranted, false);
});
