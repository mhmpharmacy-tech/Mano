import {readFileSync} from 'node:fs';
import {ingredientReviewFor} from './ingredientClinicalReview.ts';
import {productEvidenceLinks,relatedReportedMedicineBrands,medicineFormulationGroups} from './unifiedProductReview.ts';
import intakeCatalog from '../data/catalog-review/pediatric-products.json';
import test from 'node:test';
import assert from 'node:assert/strict';
import {unifiedProductReview as d,validateUnifiedProductReview as validate,searchUnifiedProducts as search,compareUnifiedProducts as compare} from './unifiedProductReview.ts';
test('unified review preserves 548 source records and rejects invented approval',()=>{assert.equal(validate(),true);assert.equal(d.items.length,548);assert.equal(d.items.filter(p=>p.origin==='base').length,97);assert.equal(d.items.filter(p=>p.origin==='family').length,451);const bad=JSON.parse(JSON.stringify(d));bad.items[0].clinicalApproved=true;assert.equal(validate(bad),false);bad.items[0].clinicalApproved=false;bad.items[0].name='fabricated';assert.equal(validate(bad),false);});
test('unknowns and source conflicts remain explicit',()=>{assert.deepEqual(search('','all','conflict','all').map(p=>p.key).sort(),['base:eurhovital-ferrokids','base:eurhovital-kinder-multivitamin','base:irox-sweet-sleep-shampoo']);assert.equal(search('','all','pending','all').length,0);assert.equal(search('راینوپ','medicine','all','all').length,3);assert.ok(d.items.every(p=>p.irc===null&&p.stock==='unknown'&&!p.photoApproved));});
test('comparison is limited to matching group and source category',()=>{assert.equal(compare(['family:tylofen-exir','family:minophen-minoo']),null);assert.equal(compare(['family:minophen-minoo','family:acetaminophen-shafa'])?.length,2);assert.equal(compare(['family:tylofen-exir','family:volotil-kharazmi']),null);assert.equal(compare(['family:tylofen-exir','family:cerelac-wheat-milk']),null);assert.equal(compare(['family:tylofen-exir','family:tylofen-exir']),null);});

test('different antibiotics cannot be selected as a pair; strength variants retain their own label evidence', () => {
 assert.equal(compare(['family:amorax-dana-125','family:afaxim-afachemi']),null);
 const variants = compare(['family:amorax-dana-125','family:amorax-dana']);
 assert.deepEqual(variants?.map(p=>p.reportedIdentity?.strength),['125 mg/5 mL','250 mg/5 mL']);
 const contract=search('amoxicillin-tehranchemie-125','medicine','all','all')[0].reportedIdentity;
 assert.equal(contract?.manufacturer,'آفا شیمی');
 assert.equal(contract?.authorizationHolder,'داروسازی تهران شیمی');
});

test('structured identity search supports reported manufacturer, strengths and Persian digits without implying approval',()=>{
 const record=d.items.find(p=>p.key==='family:amoxicillin-tehranchemie-125');
 assert.ok(record);
 const found=search('آفا شیمی ۱۲۵','medicine','all','all');
 assert.ok(found.some(p=>p.key===record.key));
 assert.ok(found.every(p=>!p.clinicalApproved&&!p.labelVerified&&p.irc===null));
 assert.ok(search('125 آفا شیمی','medicine','all','all').some(p=>p.key===record.key));
 assert.equal(search('آفا شیمی ۱۲۵','medicine','conflict','all').length,0);
 assert.deepEqual(search('unmatched-test-token','all','all','all'),[]);
 for(const p of search('','all','all','linked')) assert.notEqual(p.photoReference,null);
 for(const p of search('','all','all','missing')) assert.equal(p.photoReference,null);
});

test('review queue reflects source gaps without treating missing metadata as clinical unsuitability',()=>{
 const counts={"missing_source":0,"missing_photo":462,"missing_pack":30,"missing_manufacturer":215,"medicine_identity":0,"duplicate":14};
 for(const [gap,count] of Object.entries(counts)){
  const rows=search('','all','all','all',gap);
  assert.equal(rows.length,count,gap);
  assert.ok(rows.every(p=>!p.clinicalApproved&&!p.labelVerified&&!p.photoApproved));
 }
 assert.equal(search('','all','all','linked','missing_photo').length,0);
 assert.equal(search('','all','all','all','unknown-gap').length,0);
 assert.ok(search('','all','all','all','duplicate').every(p=>p.duplicateCandidates.length>0));
});

test('Kinder vitamin K source conflict stays explicit and unapproved',()=>{
 const p=search('','all','conflict','all').find(p=>p.key==='base:eurhovital-kinder-multivitamin');
 assert.ok(p);assert.ok(p.sources.length>=2);assert.equal(p.labelVerified,false);assert.equal(p.clinicalApproved,false);assert.match(p.note??'',/K/);
});

test('formula stage and specialty identities stay separate and source-only',()=>{
 const rows=d.items.filter(p=>p.origin==='base'&&p.sourceCategory==='infant_formula');
 assert.equal(rows.length,22);assert.ok(rows.every(p=>p.sources.length>0&&p.irc===null&&!p.clinicalApproved&&!p.labelVerified));
 assert.equal(rows.filter(p=>p.pack==='400 g').length,20);
 assert.equal(rows.find(p=>p.key==='base:aptamil-pepti-2')?.pack,null);
 assert.equal(rows.find(p=>p.key==='base:biomil-soy')?.pack,null);
 assert.match(rows.find(p=>p.key==='base:nan-ha-1')?.note??'',/8978765730360055/);
});

test('AD package ambiguity and zinc strength variants remain explicit',()=>{
 const p=d.items.find(p=>p.key==='base:alhavi-adokid');assert.ok(p);assert.equal(p.pack,null);assert.ok(p.sources.length>=2);
 const a=d.items.find(p=>p.key==='base:razak-zinc-sulfate-5'),b=d.items.find(p=>p.key==='base:razak-zinc-sulfate-10');assert.ok(a&&b);assert.notEqual(a.key,b.key);assert.ok(a.ingredients.some(s=>s.includes('5 mg/5 mL')));assert.ok(!b.ingredients.some(s=>s.includes('mg/')));assert.equal(a.clinicalApproved,false);assert.equal(b.clinicalApproved,false);
});

test('Osteo Wellchild manufacturer-reported resolution remains unapproved and non-executable',()=>{
 const p=search('','all','manufacturer_reference','all').find(p=>p.key==='base:vitalogic-osteo-wellchild');assert.ok(p);
 assert.equal(p.reportedIdentity?.active,'کلسیم + منیزیم + زینک + ویتامین D3');
 assert.equal(p.reportedIdentity?.strength,null);
 assert.ok(p.sources.includes('https://vitalogicpharma.ir/wellchild/osteo-wellchild/'));
 assert.match(p.note??'',/۵ در برابر ۶/);
 assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);
 assert.ok(!search('','all','conflict','all').some(p=>p.key==='base:vitalogic-osteo-wellchild'));
});

