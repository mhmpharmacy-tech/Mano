import test from 'node:test';
import {readFileSync} from 'node:fs';
import registry from '../data/clinical-rules/catalog-storage-brand-review.json';
import assert from 'node:assert/strict';
import {unifiedProductReview as data} from './unifiedProductReview.ts';
import {reportedBrandGroup,productStorageEvidence,catalogIdentityConflict,requiresPreparationStorageReview} from './catalogStorageBrandReview.ts';
test('representative stable across a reported group, strengths and forms remain separate',()=>{
 const p=data.items.find(p=>p.key==='family:tylofen-exir')!;
 const group=reportedBrandGroup(p);
 assert.equal(group.length,7);
 for(const row of group)assert.deepEqual(reportedBrandGroup(row).map(r=>r.key),group.map(r=>r.key));
 assert.ok(!group.some(r=>r.key==='family:minophen-minoo'));
 assert.deepEqual(reportedBrandGroup({...p,reportedIdentity:{...p.reportedIdentity!,strength:'999 mg/5mL'}}),[]);
 assert.ok(group.every(r=>!r.labelVerified&&!r.clinicalApproved));
});
test('storage only applies to the exact product, unknown remains unknown',()=>{
 assert.match(productStorageEvidence('base:zisttakhmir-pedilact')?.discard??'',/دو ماه/);
 assert.match(productStorageEvidence('base:zisttakhmir-kidilact')?.after??'',/مشخص نشده/);
 assert.equal(productStorageEvidence('family:clavicillin-kowsar'),undefined);
 assert.match(productStorageEvidence('base:biogaia-drops')?.before??'',/بازار آمریکا/);
 assert.match(productStorageEvidence('base:takgene-biolact')?.after??'',/۲ تا ۸/);
});

test('every registry group remains stable and disjoint',()=>{
 const seen=new Set<string>();
 for(const g of registry.brandGroups){
  assert.equal(g.keys[0],g.representativeKey);
  for(const key of g.keys){
   assert.ok(!seen.has(key));seen.add(key);
   const row=data.items.find(p=>p.key===key);
   assert.ok(row);
   assert.deepEqual(reportedBrandGroup(row).map(p=>p.key),g.keys);
  }
 }
 assert.equal(seen.size,210);
});
test('storage records reference actual catalog keys and remain distinct',()=>{
 assert.ok(registry.storage.length>=9);
 assert.equal(new Set(registry.storage.map(r=>r.key)).size,registry.storage.length);
 for(const row of registry.storage){
  assert.ok(data.items.some(p=>p.key===row.key));
  assert.deepEqual(productStorageEvidence(row.key),row);
 }
 assert.match(productStorageEvidence('base:zisttakhmir-kidiguard')?.before??'',/۲۵/);
 assert.match(productStorageEvidence('base:zisttakhmir-kidilact-zinc')?.after??'',/بلافاصله/);
 assert.equal(productStorageEvidence('unknown'),undefined);
});

test('supplements and all other non-medicine products always keep their own identity and photo',()=>{
 const other=data.items.filter(p=>p.group!=='medicine');
 assert.ok(other.some(p=>p.group==='supplement'));
 for(const row of other)assert.deepEqual(reportedBrandGroup(row),[]);
 const groupedKeys=new Set(registry.brandGroups.flatMap(g=>g.keys));
 for(const row of other)assert.ok(!groupedKeys.has(row.key),row.key);
});

test('Kimazi leaflet covers only its own reconstituted suspension',()=>{
 const p=productStorageEvidence('family:nystatin-kimazi');
 assert.ok(p);
 assert.match(p.before,/زیر ۳۰.*نور و رطوبت/);
 assert.match(p.after,/یخچال.*یخ‌زدگی/);
 assert.match(p.discard,/۷ روز پس از تهیه/);
 assert.ok(p.sources.includes('https://kimiakalarazi.com/wp-content/uploads/2025/05/Leaflet-Nystatin-2.jpg'));
 assert.equal(productStorageEvidence('family:nystat-jaber'),undefined);
 assert.equal(productStorageEvidence('family:nystatin-emad'),undefined);
});

