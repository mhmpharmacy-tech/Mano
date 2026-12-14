import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createPublishedPackageVisualLookup, publishedPackageVisualCaption, publishedPackageVisualFor } from './publishedPackageVisual.ts';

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

test('Calcicare 200 mL duplicate card uses the exact existing published package reference only', () => {
  const reference = lookup('family', 'kharazmi-calcicare-200');
  assert.ok(reference);
  assert.equal(reference.sha256, '60b0e1e7d693207c98b17fae23107ed664632bc9f81193f0fee28a6fd77d025d');
  assert.equal(reference.clinicalApprovalGranted, false);
  assert.deepEqual(publishedPackageVisualFor('base', 'kharazmi-calcicare'), reference);
  assert.equal(lookup('base', 'kharazmi-calcicare'), undefined);
  assert.equal(publishedPackageVisualFor('family', 'kharazmi-calcicare'), undefined);
  assert.equal(publishedPackageVisualFor('base', 'kharazmi-calcicare-200'), undefined);
});