test('BioGaia package reference distinguishes the vitamin D variant and cosmetic conflicts remain explicit',()=>{
 const p=search('biogaia-drops','supplement','manufacturer_reference','linked')[0];
 assert.ok(p);assert.equal(p.pack,'5 mL');
 assert.deepEqual(p.ingredients,['Limosilactobacillus reuteri DSM 17938']);
 assert.equal(p.reportedIdentity?.strength,null);assert.equal(p.labelVerified,false);
 assert.match(p.photoReference??'',/^https:\/\/www\.biogaia\.com\//);
 assert.match(p.note??'',/ویتامین D بسته جداگانه/);assert.equal(p.photoApproved,false);
 const unresolved=d.items.find(p=>p.key==='base:irox-sweet-sleep-shampoo');assert.ok(unresolved);assert.equal(unresolved.sourceStatus,'conflict');assert.equal(unresolved.pack,null);assert.equal(unresolved.labelVerified,false);assert.equal(unresolved.photoApproved,false);
 for(const [id,status,pack] of [['irox-nappy-cream-20','manufacturer_reference','90 گرم'],['irox-baby-body-lotion','retail_reference','100 گرم'],['firooz-baby-moisturizing-cream','retail_reference','75 گرم']]){
  const row=d.items.find(p=>p.key==='base:'+id);assert.ok(row);assert.equal(row.sourceStatus,status);assert.equal(row.pack,pack);assert.equal(row.labelVerified,false);assert.equal(row.photoApproved,false);assert.equal(row.clinicalApproved,false);assert.equal(row.irc,null);assert.equal(row.photoReference,null);
 }
 assert.equal(d.items.find(p=>p.key==='base:irox-nappy-cream-10')?.sourceStatus,'manufacturer_reference');
});

test('Iranian supplement references preserve product variants without approving images',()=>{
 const mim=search('meyer-mim-drops','supplement','retail_reference','linked')[0];
 assert.ok(mim);
 assert.match(mim.name,/حاوی آهن/);
 assert.equal(mim.pack,'30 mL');
 assert.ok(d.items.some(p=>p.key==='base:meyer-mim-syrup'&&p.name.includes('اورنج')));
 const sideral=search('pharmanutra-sideral-gocce','supplement','retail_reference','linked')[0];
 assert.ok(sideral);
 assert.match(sideral.pack??'',/۱٫۹ گرم/);
 assert.match(sideral.note??'',/Gocce INT/);
 assert.ok([mim,sideral].every(p=>!p.photoApproved&&!p.labelVerified));
});

test('bone mineral products and arginine have distinct catalog groups',()=>{
 const groups=Object.fromEntries(d.items.filter(p=>p.sourceCategory==='calcium_growth').map(p=>[p.id,p.group]));
 assert.deepEqual(groups,{
  'vitabiotics-osteocare':'supplement',
  'eurhovital-osteo-juice':'supplement',
  'kharazmi-calcicare':'supplement',
  'vitalogic-osteo-wellchild':'supplement',
  'osteo-quinone-syrup':'supplement',
  'healthaid-argitall':'appetite_growth',
  'kinder-l-arginine-plus':'appetite_growth',
 });
});

test('unresolved iron strengths and sleep products stay unapproved',()=>{
 const f=d.items.find(p=>p.key==='base:intrapharm-fefol-kids');assert.ok(f);assert.match(f.note??'',/۷ و ۱۴/);assert.ok(f.ingredients.every(v=>!v.includes('mg')));
 for(const row of d.items.filter(p=>p.origin==='base'&&p.sourceCategory==='sleep')){assert.equal(row.clinicalApproved,false);assert.equal(row.labelVerified,false);assert.equal(row.irc,null);}
});

test('five new 30 mL supplement drops remain separate and photo-linked only',()=>{
 const ids=['vivakids-ferosis-drops-30','kimazi-lipiferr-drops-30','hihealth-felip-fort-30','hihealth-felip-30','shayegan-quatrekids-zinc-30'];
 for(const id of ids){const p=d.items.find(p=>p.key==='family:'+id);assert.ok(p);assert.equal(p.reportedIdentity?.pack,'30 میلی‌لیتر');assert.equal(p.reportedIdentity?.strength,({'hihealth-felip-fort-30':'15 mg / 1 mL','hihealth-felip-30':'7 mg / 1 mL'} as Record<string,string>)[id]??null);assert.equal(p.labelVerified,false);assert.ok(p.photoReference);assert.equal(p.photoApproved,false);assert.equal(p.clinicalApproved,false);assert.equal(p.irc,null);}
});

test('eight new drops keep source-only strength and image status separate',()=>{
 const ids=['simorgh-ferrosomal-30','vitabiotics-wellbaby-iron-30','pediabest-multivitamin-drops-30','vitane-vitaglobin-drops-30','bsk-adzofer-30','apovital-multivitamin-tropfen-30','eadeh-sunactin-forte-30','vitane-kids-plus-drops-30'];
 const rows=ids.map(id=>d.items.find(p=>p.key==='family:'+id));
 assert.ok(rows.every(p=>p&&p.reportedIdentity?.pack==='30 میلی‌لیتر'&&!p.photoApproved&&!p.clinicalApproved&&p.irc===null));
 assert.equal(rows.filter(p=>p?.photoReference).length,6);
 assert.equal(rows.filter(p=>p?.reportedIdentity?.strength).length,2);
});

test('vitamin D strengths preserve their units and Forte strength uses drops without inferring mL',()=>{
 const normal=d.items.find(p=>p.key==='family:bsk-kid3-15');
 const forte=d.items.find(p=>p.key==='family:bsk-kid3-fort-15');
 assert.ok(normal&&forte);assert.equal(normal.reportedIdentity?.strength,'400 IU/mL');assert.equal(forte.reportedIdentity?.strength,'400 IU/drop');assert.notEqual(normal.key,forte.key);
 assert.ok(!normal.clinicalApproved&&!forte.clinicalApproved&&!forte.labelVerified);assert.equal(forte.irc,null);
 assert.equal(d.items.find(p=>p.key==='family:pediabest-d3-30')?.reportedIdentity?.strength,'1000 IU/mL');
});

test('oral antihistamine candidates distinguish molecule, pack and brand; never approve substitution',()=>{
 const ids=['fexofenadine-shayegan-120','fexofenadine-kharazmi-120','fexofenadine-amin-120','kidofast-alhavi-120','allerband-darudarman-120','allegrax-omid-100','dezokid-alhavi-120','desloratadine-asa-60','loratadine-tehranchemie-60','loratadine-nixada-60'];
 const rows=ids.map(id=>d.items.find(p=>p.key==='family:'+id));assert.ok(rows.every(p=>p&&p.drugGroup==='antihistamine'&&p.irc===null&&!p.clinicalApproved&&!p.labelVerified));
 assert.equal(compare(['family:dezokid-alhavi-120','family:loratadine-tehranchemie-60']),null);
 assert.deepEqual(compare(['family:kidofast-alhavi-120','family:allegrax-omid-100'])?.map(p=>p.reportedIdentity?.pack),['120 میلی‌لیتر','100 میلی‌لیتر']);
});

test('five visually inspected source packshots remain unapproved and Forte volume strength stays disputed',()=>{
 for(const id of ['bsk-kid3-15','bsk-kid3-fort-15','pediabest-d3-30','vitabiotics-ultra-d3-30','alhavi-zitokid-15']){
 const p=d.items.find(p=>p.key==='family:'+id);assert.ok(p);assert.ok(p.photoReference);assert.equal(p.photoApproved,false);assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.irc,null);
 }
 const forte=d.items.find(p=>p.key==='family:bsk-kid3-fort-15');assert.ok(forte);assert.match(forte.note??'',/12000 IU\/mL/);assert.match(forte.note??'',/1200 IU\/mL/);assert.equal(forte.reportedIdentity?.strength,'400 IU/drop');
});

test('GI liquid candidates distinguish active ingredient, concentration and pack without treatment approval',()=>{
 const p=compare(['family:domperidone-nona-100','family:domperidone-ofogh-200']);assert.deepEqual(p?.map(x=>x.reportedIdentity?.pack),['100 میلی‌لیتر','200 میلی‌لیتر']);
 assert.equal(compare(['family:metoclopramide-amin-15','family:domperidone-nona-100']),null);
 assert.equal(compare(['family:metoclopramide-amin-15','family:picodrop-nona-15']),null);
 for(const id of ['domperidone-nona-100','metoclopramide-amin-15','picodrop-nona-15']){const x=d.items.find(x=>x.key==='family:'+id);assert.ok(x);assert.equal(x.irc,null);assert.equal(x.clinicalApproved,false);assert.equal(x.labelVerified,false);assert.equal(x.photoApproved,false);}
});

