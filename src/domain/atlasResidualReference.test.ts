import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { atlasResidualReference, atlasResidualSearchNotice, atlasDisplayableIdentificationReference } from './atlasResidualReference.ts';
import { findPublicAtlasProduct, atlasProductPhotoState } from './publicAtlasProduct.ts';

test('active residual products retain distinct limitations without becoming ordinary product images',()=>{
  for(const [key,kind] of [
    ['family:alfamino-400-recall-review','recall_only'],
    ['family:vitabiotics-feroglobin-plus-liquid-200','general_only'],
  ] as const){
    assert.equal(atlasResidualReference(key)?.kind,kind);
    assert.equal(findPublicAtlasProduct(key),undefined);
  }
  assert.equal(atlasResidualReference('family:tamavir-60-75')?.kind,'reviewed_alternate');
  assert.equal(atlasResidualReference('unknown'),undefined);
});

test('removed Mahhakim 60 mL liquid has no Atlas image, search notice or detail reference',()=>{
  const key='family:oseltamivir-mahhakim-60';
  assert.equal(atlasResidualReference(key),undefined);
  assert.equal(atlasResidualSearchNotice(key),undefined);
  assert.equal(findPublicAtlasProduct(key),undefined);
});

test('Trimizan has its own source-backed visual reference without clinical or label approval',()=>{
  const key='family:trimizan-behvazan-oint-15';
  const photo=findPublicAtlasProduct(key);
  assert.ok(photo?.representative && photo.visual.regionalPhotographicReference);
  assert.equal(photo.visual.clinicalApprovalGranted,false);
  assert.equal(photo.visual.labelTextVerified,false);
  assert.equal(atlasResidualReference(key),undefined);
  const manifest=JSON.parse(readFileSync(new URL('../data/catalog-review/atlas-regional-photo-references.json',import.meta.url),'utf8'));
  const row=manifest.entries.find((r:{productKey:string})=>r.productKey===key);
  assert.ok(row);
  assert.equal(row.expectedIdentity.pack,'15 گرم');
  assert.equal(row.expectedIdentity.strength,'0.1%');
  assert.equal(row.iranianRetailPackVerified,false);
  assert.equal(photo.visual.path,row.path);
  const source=readFileSync(new URL('../../'+row.sourceOriginal,import.meta.url));
  const display=readFileSync(new URL('../../public'+row.path,import.meta.url));
  assert.equal(createHash('sha256').update(source).digest('hex'),row.sourceSha256);
  assert.equal(createHash('sha256').update(display).digest('hex'),row.sha256);
  assert.equal(display.toString('ascii',12,16),'VP8L');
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
    if(index===0){
      const photo=atlasProductPhotoState(key);
      assert.ok(photo.kind==='available' && photo.entry.visual.regionalPhotographicReference);
      assert.equal(atlasResidualReference(key),undefined);
      paths.add(photo.entry.visual.path);
      continue;
    }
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
  const lower=atlasProductPhotoState(keys[0]);
  assert.ok(lower.kind==='available' && lower.entry.visual.regionalPhotographicReference);
  assert.equal(atlasResidualReference(keys[0]),undefined);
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
    ['family:vitabiotics-feroglobin-plus-liquid-200',/مرجع تصویری عمومی.*توصیه مصرف کودک نیست/],
    ['family:alfamino-400-recall-review',/فراخوان.*تأیید ایمنی/],
    ['family:pulmicort-cobel-neb-05',/منطقه‌ای.*ایران تأیید نشده/],
    ['family:acetaminophen-daroupakhsh-rectal-325',/بزرگسالان.*راهنمای مصرف کودک نیست/],
  ] as const;
  for(const [key,pattern] of cases)assert.match(atlasResidualSearchNotice(key)??'',pattern,key);
  assert.equal(atlasResidualSearchNotice('base:kharazmi-adsol'),undefined);
  assert.equal(atlasResidualSearchNotice('unknown'),undefined);
});

test('Flixotide now uses a labeled regional photographic reference',()=>{
  const key='family:flixotide-armad-mdi-125';
  const manifest=JSON.parse(readFileSync(new URL('../data/catalog-review/20261220-flixotide-turkey-reference.json',import.meta.url),'utf8'));
  assert.equal(manifest.ownerApprovedReconstruction,true);
  assert.equal(manifest.iranianRetailPackVerified,false);
  assert.equal(manifest.clinicalApprovalGranted,false);
  assert.equal(atlasResidualReference(key),undefined);
  const photo=findPublicAtlasProduct(key);
  assert.ok(photo?.representative && photo.visual.regionalPhotographicReference);
  assert.match(photo.visual.limitation??'',/بازار ایران/);
  assert.notEqual(photo.visual.path,manifest.displayPath);
});

