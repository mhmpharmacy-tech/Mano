import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import packRenders from '../data/catalog-review/atlas-manufacturer-pack-renders.json';
import ownerCatalogScope from '../data/clinical-rules/owner-catalog-scope-v71.json';
import unifiedCatalog from '../data/clinical-rules/unified-product-review.json';
import test from 'node:test';
import assert from 'node:assert/strict';
import { getCatalogReferenceProfile } from './catalogReferenceProfiles.ts';
import { isRetiredAtlasPackageSearch, findLensLabelCandidates, findActiveAtlasProduct, atlasProductPhotoState, atlasQuestionDraft, findPublicAtlasProduct, publicAtlasProducts, searchPublicAtlasProducts } from './publicAtlasProduct.ts';

test('Latin NAN HA stage names match only the same active package', () => {
  for (const [queries, key] of [
    [['NAN HA2', 'NAN HA ۲', 'NAN-HA2', 'NANHA2', 'NAN HA2 400 g'], 'family:nan-ha-2'],
    [['NAN HA1', 'NAN HA ۱', 'NAN-HA1'], 'base:nan-ha-1'],
  ] as const) {
    for (const query of queries) {
      assert.deepEqual(searchPublicAtlasProducts(query).map(product => product.key), [key], query);
      assert.deepEqual(searchPublicAtlasProducts(query, 'medicine'), [], query);
    }
  }
  assert.deepEqual(searchPublicAtlasProducts('NAN HA2 370 g'), []);
});

test('known public visual has a product detail and editable question draft',()=>{
  const key='base:kharazmi-adsol';
  const product=findPublicAtlasProduct(key);
  assert.ok(product);
  assert.ok(atlasQuestionDraft('atlas:'+key).includes(product.product?.name??product.visual.name));
});
test('unknown or arbitrary topic does not prefill a question',()=>{
  assert.equal(findPublicAtlasProduct('not-a-public-product'),undefined);
  assert.equal(atlasQuestionDraft('atlas:not-a-public-product'),'');
  assert.equal(atlasQuestionDraft('fever'),'');
});

test('owner-authorized Daana photos show only the exact selected package', () => {
  for (const [key, strength] of [
    ['family:amorax-dana-125', '125 mg/5 mL'],
    ['family:cephalexin-dana-250', '250 mg/5 mL'],
  ] as const) {
    const state = atlasProductPhotoState(key);
    assert.ok(state.kind === 'available', key);
    assert.equal(state.entry.product.key, key);
    assert.equal(state.entry.product.reportedIdentity?.strength, strength);
    assert.equal(state.entry.visual.productKey, key);
    assert.equal(state.entry.visual.visualKind, 'manufacturer_visual');
    assert.equal(state.entry.representative, false);
    assert.equal(state.entry.visual.labelTextVerified, false);
    assert.equal(state.entry.visual.clinicalApprovalGranted, false);
  }
  const jaber=findPublicAtlasProduct('family:cephalexin-jaber-250');
  assert.equal(jaber?.visual.productKey, 'family:cephalexin-jaber-250');
  assert.equal(jaber?.visual.visualKind, 'reference_reconstruction');
  assert.equal(jaber?.visual.labelTextVerified, false);
  assert.equal(jaber?.visual.clinicalApprovalGranted, false);
  assert.equal(atlasProductPhotoState('family:cephalexin-jaber-250').kind, 'available');
});
test('public identity exceptions do not imply an approved photo',()=>{
  assert.equal(findPublicAtlasProduct('family:tamavir-60-75'),undefined);
  assert.ok(atlasQuestionDraft('atlas:family:tamavir-60-75').includes('تاماویر'));
  assert.ok(publicAtlasProducts.some(p=>p.key==='family:tamavir-60-75'));
  assert.ok(searchPublicAtlasProducts('').some(p=>p.key==='family:cephalexin-dana-250'));
});
test('explicit duplicate package alias stays visual-only',()=>{
  const entry=findPublicAtlasProduct('base:kharazmi-calcicare');
  assert.ok(entry);
  assert.equal(entry.representative,true);
  assert.equal(entry.visual.productKey,'family:kharazmi-calcicare-200');
});