test('respiratory review retains distinct active compositions and package sizes',()=>{
 const rows=d.items.filter(p=>p.drugGroup==='respiratory');assert.equal(rows.length,46);assert.ok(rows.every(p=>p.irc===null&&!p.clinicalApproved&&!p.labelVerified&&!p.photoApproved));
 assert.equal(compare(['family:guaifenesin-amin-60','family:cofex-toliddaru-60']),null);
 assert.equal(compare(['family:stadin-g-raha-200','family:cofex-toliddaru-60']),null);
 assert.deepEqual(compare(['family:dextromethorphan-exir-60','family:dextromethorphan-exir-120'])?.map(p=>p.reportedIdentity?.pack),['60 میلی‌لیتر','120 میلی‌لیتر']);
});

test('respiratory comparison rejects oral, metered inhaler and nebulizer cross-form pairing',()=>{
 assert.equal(compare(['family:salbutamol-daroupakhsh-120','family:salbutamol-jaber-mdi-200']),null);
 assert.equal(compare(['family:salbutamol-ghazi-neb-2p5','family:salbutamol-jaber-mdi-200']),null);
 assert.equal(compare(['family:salbutamol-daroupakhsh-120','family:salbutamol-ghazi-neb-2p5']),null);
 assert.equal(compare(['family:salbutamol-jaber-mdi-200','family:asmasol-arang-mdi-200'])?.length,2);
 assert.deepEqual(compare(['family:pulmicort-cobel-neb-025','family:pulmicort-cobel-neb-05'])?.map(p=>p.reportedIdentity?.strength),['0.25 mg/mL','0.5 mg/mL']);
 assert.equal(compare(['family:stadin-dc-raha-200','family:stadin-d-raha-200']),null);
});

test('montelukast granules and chewables, nasal and inhaled steroids retain distinct identities',()=>{
 assert.equal(compare(['family:actolukast-4-gran','family:actolukast-5-chew']),null);
 assert.equal(compare(['family:fluticomax-nasal-200','family:flutizox-jaber-mdi-50']),null);
 assert.equal(compare(['family:flixotide-armad-mdi-125','family:seroflo-koushan-mdi-25-125']),null);
 assert.deepEqual(compare(['family:flutizox-jaber-mdi-50','family:flixotide-armad-mdi-125'])?.map(p=>p.reportedIdentity?.strength),['50 µg/dose','125 µg/dose']);
 const row=d.items.find(p=>p.key==='family:loterix-kimazi-4-gran');assert.ok(row);assert.equal(row.reportedIdentity?.manufacturer,'داروسازی طب مفید نیکان');assert.equal(row.reportedIdentity?.authorizationHolder,'کیمیاکالای رازی');assert.equal(row.clinicalApproved,false);
});

test('ophthalmic and otic forms remain separate and unknown packaging remains unknown',()=>{
 assert.equal(compare(['family:ciplex-sina-5','family:ciprofloxacin-irandarou-ointment-5']),null);
 assert.equal(compare(['family:ciplex-sina-5','family:ciprosonate-sina-otic']),null);
 assert.equal(compare(['family:ciplex-sina-5','family:ciplex-sina-10'])?.length,2);
 assert.equal(compare(['family:ketoftalmic-sina-5','family:ketozifen-behvazan-5'])?.length,2);
 const x=d.items.find(p=>p.key==='family:ciprosonate-sina-otic');assert.ok(x);assert.equal(x.reportedIdentity?.pack,'10 mL');assert.equal(x.labelVerified,false);assert.equal(x.clinicalApproved,false);assert.equal(x.irc,null);
});

test('dermatologic dosage forms, salts and strength variants remain distinct',()=>{
 assert.equal(compare(['family:hydrocortisone-irandarou-cream-15','family:hydrocortisone-irandarou-oint-15']),null);
 assert.equal(compare(['family:ketoconazole-daroupakhsh-cream-30','family:ketoconazole-daroupakhsh-lotion-20']),null);
 assert.equal(compare(['family:clotrimazole-tehranchemie-cream-15','family:clotrimazole-betamethasone-caspian-15']),null);
 assert.deepEqual(compare(['family:tacril-tehranchemie-003-30','family:tacril-tehranchemie-01-30'])?.map(p=>p.reportedIdentity?.strength),['0.03%','0.1%']);
 assert.equal(compare(['family:hydrocortisone-irandarou-cream-15','family:hydrocortisone-toliddaru-cream-15'])?.length,2);
 const rows=d.items.filter(p=>p.drugGroup==='dermatologic');assert.equal(rows.length,36);assert.ok(rows.every(p=>p.irc===null&&!p.clinicalApproved&&!p.labelVerified&&!p.photoApproved));
});

test('antiviral and antiparasitic review preserves form, strength, manufacturer and packaging evidence',()=>{
 assert.equal(compare(['family:cloviraz-razan-120','family:zoviramin-amin-120']),null);
 assert.equal(compare(['family:mahbaflu-30','family:oseltamivir-mahhakim-60']),null);
 assert.deepEqual(compare(['family:mahbaflu-30','family:mahbaflu-75'])?.map(p=>p.reportedIdentity?.strength),['30 mg','75 mg']);
 assert.equal(compare(['family:mebendazole-mehr-100','family:alenda-sina-400']),null);
 const c=d.items.find(p=>p.key==='family:cloviraz-razan-120');assert.ok(c);assert.equal(c.reportedIdentity?.manufacturer,'داروسازی روژین');assert.equal(c.reportedIdentity?.authorizationHolder,'رازان فارمد ایرانیان');
 const m=d.items.find(p=>p.key==='family:mebendazole-modava-100');assert.ok(m);assert.equal(m.reportedIdentity?.pack,'120 عددی (۱۰ بلیستر ۱۲ عددی؛ نیازمند تطبیق بسته)');
 assert.ok(d.items.filter(p=>['antiviral','antiparasitic'].includes(p.drugGroup??'')).every(p=>p.irc===null&&!p.clinicalApproved&&!p.labelVerified&&!p.photoApproved));
});

test('new nutrition and herbal candidates retain distinct products and do not imply clinical approval',()=>{
 const ids=['magnum-immumax-200','vitalogic-immune-wellchild-200','vitabiotics-wellkid-liposomal-iron-200','majan-wheat-135','majan-almond-135','majan-kid-350','behestan-prospan-cherry-100','behestan-prospan-menthol-100'];
 const rows=ids.map(id=>d.items.find(p=>p.key==='family:'+id));assert.ok(rows.every(p=>p&&p.sources.length===1&&p.reportedIdentity?.pack&&!p.clinicalApproved&&!p.labelVerified&&!p.photoApproved&&p.irc===null));
 const milk=d.items.find(p=>p.key==='family:majan-kid-350');assert.equal(milk?.group,'food');assert.notEqual(milk?.group,'formula');
 const prospan=rows.slice(-2);assert.notEqual(prospan[0]?.reportedIdentity?.form,prospan[1]?.reportedIdentity?.form);assert.notEqual(prospan[0]?.sources[0],prospan[1]?.sources[0]);
 assert.ok(rows.every(p=>p?.reportedIdentity?.strength===null));
});

test('special formula and growing-up milk records preserve distinct categories without approval',()=>{
 const rows=['truvital-1-400','truvital-2-400','truvital-3-400','aptamil-pepti-junior-400','aptamil-ha2-400','aptamil-pdf-400','biomil-plus-2-400','biomil-lf-400','biomil-ar-400','bebjunior-400'].map(id=>d.items.find(p=>p.key==='family:'+id));
 assert.ok(rows.every(p=>p&&p.reportedIdentity?.pack==='400 گرم'&&!p.clinicalApproved&&!p.labelVerified&&!p.photoApproved&&p.irc===null));
 assert.equal(compare(['family:truvital-1-400','family:truvital-3-400']),null);
 assert.equal(compare(['family:aptamil-pdf-400','family:truvital-1-400']),null);
 assert.equal(rows.filter(p=>p?.group==='special_formula').length,5);
});

