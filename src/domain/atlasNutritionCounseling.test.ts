import test from 'node:test';
import assert from 'node:assert/strict';
import {publicAtlasProducts} from './publicAtlasProduct.ts';
import {buildAtlasNutritionCounseling} from './atlasNutritionCounseling.ts';
const eligible=new Set(['supplement','appetite_growth','formula','special_formula','food','special_nutrition']);
test('every counseling-eligible nutrition record has identity-bound FAQ without implying clinical approval',()=>{
 const rows=publicAtlasProducts.filter(p=>eligible.has(p.group)&&!p.packageIdentificationOnly);
 // Racip is a medicine; retired AL110 is historical. All other nutrition records remain covered.
 assert.ok(rows.length>=220);
 assert.equal(buildAtlasNutritionCounseling('base:nan-al110'),null);
 assert.ok(buildAtlasNutritionCounseling('family:nan-expertpro-lf'));
 const racip=publicAtlasProducts.find(p=>p.key==='family:rasip-raha');
 assert.equal(racip?.group,'medicine');
 assert.equal(buildAtlasNutritionCounseling('family:rasip-raha'),null);
 for(const p of rows){const g=buildAtlasNutritionCounseling(p.key);assert.ok(g,p.key);assert.equal(g.key,p.key);assert.equal(g.name,p.name);assert.ok(g.faqs.length>=4);assert.ok(g.source.url.startsWith('https://'));}
 const identificationOnly=publicAtlasProducts.filter(p=>p.packageIdentificationOnly);
 assert.ok(identificationOnly.length>0);
 for(const p of [...publicAtlasProducts.filter(p=>!eligible.has(p.group)),...identificationOnly])assert.equal(buildAtlasNutritionCounseling(p.key),null,p.key);
 assert.equal(buildAtlasNutritionCounseling('family:tamavir-60-75'),null);
 assert.equal(buildAtlasNutritionCounseling('unknown'),null);
});
test('Sanostol exact records preserve distinct ingredients and do not reuse another product',()=>{
 const plain=buildAtlasNutritionCounseling('base:multi-sanostol')!;
 const iron=buildAtlasNutritionCounseling('base:sanostol-plus-iron')!;
 const zinc=buildAtlasNutritionCounseling('base:sanostol-plus-zinc')!;
 assert.ok(!plain.ingredients.some(v=>v.includes('آهن —')));
 assert.ok(iron.ingredients.some(v=>v.includes('آهن —')));
 assert.ok(iron.faqs.some(q=>/۱۰ میلی‌گرم در هر ۵ میلی‌لیتر.*۱۵۵ میلی‌لیتری.*نه دوز مصرف/.test(q.answer)));
 assert.match(iron.source.url,/Multi-Sanostol-With-Iron-Syrup/);
 for (const sibling of [plain,zinc]) assert.ok(!sibling.faqs.some(q=>q.answer.includes('آهن: ۱۰ میلی‌گرم')));
 assert.ok(zinc.ingredients.some(v=>v.includes('روی —')));
});
test('conflicting strength is not shown as a quantitative table and specialty products remain cautious',()=>{
 const f=buildAtlasNutritionCounseling('base:eurhovital-ferrokids')!;
 assert.equal(f.conflict,true);assert.deepEqual(f.ingredients,[]);
 const get=(key:string)=>buildAtlasNutritionCounseling(key)!;
 assert.ok(get('family:nan-althera').faqs.some(q=>q.answer.includes('نه فرمول آمینواسیدی')));
 assert.ok(get('family:alfamino-400-recall-review').faqs.some(q=>q.answer.includes('فراخوان')));
 assert.ok(get('family:majan-wheat-honey-135').faqs.some(q=>q.answer.includes('زیر ۱۲ ماه')));
 assert.ok(get('family:majan-kid-350').audience.includes('در حال رشد'));
 const plus=get('family:vitabiotics-feroglobin-plus-liquid-200');
 assert.ok(plus.audience.includes('برای کودکان نامناسب'));
 assert.equal(plus.source.url,'https://www.vitabiotics.com/products/feroglobin-liquid-plus');
 assert.ok(plus.faqs[0].answer.includes('برچسب بستهٔ بازار ایران'));
});

