import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import registry from '../data/catalog-review/published-product-photos.json';
import {supplementPublishedVisualFor} from './supplementPublishedVisual.ts';
test('explicit supplement references are unique published assets with fixed hashes',()=>{
 const ids=["var_form_aptamil_1","var_form_nan_optipro_1","var_form_biomil_plus_1","var_form_aptamil_2","var_form_supramil_2","var_form_bebelac_ar","var_form_nan_ha_1","var_food_cerelac_rice","var_food_cerelac_wheat_honey","var_food_truevital_rice_milk","hyg_firooz_face_body_cream_75","hyg_irox_sweet_sleep","var_iron_ferrofort","var_vit_ad_adokid","var_vit_ad_pediabest","var_vit_d3_dearbear","var_vit_adc_vitane_kidsplus","var_iron_vivakids_ferosis","var_iron_adzofer","var_multi_mim_zinc","var_zinc_sulfate_syrup","var_prob_wellgut_eczema","var_prob_wellgut_gg","var_iron_liposofer","var_iron_liposofer_multi","var_multi_pediabest_drops","var_multi_sanostol","var_multi_sanostol_plus_zinc","var_multi_dearbear_gummies","var_calc_coral_citrate","var_growth_argitall_syrup","var_growth_smartymax_arginine","var_prob_pedilact","var_prob_prokid_drop","var_prob_biokid","var_prob_prokid_kidilact_sachet","var_prob_yomogi_caps","var_omega3_liposomeg"];
 assert.equal(ids.length,38);
 for(const id of ids){
   const result=supplementPublishedVisualFor(id);
   assert.ok(result,id);
   assert.equal(registry.entries.filter(e=>e.productKey===result.visual.productKey).length,1);
   assert.equal(result.visual.clinicalApprovalGranted,false);
   assert.match(result.visual.sha256,/^[a-f0-9]{64}$/);
   assert.match(result.caption,/تأیید نشده/);
 }
});
test('generic categories and ambiguous product variants cannot borrow package photos',()=>{
 for(const id of ['var_vit_ad_drops','var_vit_d3_drops','var_omega3_eurhovital_kids_zink','var_iron_pediabest','var_iron_feroglobin','var_multi_adzir','var_unknown','toString','__proto__'])
   assert.equal(supplementPublishedVisualFor(id),undefined);
});

test('plain BSK Liposofer resolves its own package, never Forte or Multi',()=>{
 const plain=supplementPublishedVisualFor('var_iron_liposofer');
 assert.ok(plain);
 assert.equal(plain.visual.productKey,'base:bsk-liposofer');
 assert.equal(plain.visual.sha256,'e178c3d4adfdfc76f05eb9151f9e52d64d5e11aea023312b35370a93347be3c2');
 assert.notEqual(plain.visual.path,supplementPublishedVisualFor('var_iron_liposofer_multi')?.visual.path);
 const forte=registry.entries.find(entry=>entry.productKey==='variant:var_iron_liposofer_forte');
 assert.ok(forte);
 assert.notEqual(plain.visual.path,forte.path);
});

test('four recovered variant cards use the exact previously reconciled packshot bytes',()=>{
 const expected=[["var_multi_mim_zinc","base:meyer-mim-syrup","5297e67293260e05c646a16d49c128b5ff71091e9793b71808fcf4cfe43ea53c"],["var_zinc_sulfate_syrup","base:razak-zinc-sulfate-5","40cb40e87270f5407d8821b45f883360edd439a1b525b7040d7a3732a9c458d0"],["var_prob_wellgut_eczema","family:zist-wellgut-eczema-30","24bdca5cf8253c8b77dc6b974d263ce04720a5ab4f3457e581877b3f66433e66"],["var_prob_wellgut_gg","family:zist-wellgut-gum-gut-30","4c7fcbd02ca08235f4b28536d948f880555bcfe697fc57516993e88a2b29ea8d"]];
 for (const [id,key,sha] of expected){
   const photo=supplementPublishedVisualFor(id);
   assert.ok(photo,id);
   assert.equal(photo.visual.productKey,key);
   assert.equal(photo.visual.sha256,sha);
 }
 assert.equal(new Set(expected.map(([id])=>supplementPublishedVisualFor(id)?.visual.path)).size,4);
});

