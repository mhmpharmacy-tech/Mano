import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createPublishedPackageVisualLookup, publishedPackageVisualCaption } from './publishedPackageVisual.ts';

const registry = JSON.parse(readFileSync(new URL('../data/catalog-review/published-product-photos.json', import.meta.url), 'utf8'));
const lookup = createPublishedPackageVisualLookup(registry);

test('published card visuals resolve by exact base/family product key only', () => {
  for (const entry of registry.entries) {
    const [origin, id] = entry.productKey.split(':');
    if (origin === 'variant') {
      assert.equal(lookup('base', id), undefined);
      assert.equal(lookup('family', id), undefined);
      continue;
    }
    assert.deepEqual(lookup(origin, id), entry);
    assert.equal(entry.clinicalApprovalGranted, false);
    assert.doesNotMatch(publishedPackageVisualCaption(entry), /تأییدشده|تأیید بالینی/);
  }
  const family = registry.entries.find((e: {productKey: string}) => e.productKey.startsWith('family:'));
  assert.equal(lookup('base', family.productKey.slice(7)), undefined);
  assert.equal(lookup('family', 'bb-cold-goldaru'), undefined);
  assert.equal(lookup('family', 'unpublished-product'), undefined);
});

test('card lookup rejects malformed publication data and ambiguous keys', () => {
  const first = registry.entries.find((e: {productKey: string}) => e.productKey.startsWith('family:'));
  const id = first.productKey.slice(7);
  for (const patch of [
    { path: 'https://example.com/image.jpg' },
    { path: '/assets/images/published-products/' + '0'.repeat(64) + '.jpg' },
    { path: '/assets/images/published-products/../private.webp' },
    { sha256: null }, { visualKind: 'unknown' }, { publicationAuthorizedOn: null },
    { clinicalApprovalGranted: true },
  ]) {
    const resolve = createPublishedPackageVisualLookup({ ...registry, entries: [{ ...first, ...patch }] });
    assert.equal(resolve('family', id), undefined);
  }
  assert.equal(createPublishedPackageVisualLookup({ ...registry, schemaVersion: 2 })('family', id), undefined);
  assert.equal(createPublishedPackageVisualLookup({ ...registry, publicationScope: 'private_review' })('family', id), undefined);
  assert.equal(createPublishedPackageVisualLookup({ ...registry, entries: [first, first] })('family', id), undefined);
});

test('reconstruction retains its visual provenance on product cards', () => {
  for (const entry of registry.entries.filter((e: {visualKind: string}) => e.visualKind === 'reference_reconstruction')) {
    const [origin, id] = entry.productKey.split(':');
    const visual = lookup(origin, id);
    assert.ok(visual);
    assert.equal(publishedPackageVisualCaption(visual), 'بازسازی تصویری بسته');
  }
});


test('V112 publishes only the seven explicitly authorized reconstruction assets', () => {
  const rows = registry.entries.filter((e: {sourceManifest?: string}) => e.sourceManifest === '20261214-v112-private-reconciliation.json');
  const keys = ["base:bebelac-lf","base:nan-ha-1","family:aptamil-ha2-400","family:bebjunior-400","family:biomil-lf-400","family:nan-expertpro-lf","family:sma-pro-1-400"];
  assert.deepEqual(rows.map((e: {productKey:string}) => e.productKey).sort(), keys.sort());
  for (const row of rows) {
    const [origin, id] = row.productKey.split(':');
    assert.equal(lookup(origin, id)?.sha256, row.sha256);
    assert.equal(row.visualKind, 'reference_reconstruction');
    assert.equal(row.clinicalApprovalGranted, false);
  }
  assert.equal(lookup('family', 'aptamil-fms'), undefined);
});