test('unverified formulas and medical nutrition cannot be paired even within the same group',()=>{
 assert.equal(compare(['base:nan-ha-1','base:nan-optipro-1']),null);
 assert.equal(compare(['family:pre-nan-400','family:aptamil-pdf-400']),null);
 assert.equal(compare(['family:sma-pro-1-400','family:sma-pro-2-400']),null);
 assert.equal(compare(['family:aptamil-fms','family:pediasure-fsmp-400']),null);
 const ha2=d.items.find(p=>p.key==='family:nan-ha-2');assert.ok(ha2);assert.equal(ha2.reportedIdentity?.pack,'400 g');assert.equal(ha2.reportedIdentity?.manufacturer,'نستله سوئیس');assert.equal(ha2.clinicalApproved,false);assert.equal(ha2.labelVerified,false);assert.equal(ha2.photoApproved,false);assert.equal(compare([ha2.key,'family:nan-ar-iran-370']),null);
 for(const id of ['aptamil-fms','truvital-ar']){
  const p=d.items.find(p=>p.key==='family:'+id);assert.ok(p);assert.equal(p.reportedIdentity?.pack,null);assert.equal(p.clinicalApproved,false);
 }
});

test('historical Alfamino recall candidate is never treated as cleared for supply',()=>{
 const p=d.items.find(p=>p.key==='family:alfamino-400-recall-review');assert.ok(p);assert.ok(p.name.includes('فراخوان'));assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.irc,null);assert.equal(p.stock,'unknown');assert.equal(compare([p.key,'family:bebelac-ha-400']),null);
});

test('probiotic candidates retain reported organisms, count units and uncertain composition',()=>{
 const rows=['farabiotic-ramnoflor-drops-5','farabiotic-ramnoflor-sachet-10','farabiotic-atoflor-drops-5','farabiotic-sabular-sachet-10','farabiotic-reuteflor-sachet-10','arta-baby-synbiotic-30','zist-bbcare-15','zist-wellgut-d3-15','zist-wellgut-one-15','zist-wellgut-eczema-30','zist-wellgut-gum-gut-30','zist-wellgut-multi-kids-30'].map(id=>d.items.find(p=>p.key==='family:'+id));
 assert.ok(rows.every(p=>p&&p.group==='supplement'&&!p.clinicalApproved&&!p.labelVerified&&p.irc===null));
 assert.equal(rows[0]?.reportedIdentity?.strength,'50 میلیارد سلول فعال / 10 قطره');
 assert.equal(rows[1]?.reportedIdentity?.strength,null);
 assert.equal(rows[4]?.reportedIdentity?.strength,null);
 assert.ok(rows[5]?.reportedIdentity?.active?.includes('BB-12'));
});

test('mineral and omega-3 candidates preserve source serving basis and uncertainty',()=>{
 const byId=(id:string)=>d.items.find(p=>p.key==='family:'+id);
 const ids=['eurhovital-calcikid-200','alltone-albone-150','vitane-calcisure-200','vanda-bonizom-plus-150','kharazmi-calcicare-200','arian-calcipower-300','apovital-omega3-150','bioformula-megakid-200','dana-omega3-plus-kids-100','eurhovital-omega3-max-200','vitabiotics-ultra-omega-d-250','nova-liposomag-omega3-120','kasra-vitargin-200'];
 assert.ok(ids.every(id=>{const p=byId(id);return p&&p.group==='supplement'&&p.irc===null&&!p.clinicalApproved&&!p.labelVerified&&!p.photoApproved}));
 assert.ok(byId('eurhovital-calcikid-200')?.reportedIdentity?.strength?.includes('250 mg'));
 assert.equal(byId('alltone-albone-150')?.reportedIdentity?.strength,null);
 assert.equal(byId('kharazmi-calcicare-200')?.reportedIdentity?.strength,null);
 assert.ok(byId('apovital-omega3-150')?.reportedIdentity?.strength?.endsWith('/ 5 mL'));
 assert.ok(byId('eurhovital-omega3-max-200')?.reportedIdentity?.strength?.endsWith('/ 10 mL'));
 assert.ok(byId('nova-liposomag-omega3-120')?.reportedIdentity?.strength?.includes('نامشخص'));
});

test('Calcicare cross-source overlap is explicit and never merged or approved',()=>{
 const a=d.items.find(p=>p.key==='base:kharazmi-calcicare'),b=d.items.find(p=>p.key==='family:kharazmi-calcicare-200');
 assert.ok(a&&b);assert.ok(a.duplicateCandidates.includes(b.key));assert.ok(b.duplicateCandidates.includes(a.key));assert.equal(a.clinicalApproved,false);assert.equal(b.clinicalApproved,false);assert.equal(a.irc,null);assert.equal(b.irc,null);
 const bad=JSON.parse(JSON.stringify(d));bad.items.find((p:{key:string})=>p.key===a.key).duplicateCandidates=[];assert.equal(validate(bad),false);
});
test('new mineral and growth-marketed supplements do not imply quantified nutrient content or clinical efficacy',()=>{
 const ids=['apovital-calcium-saft-150','coral-calcium-d-citrate-180','abian-liquo-up-250','vitamediq-tallfactor-240','buddy-baby-arginine-multi-200','eurhovital-argi-plus-200','smartymax-arginine-lysine-150','meyer-kidicare-200','supplex-multivitamin-mineral-300'];
 for(const id of ids){const p=d.items.find(p=>p.key==='family:'+id);assert.ok(p);assert.equal(p.group,'supplement');assert.equal(p.reportedIdentity?.strength,null);assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.irc,null);}
});

test('new child-care products preserve measured package units and review-only status',()=>{
 const p=d.items.find(p=>p.key==='family:seagull-babyfirst-shampoo-250g');assert.ok(p);assert.equal(p.reportedIdentity?.pack,'250 گرم');
 const s=d.items.find(p=>p.key==='family:ardene-solaris-newgen-kids-100');assert.ok(s);assert.equal(s.reportedIdentity?.strength,'SPF50+');assert.equal(s.clinicalApproved,false);assert.equal(s.labelVerified,false);
 const c=d.items.find(p=>p.key==='family:sina-icough-kids-60');assert.ok(c);assert.equal(c.reportedIdentity?.strength,null);assert.equal(c.irc,null);
});

test('Iranian formula photos keep package stages separate and unapproved',()=>{
 const apt=search('aptamil-pepti-1','special_formula','retail_reference','linked')[0];
 assert.ok(apt);
 assert.match(apt.note??'',/Allergy Care/);
 assert.equal(apt.photoApproved,false);
 assert.equal(compare([apt.key,'family:aptamil-pepti-junior-400']),null);
 for(const id of ['bebelac-3','supramil-2']){
  const product=search(id,'formula','retail_reference','linked')[0];
  assert.ok(product);
  assert.equal(product.pack,'400 g');
  assert.equal(product.photoApproved,false);
 }
});

test('legacy product classification cannot be altered to bypass formula comparison restriction',()=>{
 const bad=JSON.parse(JSON.stringify(d));const p=bad.items.find((x:{origin:string;group:string})=>x.origin==='base'&&x.group==='formula');assert.ok(p);p.group='supplement';assert.equal(validate(bad),false);
 p.group='formula';p.drugGroup='respiratory';assert.equal(validate(bad),false);
 p.drugGroup=null;p.name=null;assert.equal(validate(bad),false);
});


test('official packshot evidence is linked separately without granting photo approval',()=>{
 for(const id of ['pre-nan-400','bsk-dear-bear-multi-60']){
  const p=d.items.find(p=>p.key==='family:'+id);
  assert.ok(p);
  assert.ok(p.photoReference);
  assert.ok(p.sources.includes(p.photoReference));
  assert.equal(p.photoApproved,false);
  assert.equal(p.clinicalApproved,false);
  assert.equal(p.labelVerified,false);
 }
});