test('text-only active products support direct detail and consultation without claiming an image',()=>{
  const product=publicAtlasProducts.find(p=>!findPublicAtlasProduct(p.key));
  assert.ok(product);
  assert.equal(findActiveAtlasProduct(product.key)?.name,product.name);
  assert.equal(findPublicAtlasProduct(product.key),undefined);
  assert.ok(atlasQuestionDraft('atlas:'+product.key).includes(product.name.slice(0,100)));
  assert.equal(findActiveAtlasProduct('family:tamavir-60-75')?.reportedIdentity?.strength,'60 mg/5 mL');
});

test('owner-retired packages cannot be found or shown in the public atlas', () => {
  for (const key of ['family:acetaminophen-daroupakhsh-rectal-325','family:salbutamol-daroupakhsh-120','family:picodrop-nona-15','family:oseltamivir-mahhakim-60']) {
    assert.equal(findActiveAtlasProduct(key), undefined, key);
    assert.equal(findPublicAtlasProduct(key), undefined, key);
    assert.equal(atlasProductPhotoState(key).kind, 'missing', key);
  }
  for (const key of ['family:pulmicort-cobel-neb-05', 'family:cephalexin-loghman-250', 'family:cephalexin-kowsar-250', 'family:coamoxiclav-tehranchemie-125', 'base:kharazmi-adsol']) {
    assert.equal(atlasProductPhotoState(key).kind, 'available', key);
  }
});

test('only explicitly approved same-identity family mappings may show another manufacturer', () => {
  const cephalexin = atlasProductPhotoState('family:cephalexin-jaber-125');
  assert.ok(cephalexin.kind === 'available' && cephalexin.entry.familyIdentityReference && cephalexin.entry.representative);
  assert.match(cephalexin.entry.visual.sourceName ?? '', /بازسازی/);
  assert.notEqual(atlasProductPhotoState('family:loratadine-tehranchemie-60').kind, 'available');
  const flixotide=atlasProductPhotoState('family:flixotide-armad-mdi-125');
  assert.ok(flixotide.kind==='available' && flixotide.entry.representative && flixotide.entry.visual.regionalPhotographicReference);
  assert.equal(atlasProductPhotoState('family:bromhexine-kharazmi-120').kind, 'available');
});

test('Atlas filters Pulmicort by its written strength without changing photo policy', () => {
  const lower = 'family:pulmicort-cobel-neb-025';
  const higher = 'family:pulmicort-cobel-neb-05';
  for (const q of ['پالمیکورت ۰٫۲۵', 'PULMICORT .25 mg/mL', 'پالمیکورت ٠٫٢٥ میلی‌گرم/میلی‌لیتر']) {
    assert.deepEqual(searchPublicAtlasProducts(q).map(product => product.key), [lower], q);
  }
  assert.deepEqual(searchPublicAtlasProducts('pulmicort 0.5 mg/mL').map(p => p.key), [higher]);
  assert.deepEqual(searchPublicAtlasProducts('pulmicort 25'), []);
  assert.deepEqual(searchPublicAtlasProducts('pulmicort 0.25 mg/2 mL'), []);
  assert.deepEqual(searchPublicAtlasProducts('pulmicort 0.25', 'supplement'), []);
  const photo=atlasProductPhotoState(lower);
  assert.ok(photo.kind==='available' && photo.entry.visual.regionalPhotographicReference);
  assert.equal(photo.entry.product.reportedIdentity?.strength,'0.25 mg/mL');
});

test('a written 250 mg/5 mL query does not inherit strength from a different pack', () => {
  const results = searchPublicAtlasProducts('cephalexin 250 mg/5 mL');
  assert.ok(results.some(product => product.key === 'family:cephalexin-dana-250'));
  assert.ok(!results.some(product => product.key === 'family:cephalexin-dana-125'));
  assert.deepEqual(searchPublicAtlasProducts('cephalexin 250 mg/1 mL'), []);
});

test('local Lens preserves direct catalog reference and compares literal identity text only',()=>{
  const key='family:cephalexin-dana-250';
  const photo=atlasProductPhotoState(key);
  assert.equal(photo.kind,'available');
  if(photo.kind!=='available')throw new Error('Expected preserved exact product visual');
  assert.equal(photo.entry.visual.productKey,key);
  assert.equal(photo.entry.representative,false);
  const c=findLensLabelCandidates('سفال ایکس',{strength:'125 mg/5 mL'}).candidates.find(x=>x.product.key===key);
  assert.ok(c);
  assert.equal(c.referenceKind,'appearance_reference');
  assert.equal(c.rows.find(x=>x.key==='strength')?.status,'different_text');
  for(const query of ['', '250'])assert.equal(findLensLabelCandidates(query).total,0);
  assert.equal(findLensLabelCandidates('تاماویر').candidates[0]?.referenceKind,'none');
});
test('local Lens leaves unentered identity unknown and does not infer a photo from another strength',()=>{
  const c=findLensLabelCandidates('پالمیکورت').candidates.find(x=>x.product.key==='family:pulmicort-cobel-neb-025');
  assert.ok(c);
  assert.equal(c.referenceKind,'representative');
  assert.ok(c.rows.every(x=>x.status==='unknown'));
});

