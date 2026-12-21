import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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

test('owner-approved public gallery assets retain exact source and derivative provenance', () => {
  const repo = fileURLToPath(new URL('../', import.meta.url));
  const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
  const reports = [
    ['owner-visual-reference-three.json', 'family_representative'],
    ['owner-formula-gallery.json', 'general_reference'],
  ];
  const seen = new Set();
  for (const [file, scope] of reports) {
    const { entries } = readJson(join(repo, 'src/data/catalog-review', file));
    assert(entries.length > 0);
    for (const row of entries) {
      const key = row.productKey;
      assert(!seen.has(key), key + ': duplicate owner reference');
      seen.add(key);
      assert.equal(row.displayScope, scope, key);
      assert.equal(row.clinicalApprovalGranted, false, key);
      assert.equal(row.labelTextVerified, false, key);
      assert.equal(row.ownerVisualApproved, true, key);
      assert.match(row.path, /^\/assets\/images\/family-representatives\/[a-f0-9]{64}\.webp$/);
      assert.match(row.sourceArchive, /^docs\/review\/assets\/[a-z0-9-]+\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|webp)$/);
      const directory = join(repo, row.sourceArchive.slice(0, row.sourceArchive.lastIndexOf('/')));
      const source = row.sourceArchive.split('/').pop();
      const p = readJson(join(directory, 'provenance.json'));
      assert.equal(p.sourceFile ?? p.originalFile, source, key + ': source filename');
      assert.equal(p.normalizedSha256, row.sha256, key + ': derivative provenance');
      assert.match(p.sourceSha256 ?? p.originalSha256, /^[a-f0-9]{64}$/);
      const bytes = readFileSync(join(repo, 'public', row.path));
      assert.equal(sha(bytes), row.sha256, key + ': public bytes');
      assert.deepEqual(inspectWebp(bytes), {
        status:'ok', lossless:true, dimensions:[1600, 1600], animated:false,
      }, key + ': public WebP structure');
      const original = readFileSync(join(directory, source));
      assert.equal(sha(original), p.sourceSha256 ?? p.originalSha256, key + ': archived original');
      const normalized = p.normalizedFile ?? p.derivative;
      assert.match(normalized, /^[a-zA-Z0-9._-]+\.webp$/);
      assert.equal(sha(readFileSync(join(directory, normalized))), row.sha256, key + ': archived derivative');
    }
  }
});
