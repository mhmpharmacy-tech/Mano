import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const folder = 'docs/review/catalog-photo-discovery/';
const intake = read(folder + '20261221-pediatric-shelf-intake.json');
const audit = read(folder + '20261221-pediatric-shelf-gap-review.json');
const catalog = read('src/data/clinical-rules/unified-product-review.json');

test('shelf intake contains distinct proposed identities absent from the baseline catalog', () => {
  const keys = new Set(catalog.items.map(p => p.key));
  for (const row of intake.records) {
    assert.equal(row.proposedKey, 'family:' + row.id);
    assert.ok(!keys.has(row.proposedKey), row.proposedKey);
    keys.add(row.proposedKey);
    assert.ok(row.source.startsWith('https://'));
    assert.equal(row.clinicalApproval, null);
    assert.equal(row.photoApproval, null);
    assert.equal(row.verifiedLabel, null);
    assert.equal(row.stock, 'unknown');
    assert.ok(audit.rows.some(p => p.proposedKey === row.proposedKey));
  }
  assert.equal(intake.records.length, 10);
  assert.equal(intake.runtimeImported, false);
});

test('archived references match recorded bytes and remain review only', () => {
  for (const row of intake.records.filter(p => p.archiveReference)) {
    const hash = createHash('sha256').update(readFileSync(row.archiveReference)).digest('hex');
    assert.equal(hash, row.archiveSha256);
    assert.equal(row.photoApproval, null);
  }
  const bili = audit.rows.find(p => p.nameFa.startsWith('بیلی کات'));
  assert.equal(bili.archiveUsable, false);
});