test('three retailer packshot links pending recheck remain evidence only',()=>{
 for(const id of ['meyer-kidicare-200','supplex-multivitamin-mineral-300','coral-calcium-d-citrate-180']){
  const p=d.items.find(p=>p.key==='family:'+id);
  if (!p) throw new Error('Missing product: '+id);
  assert.ok(p.photoReference?.startsWith('https://www.davacenter.com/product/'));
  assert.equal(p.photoApproved,false);
  assert.equal(p.clinicalApproved,false);
  assert.equal(p.labelVerified,false);
 }
});


test('Sabular, Ramnoflor, BB Care and ArgiPlus have separately sourced packshot evidence',()=>{
 for(const id of ['farabiotic-sabular-sachet-10','farabiotic-ramnoflor-drops-5','zist-bbcare-15','eurhovital-argi-plus-200']){
  const p=d.items.find(p=>p.key==='family:'+id);
  if (!p) throw new Error('Missing product: '+id);
  assert.ok(p.photoReference?.startsWith('https://sabads.com/product/'));
  assert.equal(p.photoApproved,false);
  assert.equal(p.clinicalApproved,false);
  assert.equal(p.labelVerified,false);
 }
});


test('all 97 legacy packshot keys match; two explicitly sourced V103 display-name corrections preserve archive identity',()=>{
 const legacy=intakeCatalog.categories.flatMap(category=>category.products.map(p=>({id:p.id,name:p.nameFa,category:category.id})));
 const rows=d.items.filter(p=>p.origin==='base');
 assert.equal(legacy.length,97);
 assert.equal(rows.length,97);
 assert.equal(new Set(legacy.map(p=>p.category+'/'+p.id)).size,97);
 for(const p of legacy){
  const match=rows.filter(row=>row.id===p.id&&row.sourceCategory===p.category);
  assert.equal(match.length,1);
  // Keep the original intake archive unchanged; allow only two explicit, source-backed name corrections.
  const corrections:Record<string,{old:string;current:string;source:string}> = {
   'irox-nappy-cream-20':{old:'کرم محافظ پای بچه ایروکس ۲۰٪ زینک اکساید (۹۰ گرم)',current:'کرم پیش‌محافظ پای بچه ایروکس ۲۰٪ زینک اکساید (۹۰ گرم)',source:'https://iroxcare.com/product/کرم-پیش-محافظ-پای-کودک/'},
   'firooz-baby-moisturizing-cream':{old:'کرم مرطوب‌کننده کودک فیروز',current:'کرم مرطوب‌کننده صورت و بدن کودک فیروز (۷۵ گرم)',source:'https://golshidpharmacy.com/product/کرم-مرطوب-کننده-بدن-فیروز-مناسب-پوست-های-حساس/'}
  };
  const correction=corrections[p.id];
  if(correction){assert.equal(p.name,correction.old);assert.equal(match[0].name,correction.current);assert.ok(match[0].sources.includes(correction.source));assert.equal(match[0].labelVerified,false);assert.equal(match[0].clinicalApproved,false);}
  else assert.equal(match[0].name,p.name);
  assert.equal(match[0].photoApproved,false);
 }
});


test('duplicate source links are merged without losing evidence roles or distinct query parameters',()=>{
 const url='https://example.invalid/product';
 const links=productEvidenceLinks([url,url,url+'?variant=forte'],url+'/',url);
 assert.deepEqual(links,[{url,roles:['مرجع محصول','مرجع عکس (تأیید نشده)','اطلاعات سازنده']},{url:url+'?variant=forte',roles:['مرجع محصول']}]);
 assert.deepEqual(productEvidenceLinks([],null,null),[]);
});


test('Rhinop packshot is evidence only for the nasal spray group',()=>{
 const p=d.items.find(p=>p.key==='family:rhinop-spray-065');
 assert.ok(p);
 assert.ok(p.photoReference);
 assert.equal(p.reportedIdentity?.active,'سدیم کلراید');
 assert.equal(p.reportedIdentity?.form,'اسپری بینی');
 assert.equal(p.reportedIdentity?.strength,'0.65%');
 assert.equal(p.photoApproved,false);
 assert.equal(p.clinicalApproved,false);
});

test('legacy reported identity cannot be fabricated or promoted in the unified catalog',()=>{
 assert.equal(validate(),true);
 const clone=()=>JSON.parse(JSON.stringify(d));
 const row=(input:ReturnType<typeof clone>)=>input.items.find((p:{key:string})=>p.key==='base:bsk-liposofer');
 const bad=clone();row(bad).reportedIdentity.strength='99 mg/mL';assert.equal(validate(bad),false);
 const absent=clone();row(absent).reportedIdentity=null;assert.equal(validate(absent),false);
 const promoted=clone();row(promoted).clinicalApproved=true;assert.equal(validate(promoted),false);
});


test('clinical review gaps separate absent references from missing reported strengths',()=>{
 const unlinked=search('','all','all','all','clinical_unlinked');
 const missing=search('','all','all','all','linked_missing_strength');
 assert.equal(unlinked.length,83);
 assert.equal(missing.length,65);
 assert.equal(search('','supplement','all','all','linked_missing_strength').length,59);
 assert.equal(search('','cough','all','all','linked_missing_strength').length,6);
 assert.equal(search('','medicine','all','all','linked_missing_strength').length,0);
 const missingKeys=new Set(missing.map(p=>p.key));
 assert.ok(unlinked.every(p=>!missingKeys.has(p.key)&&ingredientReviewFor(p)===null));
 assert.ok(missing.every(p=>!!ingredientReviewFor(p)&&!p.reportedIdentity?.strength));
 assert.ok([...unlinked,...missing].every(p=>!p.clinicalApproved&&!p.labelVerified));
 const eligible=d.items.filter(p=>['medicine','supplement','cough'].includes(p.group));
 assert.deepEqual(unlinked.map(p=>p.key).sort(),eligible.filter(p=>ingredientReviewFor(p)===null).map(p=>p.key).sort());
 assert.deepEqual(missing.map(p=>p.key).sort(),eligible.filter(p=>ingredientReviewFor(p)!==null&&!p.reportedIdentity?.strength?.trim()).map(p=>p.key).sort());
});

test('related brands preserve reported formulation boundaries and unapproved status',()=>{
 const p=d.items.find(x=>x.key==='family:tylofen-exir')!;
 const related=relatedReportedMedicineBrands(p);
 assert.ok(related.some(x=>x.key==='family:acetaminophen-soha'));
 assert.ok(!related.some(x=>x.key==='family:minophen-minoo'));
 assert.ok(related.every(x=>x.key!==p.key&&x.company!==p.company&&!x.clinicalApproved&&!x.labelVerified));
 assert.deepEqual(relatedReportedMedicineBrands({...p,reportedIdentity:null}),[]);
 assert.deepEqual(relatedReportedMedicineBrands({...p,sourceStatus:'conflict'}),[]);
 const amox=d.items.find(x=>x.key==='family:amorax-dana')!;
 assert.ok(!relatedReportedMedicineBrands(amox).some(x=>x.key==='family:amorax-dana-125'));
});

test('shelf reconciliation preserves distinct strengths and variants',()=>{
 const keys=["family:bsk-liposofer-forte-30","family:vivakids-multivitamin-drops-30","family:tamavir-60-75","family:alltone-folimax-30","family:dayonix-irofix-drops-30","family:peliom-behshad","family:peliom-plus-behshad-120","family:thymex-irandarouk","family:thymex-plus-irandarouk-140","family:chymublock-kimazi-5","family:chymublock-kimazi-10"];
 for(const key of keys){const p=d.items.find(r=>r.key===key);assert.ok(p);assert.equal(p.clinicalApproved,false);assert.equal(p.photoApproved,false);assert.equal(p.labelVerified,false);}
 assert.equal(d.items.find(p=>p.key==='family:nystatin-emad')?.reportedIdentity?.pack,'12 میلی‌لیتر');
 assert.equal(d.items.find(p=>p.key==='family:tamavir-60-75')?.reportedIdentity?.strength,'60 mg/5 mL');
 assert.equal(d.items.find(p=>p.key==='family:oseltamivir-mahhakim-60')?.reportedIdentity?.strength,'30 mg/5 mL');
});


