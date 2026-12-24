import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { atlasPackageRevisionsFor } from './atlasPackageRevisions.ts';
import { findActiveAtlasProduct } from './publicAtlasProduct.ts';
import revisions from '../data/catalog-review/atlas-package-revisions.json';

test('MCT keeps one displayed package while preserving the alternate source', () => {
  const key = 'pack:simorgh-mct-oil-120';
  assert.ok(findActiveAtlasProduct(key));
  assert.equal(atlasPackageRevisionsFor(key).length, 0);
  const row = revisions.items[0];
  const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
  assert.equal(hash(readFileSync(row.originalPath)), row.originalSha256);
  assert.equal(hash(readFileSync('public' + row.path)), row.sha256);
  assert.equal(row.displayEnabled, false);
  assert.equal(row.clinicalApprovalGranted, false);
});