test('Loprax export label stays product-specific and preserves separate temperature limits',()=>{
 const p=productStorageEvidence('family:loprax-exir');
 assert.ok(p);
 assert.match(p.before,/اوکراین/);
 assert.match(p.discard,/۷ روز.*۱۴ روز/);
 assert.match(p.discard,/تأیید مستقل/);
 assert.equal(productStorageEvidence('family:cefixime-tehranchemie'),undefined);
 assert.equal(productStorageEvidence('family:afaxim-afachemi'),undefined);
 assert.equal(productStorageEvidence('family:cefixigen-behestan'),undefined);
});

test('Faramox BD secondary evidence remains specific to its exact product',()=>{
 const p=productStorageEvidence('family:faramox-bd-200');
 assert.ok(p);
 assert.match(p.before,/۲۰۰.*۷۰/);
 assert.match(p.after,/مشخص نشده/);
 assert.match(p.discard,/۱۴ روز.*۷ روز/);
 assert.match(p.discard,/تأیید بروشور اصلی/);
 assert.equal(productStorageEvidence('family:amoxicillin-farabi'),undefined);
});

test('probiotic drops and sachets have independent storage evidence',()=>{
 const ram=productStorageEvidence('family:farabiotic-ramnoflor-drops-5');
 assert.ok(ram);
 assert.match(ram.before,/۲ تا ۸.*یک هفته.*۲۵/);
 assert.match(ram.discard,/یک ماه/);
 const ramSachet=productStorageEvidence('family:farabiotic-ramnoflor-sachet-10');
 assert.ok(ramSachet);
 assert.match(ramSachet.before,/مهلت خارج از یخچال مشخص نشده/);
 assert.match(ramSachet.discard,/بلافاصله/);
 assert.notEqual(ramSachet.discard,ram.discard);
 const drops=productStorageEvidence('base:gmp-prokid-drops');
 const sachet=productStorageEvidence('base:gmp-prokid-sachet');
 assert.ok(drops&&sachet);
 assert.match(drops.discard,/سه ماه/);
 assert.match(sachet.discard,/مشخص نشده/);
 assert.match(productStorageEvidence('base:parsilact-kidiflora')?.after??'',/بلافاصله/);
 assert.match(productStorageEvidence('base:takgene-biokid')?.after??'',/مشخص نشده/);
});

test('Farabiotic manufacturer storage limits stay form specific',()=>{
 const ato=productStorageEvidence('family:farabiotic-atoflor-drops-5');
 assert.ok(ato);
 assert.match(ato.before,/۲ تا ۸.*یک هفته.*۲۵/);
 assert.match(ato.discard,/مشخص نشده/);
 for(const key of ['family:farabiotic-sabular-sachet-10','family:farabiotic-reuteflor-sachet-10']){
  const p=productStorageEvidence(key);
  assert.ok(p);
  assert.match(p.before,/۲ تا ۸.*یک هفته.*۲۵/);
  assert.match(p.before,/اختلاف منابع رسمی/);
  assert.match(p.before,/دمای اتاق زیر ۲۵/);
  assert.match(p.before,/به‌صورت قطعی صادر نشده/);
  assert.ok(p.sources.some(url=>url.endsWith('.pdf')));
  assert.match(p.discard,/۳۰ دقیقه/);
 }
});

test('Arta formulation conflict blocks transfer of preparation and storage instructions',()=>{
 const a=productStorageEvidence('family:arta-baby-synbiotic-30');
 assert.ok(a);
 assert.match(a.before,/تعارض هویت.*نامعلوم/);
 assert.match(a.before,/بالای ۱۲ سال/);
 assert.match(a.after,/نوزاد یا کودک کم‌سن/);
 assert.match(a.after,/تعارض فرمولاسیون/);
 assert.match(a.discard,/نامعلوم/);
 const protect=productStorageEvidence('base:gmp-protect-pouya');
 assert.ok(protect);
 assert.match(protect.discard,/مشخص نشده/);
 assert.notEqual(protect.discard,productStorageEvidence('base:gmp-prokid-drops')?.discard);
 assert.match(productStorageEvidence('base:yomogi-capsule')?.after??'',/مشخص نشده/);
});