test('all 28 reviewed iron records have distinct identity-bound FAQ and preserve safety holds',()=>{
 const keys=["base:bsk-liposofer","base:pharmanutra-sideral-gocce","base:eurhovital-ferrokids","base:kimiakala-lipiferr-forte","base:abidi-ferro-fort-children","base:intrapharm-fefol-kids","base:freshmorning-lipoferrous","base:vivakids-ferosis-liposomal","family:pediabest-iron","family:zadiron-30","family:liposofer-multi","family:vivakids-ferosis-drops-30","family:kimazi-lipiferr-drops-30","family:hihealth-felip-fort-30","family:hihealth-felip-30","family:simorgh-ferrosomal-30","family:vitabiotics-wellbaby-iron-30","family:vitane-vitaglobin-drops-30","family:bsk-adzofer-30","family:vitabiotics-wellkid-liposomal-iron-200","family:bsk-liposofer-forte-30","family:dayonix-irofix-drops-30","family:fefol-kids-immunity-120","family:dayonix-irofix-syrup-150","family:vitane-vitaglobin-tonic-200","family:vitabiotics-feroglobin-b12-liquid-200","family:vitabiotics-feroglobin-plus-liquid-200","family:dayonix-irofix-forte-drops-30"];
 const questions=new Set<string>();
 for(const key of keys){
  const g=buildAtlasNutritionCounseling(key);
  assert.ok(g,key);assert.equal(g.key,key);assert.ok(g.faqs.length>=5,key);
  assert.ok(!questions.has(g.faqs[0].question),key);questions.add(g.faqs[0].question);
 }
 const get=(key:string)=>buildAtlasNutritionCounseling(key)!;
 assert.equal(get('base:eurhovital-ferrokids').conflict,true);
 assert.deepEqual(get('base:eurhovital-ferrokids').ingredients,[]);
 assert.match(get('family:zadiron-30').faqs[0].answer,/مجموع دریافت/);
 assert.match(get('family:fefol-kids-immunity-120').faqs[0].answer,/تطبیق برچسب/);
 assert.match(get('family:bsk-liposofer-forte-30').faqs[0].answer,/تداخل/);
 assert.equal(buildAtlasNutritionCounseling('family:rasip-raha'),null);
});

test('all 14 reviewed vitamin A/D records retain identity-specific education and measurement warnings',()=>{
 const keys=["base:alhavi-adokid","base:eurhovital-ad-drops","base:vivakids-ad-drops","base:pediabest-ad-drops","base:hihealth-camvit-ad","base:hegmatan-ad-drops","base:kharazmi-adsol","base:dayonix-kidssi-ad","family:pediabest-d3-30","family:vitabiotics-ultra-d3-30","family:bsk-kid3-15","family:bsk-kid3-fort-15","family:vitane-d-trol-30","family:bsk-dear-bear-d3-60"];
 const questions=new Set<string>();
 for(const key of keys){const g=buildAtlasNutritionCounseling(key);assert.ok(g,key);assert.equal(g.key,key);assert.ok(g.faqs.length>=5,key);assert.ok(!questions.has(g.faqs[0].question),key);questions.add(g.faqs[0].question);}
 const get=(key:string)=>buildAtlasNutritionCounseling(key)!;
 assert.match(get('family:bsk-kid3-fort-15').faqs[0].answer,/۱۲٬۰۰۰.*نه دوز مصرف/);
 assert.match(get('base:hihealth-camvit-ad').faqs[0].answer,/متعارض/);
 assert.match(get('family:bsk-dear-bear-d3-60').faqs[0].answer,/خفگی/);
 assert.match(get('base:vivakids-ad-drops').faqs[0].answer,/مجموع/);
});