test('Lens English and Persian Pulmicort queries honor the written strength and basis',()=>{
  const lower='family:pulmicort-cobel-neb-025', higher='family:pulmicort-cobel-neb-05';
  for(const q of ['Pulmicort 0.25 mg/mL','PULMICORT .25 mg/mL','پالمیکورت ۰٫۲۵ میلی‌گرم/میلی‌لیتر']){
    const result=findLensLabelCandidates(q);
    assert.deepEqual(result.candidates.map(c=>c.product.key),[lower],q);
    assert.equal(result.candidates[0]?.referenceKind,'representative');
    assert.ok(result.candidates[0]?.rows.every(x=>x.status==='unknown'));
  }
  assert.deepEqual(findLensLabelCandidates('Pulmicort 0.5 mg/mL').candidates.map(c=>c.product.key),[higher]);
  for(const q of ['Pulmicort 0.25 mg/2 mL','Pulmicort 25','250']){
    assert.deepEqual(findLensLabelCandidates(q),{total:0,candidates:[]},q);
  }
});

 test('retired NAN AL110 is not an active product; NAN LF retains its own photo', () => {
  const old = 'base:nan-al110';
  const current = 'family:nan-expertpro-lf';
  assert.equal(findActiveAtlasProduct(old), undefined);
  assert.equal(findPublicAtlasProduct(old), undefined);
  assert.equal(atlasQuestionDraft('atlas:'+old), '');
  assert.ok(!publicAtlasProducts.some(p => p.key === old));
  assert.doesNotMatch(findActiveAtlasProduct(current)?.name ?? '', /AL\s*110/i);
  const state = atlasProductPhotoState(current);
  assert.equal(state.kind, 'available');
  if (state.kind === 'available') {
    assert.equal(state.entry.visual.productKey, current);
    assert.doesNotMatch(state.entry.visual.name, /AL\s*110/i);
  }
});

test('retired NAN AL110 searches do not list NAN LF as a replacement', () => {
  for (const q of ['NAN AL 110', 'nan al110', 'NAN-AL-110', 'NAN AL ۱۱۰', 'نان ال ۱۱۰', 'شیر خشک نان ال ۱۱۰ نستله', 'AL110', 'ال ١١٠']) {
    assert.equal(isRetiredAtlasPackageSearch(q), true, q);
    assert.deepEqual(searchPublicAtlasProducts(q), [], q);
    assert.deepEqual(searchPublicAtlasProducts(q, 'special_formula'), [], q);
    assert.deepEqual(findLensLabelCandidates(q), {total:0,candidates:[]}, q);
  }
  for (const q of ['NAN Expertpro LF', 'NAN LF', 'NAN-LF', 'نان ال اف', 'نان ال‌اف']) {
    assert.equal(isRetiredAtlasPackageSearch(q), false, q);
    assert.deepEqual(searchPublicAtlasProducts(q).map(product => product.key), ['family:nan-expertpro-lf'], q);
    assert.equal(findLensLabelCandidates(q).candidates[0]?.product.key, 'family:nan-expertpro-lf', q);
  }
  assert.deepEqual(searchPublicAtlasProducts('NAN-LF', 'medicine'), []);
  assert.equal(isRetiredAtlasPackageSearch('110'), false);
  assert.equal(isRetiredAtlasPackageSearch('NAN AL 1100'), false);
  assert.equal(isRetiredAtlasPackageSearch('پالمیکورت ۰٫۲۵'), false);
  assert.ok(!searchPublicAtlasProducts('NAN AL 110 400 g').some(p => p.key === 'family:nan-expertpro-lf'));
});

test('Persian Feroglobin Plus brand spelling finds only that catalog record',()=>{
  const key='family:vitabiotics-feroglobin-plus-liquid-200';
  for(const q of ['فروگلوبین پلاس','فروگلوبین لیکوئید پلاس','فروگلوبین لیکویید پلاس','Feroglobin Plus']){
    assert.deepEqual(searchPublicAtlasProducts(q).map(product=>product.key),[key],q);
    assert.deepEqual(findLensLabelCandidates(q).candidates.map(candidate=>candidate.product.key),[key],q);
  }
  assert.equal(findPublicAtlasProduct(key),undefined);
  assert.equal(atlasProductPhotoState(key).kind,'missing');
});