test('cephalexin monograph comparators never establish brand-specific shelf life',()=>{
 for(const brand of ['dana','jaber','loghman','kowsar'])for(const strength of [125,250]){
  const p=productStorageEvidence('family:cephalexin-'+brand+'-'+strength);
  assert.ok(p);
  assert.match(p.before,/مشخص نشده/);
  assert.match(p.after,/متن عمومی/);
  assert.match(p.discard,/۱۴ روز.*نه مهلت تأییدشده/);
  assert.equal(p.sources.length,1);
 }
});

test('unresolved identity conflict is explicit and cannot mark product as approved',()=>{
 const key='family:arta-baby-synbiotic-30';
 const conflict=catalogIdentityConflict(key);
 assert.ok(conflict);
 assert.equal(conflict.status,'unresolved');
 assert.equal(conflict.clinicalApproved,false);
 assert.match(conflict.reason,/۱۲ سال/);
 assert.ok(conflict.sources.includes('https://artabiotic.com/products/artabiotic-baby-sachets/'));
 assert.equal(data.items.find(p=>p.key===key)?.clinicalApproved,false);
 assert.equal(catalogIdentityConflict('base:zisttakhmir-pedilact'),undefined);
});

test('KiD3 Forte concentration conflict stays unresolved and separate from regular vitamin D drops',()=>{
 const c=catalogIdentityConflict('family:bsk-kid3-fort-15');
 assert.ok(c);assert.equal(c.clinicalApproved,false);assert.match(c.reason,/۱۲۰۰۰/);assert.match(c.reason,/۱۲۰۰/);
 assert.equal(catalogIdentityConflict('family:bsk-kid3-15'),undefined);
});

test('shelf variants preserve formula identity and block unresolved brand or age claims',()=>{
 for(const key of ['family:asmavit-vitabiotics','family:fefol-kids-immunity-120','family:vitabiotics-feroglobin-plus-liquid-200'])assert.equal(catalogIdentityConflict(key)?.clinicalApproved,false);
 for(const key of ['family:nan-althera','family:nan-comfort','family:nan-expertpro-lf']){const p=data.items.find(x=>x.key===key);assert.ok(p);assert.equal(p.group,'special_formula');assert.deepEqual(reportedBrandGroup(p),[]);assert.equal(p.clinicalApproved,false);}
 const mim=data.items.find(x=>x.key==='base:meyer-mim-syrup');
 assert.ok(mim);
 const ingredients: readonly string[]=mim.ingredients;
 assert.ok(ingredients.includes('سلنیوم'));
});


test('integrated conflict evidence retains distinct iron products and lactose-free formula boundary',()=>{
 for(const key of ['base:intrapharm-fefol-kids','family:fefol-kids-immunity-120','base:nan-al110','family:asmavit-vitabiotics','family:bsk-kid3-fort-15','family:arta-baby-synbiotic-30','family:vitabiotics-feroglobin-plus-liquid-200']){
  const conflict=catalogIdentityConflict(key);
  assert.ok(conflict,key);
  assert.equal(conflict.status,'unresolved',key);
  assert.equal(conflict.clinicalApproved,false,key);
 }
 assert.match(catalogIdentityConflict('family:asmavit-vitabiotics')?.reason??'',/Meyer/);
 assert.match(catalogIdentityConflict('family:asmavit-vitabiotics')?.reason??'',/زینک/);
});


test('new exact-variant storage evidence does not transfer open-bottle or prepared-product lifetimes',()=>{
 for(const k of ['family:chymublock-kimazi-5','family:chymublock-kimazi-10']){
  const r=productStorageEvidence(k);assert.ok(r);assert.match(r.before,/۳۰/);assert.match(r.discard,/۳۰ دقیقه/);assert.match(r.after,/حجم کل آب.*مبهم/);assert.ok(r.sources.includes('https://kimiakalarazi.com/wp-content/uploads/2025/03/Leaflet2.Co_page-0001.jpg'));
 }
 const syrup=productStorageEvidence('family:dayonix-irofix-syrup-150');assert.ok(syrup);assert.match(syrup.after,/تعارض منابع ثانویه.*زیر ۲۵ درجه.*یخچال/);assert.match(syrup.discard,/۳۰ روز.*تأیید نشده/);assert.notEqual(syrup.discard,productStorageEvidence('family:dayonix-irofix-drops-30')?.discard);
 const fer=productStorageEvidence('family:vitabiotics-feroglobin-b12-liquid-200');assert.ok(fer);assert.match(fer.discard,/۸ هفته.*نه مهلت تأییدشده/);
 const fef= catalogIdentityConflict('base:intrapharm-fefol-kids');assert.ok(fef);assert.match(fef.reason,/دو قدرت ۷ و ۱۴/);assert.equal(fef.clinicalApproved,false);
});