test('all 12 reviewed zinc records retain identity-specific FAQ and elemental measurement cautions',()=>{
 const keys=["base:eurhovital-zinc-plus","base:vivakids-zinc-plus","base:alhavi-neo-zinc","base:alborzdarou-zinc-sulfate","base:razak-zinc-sulfate-5","base:razak-zinc-sulfate-10","base:abyan-liqo-zinc","base:hihealth-zinc-sulfate-drops","family:shayegan-quatrekids-zinc-30","family:alhavi-zitokid-15","family:pediabest-zinc-plus-multi-150","family:vitane-multi-iron-zinc-30"];
 const questions=new Set<string>();
 for(const key of keys){const g=buildAtlasNutritionCounseling(key);assert.ok(g,key);assert.equal(g.key,key);assert.ok(g.faqs.length>=5,key);assert.ok(!questions.has(g.faqs[0].question),key);questions.add(g.faqs[0].question);}
 const get=(key:string)=>buildAtlasNutritionCounseling(key)!;
 assert.match(get('base:eurhovital-zinc-plus').faqs[0].answer,/متعارض/);
 assert.match(get('base:alborzdarou-zinc-sulfate').faqs[0].answer,/جرم نمک/);
 assert.match(get('base:abyan-liqo-zinc').faqs[0].answer,/مجموع دریافت/);
 assert.match(get('family:shayegan-quatrekids-zinc-30').faqs[0].answer,/کم‌آبی/);
 assert.match(get('family:pediabest-zinc-plus-multi-150').faqs[0].answer,/تضمین نمی‌شود/);
});

test('all eleven reviewed omega-3 records retain exact-key FAQ and component uncertainty',()=>{
 const keys=["base:eurhovital-omega3-plus","base:eurhovital-omega3-zinc-kids","base:sanostol-omega3","base:pediabest-omega3","base:eternivit-omega3","family:apovital-omega3-150","family:bioformula-megakid-200","family:dana-omega3-plus-kids-100","family:eurhovital-omega3-max-200","family:vitabiotics-ultra-omega-d-250","family:nova-liposomag-omega3-120"];
 const questions=new Set<string>();
 for(const key of keys){const g=buildAtlasNutritionCounseling(key);assert.ok(g,key);assert.equal(g.key,key);assert.ok(g.faqs.length>=5,key);assert.ok(!questions.has(g.faqs[0].question),key);questions.add(g.faqs[0].question);}
 const get=(key:string)=>buildAtlasNutritionCounseling(key)!;
 assert.match(get('base:sanostol-omega3').faqs[0].answer,/متعارض/);
 assert.match(get('family:dana-omega3-plus-kids-100').faqs[0].answer,/متعارض/);
 assert.match(get('family:eurhovital-omega3-max-200').faqs[0].answer,/واحد حجم/);
 assert.match(get('family:nova-liposomag-omega3-120').faqs[0].answer,/نامشخص/);
 assert.match(get('base:pediabest-omega3').faqs[0].answer,/اثبات نشده/);
});

test('all thirteen reviewed calcium records retain exact-key FAQ and composition safeguards',()=>{
 const keys=["base:vitabiotics-osteocare","base:eurhovital-osteo-juice","base:kharazmi-calcicare","base:vitalogic-osteo-wellchild","base:osteo-quinone-syrup","family:eurhovital-calcikid-200","family:alltone-albone-150","family:vitane-calcisure-200","family:vanda-bonizom-plus-150","family:kharazmi-calcicare-200","family:arian-calcipower-300","family:apovital-calcium-saft-150","family:coral-calcium-d-citrate-180"];
 const questions=new Set<string>();
 for(const key of keys){const g=buildAtlasNutritionCounseling(key);assert.ok(g,key);assert.equal(g.key,key);assert.ok(g.faqs.length>=5,key);assert.ok(!questions.has(g.faqs[0].question),key);questions.add(g.faqs[0].question);}
 const get=(key:string)=>buildAtlasNutritionCounseling(key)!;
 assert.match(get('base:vitabiotics-osteocare').faqs[0].answer,/اختلاف/);
 assert.match(get('family:eurhovital-calcikid-200').faqs[0].answer,/متعارض/);
 assert.match(get('family:alltone-albone-150').faqs[0].answer,/مخرج حجمی/);
 assert.match(get('family:kharazmi-calcicare-200').faqs[0].answer,/دوبار محاسبه نکنید/);
 assert.match(get('family:coral-calcium-d-citrate-180').faqs[0].answer,/جرم نمک/);
 assert.match(get('base:osteo-quinone-syrup').faqs[0].answer,/وارفارین/);
});

