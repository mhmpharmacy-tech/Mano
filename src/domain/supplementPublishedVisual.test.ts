import {test} from 'node:test';
import assert from 'node:assert/strict';
import registry from '../data/catalog-review/published-product-photos.json';
import {supplementPublishedVisualFor} from './supplementPublishedVisual.ts';
test('explicit supplement references are unique published assets with fixed hashes',()=>{
 const ids=["var_iron_ferrofort","var_vit_ad_adokid","var_vit_ad_pediabest","var_vit_d3_dearbear","var_vit_adc_vitane_kidsplus","var_iron_vivakids_ferosis","var_iron_adzofer","var_iron_liposofer_multi","var_multi_pediabest_drops","var_multi_sanostol","var_multi_sanostol_plus_zinc","var_multi_dearbear_gummies","var_calc_coral_citrate","var_growth_argitall_syrup","var_growth_smartymax_arginine","var_prob_pedilact","var_prob_prokid_drop","var_prob_biokid","var_prob_prokid_kidilact_sachet","var_prob_yomogi_caps","var_omega3_liposomeg"];
 assert.equal(ids.length,21);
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
 for(const id of ['var_vit_ad_drops','var_vit_d3_drops','var_iron_liposofer','var_unknown','toString','__proto__'])
   assert.equal(supplementPublishedVisualFor(id),undefined);
});
