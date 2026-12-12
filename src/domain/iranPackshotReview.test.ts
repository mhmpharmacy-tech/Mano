import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readIranReferences } from '../../scripts/iran-packshot-review.ts';

test('private Iran references require exact independent pins, closed gates and intact bytes', () => {
  const root = mkdtempSync(join(tmpdir(), 'mano-iran-test-'));
  try {
    assert.deepEqual(readIranReferences(root), []);
    const folder = join(root, 'docs/review/packshots/20261212-iranprivate');
    const registry = join(root, 'src/data/catalog-review');
    mkdirSync(folder, { recursive: true });
    mkdirSync(registry, { recursive: true });
    const bytes = Buffer.from('synthetic-checksum-fixture');
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const pin = { productKey: 'base:kharazmi-adsol', sha256, file: sha256 + '.png', width: 256, height: 256 };
    const flags = { photoApproved: false, clinicalApproved: false, labelVerified: false, runtimeImported: false, productionDisplayAllowed: false };
    const entry = { ...pin, origin: 'iran_package_reference', ...flags };
    const manifest = { schemaVersion: 1, mode: 'private_iran_reference_review_only', entries: [entry], ...flags };
    const save = (m: unknown = manifest, p: unknown = pin) => {
      writeFileSync(join(folder, 'manifest.json'), JSON.stringify(m));
      writeFileSync(join(registry, 'iran-packshot-pins.json'), JSON.stringify({ schemaVersion: 1, entries: [p] }));
      writeFileSync(join(folder, pin.file), bytes);
    };
    save();
    assert.equal(readIranReferences(root)[0].productKey, pin.productKey);
    for (const flag of Object.keys(flags)) {
      save({ ...manifest, [flag]: true });
      assert.throws(() => readIranReferences(root));
      save({ ...manifest, entries: [{ ...entry, [flag]: 'false' }] });
      assert.throws(() => readIranReferences(root));
    }
    for (const key of ['family:alfamino-400-recall-review', 'base:nan-al110', 'family:tamavir-60-75']) {
      save({ ...manifest, entries: [{ ...entry, productKey: key }] }, { ...pin, productKey: key });
      assert.throws(() => readIranReferences(root));
    }
    save({ ...manifest, entries: [{ ...entry, representativeFor: [pin.productKey] }] });
    assert.throws(() => readIranReferences(root));
    save({ ...manifest, entries: [{ ...entry, width: 300 }] });
    assert.throws(() => readIranReferences(root));
    save({ ...manifest, entries: [entry, entry] });
    assert.throws(() => readIranReferences(root));
    save();
    writeFileSync(join(folder, pin.file), 'changed');
    assert.throws(() => readIranReferences(root), /checksum/);
    save();
    writeFileSync(join(folder, 'unlisted.png'), bytes);
    assert.throws(() => readIranReferences(root), /unlisted/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
