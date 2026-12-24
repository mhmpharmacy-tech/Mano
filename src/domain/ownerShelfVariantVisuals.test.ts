import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

test('owner shelf variant references preserve originals and remain visual only', () => {
  const registry = JSON.parse(readFileSync('src/data/catalog-review/owner-shelf-variant-visuals.json', 'utf8'));
  const catalog = readFileSync('src/data/iranianPediatricCatalog.ts', 'utf8');
  assert.equal(new Set(registry.items.map((r: {variantId: string}) => r.variantId)).size, registry.items.length);
  for (const row of registry.items) {
    assert.ok(['reference_reconstruction', 'photographic_reference'].includes(row.visualKind));
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
    assert.match(row.sha256, /^[a-f0-9]{64}$/);
    if (row.visualKind === 'reference_reconstruction') {
      assert.equal(row.path, '/assets/images/shelf-reference-reconstructions/' + row.sha256 + '.webp');
    } else {
      assert.match(row.path, /^\/assets\/images\/products\/[a-z0-9-]+\.webp$/);
      assert.equal(row.imageOrigin, 'retailer_published_source');
      assert.equal(new URL(row.sourcePage).protocol, 'https:');
      assert.equal(new URL(row.sourceImageUrl).protocol, 'https:');
      assert.equal(row.independentThirdPartyRightsVerified, false);
    }
    const bytes = readFileSync('public' + row.path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256);
    assert.equal(bytes.toString('ascii', 12, 16), 'VP8L');
    const bits = bytes.readUInt32LE(21);
    assert.equal((bits & 0x3fff) + 1, 1600);
    assert.equal(((bits >>> 14) & 0x3fff) + 1, 1600);
    assert.equal(createHash('sha256').update(readFileSync(row.originalPath)).digest('hex'), row.originalSha256);
    const start = catalog.indexOf("id: '" + row.variantId + "'");
    assert.ok(start >= 0 && catalog.slice(start, start + 600).includes(row.path));
  }
});