test('NAN AR Iran 370 g stays independent, review-only and physician-supervised',()=>{
 const p=d.items.find(x=>x.key==='family:nan-ar-iran-370');assert.ok(p);assert.equal(p.group,'special_formula');assert.equal(p.reportedIdentity?.pack,'370 گرم');assert.equal(p.reportedIdentity?.manufacturer,'نستله ایران');assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.photoApproved,false);assert.equal(compare([p.key,'family:nan-comfort']),null);assert.equal(compare([p.key,'family:nan-expertpro-lf']),null);
});


test('new Forte is deliberately counted as missing its exact packshot, not an approved substitute',()=>{
 const key='family:dayonix-irofix-forte-drops-30';const p=d.items.find(x=>x.key===key);assert.ok(p);assert.equal(p.photoReference,null);assert.equal(p.photoApproved,false);assert.ok(search('','all','all','all','missing_photo').some(x=>x.key===key));assert.ok(!search('','all','all','linked').some(x=>x.key===key));
});

test('cefixime contract manufacturer is distinct from authorization holder and reported identity remains unapproved',()=>{
 const tc=d.items.find(p=>p.key==='family:cefixime-tehranchemie');const afa=d.items.find(p=>p.key==='family:afaxim-afachemi');const dana=d.items.find(p=>p.key==='family:amorax-dana');assert.ok(tc&&afa&&dana);assert.equal(tc.reportedIdentity?.manufacturer,'آفا شیمی');assert.equal(tc.reportedIdentity?.authorizationHolder,'داروسازی تهران شیمی');assert.equal(afa.reportedIdentity?.manufacturer,'آفا شیمی');assert.equal(afa.reportedIdentity?.authorizationHolder,'آفا شیمی');assert.equal(dana.reportedIdentity?.manufacturer,'داروسازی دانا');assert.equal(dana.reportedIdentity?.authorizationHolder,'داروسازی دانا');assert.notEqual(tc.key,afa.key);assert.equal(tc.reportedIdentity?.strength,afa.reportedIdentity?.strength);for(const p of [tc,afa,dana]){assert.equal(p.labelVerified,false);assert.equal(p.clinicalApproved,false);assert.equal(p.photoApproved,false);assert.ok(ingredientReviewFor(p));}assert.equal(validate(),true);
});

test('four additional reported antibiotic identities remain unapproved',()=>{
 const expected=[['family:clavicillin-kowsar','داروسازی کوثر','داروسازی کوثر'],['family:clavonate-arad','Atabay Kimya Sanayi Ve Ticaret As','سلامت سازان آراد دارو'],['family:coamoxiclav-jaber','داروسازی جابرابن حیان','داروسازی جابرابن حیان'],['family:zimexir-exir','داروسازی اکسیر','داروسازی اکسیر']];
 const missing=search('','all','all','all','missing_manufacturer');
 for(const [key,manufacturer,holder] of expected){const p=d.items.find(x=>x.key===key);assert.ok(p);assert.equal(p.reportedIdentity?.manufacturer,manufacturer);assert.equal(p.reportedIdentity?.authorizationHolder,holder);assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.photoApproved,false);assert.ok(!missing.some(x=>x.key===key));}
 assert.equal(validate(),true);
});

test('eight antipyretic catalog entries remain identity-only with exact strength and route',()=>{
 const expected=[['acetagrophen-drops-100','100 mg/mL','قطره خوراکی'],['ibuprofen-kharazmi-40','40 mg/mL','سوسپانسیون خوراکی'],['ibuprofen-daroupakhsh-40','40 mg/mL','سوسپانسیون خوراکی'],['bropain-amin-40','40 mg/mL','سوسپانسیون خوراکی'],['ibuprofen-pharmachemi-100','100 mg/5 mL','سوسپانسیون خوراکی'],['acetaminophen-pharmachemi-rectal-125','125 mg','شیاف مقعدی'],['acetaminophen-daroupakhsh-rectal-325','325 mg','شیاف مقعدی']];
 for(const [id,strength,form] of expected){const p=d.items.find(x=>x.key==='family:'+id);assert.ok(p);assert.equal(p.reportedIdentity?.strength,strength);assert.equal(p.reportedIdentity?.form,form);assert.ok(p.reportedIdentity?.manufacturer);assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.photoApproved,false);assert.equal(p.photoReference,null);assert.equal(p.irc,null);assert.equal(p.stock,'unknown');assert.equal(ingredientReviewFor(p),null);}
 assert.equal(compare(['family:acetagrophen-drops-100','family:acetaminophen-pharmachemi-rectal-125']),null);assert.equal(validate(),true);
});


test('six antipyretic manufacturer identities are documented without approval or clinical link changes',()=>{
 const expected=[['tylofen-exir','داروسازی اکسیر'],['volotil-kharazmi','داروسازی خوارزمی'],['sasfen-pharmachemi','فارماشیمی'],['novafen-children-alhavi','الحاوی'],['acetaminophen-hakim','دارو سازی حکیم'],['ibukim-hakim','دارو سازی حکیم']];
 const missing=search('','all','all','all','missing_manufacturer');
 for(const [id,manufacturer] of expected){const p=d.items.find(x=>x.key==='family:'+id);assert.ok(p);assert.equal(p.reportedIdentity?.manufacturer,manufacturer);assert.equal(p.reportedIdentity?.authorizationHolder,manufacturer);assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.photoApproved,false);assert.equal(p.stock,'unknown');assert.ok(ingredientReviewFor(p));assert.ok(!missing.some(x=>x.key===p.key));}
 assert.equal(validate(),true);
});


test('indexed antipyretic records preserve unknown manufacturers and independent holders',()=>{
 const expected=[['minophen-minoo','داروئی ارایشی وبهداشتی مینو','داروئی ارایشی وبهداشتی مینو'],['acetaminophen-emad','عماد درمان پارس','عماد درمان پارس'],['acetaminophen-shafa',null,'لابراتوار داروسازی و بهداشتی شفا'],['acetaminophen-soha',null,'دارو سازی سها'],['acetaminophen-kharazmi-susp',null,'داروسازی خوارزمی'],['ibuprofen-kharazmi',null,'داروسازی خوارزمی'],['ibuprofen-daroupakhsh',null,'کارخانجات دارو پخش']];
 const missing=search('','all','all','all','missing_manufacturer');
 for(const [id,m,h] of expected){const p=d.items.find(x=>x.key==='family:'+id);assert.ok(p);assert.equal(p.reportedIdentity?.manufacturer,m);assert.equal(p.reportedIdentity?.authorizationHolder,h);assert.equal(missing.some(x=>x.key===p.key),m===null);assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.photoApproved,false);assert.ok(ingredientReviewFor(p));}
 const alt=d.items.find(x=>x.key==='family:adwikid-alhavi');assert.equal(alt?.reportedIdentity?.manufacturer,null);assert.equal(alt?.reportedIdentity?.authorizationHolder,null);assert.equal(validate(),true);
});

test('medicine formulation overview retains source records and never promotes unverified brands',()=>{
 const groups=medicineFormulationGroups(d.items);
 assert.equal(groups.flatMap(g=>g.members).length,d.items.filter(p=>p.group==='medicine').length);
 assert.ok(groups.every(g=>g.verifiedBrands.length===0));
 const cet=groups.find(g=>g.members.some(p=>p.key==='family:cetirizine-amin'))!;
 assert.equal(cet.members.length,4);
 assert.equal(medicineFormulationGroups(cet.members,new Set(['family:cetirizine-amin'])).length,2);
 assert.equal(medicineFormulationGroups(d.items.filter(p=>p.group!=='medicine')).length,0);
});