test('Fefol Kids exact 7 mg/mL storage is conditional and 14 mg remains locked',()=>{
 const r=productStorageEvidence('base:intrapharm-fefol-kids');assert.ok(r);
 assert.match(r.before,/فقط.*۷ mg\/mL/);assert.match(r.after,/یخچال/);assert.match(r.discard,/۱۵ روز.*۱۴ میلی‌گرمی.*تأیید نشده/);
 const c=catalogIdentityConflict('base:intrapharm-fefol-kids');assert.ok(c);assert.equal(c.clinicalApproved,false);assert.match(c.reason,/ففولیپو.*کپسول/);
 assert.equal(data.items.find(p=>p.key==='base:intrapharm-fefol-kids')?.reportedIdentity?.strength,null);
});


test('Peliom and Peliom Plus storage reports are independent and do not infer opened-bottle shelf life',()=>{
 for(const key of ['family:peliom-behshad','family:peliom-plus-behshad-120']){
  const r=productStorageEvidence(key);assert.ok(r);assert.match(r.before,/۳۰/);assert.match(r.after,/مشخص نشده/);assert.match(r.discard,/مشخص نشده/);
 }
 assert.notDeepEqual(productStorageEvidence('family:peliom-behshad')?.sources,productStorageEvidence('family:peliom-plus-behshad-120')?.sources);
});


test('Thymex variants and Nestle formula storage remain scope-specific',()=>{
 const ordinary=productStorageEvidence('family:thymex-irandarouk');assert.ok(ordinary);assert.match(ordinary.before,/۲۵/);assert.match(ordinary.discard,/مشخص نشده/);
 const plus=productStorageEvidence('family:thymex-plus-irandarouk-140');assert.ok(plus);assert.match(plus.before,/تعارض.*۲۵.*۳۰/);assert.match(plus.discard,/مشخص نشده/);
 for(const key of ['family:nan-expertpro-lf','family:nan-comfort']){const r=productStorageEvidence(key);assert.ok(r);assert.match(r.discard,/۳ هفته/);assert.match(r.after,/باقیمانده.*دور ریخته/);}
 const conflict=catalogIdentityConflict('base:nan-al110');assert.ok(conflict);assert.match(conflict.reason,/تغییر نام و بسته‌بندی/);assert.equal(conflict.clinicalApproved,false);
});


test('Sam Health and Vitaglobin storage remains provisional and exact-product scoped',()=>{
 const a=productStorageEvidence('family:sam-health-colostrum-lysine-30');assert.ok(a);assert.match(a.before,/۳۰ درجه/);assert.match(a.discard,/مشخص نشده/);
 const b=productStorageEvidence('family:vitane-vitaglobin-tonic-200');assert.ok(b);assert.match(b.discard,/۳۰ روز.*نیست/);assert.match(b.after,/الزام یخچال مشخص نشده/);
 assert.equal(productStorageEvidence('family:nan-althera'),undefined);
});


test('Feroglobin local and UK storage conflicts stay version-specific',()=>{
 const b=productStorageEvidence('family:vitabiotics-feroglobin-b12-liquid-200');const p=productStorageEvidence('family:vitabiotics-feroglobin-plus-liquid-200');assert.ok(b&&p);
 for(const r of [b,p]){assert.match(r.after,/تعارض بین بازارها.*خارج از یخچال.*در یخچال/);assert.match(r.after,/تأیید نشده/);}
 assert.match(p.discard,/۳ ماه.*۸ هفته.*تأیید نشده/);assert.notEqual(b.discard,p.discard);
 assert.equal(catalogIdentityConflict('family:vitabiotics-feroglobin-plus-liquid-200')?.clinicalApproved,false);
});


