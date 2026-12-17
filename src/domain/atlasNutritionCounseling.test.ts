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
