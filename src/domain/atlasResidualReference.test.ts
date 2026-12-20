import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { atlasResidualReference, atlasResidualSearchNotice } from './atlasResidualReference.ts';
import { findPublicAtlasProduct } from './publicAtlasProduct.ts';

test('active residual products retain distinct limitations without becoming ordinary product images',()=>{
  for(const [key,kind] of [
    ['family:trimizan-behvazan-oint-15','same_form_strength_other_brand'],
    ['family:alfamino-400-recall-review','recall_only'],
    ['family:alltone-folimax-30','general_only'],
    ['family:vitabiotics-feroglobin-plus-liquid-200','general_only'],
  ] as const){
    assert.equal(atlasResidualReference(key)?.kind,kind);
    assert.equal(findPublicAtlasProduct(key),undefined);
  }
  assert.equal(atlasResidualReference('family:tamavir-60-75'),undefined);
  assert.equal(atlasResidualReference('unknown'),undefined);
});

test('removed Mahhakim 60 mL liquid has no Atlas image, search notice or detail reference',()=>{
  const key='family:oseltamivir-mahhakim-60';
  assert.equal(atlasResidualReference(key),undefined);
  assert.equal(atlasResidualSearchNotice(key),undefined);
  assert.equal(findPublicAtlasProduct(key),undefined);
});

test('Trimizan retains a labeled other-brand reference and no ordinary product image',()=>{
  const key='family:trimizan-behvazan-oint-15';
  const ref=atlasResidualReference(key);
  assert.equal(ref?.kind,'same_form_strength_other_brand');
  assert.equal(ref?.path,'/assets/images/related-form-references/007ca249f76315547d4d3e9e3a51e73928106838bbcb7b1dea0861ee40948f86.webp');
  assert.match(ref?.warning??'',/تصویر دقیق ایران دارو یا تریمیزان بهوزان نیست/);
  assert.match(ref?.warning??'',/برای جایگزینی یا تعیین مصرف استفاده نشود/);
  assert.equal(findPublicAtlasProduct(key),undefined);
});

test('Iran Darou has its own public ointment reference; no label or clinical approval',()=>{
  const key='family:triamcinolone-irandarou-oint-15';
  const result=findPublicAtlasProduct(key);
  assert.ok(result?.product);
  assert.equal(result.product.key,key);
  assert.equal(result.visual.productKey,key);
  assert.equal(result.visual.visualKind,'photographic_reference');
  assert.equal(result.representative,false);
  assert.equal(result.visual.labelTextVerified,false);
  assert.equal(result.visual.clinicalApprovalGranted,false);
  assert.equal(atlasResidualReference(key),undefined);
  assert.equal(atlasResidualSearchNotice(key),undefined);
});

test('each Pulmicort concentration uses only its own clearly labeled regional detail photo', async()=>{
  const {createHash}=await import('node:crypto');
  const {readFileSync}=await import('node:fs');
  const {atlasProductPhotoState}=await import('./publicAtlasProduct.ts');
  const manifest=JSON.parse(readFileSync(new URL('../data/catalog-review/atlas-regional-pack-references.json',import.meta.url),'utf8'));
  const keys=['family:pulmicort-cobel-neb-025','family:pulmicort-cobel-neb-05'];
  assert.deepEqual(manifest.entries.map((row:{productKey:string})=>row.productKey),keys);
  assert.equal(manifest.clinicalApprovalGranted,false);
  assert.equal(manifest.iranianPackVerified,false);
  const paths=new Set<string>();
  for (const [index,key] of keys.entries()){
    const reference=atlasResidualReference(key);
    assert.ok(reference);
    assert.equal(reference.kind,'regional_pack');
    assert.match(reference.warning,/بسته‌بندی ایران تأیید نشده/);
    assert.ok(reference.title.includes(index===0?'۰٫۲۵ mg/mL':'۰٫۵ mg/mL'));
    assert.equal(reference.path,manifest.entries[index].displayPath);
    const img=readFileSync(new URL('../..'+ '/public'+reference.path,import.meta.url));
    assert.equal(createHash('sha256').update(img).digest('hex'),manifest.entries[index].displaySha256);
    assert.equal(img.toString('ascii',12,16),'VP8L');
    paths.add(reference.path);
  }
  assert.equal(paths.size,2);
  assert.equal(atlasProductPhotoState(keys[0]).kind,'different-strength');
});

test('Darou Pakhsh 325 adult pack is detail identification only, preserving ordinary safety holds', async()=>{
  const key='family:acetaminophen-daroupakhsh-rectal-325';
  const ref=atlasResidualReference(key);
  assert.equal(ref?.kind,'adult_pack');
  assert.match(ref?.warning??'',/بزرگسالان.*راهنمای مصرف کودک نیست/);
  const {atlasProductPhotoState,findLensLabelCandidates}=await import('./publicAtlasProduct.ts');
  assert.equal(atlasProductPhotoState(key).kind,'different-strength');
  const match=findLensLabelCandidates('استامینوفن داروپخش').candidates.find(x=>x.product.key===key);
  assert.equal(match?.conflict,true);
  assert.equal(match?.referenceKind,'different_strength');
  assert.equal(atlasResidualReference('family:acetaminophen-pharmachemi-rectal-325'),undefined);
  const {createHash}=await import('node:crypto');
  const {readFileSync}=await import('node:fs');
  const img=readFileSync(new URL('../..'+ '/public'+ref!.path,import.meta.url));
  assert.equal(img.length,791936);
  assert.equal(createHash('sha256').update(img).digest('hex'),'0f2504bd7163fcf35ca9b826f331768d4327453f6acffc4bbd68a75892520e68');
  assert.equal(img.toString('ascii',12,16),'VP8L');
});