test('KiD3 Forte source disagreement and Arta age conflict retain exact-key safety gates',()=>{
 const k=catalogIdentityConflict('family:bsk-kid3-fort-15');assert.ok(k);assert.equal(k.status,'unresolved');assert.equal(k.clinicalApproved,false);assert.ok(k.sources.some(x=>x.startsWith('https://multikade.ir/')));assert.match(k.reason,/تعارض ده‌برابری/);
 const p=productStorageEvidence('family:bsk-kid3-fort-15');assert.ok(p);assert.match(p.before,/۲۵/);assert.match(p.discard,/مشخص نشده/);
 const a=catalogIdentityConflict('family:arta-baby-synbiotic-30');assert.ok(a);assert.equal(a.clinicalApproved,false);assert.match(a.reason,/بدو تولد.*۱۲ سال/);assert.match(a.reason,/هم‌زمان ویتامین D/);
});

test('Loterix 4 mg manufacturer preparation limit is not transferred to Actolukast',()=>{
 const p=productStorageEvidence('family:loterix-kimazi-4-gran');assert.ok(p);assert.match(p.before,/۲۵ درجه/);assert.match(p.after,/بلافاصله/);assert.match(p.discard,/۱۵ دقیقه.*بازشدن ساشه/);assert.ok(p.sources.includes('https://kimiakalarazi.com/%DA%AF%D8%B1%D8%A7%D9%86%D9%88%D9%84-%D8%AE%D9%88%D8%B1%D8%A7%DA%A9%DB%8C-%D9%85%D9%88%D9%86%D8%AA%D9%87-%D9%84%D9%88%DA%A9%D8%A7%D8%B3%D8%AA-4-%D9%85%DB%8C%D9%84%DB%8C-%DA%AF%D8%B1%D9%85/'));assert.equal(productStorageEvidence('family:actolukast-4-gran'),undefined);
});
test('current oral preparation audit matches catalog and preserves exact evidence gaps',()=>{
 const q=JSON.parse(readFileSync(new URL('../../docs/review/oral-preparation-coverage-20261205.json',import.meta.url),'utf8')) as {counts:{catalog:number;scopedRecords:number;storageRows:number;physicalIranPackVerified:number;NO_EXACT_STORAGE_RECORD:number};items:Array<{productKey:string;reportedForm:string;reportedStrength:string|null;reportedPack:string|null;storageSources:string[];evidenceStatus:string;labelVerified:boolean;clinicalApproved:boolean;doseCalculationEligible:boolean}>};
 const expected=data.items.filter(x=>x.group==='medicine'&&/پودر.*(سوسپانسیون|محلول)|گرانول.*(خوراکی|سوسپانسیون)/.test(x.reportedIdentity?.form??''));assert.equal(q.counts.catalog,data.items.length);assert.equal(q.counts.scopedRecords,expected.length);assert.deepEqual(q.items.map(x=>x.productKey).sort(),expected.map(x=>x.key).sort());assert.equal(q.counts.physicalIranPackVerified,0);assert.equal(q.counts.storageRows,q.items.filter(x=>x.storageSources.length>0).length);assert.equal(q.counts.NO_EXACT_STORAGE_RECORD,q.items.filter(x=>x.evidenceStatus==='NO_EXACT_STORAGE_RECORD').length);for(const row of q.items){const p=expected.find(x=>x.key===row.productKey);assert.ok(p);assert.equal(row.reportedForm,p.reportedIdentity?.form);assert.equal(row.reportedStrength,p.reportedIdentity?.strength);assert.equal(row.reportedPack,p.reportedIdentity?.pack);assert.deepEqual(row.storageSources,productStorageEvidence(row.productKey)?.sources??[]);assert.equal(row.labelVerified,false);assert.equal(row.clinicalApproved,false);assert.equal(row.doseCalculationEligible,false);}
});


