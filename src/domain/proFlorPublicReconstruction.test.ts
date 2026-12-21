import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import reference from '../data/catalog-review/proflor-public-reconstruction.json';
import { findActiveAtlasProduct } from './publicAtlasProduct.ts';

test('ProFlor supplemental reconstruction is bound to the exact product and is identification only', () => {
  assert.equal(reference.productKey, 'pack:gmp-proflor-pouya-10');
  assert.ok(findActiveAtlasProduct(reference.productKey));
  assert.equal(reference.visualKind, 'reference_reconstruction');
  assert.equal(reference.clinicalApprovalGranted, false);
  assert.equal(reference.labelTextVerified, false);
  assert.equal(reference.scope, 'front_panel_only');
  assert.equal(reference.path, '/assets/images/reference-reconstructions/' + reference.sha256 + '.webp');
  const bytes = readFileSync(new URL('../../public' + reference.path, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), reference.sha256);
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  assert.equal(bytes.toString('ascii', 12, 16), 'VP8L');
  const dimensions = bytes.readUInt32LE(21);
  assert.equal((dimensions & 0x3fff) + 1, 1600);
  assert.equal(((dimensions >>> 14) & 0x3fff) + 1, 1600);
});