test('25 infant nutrition records have exact-key education and preserve feeding safety boundaries',()=>{
 const keys=["family:cerelac-wheat-milk","family:cerelac-wheat-apple-milk","family:cerelac-rice-milk","family:cerelac-wheat-date-milk","family:tru-vital-rice-milk","family:trulac-wheat-milk","family:cerelac-wheat-fruit-milk","family:cerelac-wheat-honey-milk","family:cerelac-wheat-banana-milk","family:cerelac-multigrain-fruit","family:cerelac-almond-puree","family:cerelac-nutribiscuit","family:majan-rice-135","family:majan-grains-date","family:majan-wheat-honey-135","family:majan-wheat-135","family:majan-almond-135","family:majan-kid-350","family:truvital-3-400","family:bebjunior-400","family:supramil-3-400","family:aptakid-pronutra-3plus-400","family:biomil-plus-junior-400","family:kidowit-junior-vitap-500","family:cerelac-wheat-date-pieces"];
 const questions=new Set<string>();
 for(const key of keys){const g=buildAtlasNutritionCounseling(key);assert.ok(g,key);assert.equal(g.key,key);assert.ok(g.faqs.length>=5,key);assert.ok(!questions.has(g.faqs[0].question),key);questions.add(g.faqs[0].question);}
 const get=(key:string)=>buildAtlasNutritionCounseling(key)!;
 assert.match(get('family:cerelac-wheat-honey-milk').faqs[0].answer,/زیر ۱۲ ماه/);
 assert.match(get('family:majan-wheat-honey-135').faqs[0].answer,/زیر ۱۲ ماه/);
 assert.match(get('family:cerelac-wheat-fruit-milk').faqs[0].answer,/زیر یک سال/);
 assert.match(get('family:cerelac-rice-milk').faqs[0].answer,/تنوع غلات/);
 assert.match(get('family:cerelac-multigrain-fruit').faqs[0].answer,/سویه/);
 assert.match(get('family:majan-kid-350').faqs[0].answer,/فرمول شیرخوار/);
 assert.match(get('family:kidowit-junior-vitap-500').faqs[0].answer,/احراز نشده/);
});