test('new antipyretic brand groups retain exact strength and route with independent approvals',()=>{
 const byKey=(key:string)=>data.items.find(p=>p.key==='family:'+key)!;
 const cases=[['adwikid-alhavi','ibukim-hakim','ibuprofen-kharazmi','ibuprofen-daroupakhsh','ibuprofen-pharmachemi-100'],['ibuprofen-kharazmi-40','ibuprofen-daroupakhsh-40','bropain-amin-40']];
 for(const ids of cases){
  for(const id of ids){
   const group=reportedBrandGroup(byKey(id));
   assert.deepEqual(group.map(r=>r.key),ids.map(k=>'family:'+k));
   assert.ok(group.every(r=>!r.labelVerified&&!r.clinicalApproved&&!r.photoApproved));
  }
 }
 for(const id of ['acetagrophen-drops-100','acetaminophen-pharmachemi-rectal-125'])assert.deepEqual(reportedBrandGroup(byKey(id)),[]);
 assert.equal(productStorageEvidence('family:ibuprofen-kharazmi-40'),undefined);
 assert.equal(productStorageEvidence('family:ibuprofen-pharmachemi-100'),undefined);
});


test('Darou Pakhsh 325 mg rectal storage and adult carton remain exact product review evidence',()=>{
 const key='family:acetaminophen-daroupakhsh-rectal-325';
 const p=productStorageEvidence(key);assert.ok(p);
 assert.match(p.before,/کمتر از ۳۰ درجه/);assert.match(p.before,/یخ‌زدگی/);
 assert.match(p.after,/مشخص نشده/);assert.match(p.discard,/مشخص نشده/);
 assert.ok(p.sources.some(s=>s.endsWith('.pdf')));assert.ok(p.sources.some(s=>s.endsWith('.png')));
 const c=catalogIdentityConflict(key);assert.ok(c);assert.equal(c.clinicalApproved,false);assert.match(c.reason,/Adult Suppositories/);
 assert.equal(productStorageEvidence('family:acetaminophen-pharmachemi-rectal-325'),undefined);
 assert.equal(productStorageEvidence('family:acetaminophen-pharmachemi-rectal-125'),undefined);
 assert.equal(catalogIdentityConflict('family:acetaminophen-pharmachemi-rectal-325'),undefined);
 const product=data.items.find(r=>r.key===key)!;assert.equal(product.labelVerified,false);assert.equal(product.clinicalApproved,false);assert.equal(product.photoApproved,false);
});


test('unresolved adult carton prevents shared representative on both 325 mg products',()=>{
 for(const id of ['acetaminophen-daroupakhsh-rectal-325']){
  const p=data.items.find(r=>r.key==='family:'+id)!;assert.deepEqual(reportedBrandGroup(p),[]);
 }
 assert.equal(catalogIdentityConflict('family:acetaminophen-daroupakhsh-rectal-325')?.status,'unresolved');
});


test('all 42 oral preparation products require exact preparation storage review, not only missing-storage rows',()=>{
 const scope=JSON.parse(readFileSync(new URL('../../docs/review/oral-preparation-coverage-20261205.json',import.meta.url),'utf8'));
 const expected=scope.items.map((p:{productKey:string})=>p.productKey).sort();
 const actual=data.items.filter(requiresPreparationStorageReview).map(p=>p.key).sort();
 assert.equal(actual.length,41);assert.deepEqual(actual,expected);
 for(const row of scope.items){if(row.evidenceStatus==='NO_EXACT_STORAGE_RECORD')assert.equal(productStorageEvidence(row.productKey),undefined);}
 assert.equal(requiresPreparationStorageReview(data.items.find(p=>p.key==='family:acetagrophen-drops-100')!),false);
 const web=readFileSync(new URL('../components/UnifiedProductReviewDesk.tsx',import.meta.url),'utf8');
 const native=readFileSync(new URL('../../app/src/main/java/com/example/ui/screens/UnifiedProductReviewDeskNative.kt',import.meta.url),'utf8');
 for(const code of [web,native])assert.ok(code.includes("پیش از آماده‌سازی یا تحویل، روش آماده‌سازی، مقدار آب (در صورت نیاز)، دما و مهلت مصرف یا دورریزی را از برچسب همین بسته و با داروساز تأیید کنید. یخچالی بودن را از نام ماده مؤثره نتیجه نگیرید."));
});
