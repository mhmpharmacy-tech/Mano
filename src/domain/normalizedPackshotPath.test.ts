import assert from 'node:assert/strict';
import test from 'node:test';
import { isLowResolutionPackshot, normalizedPackshotPath, recoverPackshotImage } from './normalizedPackshotPath.ts';
import registry from '../data/catalog-review/normalized-display-photos.json';

const clean=registry.entries.find(r=>r.displayAllowed && r.sourceFlags.length===0)!;
function image(initial:string) {
  return {src:initial, getAttribute(name:string){return name==='src'?this.src:null;}};
}
test('same approved source is retried once when its normalized derivative fails',()=>{
  const asset=image(normalizedPackshotPath(clean.sourcePath,clean.sourceSha256));
  assert.equal(recoverPackshotImage(asset,clean.sourcePath,clean.sourceSha256),true);
  assert.equal(asset.src,clean.sourcePath);
  assert.equal(recoverPackshotImage(asset,clean.sourcePath,clean.sourceSha256),false);
});
test('another source, mismatched SHA or unregistered path cannot be substituted',()=>{
  const asset=image(clean.displayPath);
  assert.equal(recoverPackshotImage(asset,clean.sourcePath,'e'.repeat(64)),false);
  assert.equal(recoverPackshotImage(asset,'/assets/images/not-registered.webp'),false);
  assert.equal(recoverPackshotImage(image('/assets/images/not-registered.webp'),clean.sourcePath),false);
  assert.equal(asset.src,clean.displayPath);
});
test('flagged originals remain blocked even when their derivative was approved',()=>{
  const flagged=registry.entries.filter(r=>r.displayAllowed&&r.sourceFlags.length>0);
  for(const row of flagged) {
    const asset=image(row.displayPath);
    assert.equal(recoverPackshotImage(asset,row.sourcePath,row.sourceSha256),false);
    assert.equal(asset.src,row.displayPath);
  }
});

test('source quality follows both the original and the normalized image', () => {
  for (const row of registry.entries) {
    const expected = row.displayAllowed && row.sourceFlags.some(flag => flag === 'inspect_low_resolution');
    assert.equal(isLowResolutionPackshot(row.sourcePath), expected);
    assert.equal(isLowResolutionPackshot(row.displayPath), expected);
  }
  assert.equal(isLowResolutionPackshot('/unregistered.webp'), false);
});