test('24 probiotic records preserve strain-specific education and safety boundaries',()=>{
 const keys=["base:zisttakhmir-pedilact","base:zisttakhmir-kidilact","base:zisttakhmir-kidilact-zinc","base:zisttakhmir-kidiguard","base:biogaia-drops","base:takgene-biolact","base:takgene-biokid","base:gmp-prokid-drops","base:gmp-prokid-sachet","base:gmp-protect-pouya","base:parsilact-kidiflora","base:yomogi-capsule","family:farabiotic-ramnoflor-drops-5","family:farabiotic-ramnoflor-sachet-10","family:farabiotic-atoflor-drops-5","family:farabiotic-sabular-sachet-10","family:farabiotic-reuteflor-sachet-10","family:arta-baby-synbiotic-30","family:zist-bbcare-15","family:zist-wellgut-d3-15","family:zist-wellgut-one-15","family:zist-wellgut-eczema-30","family:zist-wellgut-gum-gut-30","family:zist-wellgut-multi-kids-30"];
 const questions=new Set<string>();
 for(const key of keys){const g=buildAtlasNutritionCounseling(key);assert.ok(g,key);assert.equal(g.key,key);assert.ok(g.faqs.length>=5,key);assert.ok(!questions.has(g.faqs[0].question),key);questions.add(g.faqs[0].question);}
 const get=(key:string)=>buildAtlasNutritionCounseling(key)!;
 assert.match(get('base:zisttakhmir-kidilact').faqs[0].answer,/متعارض/);
 assert.match(get('base:biogaia-drops').faqs[0].answer,/نسخه معمولی/);
 assert.match(get('base:gmp-protect-pouya').faqs[0].answer,/LGG/);
 assert.match(get('base:yomogi-capsule').faqs[0].answer,/کاتتر وریدی مرکزی/);
 assert.match(get('family:farabiotic-sabular-sachet-10').faqs[0].answer,/ضدقارچ/);
 assert.match(get('family:farabiotic-reuteflor-sachet-10').faqs[0].answer,/شواهد کافی/);
 assert.match(get('family:zist-wellgut-multi-kids-30').faqs[0].answer,/مجموع دریافت/);
});

test('Reuteflor sachet FAQ distinguishes pack storage and Arta Baby does not assert a default strain',()=>{
  const reuteflor=buildAtlasNutritionCounseling('family:farabiotic-reuteflor-sachet-10');
  assert.ok(reuteflor);
  assert.match(reuteflor.source.url,/farabiotic\.com/);
  assert.match(reuteflor.faqs[0].answer,/۸۰۰ میلیون CFU/);
  const storage=reuteflor.faqs.find(x=>x.question.includes('نگهداری'));
  assert.ok(storage);
  assert.match(storage.answer,/۱۰ عددی.*۲۸ عددی.*تعمیم ندهید/);
  const arta=buildAtlasNutritionCounseling('family:arta-baby-synbiotic-30');
  assert.ok(arta);
  assert.doesNotMatch(arta.faqs.map(x=>x.answer).join(' '),/BB-12/);
 });

test('omega-3 and Osteo Quinone counseling preserves exact label table bases',()=>{
 const eu=buildAtlasNutritionCounseling('base:eurhovital-omega3-plus');
 const san=buildAtlasNutritionCounseling('base:sanostol-omega3');
 const osteo=buildAtlasNutritionCounseling('base:osteo-quinone-syrup');
 assert.ok(eu && san && osteo);
 assert.match(eu.faqs[0].answer,/۱۲۰۰.*۵ میلی‌لیتر.*نه وزن کل روغن/);
 assert.match(eu.faqs[0].answer,/پلاس زینک کیدز یا مکس تعمیم ندارد/);
 assert.deepEqual(san.ingredients,['روغن ماهی','مجموع اسیدهای چرب امگا ۳']);
 assert.match(san.faqs[0].answer,/فهرست کامل ویتامین‌ها.*همان بطری/);
 assert.match(osteo.faqs[0].answer,/هر ۵ میلی‌لیتر.*نه هر قرص یا دستور مصرف/);
});

test('exact Iranian NAN HA2 and AR counseling separates stages and cites the matching instructions',()=>{
 const ha=buildAtlasNutritionCounseling('family:nan-ha-2');
 const ar=buildAtlasNutritionCounseling('family:nan-ar-iran-370');
 assert.ok(ha); assert.ok(ar);
 assert.equal(ha.source.url,'https://www.nestle.ir/fa/brands/nan-ha2');
 assert.equal(ar.source.url,'https://www.nestle.ir/fa/brands/nan-ar');
 assert.ok(ha.faqs.some(row=>row.answer.includes('۶ ماهگی') && row.answer.includes('همین قوطی')));
 assert.ok(ar.faqs.some(row=>row.answer.includes('بدو تولد') && row.answer.includes('تحت نظر پزشک')));
 assert.ok(!ha.faqs.some(row=>row.answer.includes('بدو تولد')));
});
