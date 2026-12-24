import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import intake from '../data/catalog-review/20261223-owner-6755.json';
import { findPublicAtlasProduct, searchPublicAtlasProducts } from './publicAtlasProduct.ts';

test('owner 6755 intake preserves source bytes and separates visual from clinical approval', () => {
  const keys = new Set<string>();
  for (const row of intake.entries) {
    const key = row.catalogKey ?? row.key;
    assert.ok(!keys.has(key)); keys.add(key);
    assert.equal(createHash('sha256').update(readFileSync(row.sourceOriginal)).digest('hex'), row.sourceSha256);
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
    if (!row.catalogKey) assert.ok(searchPublicAtlasProducts(row.nameEn).some(p => p.key === key), key);
    if (row.path && row.sha256) {
      assert.equal(createHash('sha256').update(readFileSync('public' + row.path)).digest('hex'), row.sha256);
      assert.equal(findPublicAtlasProduct(key)?.visual.path, row.path);
      assert.equal(row.watermarkOnLabel, false);
    } else {
      assert.equal(row.watermarkOnLabel, true);
      assert.equal(findPublicAtlasProduct(key), undefined);
    }
  }
  for (const row of intake.reviewOnly)
    assert.equal(createHash('sha256').update(readFileSync(row.sourceOriginal)).digest('hex'), row.sourceSha256);
});


test('Dimact reconstruction stays labeled and retains its generated source', () => {
  const row = intake.entries.find(item => item.key === 'pack:owner-dec23-dimact-sobhan-30');
  assert.ok(row && 'generatedOriginal' in row && typeof row.generatedOriginal === 'string');
  assert.ok('generatedSha256' in row && typeof row.generatedSha256 === 'string');
  assert.equal(createHash('sha256').update(readFileSync(row.generatedOriginal)).digest('hex'), row.generatedSha256);
  const visual = findPublicAtlasProduct(row.key)?.visual;
  assert.equal(visual?.visualKind, 'reference_reconstruction');
  assert.equal(visual?.clinicalApprovalGranted, false);
  assert.equal(visual?.labelTextVerified, false);
});