test('only the owner-removed Mahhakim 60 mL liquid is hidden; 30 mg capsules remain',()=>{
  const key='family:oseltamivir-mahhakim-60';
  assert.ok(ownerCatalogScope.excludedKeys.includes(key));
  assert.equal(unifiedCatalog.items.find(product=>product.key===key)?.reportedIdentity?.strength,'30 mg/5 mL');
  assert.equal(findActiveAtlasProduct(key),undefined);
  assert.equal(findPublicAtlasProduct(key),undefined);
  assert.equal(atlasQuestionDraft('atlas:'+key),'');
  assert.ok(!searchPublicAtlasProducts('').some(product=>product.key===key));
  assert.ok(!searchPublicAtlasProducts('اسلتامیویر').some(product=>product.key===key));
  assert.ok(!findLensLabelCandidates('اسلتامیویر').candidates.some(({product})=>product.key===key));
  for(const capsule of ['family:mahbaflu-30','family:flubaan-tehrandaru-30','family:tamiflu-rojin-30']){
    const product=findActiveAtlasProduct(capsule);
    assert.equal(product?.reportedIdentity?.strength,'30 mg',capsule);
    assert.ok(searchPublicAtlasProducts('اسلتامیویر 30 mg').some(result=>result.key===capsule),capsule);
  }
});

test('removed 325 mg packages have no public photo', () => {
  assert.equal(atlasProductPhotoState('family:acetaminophen-pharmachemi-rectal-325').kind,'missing');
  assert.equal(atlasProductPhotoState('family:acetaminophen-daroupakhsh-rectal-325').kind,'missing');
});

test('reviewed regional family photos retain their actual source brand and nonclinical scope', () => {
  for (const [key, source] of [
    ['family:budecort-koushan-neb-05', /Budecort/],
    ['family:albendazole-cipla-400', /Bendex-400/],
    ['family:kingazole-rayan-400', /Bendex-400/],
  ] as const) {
    const photo = atlasProductPhotoState(key);
    assert.ok(photo.kind === 'available' && photo.entry.representative);
    assert.ok(photo.entry.visual.regionalPhotographicReference);
    assert.match(photo.entry.visual.sourceName ?? '', source);
    assert.equal(photo.entry.visual.clinicalApprovalGranted, false);
    assert.equal(photo.entry.visual.labelTextVerified, false);
  }
  const cipro = atlasProductPhotoState('family:ciprofloxacin-dana-unitdose-05');
  assert.ok(cipro.kind === 'available' && cipro.entry.representative);
  assert.equal(cipro.entry.visual.imageOrigin, 'manufacturer_pack_render');
  assert.equal(cipro.entry.visual.clinicalApprovalGranted, false);
  assert.match(cipro.entry.visual.limitation ?? '', /۰٫۲۵.*۰٫۵/);
  const phen = atlasProductPhotoState('family:phenolglycerin-kimiagar-10');
  assert.ok(phen.kind === 'available' && phen.entry.visual.regionalPhotographicReference);
  assert.equal(phen.entry.visual.labelTextVerified, false);
});

test('manufacturer pack artwork retains its original and lossless display hashes', () => {
  for (const row of packRenders.entries) {
    for (const [path, expected] of [['../../public'+row.path,row.sha256],['../../'+row.sourceOriginal,row.sourceSha256]]) {
      const bytes=readFileSync(new URL(path,import.meta.url));
      assert.equal(createHash('sha256').update(bytes).digest('hex'),expected);
    }
    assert.equal(row.imageOrigin,'manufacturer_pack_render');
    assert.equal(row.clinicalApprovalGranted,false);
  }
});


test('Persian package spelling variants find the corresponding intake records', () => {
  assert.deepEqual(searchPublicAtlasProducts('کولدا ماریس').map(p => p.key).sort(),
    ['pack:colda-maris-plus-20', 'pack:colda-maris-pro-20']);
  assert.ok(searchPublicAtlasProducts('ایویکیدز').some(p => p.key === 'pack:eviderm-evikids-head-body-200'));
  assert.ok(searchPublicAtlasProducts('ساپو زینک').some(p => p.key === 'pack:saponine-sapo-zinc-200'));
});

