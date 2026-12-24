import { supplementPublishedVisualFor } from './supplementPublishedVisual.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { atlasOwnerPackageEntry, atlasShelfPackageEntries, isAtlasOwnerPackageEntry } from './atlasOwnerPackageIntake.ts';
import { atlasProductPhotoState, findActiveAtlasProduct, findLensLabelCandidates } from './publicAtlasProduct.ts';
import receipt from '../../docs/review/catalog-photo-discovery/20261224-atopic-irox-intake.json';

test('six distinct atopic packages are identification-only, with their own mapped photos and no clinical approval', () => {
  assert.equal(receipt.rows.length, 6);
  for (const r of receipt.rows) {
    const row = atlasOwnerPackageEntry(r.key);
    assert.ok(row, r.key);
    assert.ok(atlasShelfPackageEntries.some(item => item.key === r.key), r.key);
    assert.ok(row.photo);
    assert.equal(row.photo.sha256, r.displaySha256);
    assert.equal(row.photo.originalSha256, r.originalSha256);
    assert.equal(r.clinicalApproved, false);
    assert.equal(row.ingredients, null);
    assert.equal(row.market, r.market);
    assert.equal(findActiveAtlasProduct(r.key)?.packageIdentificationOnly, true);
    assert.equal(atlasProductPhotoState(r.key).kind, 'available');
    assert.ok(!findLensLabelCandidates(row.nameEn).candidates.some(p => p.product.key === r.key));
  }
  const face = atlasOwnerPackageEntry('pack:dermagor-atopicalm-visage-8h-40ml');
  assert.ok(face?.photo);
  assert.equal(face.market, 'foreign');
  assert.equal(isAtlasOwnerPackageEntry({ ...face, market: 'iran-pack' }), false);
  assert.equal(isAtlasOwnerPackageEntry({ ...face, photo: { ...face.photo, sourceImageUrl: 'https://other.invalid/photo.webp' } }), false);
  assert.equal(atlasOwnerPackageEntry('pack:matilda-baby-atopic-emollient-50ml')?.pack, '۵۰ میلی‌لیتر');
});

test('Atopix legacy visual maps only the reviewed tube on web and Android', () => {
  const read = (p: string) => readFileSync(new URL('../../' + p, import.meta.url));
  const digest = (p: string) => createHash('sha256').update(read(p)).digest('hex');
  assert.equal(digest(receipt.photo.webPath), receipt.photo.webSha256);
  assert.equal(digest(receipt.photo.androidPath), receipt.photo.androidSha256);
  assert.equal(read(receipt.photo.webPath).subarray(8, 16).toString(), 'WEBPVP8L');
  assert.match(read('src/data/iranianPediatricHygieneExtended.ts').toString(), /id: 'hyg_irox_atopix',[\s\S]{1,420}photoPath: '\/assets\/images\/products\/irox-atopix-75g-archive\.webp'/);
  assert.match(read('app/src/main/java/com/example/ui/components/PediatricHygieneExtendedCatalogData.kt').toString(), /id = "hyg_irox_atopix",[\s\S]{1,420}photoResId = R\.drawable\.img_hyg_irox_atopix_archive/);
  assert.equal(receipt.photo.clinicalApproved, false);
});

test('Irox Atopix archive is admitted to the exact card display gate only', () => {
  const match = supplementPublishedVisualFor('hyg_irox_atopix');
  assert.ok(match);
  assert.equal(match.visual.path, receipt.photo.webPath.replace(/^public/, ''));
  assert.equal(match.visual.sha256, receipt.photo.webSha256);
  assert.equal(match.visual.clinicalApprovalGranted, false);
  assert.equal(supplementPublishedVisualFor('hyg_irox_atopix-other'), undefined);
});
