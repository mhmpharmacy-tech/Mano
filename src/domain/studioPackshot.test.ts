import assert from 'node:assert/strict';
import test from 'node:test';
import studioManifest from '../data/catalog-review/studio-packshots-manifest.json' with { type: 'json' };
import publishedPhotos from '../data/catalog-review/published-product-photos.json' with { type: 'json' };
import familyVisuals from '../data/catalog-review/family-representative-visuals.json' with { type: 'json' };
import { resolveStudioPackshotMeta, resolveStudioPackshotPath } from './studioPackshot.ts';

test('studio packshots standardize all published, family representative, and reference visuals to 800x800 #FFFFFF WebP', () => {
  assert.equal(studioManifest.schemaVersion, 1);
  assert.equal(studioManifest.canvasSize, 800);
  assert.equal(studioManifest.backgroundHex, '#FFFFFF');
  assert.equal(studioManifest.format, 'webp');

  for (const entry of publishedPhotos.entries) {
    const resolved = resolveStudioPackshotPath(entry.path);
    assert.ok(resolved, `Missing studio path for ${entry.path}`);
    assert.ok(resolved.startsWith('/assets/images/studio-packshots/'));
    assert.ok(resolved.endsWith('.webp'));
    const meta = resolveStudioPackshotMeta(entry.path);
    assert.equal(meta?.width, 800);
    assert.equal(meta?.height, 800);
    assert.equal(meta?.sourceSha256, entry.sha256);
  }

  for (const entry of familyVisuals.entries) {
    const resolved = resolveStudioPackshotPath(entry.path);
    assert.ok(resolved?.startsWith('/assets/images/studio-packshots/'), `Missing studio path for ${entry.path}`);
    const meta = resolveStudioPackshotMeta(entry.path);
    assert.equal(meta?.width, 800);
    assert.equal(meta?.height, 800);
    assert.equal(meta?.sourceSha256, entry.sha256);
  }

  const triamcinoloneStudio = resolveStudioPackshotPath(
    '/assets/images/related-form-references/0e511a87c4a534c7bb619a2b88157d3ebf0a0be56de6bfde5bfb9ed5816aaac8.webp',
  );
  assert.ok(triamcinoloneStudio?.startsWith('/assets/images/studio-packshots/references/'));
  const triMeta = resolveStudioPackshotMeta(
    '/assets/images/related-form-references/0e511a87c4a534c7bb619a2b88157d3ebf0a0be56de6bfde5bfb9ed5816aaac8.webp',
  );
  assert.equal(triMeta?.upscaled, true);
  assert.equal(triMeta?.width, 800);
  assert.equal(triMeta?.height, 800);
});

test('resolveStudioPackshotPath preserves unknown paths cleanly and handles empty inputs', () => {
  assert.equal(resolveStudioPackshotPath(undefined), undefined);
  assert.equal(resolveStudioPackshotPath(null), undefined);
  assert.equal(resolveStudioPackshotPath(''), undefined);
  assert.equal(resolveStudioPackshotPath('/assets/images/custom/unknown.webp'), '/assets/images/custom/unknown.webp');
});