test('twenty audited supplement cards resolve their already-published pack references',()=>{
 const expected=[["var_food_cerelac_almond","family:cerelac-almond-puree","4c7529d06451e84ed2a76ab320878183a3a7b025b2f15b33a083045f0523b70d"],["var_iron_lipiferr_forte","base:kimiakala-lipiferr-forte","8cf4687df67fa91aba6b29b84e73dd435c55396bebd5504f1330663839094548"],["var_iron_lipoferrous","base:freshmorning-lipoferrous","7102fa5577504741b7479ae819beed05013e0339966f2283afdf633f4865bdde"],["var_iron_felip_fort","family:hihealth-felip-fort-30","2b5e9f36bc9453b8e883a37cfad32cc682c57d80b7de3f24e0c42b4933936eae"],["var_vit_ad_vivakids","base:vivakids-ad-drops","2e7e7c76fba68237d467eeb0d5744b49a4e58a68c7bd63540237941f8ce3da18"],["var_vit_ad_camvit","base:hihealth-camvit-ad","51cd70b92e440ab59899f1c1a8077c6b306cd80af77481a79231282921dcd6a9"],["var_vit_ad_dayonix","base:dayonix-kidssi-ad","2126103fc0bdba526ef1938362f928c2d8925d72b1c634507a8cf773aefd6a70"],["var_vit_ad_eurhovital","base:eurhovital-ad-drops","41a3cda66abee24738c08f39e2a9daa439146a1a2c8dd5d73f480a640980627c"],["var_omega3_syrup","base:pediabest-omega3","4aedb3153e0d6ccdce501e75f71500991a742f678f7e40dd922feea6712e6526"],["var_multi_vivakids_liquid","base:vivakids-multivitamin-liquid","72231eed3abe12068ad76330315ea5ee0f4dcbf37df7be3188a665a0e3e4a1f4"],["var_multi_vitokid_drops","base:alhavi-vitokid","eb2b58738a53b6ca14371e9215a4cff09dda7ecf28dde798cbc7f20c57a2f45d"],["var_multi_eurhovital_babyjuice","base:eurhovital-baby-juice","41641de7e012e7c7ca4cddda36568ef4d96eaa562c8824b956a57cc284c7e7db"],["var_zinc_razak_10mg_syrup","base:razak-zinc-sulfate-10","8caa10bb4895ac48befba108ade77bcb0259fdffab9973a17861bfc11b89790d"],["var_zinc_alborz_5mg_syrup","base:alborzdarou-zinc-sulfate","c6b1d1949af48f63a3bd1181e62cfca83e0ca7967cabb2c44e01187098a488ad"],["var_zinc_neozinc_syrup","base:alhavi-neo-zinc","dd442c8d8fb2c7670e6adf7e57aacb47a4c814872773cef8e6f58be440af5bb3"],["var_zinc_vivakids_plus","base:vivakids-zinc-plus","1d2a51a4668596f241c59d78fe71be58a3a3979d5f74072290313f1806a9a376"],["var_zinc_sandrous_syrup","base:sandrous-multivitamin-zinc","de5b5c50e70396350d3fc7f80d85b7876cc26eac45306739f24706ef436dc952"],["var_multi_pediabest_syrup","family:pediabest-multivitamin","30d15f9af9f2be7dcaaa407e379e5978d911473607eed5e511cfbeb8c20ac9aa"],["var_zinc_quatrekids_drops","family:shayegan-quatrekids-zinc-30","310f2fdd46bf9e3ea1289e5f6db0c7cd113c86b53878728df94c34244f56b8b1"],["var_zinc_liqozinc_syrup","base:abyan-liqo-zinc","a9ce68580abd0dafb7a5754468c7d332407a41dbcdf52493b5223c5f3531ccf1"]];
 assert.equal(expected.length,20);
 assert.equal(new Set(expected.map(([id])=>id)).size,expected.length);
 for (const [id,key,sha] of expected){
   const photo=supplementPublishedVisualFor(id);
   assert.ok(photo,id);
   assert.equal(photo.visual.productKey,key);
   assert.equal(photo.visual.sha256,sha);
   assert.equal(photo.visual.clinicalApprovalGranted,false);
   assert.match(photo.caption,/تأیید نشده/);
 }
 assert.notEqual(supplementPublishedVisualFor('var_zinc_razak_10mg_syrup')?.visual.path,supplementPublishedVisualFor('var_zinc_sulfate_syrup')?.visual.path);
 assert.notEqual(supplementPublishedVisualFor('var_iron_lipiferr_forte')?.visual.path,supplementPublishedVisualFor('var_iron_liposofer')?.visual.path);
 assert.match(supplementPublishedVisualFor('var_food_cerelac_almond')?.caption??'',/نمای قوطی.*تصویر ساشه نیست/);
});

