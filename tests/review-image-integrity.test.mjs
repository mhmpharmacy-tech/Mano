import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditReviewImages, inspectWebp } from '../scripts/photo-review/verify-review-image-integrity.mjs';

const valid = Buffer.from('UklGRpIAAABXRUJQVlA4TIYAAAAvP8aPAQfQ//73v/8BBW3bMOUPvzuO6H+G//znP//5z3/+85///Oc///nPf/7zn//85z//+c9//vOf//znP//5z3/+85///Oc///nPf/7zn//85z//+c9//vOf//znP//5z3/+85///Oc///nPf/7zn//85z//+c9//vOf//znP//5z/8yAQ==', 'base64');
const small = Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQ//73v/+BiOh/AAA=', 'base64');
const sha = data => createHash('sha256').update(data).digest('hex');
function fixture(t, { derivative = valid, digest, manifest = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'mano-review-integrity-'));
  t.after(() => rmSync(root, { recursive:true, force:true }));
  const folder = join(root, 'fixture');
  mkdirSync(folder);
  writeFileSync(join(folder, 'source.webp'), valid);
  if (derivative) writeFileSync(join(folder, 'normalized.webp'), derivative);
  writeFileSync(join(folder, 'provenance.json'), JSON.stringify({
    originalFile:'source.webp',
    originalSha256:sha(valid),
    normalizedFile:'normalized.webp',
    normalizedSha256:digest ?? sha(derivative ?? valid),
    ...manifest,
  }));
  return { root, folder };
}

test('complete lossless 1600px derivative passes in strict mode', t => {
  const { root } = fixture(t);
  assert.deepEqual(inspectWebp(valid).dimensions, [1600, 1600]);
  assert.equal(auditReviewImages(root, { strictMissing:true }).ok, true);
});
test('partial transfer fails even when the manifest incorrectly hashes those same truncated bytes', t => {
  const { root } = fixture(t, { derivative:valid.subarray(0,-8) });
  assert.equal(auditReviewImages(root).ok, false);
  assert.equal(auditReviewImages(root).rows[1].status, 'riff_length_mismatch');
});
test('a same-size byte replacement fails the declared hash', t => {
  const copy = Buffer.from(valid); copy[copy.length - 4] ^= 1;
  const { root } = fixture(t, { derivative:copy, digest:sha(valid) });
  assert.equal(auditReviewImages(root).rows[1].status, 'sha256_mismatch');
});
test('a valid WebP in the wrong dimensions is not an eligible review derivative', t => {
  const { root } = fixture(t, { derivative:small });
  assert.equal(auditReviewImages(root).rows[1].status, 'invalid_derivative_format');
});
test('missing source fails; source-only archive is reported, not promoted or failed unless strict', t => {
  const { root, folder } = fixture(t, { derivative:null });
  assert.equal(auditReviewImages(root).ok, true);
  assert.equal(auditReviewImages(root).rows[1].status, 'missing');
  assert.equal(auditReviewImages(root, { strictMissing:true }).ok, false);
  rmSync(join(folder, 'source.webp'));
  assert.equal(auditReviewImages(root).ok, false);
});
test('file paths cannot escape a pack through a manifest or symlink', t => {
  const a = fixture(t, { manifest:{ originalFile:'../external.webp' } });
  assert.equal(auditReviewImages(a.root).rows[0].status, 'invalid_filename');
  const b = fixture(t, { derivative:null });
  symlinkSync(join(b.folder,'source.webp'), join(b.folder,'normalized.webp'));
  assert.equal(auditReviewImages(b.root).rows[1].status, 'unsafe_file_or_size');
});
test('older image manifests with a derivative field remain auditable', t => {
  const { root } = fixture(t, { manifest:{ normalizedFile:null, derivative:'normalized.webp' } });
  assert.equal(auditReviewImages(root, { strictMissing:true }).ok, true);
});
test('the committed review evidence contains no malformed or hash-mismatched present asset', () => {
  const root = process.env.MANO_REVIEW_ASSETS_TEST_ROOT ||
    fileURLToPath(new URL('../docs/review/assets', import.meta.url));
  const result = auditReviewImages(root);
  assert.equal(result.ok, true, JSON.stringify(result.rows, null, 2));
});
