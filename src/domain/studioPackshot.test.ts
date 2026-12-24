import assert from 'node:assert/strict';
import test from 'node:test';
import studioManifest from '../data/catalog-review/studio-packshots-manifest.json' with { type: 'json' };
import normalizedManifest from '../data/catalog-review/normalized-display-photos.json' with { type: 'json' };
import publishedPhotos from '../data/catalog-review/published-product-photos.json' with { type: 'json' };
import familyVisuals from '../data/catalog-review/family-representative-visuals.json' with { type: 'json' };
import { resolveStudioPackshotMeta, resolveStudioPackshotPath, resolveVerifiedNormalizedPackshot } from './studioPackshot.ts';

test('each active published and representative photo has a same-source approved display derivative', () => {
  assert.equal(studioManifest.schemaVersion, 1);
  assert.equal(studioManifest.canvasSize, 800);
  assert.equal(studioManifest.backgroundHex, '#FFFFFF');
  assert.equal(studioManifest.format, 'webp');
  for (const entry of [...publishedPhotos.entries, ...familyVisuals.entries]) {
    const meta = resolveStudioPackshotMeta(entry.path);
    const resolved = resolveStudioPackshotPath(entry.path);
    assert.ok(resolved?.endsWith('.webp'), entry.path);
    if (meta) {
      assert.equal(meta.sourceSha256, entry.sha256, entry.path);
      assert.equal(meta.width, 800);
      assert.equal(meta.height, 800);
      assert.equal(resolved, meta.studioPath);
      assert.ok(meta.studioPath.startsWith('/assets/images/studio-packshots/'));
    } else {
      const norm = normalizedManifest.entries.find(row => row.sourcePath === entry.path);
      assert.ok(norm, entry.path);
      assert.equal(norm.sourceSha256, entry.sha256);
      assert.equal(norm.displayAllowed, true);
      assert.equal(norm.clinicalApprovalGranted, false);
      assert.equal(norm.width, 1600);
      assert.equal(norm.height, 1600);
      assert.equal(resolved, norm.displayPath);
      assert.equal(resolved, resolveVerifiedNormalizedPackshot(entry.path));
    }
  }
});

test('only the active replacement qualifies; retired and unknown sources do not acquire eligible derivatives', () => {
  const retired = '/assets/images/related-form-references/0e511a87c4a534c7bb619a2b88157d3ebf0a0be56de6bfde5bfb9ed5816aaac8.webp';
  const active = '/assets/images/published-products/6926d9313a857e71fdffd4ecf3cbe15ef2a315cc83d2c14272866a381358f174.webp';
  assert.equal(resolveStudioPackshotMeta(retired), undefined);
  assert.equal(resolveVerifiedNormalizedPackshot(retired), undefined);
  assert.ok(resolveStudioPackshotPath(active)?.startsWith('/assets/images/normalized-display/'));
  assert.equal(resolveVerifiedNormalizedPackshot('/assets/images/custom/unknown.webp'), undefined);
  assert.equal(resolveStudioPackshotPath('/assets/images/custom/unknown.webp'), '/assets/images/custom/unknown.webp');
  assert.equal(resolveStudioPackshotPath(undefined), undefined);
  assert.equal(resolveStudioPackshotPath(null), undefined);
  assert.equal(resolveStudioPackshotPath(''), undefined);
});
