import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import upgrades from '../data/catalog-review/approved-packshot-upgrades.json';
import { packshotNotice, isReconstructedPackshot, packshotZoomPath } from './normalizedPackshotPath.ts';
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

test('approved upgrades replace only their own pinned source photo, including zoom', () => {
  assert.deepEqual(upgrades.entries.map(x => x.key).sort(), ["base:mustela-vitamin-barrier-123","base:seagull-kids-sunscreen-spray-spf50","family:adwikid-alhavi","family:bebelac-ha-400","family:elvina-baby-hairbody-250","family:hydrocortisone-irandarou-cream-15","family:ondansetron-exir","family:rhinop-spray-09","family:tacril-tehranchemie-003-30","family:tacril-tehranchemie-01-30"]);
  for (const asset of upgrades.entries) {
    const matches = registry.entries.filter(r => r.sourcePath === asset.sourcePath);
    assert.equal(matches.length, 1);
    assert.deepEqual(matches[0].productKeys, [asset.key]);
    if (asset.key === 'family:hydrocortisone-irandarou-cream-15') {
      assert.equal(asset.representativeOnly,true);
      assert.deepEqual(asset.representativeKeys,["family:hydrocortisone-irandarou-cream-15","family:hydrocortisone-toliddaru-cream-15","family:dermid-pouber-cream-15"]);
      assert.equal(asset.displaySha256,'305462b59ae79920eddccbc28656893ee883b61b8a74a71ac7231f748bc93d4d');
      assert.equal(asset.labelTextVerified,false);
      assert.equal(asset.clinicalApprovalGranted,false);
    }
    if (asset.key === 'family:ondansetron-exir') {
      assert.equal(asset.representativeOnly,true);
      assert.deepEqual(asset.representativeKeys,["family:ondansetron-exir","family:ondansetron-asa","family:ondansetron-daroupakhsh"]);
      assert.equal(asset.displaySha256,'a38eb756b3554d8df382cd241413ffac5515b9cd79f7d2bd1a2c0c24fcb4828f');
      assert.equal(asset.labelTextVerified,false);
      assert.equal(asset.clinicalApprovalGranted,false);
    }
    const path = normalizedPackshotPath(asset.sourcePath, asset.sourceSha256);
    assert.equal(path, asset.displayPath);
    assert.equal(packshotZoomPath(asset.sourcePath), path);
    assert.equal(normalizedPackshotPath(asset.sourcePath,'0'.repeat(64)),asset.sourcePath);
    assert.equal(isLowResolutionPackshot(path),false);
    if ('visualKind' in asset && asset.visualKind === 'reference_reconstruction') {
      assert.equal(isReconstructedPackshot(path),true);
      assert.equal(asset.clinicalApprovalGranted,false);
      assert.equal(asset.labelTextVerified,false);
    }
    assert.equal(recoverPackshotImage(image(path),asset.sourcePath,asset.sourceSha256),false);
    const bytes = readFileSync(new URL('../../public'+path,import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.displaySha256);
    // The licensed Mustela webp is served intact, without resampling or re-encoding.
    if (asset.key === 'base:mustela-vitamin-barrier-123') {
      assert.equal(asset.referenceSha256,'4cea425c12033a4d2cea0d2662abbb61d90548eb863f4fe29637de70d6d550a1');
      assert.equal(asset.displaySha256,asset.referenceSha256);
      assert.equal(bytes.subarray(8,16).toString(),'WEBPVP8 ');
      assert.equal(bytes.readUInt16LE(26)&16383,1024);
      assert.equal(bytes.readUInt16LE(28)&16383,1024);
      continue;
    }
    assert.equal(bytes.subarray(8,16).toString(),'WEBPVP8L');
    assert.equal(bytes.readUInt32LE(21)&16383,1599);
    assert.equal((bytes.readUInt32LE(21)>>>14)&16383,1599);
  }
  for(const row of registry.entries.filter(r=>r.displayAllowed&&!upgrades.entries.some(x=>x.sourcePath===r.sourcePath))) {
    assert.equal(normalizedPackshotPath(row.sourcePath),row.displayPath);
    assert.equal(packshotZoomPath(row.sourcePath),row.sourcePath);
  }
});

test('detail and zoom never upgrade an image with a different or empty supplied digest', () => {
  for (const asset of upgrades.entries) {
    assert.equal(packshotZoomPath(asset.sourcePath,asset.sourceSha256),asset.displayPath);
    for (const digest of ['', '0'.repeat(64)]) {
      assert.equal(normalizedPackshotPath(asset.sourcePath,digest),asset.sourcePath);
      assert.equal(packshotZoomPath(asset.sourcePath,digest),asset.sourcePath);
    }
  }
});

test('only three approved guide images omit their captions; provenance stays intact', () => {
  const hidden = upgrades.entries.filter(a => packshotNotice(a.displayPath) === null);
  assert.deepEqual(hidden.map(a => a.key).sort(), ['family:adwikid-alhavi','family:bebelac-ha-400','family:rhinop-spray-09']);
  for (const asset of hidden) {
    assert.ok(isReconstructedPackshot(asset.displayPath));
    assert.equal(asset.labelTextVerified, false);
    assert.equal(asset.clinicalApprovalGranted, false);
  }
  for (const asset of upgrades.entries.filter(a => a.key.startsWith('family:tacril-'))) {
    assert.match(packshotNotice(asset.displayPath) ?? '', /بازسازی تصویری/);
  }
});
