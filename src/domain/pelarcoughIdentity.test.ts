import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { atlasShelfPackageEntries } from './atlasOwnerPackageIntake.ts';
import { findActiveAtlasProduct } from './publicAtlasProduct.ts';
import provenance from '../../docs/review/catalog-photo-discovery/20261221-pediatric-shelf-photo-provenance.json';

test('Pelarcough is a distinct identification-only package', () => {
  const key = 'pack:pelarcough-kids-120';
  const row = atlasShelfPackageEntries.find(p => p.key === key);
  assert.ok(row?.photo);
  assert.equal(findActiveAtlasProduct(key)?.packageIdentificationOnly, true);
  assert.notEqual(key, 'family:pelargin-kids');
  assert.ok(findActiveAtlasProduct('family:pelargin-kids'));
  const receipt = provenance.entries.find(p => p.key === key);
  assert.ok(receipt);
  const hash = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
  assert.equal(hash(receipt.original), row.photo.originalSha256);
  assert.equal(hash('public' + row.photo.path), row.photo.sha256);
  assert.equal(receipt.clinicalApproval, false);
});