test('Kid3 Forte projects carton-confirmed mL strength while leaving raw history and ordinary Kid3 unchanged',()=>{
  const forte='family:bsk-kid3-fort-15';
  assert.equal(unifiedCatalog.items.find(row=>row.key===forte)?.reportedIdentity?.strength,'400 IU/drop');
  assert.equal(findActiveAtlasProduct(forte)?.reportedIdentity?.strength,'12000 IU/mL');
  assert.equal(publicAtlasProducts.find(row=>row.key===forte)?.reportedIdentity?.strength,'12000 IU/mL');
  assert.equal(findActiveAtlasProduct('family:bsk-kid3-15')?.reportedIdentity?.strength,'400 IU/mL');
});

test('Arta Baby public identity does not assert a disputed probiotic strain',()=>{
  const key='family:arta-baby-synbiotic-30';
  assert.match(unifiedCatalog.items.find(row=>row.key===key)?.reportedIdentity?.active??'',/BB-12/);
  assert.equal(findActiveAtlasProduct(key)?.reportedIdentity?.active,'سین‌بیوتیک؛ سویه‌های بسته نیازمند تطبیق');
});

test('public package lookup does not promote held CalciKid or Baby Juice label facts', () => {
  const calcium = publicAtlasProducts.find(row=>row.key==='family:eurhovital-calcikid-200');
  const baby = publicAtlasProducts.find(row=>row.key==='base:eurhovital-baby-juice');
  assert.ok(calcium && baby);
  assert.equal(calcium.reportedIdentity?.strength, null);
  assert.match(calcium.reportedIdentity?.active ?? '', /D3/);
  assert.doesNotMatch(calcium.reportedIdentity?.active ?? '', /D2|10 µg/);
  assert.ok(calcium.ingredients?.includes('ویتامین K2'));
  assert.ok(!baby.ingredients?.includes('ویتامین K'));
});

test('exact reference warnings keep Kid3 concentration conflict and Catosin age boundary',()=>{
 const fort=getCatalogReferenceProfile('family:bsk-kid3-fort-15');
 assert.ok(fort);
 assert.match(fort.reportedStrengthDisplayFa??'', /۱۲٬۰۰۰/);
 assert.match(fort.identityConflictFa??'', /۱٬۲۰۰/);
 assert.match(fort.warningsFa, /تعداد قطره/);
 assert.match(fort.doseReferenceFa, /بدون دوز محاسبه‌پذیر/);
 assert.doesNotMatch(getCatalogReferenceProfile('family:bsk-kid3-15')?.warningsFa??'', /۱۲٬۰۰۰/);
 assert.match(getCatalogReferenceProfile('family:catosin-plus-sina-mdi-25-125')?.ageGroupFa??'', /۱۲ سال و کمتر/);
 assert.doesNotMatch(getCatalogReferenceProfile('family:seroflo-koushan-mdi-25-125')?.ageGroupFa??'', /۱۲ سال و کمتر/);
});

test('specific oral-care product facts never transfer fluoride quantities to a flavor or instructions to a brush',()=>{
 const banana=getCatalogReferenceProfile('family:irox-kids-dental-banana');
 assert.ok(banana); assert.match(banana.indicationSummaryFa,/حاوی فلوراید/);
 assert.doesNotMatch(banana.indicationSummaryFa,/۰٫۳۵/);
 for(const key of ['pack:babyland-kids-toothbrush-379','pack:rejoy-reborn-toothbrush-202']){
  const brush=getCatalogReferenceProfile(key); assert.ok(brush);
  assert.match(brush.doseReferenceFa,/دوز دارویی ندارد/);
  assert.doesNotMatch(brush.administrationFa,/فلوراید/);
 }
});

test('Owner-reviewed Majan and Cicavest identities also apply to search', () => {
  const cream = 'family:proderma-cicavest';
  assert.equal(publicAtlasProducts.find(p=>p.key===cream)?.reportedIdentity?.pack,'100 mL');
  assert.ok(searchPublicAtlasProducts('سیکاوست 100 ml').some(p=>p.key===cream));
  assert.ok(!searchPublicAtlasProducts('سیکاوست 40 ml').some(p=>p.key===cream));
  for (const key of ['family:majan-rice-135','family:majan-wheat-honey-135']) {
    assert.equal(publicAtlasProducts.find(p=>p.key===key)?.reportedIdentity?.form,'فرنی آمادهٔ مصرف');
  }
});