test('Cosar 250 export photo stays a labeled detail reference with intact provenance', async()=>{
  const key='family:amoxicillin-kowsar';
  const manifest=JSON.parse(readFileSync(new URL('../data/catalog-review/20261220-iramox-250-export-reference.json',import.meta.url),'utf8'));
  const ref=atlasResidualReference(key);
  assert.equal(ref?.kind,'regional_pack');
  assert.match(ref?.warning??'',/صادراتی.*ایران تأیید نشده/);
  assert.equal(ref?.path,manifest.displayPath);
  const source=readFileSync(new URL('../..'+'/'+manifest.sourceOriginalPath,import.meta.url));
  const display=readFileSync(new URL('../..'+'/public'+manifest.displayPath,import.meta.url));
  assert.equal(createHash('sha256').update(source).digest('hex'),manifest.sourceSha256);
  assert.equal(createHash('sha256').update(display).digest('hex'),manifest.displaySha256);
  assert.equal(display.toString('ascii',12,16),'VP8L');
  const {atlasProductPhotoState}=await import('./publicAtlasProduct.ts');
  assert.equal(atlasProductPhotoState(key).kind,'different-strength');
});

test('detail-only photo references have explicit search notices without exact-photo promotion',()=>{
  const cases=[
    ['family:alltone-folimax-30',/مرجع تصویری عمومی.*توصیه مصرف کودک نیست/],
    ['family:vitabiotics-feroglobin-plus-liquid-200',/مرجع تصویری عمومی.*توصیه مصرف کودک نیست/],
    ['family:trimizan-behvazan-oint-15',/برند دیگر.*عکس دقیق/],
    ['family:alfamino-400-recall-review',/فراخوان.*تأیید ایمنی/],
    ['family:pulmicort-cobel-neb-025',/منطقه‌ای.*ایران تأیید نشده/],
    ['family:pulmicort-cobel-neb-05',/منطقه‌ای.*ایران تأیید نشده/],
    ['family:acetaminophen-daroupakhsh-rectal-325',/بزرگسالان.*راهنمای مصرف کودک نیست/],
  ] as const;
  for(const [key,pattern] of cases)assert.match(atlasResidualSearchNotice(key)??'',pattern,key);
  assert.equal(atlasResidualSearchNotice('base:kharazmi-adsol'),undefined);
  assert.equal(atlasResidualSearchNotice('unknown'),undefined);
});

test('Flixotide is a disclosed Turkish detail reference with original bytes',()=>{
  const key='family:flixotide-armad-mdi-125';
  const manifest=JSON.parse(readFileSync(new URL('../data/catalog-review/20261220-flixotide-turkey-reference.json',import.meta.url),'utf8'));
  const reference=atlasResidualReference(key);
  assert.equal(reference?.kind,'regional_pack');
  assert.match(reference?.title??'',/۱۲۵.*۱۲۰.*ترکیه/);
  assert.match(reference?.warning??'',/نمونهٔ خارجی.*بازار ایران تأیید نشده.*نشان منبع/);
  assert.equal(manifest.ownerReuseAttestedForExactOriginalOnly,true);
  assert.equal(manifest.iranianRetailPackVerified,false);
  assert.equal(manifest.clinicalApprovalGranted,false);
  const bytes=readFileSync(new URL('../..'+'/public'+reference!.path,import.meta.url));
  assert.equal(bytes.length,manifest.sourceBytes);
  assert.equal(bytes.subarray(0,3).toString('hex'),'ffd8ff');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.sourceSha256);
  assert.equal(manifest.displaySha256,manifest.sourceSha256);
  assert.notEqual(atlasResidualReference('family:flutizox-jaber-mdi-50')?.path,reference?.path);
  assert.equal(findPublicAtlasProduct(key)?.visual.path===reference?.path,false);
});

test('FTECO aspirator is a disclosed device-only reference, not an exact or gallery photo', async()=>{
  const key='pack:fteco-nasal-aspirator';
  const manifest=JSON.parse(readFileSync(new URL('../data/catalog-review/20261221-fteco-aspirator-device-reference.json',import.meta.url),'utf8'));
  const ref=atlasResidualReference(key);
  assert.equal(ref?.kind,'device_only');
  assert.equal(ref?.caption,'نمای دستگاه؛ شمارهٔ مدل در عکس قابل تأیید نیست.');
  assert.equal(ref?.sourceUrl,manifest.sourceListingUrl);
  assert.equal(ref?.path,manifest.displayPath);
  assert.equal(manifest.exactPackagingVerified,false);
  assert.equal(manifest.photoShowsModelNumber,false);
  assert.equal(manifest.clinicalApprovalGranted,false);
  assert.equal(findPublicAtlasProduct(key),undefined);
  const {atlasProductPhotoState,findLensLabelCandidates}=await import('./publicAtlasProduct.ts');
  assert.equal(atlasProductPhotoState(key).kind,'missing');
  assert.ok(!findLensLabelCandidates('FTECO Nasal Aspirator').candidates.some(x=>x.product.key===key));
  assert.notEqual(atlasResidualReference('pack:fteco-pediatric-spacer')?.kind,'device_only');
  const bytes=readFileSync(new URL('../..'+ '/public'+ref!.path,import.meta.url));
  const original=readFileSync(new URL('../..'+'/'+manifest.sourceOriginalPath,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.displaySha256);
  assert.equal(createHash('sha256').update(original).digest('hex'),manifest.sourceSha256);
  assert.equal(bytes.toString('ascii',12,16),'VP8L');
});