test('reviewed alternate images remain separate from selected-product identity', async () => {
  const keys = [
    'family:loratadine-tehranchemie-60',
    'family:salbutamol-daroupakhsh-120',
  ];
  const {atlasProductPhotoState, findActiveAtlasProduct}=await import('./publicAtlasProduct.ts');
  for(const key of keys){
    const ref=atlasResidualReference(key);
    assert.equal(ref?.kind,'reviewed_alternate',key);
    assert.match(ref!.warning,/بستهٔ مرجع متفاوت/);
    assert.equal(atlasProductPhotoState(key).kind,'missing');
    const bytes=readFileSync(new URL('../..'+'/public'+ref!.path,import.meta.url));
    assert.ok(bytes.length>100);
    assert.ok(findActiveAtlasProduct(key));
  }
});

test('Folimax uses its own labeled photographic reference',()=>{
  const key='family:alltone-folimax-30';
  const photo=findPublicAtlasProduct(key);
  assert.ok(photo?.representative && photo.visual.regionalPhotographicReference);
  assert.equal(atlasResidualReference(key),undefined);
  assert.equal(photo.visual.clinicalApprovalGranted,false);
});

test('identification thumbnails retain explicit regional and adult restrictions',()=>{
  for(const [key,kind,warning] of [
    ['family:amoxicillin-kowsar','regional_pack',/صادراتی.*ایران تأیید نشده/],
    ['family:acetaminophen-daroupakhsh-rectal-325','adult_pack',/راهنمای مصرف کودک نیست/],
  ] as const){
    const ref=atlasDisplayableIdentificationReference(key);
    assert.equal(ref?.kind,kind);
    assert.match(ref?.warning??'',warning);
    assert.equal(atlasProductPhotoState(key).kind,'different-strength');
  }
  assert.equal(atlasDisplayableIdentificationReference('family:alfamino-400-recall-review'),undefined);
  assert.equal(atlasDisplayableIdentificationReference('family:amorax-dana'),undefined);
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

test('Exir dextromethorphan 120 mL is labeled for the 60 mL selection',()=>{
  const photo=findPublicAtlasProduct('family:dextromethorphan-exir-60');
  assert.ok(photo?.representative && photo.visual.regionalPhotographicReference);
  assert.match(photo.visual.limitation??'',/۱۲۰.*۶۰/);
  assert.equal(photo.visual.clinicalApprovalGranted,false);
  assert.equal(atlasResidualReference('family:dextromethorphan-exir-60'),undefined);
});

test('owner-retired Shayegan famotidine is absent from the active atlas and references',()=>{
  const key='family:famotidine-shayegan';
  assert.equal(atlasResidualReference(key),undefined);
  assert.equal(findPublicAtlasProduct(key),undefined);
  assert.equal(atlasProductPhotoState(key).kind,'missing');
});

test('Tamavir archived reference stays bound to confirmed 60 mg/5 mL and preserves bytes',()=>{
  const row=JSON.parse(readFileSync('src/data/catalog-review/tamavir-60-archived-reference.json','utf8'));
  const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
  assert.equal(hash(readFileSync(row.sourceArchive)),row.sourceSha256);
  const display=readFileSync('public'+row.displayPath);
  assert.equal(hash(display),row.displaySha256);
  assert.equal(display.toString('ascii',12,16),'VP8L');
  assert.equal(row.clinicalApprovalGranted,false);
  assert.equal(row.labelTextVerified,false);
  assert.equal(row.exactPackageVerified,false);
  assert.equal(atlasDisplayableIdentificationReference(row.productKey)?.path,row.displayPath);
  assert.equal(findPublicAtlasProduct(row.productKey),undefined);
  assert.equal(atlasResidualReference('family:oseltamivir-mahhakim-60'),undefined);
});

test('owner-retired packages have no active atlas reference',async()=>{
 const {findActiveAtlasProduct}=await import('./publicAtlasProduct.ts');
 for(const key of ['family:flutizox-jaber-mdi-50','family:carbomer-sina-gel-10','family:picolaxin-behsa-15']){
   assert.equal(findActiveAtlasProduct(key),undefined);
   assert.equal(atlasResidualReference(key),undefined);
   assert.equal(atlasProductPhotoState(key).kind,'missing');
 }
});