test('representative grouping ledger matches conflict-aware runtime and preserves all exact medicine records',()=>{
 const ledger=JSON.parse(readFileSync(new URL('../../docs/review/medicine-representative-grouping-20261205.json',import.meta.url),'utf8'));
 const registry=JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-storage-brand-review.json',import.meta.url),'utf8'));
 const conflicts=new Set<string>(registry.identityConflicts.map((c:{key:string})=>c.key));
 const groups=medicineFormulationGroups(d.items,conflicts);
 assert.equal(groups.length,99);
 assert.equal(ledger.counts.groups,groups.length);
 assert.equal(ledger.counts.medicineRecords,groups.flatMap(g=>g.members).length);
 assert.equal(ledger.counts.multiRecordGroups,groups.filter(g=>g.members.length>1).length);
 assert.equal(ledger.counts.multiBrandGroups,groups.filter(g=>new Set(g.members.map(p=>p.company).filter(Boolean)).size>1).length);
 assert.deepEqual(ledger.groups.map((g:{records:string[]})=>g.records),groups.map(g=>g.members.map(p=>p.key)));
 assert.ok(ledger.groups.every((g:{representativePhotoKey:unknown;verifiedBrandKeys:string[]})=>g.representativePhotoKey===null&&g.verifiedBrandKeys.length===0));
 for(const key of ['family:dicolic-gut-kharazmi','family:plamid-gut-kharazmi-15','family:catosin-plus-sina-mdi-25-125','family:acetaminophen-daroupakhsh-rectal-325']){
  const g=groups.find(g=>g.members.some(p=>p.key===key));assert.ok(g);assert.equal(g.members.length,1);assert.equal(g.verifiedBrands.length,0);
 }
});


test('four cetirizine manufacturers retain exact reported identities and independent approval gates',()=>{
 const evidence=JSON.parse(readFileSync(new URL('../../docs/review/cetirizine-identity-dedup-20261205.json',import.meta.url),'utf8'));
 const rows=evidence.records.filter((x:{existingCatalogKey:string|null})=>x.existingCatalogKey!==null);
 assert.equal(rows.length,4);
 const missing=search('','all','all','all','missing_manufacturer');
 for(const row of rows){const p=d.items.find(x=>x.key===row.existingCatalogKey);assert.ok(p);assert.equal(p.reportedIdentity?.manufacturer,row.reportedManufacturer);assert.equal(p.reportedIdentity?.authorizationHolder,row.reportedAuthorizationHolder);assert.equal(p.reportedIdentity?.strength,'1 mg/mL');assert.equal(p.reportedIdentity?.pack,'60 میلی‌لیتر');assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.photoApproved,false);assert.equal(p.stock,'unknown');assert.ok(!missing.some(x=>x.key===p.key));}
 assert.equal(validate(),true);
});


test('prepared-liquid manufacturer and holder evidence never implies label or storage approval',()=>{
 const ledger=JSON.parse(readFileSync(new URL('../../docs/review/preparation-manufacturer-identities-20261205.json',import.meta.url),'utf8'));
 assert.equal(ledger.records.length,4);
 for(const row of ledger.records){const p=d.items.find(x=>x.key===row.productKey);assert.ok(p);assert.ok(p.sources.includes(row.source));assert.equal(p.reportedIdentity?.manufacturer,row.reportedManufacturer);assert.equal(p.reportedIdentity?.authorizationHolder,row.reportedAuthorizationHolder);assert.equal(p.reportedIdentity?.strength,row.reportedStrength);assert.equal(p.reportedIdentity?.pack,row.reportedPack);assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.equal(p.photoApproved,false);assert.equal(row.storageVerified,false);assert.equal(row.currentLicenseVerified,false);}
 assert.ok(d.items.filter(p=>p.reportedIdentity?.manufacturer).length>=96);
 assert.equal(validate(),true);
});


test('historical Chymublock 5 mg identity never transfers to 10 mg or promotes approval',()=>{
 const evidence=JSON.parse(readFileSync(new URL('../../docs/review/chymublock-nystatin-evidence-20261206.json',import.meta.url),'utf8'));
 const p=d.items.find(x=>x.key==='family:chymublock-kimazi-5');assert.ok(p);assert.equal(p.reportedIdentity?.manufacturer,evidence.records[0].reportedManufacturer);assert.equal(p.reportedIdentity?.authorizationHolder,evidence.records[0].reportedAuthorizationHolder);assert.equal(p.reportedIdentity?.pack,null);assert.equal(p.labelVerified,false);assert.equal(p.clinicalApproved,false);assert.equal(p.photoApproved,false);assert.equal(evidence.records[0].currentLicenseVerified,false);
 for(const key of ['family:chymublock-kimazi-10','family:nystatin-emad','family:nystatin-kimazi']){const q=d.items.find(x=>x.key===key);assert.ok(q);assert.equal(q.reportedIdentity?.manufacturer,null);assert.equal(q.reportedIdentity?.authorizationHolder,null);assert.equal(q.clinicalApproved,false);}
 assert.equal(validate(),true);
});

test('identity conflict registry rejects absent, empty, duplicate, malformed and unknown-key entries', async()=>{
 const {readIdentityConflictKeys}=await import('./identityConflictGate.ts');
 const registry=JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-storage-brand-review.json',import.meta.url),'utf8'));
 const keys=readIdentityConflictKeys(d.items);
 assert.equal(keys?.size,20);
 assert.ok(keys?.has('base:sanostol-plus-iron'));
 // The ordinary PediaBest iron drop has conflicting reported strengths; never treat it as Forte or an approved label.
 const pediabestKey='family:pediabest-iron';
 assert.ok(keys?.has(pediabestKey));
 const pediabest=d.items.find(p=>p.key===pediabestKey);
 assert.ok(pediabest);
 assert.equal(pediabest.clinicalApproved,false);
 assert.equal(pediabest.labelVerified,false);
 assert.equal(pediabest.photoApproved,false);
 assert.equal(compare([pediabestKey,'base:intrapharm-fefol-kids']),null);
 for(const key of ['family:similac-total-comfort-1-400','family:similac-total-comfort-2-400','family:similac-neosure-400']){
  assert.ok(keys?.has(key),key);
  const product=d.items.find(p=>p.key===key);
  assert.ok(product,key);
  const expectedPack=key==='family:similac-neosure-400'?'370 گرم':'360 گرم';
  assert.equal(product.reportedIdentity?.pack,expectedPack);
  assert.match(product.name,key==='family:similac-neosure-400'?/۳۷۰ گرم/:/۳۶۰ گرم/);
  assert.equal(product.photoApproved,false);
  assert.equal(product.labelVerified,false);
  assert.equal(product.clinicalApproved,false);
  assert.equal(compare([key,'family:nan-comfort']),null);
 }
 assert.ok(keys?.has('family:peliom-plus-behshad-120'));
 const peliom=d.items.find(x=>x.key==='family:peliom-plus-behshad-120');
 assert.ok(peliom);
 assert.equal(peliom.clinicalApproved,false);
 assert.equal(peliom.labelVerified,false);
 for(const bad of [null,{}, {...registry,identityConflicts:[]}, {...registry,identityConflicts:[...registry.identityConflicts,registry.identityConflicts[0]]}, {...registry,identityConflicts:[{...registry.identityConflicts[0],clinicalApproved:true}]}, {...registry,identityConflicts:[{...registry.identityConflicts[0],key:'unknown'}]}, {...registry,identityConflicts:[{...registry.identityConflicts[0],sources:['https://user:pass@example.com/']}] }])assert.equal(readIdentityConflictKeys(d.items,bad),null);
});
test('direct comparison and brand grouping cannot bypass recorded identity conflicts',()=>{
 const adult='family:acetaminophen-daroupakhsh-rectal-325',removed='family:acetaminophen-pharmachemi-rectal-325';
 assert.equal(compare([adult,removed]),null);assert.equal(compare([removed,adult]),null);
 const p=d.items.find(x=>x.key===adult)!;
 assert.ok(p);assert.equal(d.items.some(x=>x.key===removed),false);
 assert.deepEqual(relatedReportedMedicineBrands(p),[]);
 const groups=medicineFormulationGroups(d.items);
 assert.equal(groups.find(g=>g.members.some(x=>x.key===adult))?.members.length,1);
 assert.equal(compare(['family:minophen-minoo','family:acetaminophen-shafa'])?.length,2);
});

