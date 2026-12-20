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
 for(const id of ['var_vit_ad_drops','var_vit_d3_drops','var_zinc_razak_10mg_syrup','var_iron_pediabest','var_iron_feroglobin','var_multi_adzir','var_form_bebelac_lf','var_unknown','toString','__proto__'])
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