test('HPH uses the independently retained clean, normalized bottle reference',()=>{
 const result=supplementPublishedVisualFor('var_vit_ad_hph');
 assert.ok(result);
 assert.equal(result.visual.productKey,'base:hegmatan-ad-drops');
 assert.equal(result.visual.sha256,'858540d2849907216babfb9422e5b959ac2aea1c3e9ddf2fbccd75c9a55703d5');
 assert.match(result.caption,/نمای بطری ۳۰ میلی‌لیتری/);
 assert.equal(result.visual.clinicalApprovalGranted,false);
});


test('audited comparator references have their actual hash-bound public bytes', () => {
 const ids = [
  'var_vit_ad_vivakids',
  'var_vit_ad_camvit',
  'var_vit_ad_eurhovital',
  'var_vit_d3_dearbear',
  'var_vit_adc_vitane_kidsplus',
  'var_iron_felip_fort',
  'var_iron_adzofer',
  'var_iron_liposofer_multi',
  'var_multi_mim_zinc',
  'var_zinc_sulfate_syrup',
  'var_multi_eurhovital_babyjuice',
  'var_multi_pediabest_syrup',
  'var_multi_dearbear_gummies',
  'var_zinc_quatrekids_drops',
  'var_calc_coral_citrate',
  'var_growth_argitall_syrup',
  'var_growth_smartymax_arginine',
  'var_prob_yomogi_caps',
  'var_prob_wellgut_eczema',
  'var_prob_wellgut_gg',
  'var_omega3_syrup',
  'var_omega3_liposomeg',
  'hyg_irox_sweet_sleep',
  'hyg_hydroderm_diaper',
  'hyg_hydroderm_sunblock_spray',
  'hyg_misswake_kids_toothpaste',
  'hyg_ardene_solaris_kids',
  'hyg_irox_body_lotion_100',
  'hyg_matilda_gentle_shampoo',
  'hyg_matilda_sun_rollon',
  'hyg_matilda_atopic_cleansing',
 ];
 for (const id of ids) {
   const row = supplementPublishedVisualFor(id);
   assert.ok(row, id);
   const {path, sha256, visualKind} = row.visual;
   assert.equal(visualKind, 'package_reference', id);
   assert.match(path, /^\/assets\/images\/published-products\/[a-f0-9]{64}\.(webp|png|jpe?g)$/, id);
   const bytes = readFileSync(new URL('../../public' + path, import.meta.url));
   assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, id);
 }
});

test('comparator items awaiting exact photos do not resolve to another product reference', () => {
 const ids = [
  'var_calc_osteocare_liquid',
  'var_omega3_eurhovital_kids_zink',
  'hyg_hydroderm_sunblock_cream',
 ];
 for (const id of ids) {
   assert.equal(supplementPublishedVisualFor(id), undefined, id);
 }
});

test('atopic wash does not use either Matilda emollient photo', () => {
 const row = supplementPublishedVisualFor('hyg_matilda_atopic_cleansing');
 assert.ok(row);
 assert.equal(row.visual.productKey, 'family:matilda-atopic-cleanser');
 const emollient = registry.entries.find(x => x.productKey === 'family:matilda-atopic-200');
 assert.ok(emollient);
 assert.notEqual(row.visual.sha256, emollient.sha256);
});

test('Misswake strawberry selects the Kitty pack, not other character packs', () => {
 const row = supplementPublishedVisualFor('hyg_misswake_kids_toothpaste');
 assert.equal(row?.visual.productKey, 'family:misswake-kitty-50');
 assert.notEqual(row?.visual.sha256, registry.entries.find(x => x.productKey === 'family:misswake-labubu-50')?.sha256);
});

test('Hydroderm physical SPF30 spray cannot borrow the SPF30 cream photo', () => {
 const row = supplementPublishedVisualFor('hyg_hydroderm_sunblock_spray');
 assert.equal(row?.visual.productKey, 'family:hydroderm-baby-sun-spray-100');
 assert.notEqual(row?.visual.sha256, registry.entries.find(x => x.productKey === 'family:hydroderm-kids-spf30')?.sha256);
});

test('Hydroderm Baby diaper reference retains corrected 75 g identity without clinical upgrade', () => {
 const row = supplementPublishedVisualFor('hyg_hydroderm_diaper');
 assert.ok(row);
 assert.equal(row.visual.productKey, 'family:hydroderm-diaper-75');
 assert.match(row.visual.name, /۷۵ گرم/);
 assert.doesNotMatch(row.visual.name, /میلی‌لیتر/);
 assert.equal(row.visual.clinicalApprovalGranted, false);
 assert.notEqual(row.visual.sha256, registry.entries.find(x => x.productKey === 'family:hydroderm-kids-spf30')?.sha256);
});