import {ownerCatalogVisibleProducts} from './unifiedProductReview.ts';
test('owner catalog scope hides only requested records without modifying source evidence',()=>{
 const visible=ownerCatalogVisibleProducts(d.items);
 assert.equal(d.items.length,548);
 assert.equal(visible.length,527);
 for(const key of ['family:flutizox-jaber-mdi-50','family:carbomer-sina-gel-10','family:picolaxin-behsa-15','family:picodrop-nona-15','family:oseltamivir-mahhakim-60','family:acetaminophen-daroupakhsh-rectal-325','family:salbutamol-daroupakhsh-120']) assert.ok(!visible.some(p=>p.key===key));
 assert.ok(!visible.some(p=>p.key==='base:nan-al110'));
 assert.ok(visible.some(p=>p.key==='family:nan-expertpro-lf'));
 assert.ok(d.items.some(p=>p.key==='base:nan-al110'));
 assert.ok(!visible.some(p=>p.key==='family:ciprofloxacin-irandarou-ointment-5'||p.key==='family:cofex-toliddaru-60'||p.key==='family:ibuprofen-kharazmi-40'));
 assert.ok(!visible.some(p=>p.key==='family:tobradex-reza-5'));
 assert.ok(d.items.some(p=>p.key==='family:tobradex-reza-5'));
 assert.ok(visible.some(p=>p.key==='family:combiprasal-pars-neb-2p5'));
 assert.ok(visible.find(p=>p.key==='family:ciplex-sina-5')?.name.startsWith('سیپروفلوکساسین'));
 assert.equal(visible.find(p=>p.key==='family:ciplex-sina-5')?.reportedIdentity,d.items.find(p=>p.key==='family:ciplex-sina-5')?.reportedIdentity);
 assert.equal(validate(),true);
});

import {compactMedicineCards} from './unifiedProductReview.ts';
test('compact medication display preserves strength and identity boundaries',()=>{
 const cards=compactMedicineCards(ownerCatalogVisibleProducts(d.items));
 const c=cards.find(x=>x.strengths.some(g=>g.members.some(p=>p.key==='family:mahbaflu-30')));assert.ok(c);
 assert.ok(c.strengths.some(g=>g.strength==='30 mg'));assert.ok(c.strengths.some(g=>g.strength==='75 mg'));
 assert.ok(c.additionalStrengths.some(e=>e.strength==='45 mg'&&e.status==='manufacturer_reference_not_yet_catalog_record'));
 const drops=cards.filter(x=>x.strengths.some(g=>g.members.some(p=>p.key==='family:simethicone-amin')));assert.equal(drops.length,1);assert.equal(drops[0].title,'دایمتیکون (قطره خوراکی)');
 const c2=cards.find(x=>x.strengths.some(g=>g.members.some(p=>p.key==='family:clavicillin-kowsar')));assert.ok(c2);assert.equal(c2.strengths.length,2);
 assert.equal(validate(),true);
});

import {compactCatalogEntries,compactCardRepresentative} from './unifiedProductReview.ts';
test('compact catalog covers every visible record in all categories exactly once',()=>{
 const visible=ownerCatalogVisibleProducts(d.items);
 for(const filter of ['all',...Object.keys(d.groups)]){
  const rows=visible.filter(p=>filter==='all'||p.group===filter);
  const entries=compactCatalogEntries(rows);
  const represented=entries.flatMap(e=>e.kind==='individual'?e.members:e.card.strengths.flatMap(g=>g.members));
  assert.deepEqual(represented.map(p=>p.key).sort(),rows.map(p=>p.key).sort());
  assert.equal(new Set(entries.map(e=>e.key)).size,entries.length);
  assert.equal(entries.flatMap(e=>e.kind==='individual'?e.members.filter(p=>p.group!=='medicine'):[]).length,rows.filter(p=>p.group!=='medicine').length);
  for(const e of entries){const rep=compactCardRepresentative(e);if(rep){assert.equal(e.kind,'medicine');assert.ok(e.kind==='medicine'&&e.card.strengths.some(g=>g.members.some(p=>p.key===rep.key)));assert.equal(rep.photoApproved,false);}}
 }
 const entries=compactCatalogEntries(visible);assert.ok(entries.length<visible.length);
 assert.equal(validate(),true);
});

test('Calcicare duplicate display is exact, filter-aware and fail-closed',()=>{
 const rows=d.items.filter(p=>['base:kharazmi-calcicare','family:kharazmi-calcicare-200'].includes(p.key));assert.equal(rows.length,2);
 const entries=compactCatalogEntries(rows);assert.equal(entries.length,1);const e=entries[0];assert.ok(e.kind==='individual');assert.equal(e.product.key,'family:kharazmi-calcicare-200');assert.equal(e.members.length,2);assert.ok(e.members.every(p=>!p.clinicalApproved&&!p.labelVerified&&!p.photoApproved));
 assert.equal(compactCatalogEntries(rows.slice(0,1)).length,1);assert.equal(compactCatalogEntries(rows,new Set(['base:kharazmi-calcicare'])).length,2);
 assert.equal(compactCatalogEntries(rows.map(p=>p.origin==='base'?{...p,pack:'150 mL'}:p)).length,2);
});


test('PediaBest iron conflicting retail strengths never authorize comparison or an exact dose',()=>{
 const row=d.items.find(p=>p.key==='family:pediabest-iron');
 assert.ok(row);
 assert.equal(row.reportedIdentity?.strength,null);
 assert.equal(row.clinicalApproved,false);
 assert.equal(row.labelVerified,false);
 assert.equal(compare([row.key,'family:dayonix-irofix-drops-30']),null);
 assert.equal(compare(['family:dayonix-irofix-drops-30',row.key]),null);
});

 test('Racip exact key is reclassified without clinical or label approval',()=>{const p=d.items.find(x=>x.key==='family:rasip-raha');assert.ok(p);assert.equal(p.group,'medicine');assert.equal(p.drugGroup,'antihistamine');assert.equal(p.reportedIdentity?.strength,'2 mg/5 mL');assert.equal(p.clinicalApproved,false);assert.equal(p.labelVerified,false);assert.ok(!search('','appetite_growth','all','all').some(x=>x.key===p.key));assert.equal(ingredientReviewFor(p),null);assert.equal(validate(),true);});

test('four reviewed family packs use reportedIdentity only and leave the missing-pack queue',()=>{
 const missing=new Set(search('','all','all','all','missing_pack').map(x=>x.key));
 for(const [id,pack] of Object.entries({'cerelac-almond-puree':'400 g','cerelac-wheat-milk':'400 g','tru-vital-rice-milk':'۵ ساشهٔ ۵۰ گرمی','babyline-hair-body-shampoo':'500 mL'})){
  const key='family:'+id;
  const item=d.items.find(x=>x.key===key);
  assert.ok(item);
  assert.equal(item.pack,null);
  assert.equal(item.reportedIdentity?.pack,pack);
  assert.equal(missing.has(key),false);
  assert.equal(item.labelVerified,false);
 }
});
