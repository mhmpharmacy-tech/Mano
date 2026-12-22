import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, cpSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readIranVisualReviews } from '../../scripts/iran-visual-review.ts';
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
      const reviewPin = p as typeof pin;
      writeFileSync(join(registry, 'iran-visual-decisions.json'), JSON.stringify({
        schemaVersion: 1, mode: 'private_visual_review_only', criteriaSource: 'docs/catalog-package-photos.md',
        reviewedBy: 'Synthetic fixture', reviewedOn: '2026-12-12', criteria: ['synthetic'], ...flags,
        entries: [{ productKey: reviewPin.productKey, sha256: reviewPin.sha256, visualMatchApproved: true,
          visualKind: 'photographic_reference', noteFa: 'synthetic', sourcePage: 'https://example.invalid/page',
          sourceImage: 'https://example.invalid/image.png', ...flags }],
      }));
      writeFileSync(join(folder, pin.file), bytes);
    };
    save();
    assert.equal(readIranReferences(root)[0].productKey, pin.productKey);
    assert.equal(readIranReferences(root)[0].visualMatchApproved, true);
    const reviewPath = join(registry, 'iran-visual-decisions.json');
    const validReview = JSON.parse(readFileSync(reviewPath, 'utf8'));
    for (const patch of [
      { visualKind: 'real_photograph' }, { visualMatchApproved: 'true' }, { clinicalApproved: true },
      { sha256: '0'.repeat(64) }, { visualMatchApproved: false }, { representativeFor: [pin.productKey] },
    ]) {
      writeFileSync(reviewPath, JSON.stringify({ ...validReview, entries: [{ ...validReview.entries[0], ...patch }] }));
      assert.throws(() => readIranReferences(root));
    }
    save();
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

test('MANO visual decisions classify seven accepted references and retain one hold', () => {
  const decisions = [...readIranVisualReviews(process.cwd()).values()];
  assert.equal(decisions.length, 8);
  assert.equal(decisions.filter(d => d.visualMatchApproved).length, 7);
  assert.equal(decisions.filter(d => d.visualKind === 'photographic_reference').length, 4);
  assert.equal(decisions.filter(d => d.visualKind === 'manufacturer_visual').length, 3);
  assert.equal(decisions.find(d => d.productKey === 'family:actolukast-5-chew')?.visualMatchApproved, false);
});


test('a fresh checkout displays all accepted original bytes without the optional private archive', () => {
  const root = mkdtempSync(join(tmpdir(), 'mano-accepted-iran-'));
  try {
    const source = 'docs/review/packshots/20261212-accepted-iran';
    const registry = 'src/data/catalog-review';
    cpSync(source, join(root, source), { recursive: true });
    mkdirSync(join(root, registry), { recursive: true });
    for (const file of ['iran-packshot-pins.json', 'iran-visual-decisions.json']) {
      cpSync(join(registry, file), join(root, registry, file));
    }
    const refs = readIranReferences(root);
    assert.equal(refs.length, 7);
    assert.ok(refs.every(r => r.folder === '20261212-accepted-iran' && r.visualMatchApproved));
    assert.equal(new Set(refs.map(r => r.sha256)).size, 7);
    for (const ref of refs) {
      const bytes = readFileSync(join(root, source, ref.file));
      assert.equal(createHash('sha256').update(bytes).digest('hex'), ref.sha256);
      assert.equal(ref.productionDisplayAllowed, false);
    }
    const first = refs[0];
    const file = join(root, source, first.file);
    const original = readFileSync(file);
    writeFileSync(file, 'damaged');
    assert.throws(() => readIranReferences(root), /checksum/);
    writeFileSync(file, original);
    // An imported legacy copy may coexist but must not duplicate the seven cards.
    cpSync(join(root, source), join(root, 'docs/review/packshots/20261212-iranprivate'), { recursive: true });
    assert.equal(readIranReferences(root).length, 7);
    unlinkSync(file);
    assert.throws(() => readIranReferences(root), /missing/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
