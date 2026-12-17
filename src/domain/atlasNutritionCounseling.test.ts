import test from 'node:test';
import assert from 'node:assert/strict';
import {publicAtlasProducts} from './publicAtlasProduct.ts';
import {buildAtlasNutritionCounseling} from './atlasNutritionCounseling.ts';
const eligible=new Set(['supplement','appetite_growth','formula','special_formula','food','special_nutrition']);
test('every active nutrition record has identity-bound educational FAQ without implying clinical approval',()=>{
 const rows=publicAtlasProducts.filter(p=>eligible.has(p.group));
 // Racip is a medicine, not an eligible nutrition product. Preserve the adjusted coverage floor.
 assert.ok(rows.length>=221);
 const racip=publicAtlasProducts.find(p=>p.key==='family:rasip-raha');
 assert.equal(racip?.group,'medicine');
 assert.equal(buildAtlasNutritionCounseling('family:rasip-raha'),null);
 for(const p of rows){const g=buildAtlasNutritionCounseling(p.key);assert.ok(g,p.key);assert.equal(g.key,p.key);assert.equal(g.name,p.name);assert.ok(g.faqs.length>=4);assert.ok(g.source.url.startsWith('https://'));}
 for(const p of publicAtlasProducts.filter(p=>!eligible.has(p.group)))assert.equal(buildAtlasNutritionCounseling(p.key),null);
 assert.equal(buildAtlasNutritionCounseling('family:tamavir-60-75'),null);
 assert.equal(buildAtlasNutritionCounseling('unknown'),null);
});
test('Sanostol exact records preserve distinct ingredients and do not reuse another product',()=>{
 const plain=buildAtlasNutritionCounseling('base:multi-sanostol')!;
 const iron=buildAtlasNutritionCounseling('base:sanostol-plus-iron')!;
 const zinc=buildAtlasNutritionCounseling('base:sanostol-plus-zinc')!;
 assert.ok(!plain.ingredients.some(v=>v.includes('آهن —')));
 assert.ok(iron.ingredients.some(v=>v.includes('آهن —')));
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
 assert.ok(get('family:vitabiotics-feroglobin-plus-liquid-200').audience.includes('احراز نشده'));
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
