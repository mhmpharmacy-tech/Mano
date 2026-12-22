import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = process.cwd();
const registry = JSON.parse(readFileSync(resolve(root, 'src/data/catalog-review/shelf-reference-reconstructions.json'), 'utf8'));

test('shelf reconstructions retain provenance and remain visual-only', () => {
  assert.equal(registry.schemaVersion, 1);
  assert.equal(registry.scope, 'shelf_reference_reconstruction_only');
  assert.equal(new Set(registry.items.map((row: { key: string }) => row.key)).size, registry.items.length);
  for (const row of registry.items) {
    assert.match(row.key, /^pack:shelf-[a-z0-9-]+$/);
    assert.match(row.sha256, /^[a-f0-9]{64}$/);
    assert.equal(row.sourceType, 'shelf_reference_reconstruction');
    assert.equal(new URL(row.sourcePage).protocol, 'https:');
    assert.equal(row.path, '/assets/images/shelf-reference-reconstructions/' + row.sha256 + '.webp');
    assert.equal(row.visualKind, 'reference_reconstruction');
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
    const bytes = readFileSync(resolve(root, 'public' + row.path));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256);
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8L');
    const bits = bytes.readUInt32LE(21);
    assert.equal((bits & 0x3fff) + 1, 1600);
    assert.equal(((bits >>> 14) & 0x3fff) + 1, 1600);
  }
});

test('shelf reconstructions do not duplicate canonical pediatric shelf packages', () => {
  const intake = JSON.parse(readFileSync(resolve(root, 'src/data/catalog-review/pediatric-shelf-package-intake.json'), 'utf8'));
  const canonicalSlugs = new Set(intake.items.map((row: {key: string}) => row.key.replace(/^pack:/, '')));
  for (const row of registry.items) {
    assert.ok(!canonicalSlugs.has(row.key.replace(/^pack:shelf-/, '')), 'Duplicate package: ' + row.key);
  }
});
