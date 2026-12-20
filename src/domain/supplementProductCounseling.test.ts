import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {IRANIAN_GUIDE_CATALOGS} from '../data/iranianPediatricCatalog.ts';
import {supplementPublishedVisualFor} from './supplementPublishedVisual.ts';
import {buildSupplementProductCounseling} from './supplementProductCounseling.ts';
const groups=['supp_vit_ad_d3','supp_iron','supp_zinc_multi','supp_probiotic','supp_omega3','supp_food_cereal','supp_formula'];
const products=groups.flatMap(id=>IRANIAN_GUIDE_CATALOGS[id].variants);
test('each registered base supplement has identity-bound audience and FAQ coverage',()=>{
  assert.equal(new Set(products.map(v=>v.id)).size,products.length);
  for(const v of products){
    const c=buildSupplementProductCounseling(v);
    assert.ok(c,v.id);
    assert.equal(c.productId,v.id);
    assert.equal(c.ageRangeFa,v.ageRangeFa);
    assert.ok(c.audienceFa.length>20);
    assert.ok(c.faqs.length>=5);
    assert.ok(c.faqs.some(q=>q.answerFa.includes(v.servingUnitFa)));
    assert.ok(c.faqs.some(q=>q.answerFa.includes(v.storageOrSafetyNoteFa)));
    assert.ok(c.sources.every(s=>s.url.startsWith('https://')));
  }
});
test('nutrition products distinguish honey, HA and lactose-free formulas',()=>{
  const get=(id:string)=>buildSupplementProductCounseling(products.find(v=>v.id===id)!)!;
  assert.ok(get('var_food_cerelac_wheat_honey').faqs[0].answerFa.includes('بوتولیسم'));
  assert.ok(get('var_form_nan_ha_1').faqs.some(q=>q.answerFa.includes('هیدرولیز')));
  assert.ok(get('var_form_bebelac_lf').faqs.some(q=>q.answerFa.includes('پروتئین')));
});
test('unknown identity never borrows counseling from another product',()=>{
  assert.equal(buildSupplementProductCounseling({...products[0],id:'unknown'}),null);
});
test('concentrated zinc, honey-containing iron and growth products retain distinct limitations',()=>{
  const get=(id:string)=>buildSupplementProductCounseling(products.find(v=>v.id===id)!)!;
  assert.ok(get('var_zinc_razak_10mg_syrup').faqs.some(q=>q.answerFa.includes('دو برابر')));
  assert.ok(get('var_iron_feroglobin').faqs.some(q=>q.answerFa.includes('عسل')));
  assert.ok(get('var_growth_argitall_syrup').audienceFa.includes('سود قطعی'));
  assert.ok(get('var_prob_yomogi_caps').faqs.some(q=>q.answerFa.includes('خفگی')));
});

test('practical FAQ distinguishes iron formulations, strain claims and safe formula storage',()=>{
  const get=(id:string)=>buildSupplementProductCounseling(products.find(v=>v.id===id)!)!;
  assert.ok(get('var_iron_sideral').faqs.some(q=>q.questionFa.includes('حلال')));
  assert.ok(get('var_iron_liposofer_forte').faqs.some(q=>q.questionFa.includes('فورت')));
  assert.ok(get('var_prob_wellgut_gg').faqs.some(q=>q.answerFa.includes('شناسه دقیق سویه')));
  for(const v of products.filter(v=>v.id.startsWith('var_form_'))) {
    assert.ok(get(v.id).faqs.some(q=>q.answerFa.includes('دور ریخته')));
    assert.ok(get(v.id).sources.some(s=>s.url.includes('cdc.gov')));
  }
});

test('almond Cerelac defers gluten status to the package on Web and Android',()=>{
  const almond=products.find(v=>v.id==='var_food_cerelac_almond');
  assert.ok(almond);
  const reviewText=[...almond.highlightsFa,...almond.ingredients.map(row=>row.amountPerDoseFa),almond.storageOrSafetyNoteFa].join(' ');
  assert.doesNotMatch(reviewText,/فاقد گلوتن/);
  assert.match(almond.storageOrSafetyNoteFa,/حاوی شیر و بادام/);
  assert.match(almond.storageOrSafetyNoteFa,/برای گلوتن و سایر آلرژن‌ها، برچسب همین بسته را بررسی کنید/);
  const android=readFileSync(new URL('../../app/src/main/java/com/example/ui/components/PediatricCategoryScienceAndFoodCatalog.kt',import.meta.url),'utf8');
  const start=android.indexOf('id = "var_food_cerelac_almond"');
  const end=android.indexOf('id = "var_food_truevital_rice_milk"',start);
  assert.ok(start>=0&&end>start);
  const row=android.slice(start,end);
  assert.doesNotMatch(row,/فاقد گلوتن/);
  assert.match(row,/حاوی شیر و بادام/);
  assert.match(row,/برای گلوتن و سایر آلرژن‌ها، برچسب همین بسته را بررسی کنید/);
});

test('vitamin guide keeps brand-scoped cards and no multi-brand drop or dose record',()=>{
 const vitamins=IRANIAN_GUIDE_CATALOGS.supp_vit_ad_d3.variants;
 for (const id of ['var_vit_ad_drops','var_vit_d3_drops']) assert.ok(!vitamins.some(v=>v.id===id));
 const d3=vitamins.find(v=>v.id==='var_vit_d3_pediabest_30');
 assert.ok(d3);
 assert.ok(vitamins.some(v=>v.id==='var_vit_ad_adokid'));
 assert.ok(vitamins.some(v=>v.id==='var_vit_ad_pediabest'));
 assert.equal(d3.elementalPerMlFa,undefined);
 assert.match(d3.servingUnitFa,/قطره و میلی‌لیتر یکسان نیستند/);
 assert.equal(supplementPublishedVisualFor(d3.id)?.visual.productKey,'family:pediabest-d3-30');
 assert.match(buildSupplementProductCounseling(d3)?.sources.at(-1)?.url??'',/kiansalamat\.com/);
 const native=readFileSync(new URL('../../app/src/main/java/com/example/ui/components/PediatricSupplementCatalog.kt',import.meta.url),'utf8');
 assert.doesNotMatch(native,/id = "var_vit_(ad|d3)_drops"/);
 assert.match(native,/id = "var_vit_d3_pediabest_30"/);
});
