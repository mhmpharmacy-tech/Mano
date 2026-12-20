import registry from '../data/catalog-review/published-product-photos.json';
import { publishedPackageVisualCaption, type PublishedPackageVisual } from './publishedPackageVisual.ts';

// Explicit visual-only associations. Never infer product identity from names or photo paths.
const pins: Record<string,{productKey:string;sha256:string;path:string}> = {
  "var_form_aptamil_1": {
    "productKey": "base:aptamil-1",
    "path": "/assets/images/published-products/1fd986814fd5cbe72c43520a0a7929d345cd77df06b48063cbb24c322f2ce30e.png",
    "sha256": "1fd986814fd5cbe72c43520a0a7929d345cd77df06b48063cbb24c322f2ce30e"
  },
  "var_form_nan_optipro_1": {
    "productKey": "base:nan-optipro-1",
    "path": "/assets/images/published-products/fe6a70390bbc2f962d509cc81a947bd2e39e1eb2d9b3c0973b59a5ae69fdbdf8.webp",
    "sha256": "fe6a70390bbc2f962d509cc81a947bd2e39e1eb2d9b3c0973b59a5ae69fdbdf8"
  },
  "var_form_biomil_plus_1": {
    "productKey": "base:biomil-plus-1",
    "path": "/assets/images/published-products/36e2a880ff0a9c34983e9597d7cdae8224ffdcc22bf0b4a2b8ebda5910ca84f2.webp",
    "sha256": "36e2a880ff0a9c34983e9597d7cdae8224ffdcc22bf0b4a2b8ebda5910ca84f2"
  },
  "var_form_aptamil_2": {
    "productKey": "base:aptamil-2",
    "path": "/assets/images/published-products/462bbea113d89044d06488bcc90f7ad63ef4f3805141b2d41625738f4266cf7a.webp",
    "sha256": "462bbea113d89044d06488bcc90f7ad63ef4f3805141b2d41625738f4266cf7a"
  },
  "var_form_supramil_2": {
    "productKey": "base:supramil-2",
    "path": "/assets/images/published-products/006856c8bf13fa4454e33ce5b065f8862672de7ec07800a8f32c34b79e4c4cc7.jpg",
    "sha256": "006856c8bf13fa4454e33ce5b065f8862672de7ec07800a8f32c34b79e4c4cc7"
  },
  "var_form_bebelac_ar": {
    "productKey": "base:bebelac-ar",
    "path": "/assets/images/published-products/a98642bbf82fb582aedc2761b3238cbfd44e0a5b094f4006ac906d9fc3563407.webp",
    "sha256": "a98642bbf82fb582aedc2761b3238cbfd44e0a5b094f4006ac906d9fc3563407"
  },
  "var_form_nan_ha_1": {
    "productKey": "base:nan-ha-1",
    "path": "/assets/images/published-products/84a5a489225bfa4dcf478b948e0036acdb370e4c75142dcace02d329e204bc4e.png",
    "sha256": "84a5a489225bfa4dcf478b948e0036acdb370e4c75142dcace02d329e204bc4e"
  },
  "var_food_cerelac_rice": {
    "productKey": "family:cerelac-rice-milk",
    "path": "/assets/images/published-products/2c254544b8a513ef3b4fbc37defa63f24bd0e92266e1fb6ed3ac3d486bd76eac.webp",
    "sha256": "2c254544b8a513ef3b4fbc37defa63f24bd0e92266e1fb6ed3ac3d486bd76eac"
  },
  "var_food_cerelac_wheat_honey": {
    "productKey": "family:cerelac-wheat-honey-milk",
    "path": "/assets/images/published-products/48d7c7ef0ee69b95e130446a8ae207bbdb454dedbab44b8eecf75c674d49088a.webp",
    "sha256": "48d7c7ef0ee69b95e130446a8ae207bbdb454dedbab44b8eecf75c674d49088a"
  },
  "var_food_truevital_rice_milk": {
    "productKey": "family:tru-vital-rice-milk",
    "path": "/assets/images/published-products/34f7918902b4214c95cffc7af24f274a98374eb394f7a92b01f79b8fc6b4a7b8.jpg",
    "sha256": "34f7918902b4214c95cffc7af24f274a98374eb394f7a92b01f79b8fc6b4a7b8"
  },
  "hyg_firooz_face_body_cream_75": {
    "productKey": "base:firooz-baby-moisturizing-cream",
    "path": "/assets/images/published-products/a034c2d28e65df95174da7f0736eaa204807dc3a3edc71c1cf98789f5346947b.webp",
    "sha256": "a034c2d28e65df95174da7f0736eaa204807dc3a3edc71c1cf98789f5346947b"
  },
  "hyg_irox_sweet_sleep": {
    "productKey": "base:irox-sweet-sleep-hair-body",
    "path": "/assets/images/published-products/54e6d53069d87ec218ae187cc94c94450fd3c74c64534f4496e0d1e7d2f67a0e.webp",
    "sha256": "54e6d53069d87ec218ae187cc94c94450fd3c74c64534f4496e0d1e7d2f67a0e"
  },
  "var_iron_ferrofort": {"productKey":"base:abidi-ferro-fort-children","path":"/assets/images/published-products/090bcf63bc51f5e4b0240d12aba53038c8e8dd5622ef2f336fa7e28c56a76cd4.jpg","sha256":"090bcf63bc51f5e4b0240d12aba53038c8e8dd5622ef2f336fa7e28c56a76cd4"},
  "var_vit_ad_adokid": {
    "productKey": "base:alhavi-adokid",
    "sha256": "9c5baa395a2c9f5bf7f24308d7a29c215b20cd89eefddc50ac22dc3241203304",
    "path": "/assets/images/published-products/9c5baa395a2c9f5bf7f24308d7a29c215b20cd89eefddc50ac22dc3241203304.webp"
  },
  "var_vit_ad_pediabest": {
    "productKey": "base:pediabest-ad-drops",
    "sha256": "73b1f5d13ab09cf738af778aa187cb48ef613dad24a06e5628d09050e935b817",
    "path": "/assets/images/published-products/73b1f5d13ab09cf738af778aa187cb48ef613dad24a06e5628d09050e935b817.webp"
  },
  "var_vit_d3_pediabest_30": {
    "productKey": "family:pediabest-d3-30",
    "path": "/assets/images/published-products/19655006c61d6789f80f98e2d51217d2480e3da02263ee3f0bdd7e6c504655ec.jpg",
    "sha256": "19655006c61d6789f80f98e2d51217d2480e3da02263ee3f0bdd7e6c504655ec"
  },
  "var_vit_d3_dearbear": {
    "productKey": "family:bsk-dear-bear-d3-60",
    "sha256": "2d8c632dc87e59a9868036a75ec761b290e621251680ed334a1c9e552e2f416b",
    "path": "/assets/images/published-products/2d8c632dc87e59a9868036a75ec761b290e621251680ed334a1c9e552e2f416b.webp"
  },
  "var_vit_adc_vitane_kidsplus": {
    "productKey": "family:vitane-kids-plus-drops-30",
    "sha256": "4999f1822a3124432da5d8665feec51be75742c6a55d7a23658e06cb430ab9f5",
    "path": "/assets/images/published-products/4999f1822a3124432da5d8665feec51be75742c6a55d7a23658e06cb430ab9f5.png"
  },
  "var_iron_vivakids_ferosis": {
    "productKey": "base:vivakids-ferosis-liposomal",
    "sha256": "246f78af592ec7bfcb4374082108da6016eecbb8d4919c8fa90495adbef7e4ec",
    "path": "/assets/images/published-products/246f78af592ec7bfcb4374082108da6016eecbb8d4919c8fa90495adbef7e4ec.webp"
  },
  "var_iron_adzofer": {
    "productKey": "family:bsk-adzofer-30",
    "sha256": "2d9c1ba358724bd3f010597ced0e0d43f4a54f6d03f36eec58382b3fc4417ac2",
    "path": "/assets/images/published-products/2d9c1ba358724bd3f010597ced0e0d43f4a54f6d03f36eec58382b3fc4417ac2.webp"
  },
  "var_multi_mim_zinc": {
    "productKey": "base:meyer-mim-syrup",
    "path": "/assets/images/published-products/5297e67293260e05c646a16d49c128b5ff71091e9793b71808fcf4cfe43ea53c.webp",
    "sha256": "5297e67293260e05c646a16d49c128b5ff71091e9793b71808fcf4cfe43ea53c"
  },
  "var_zinc_sulfate_syrup": {
    "productKey": "base:razak-zinc-sulfate-5",
    "path": "/assets/images/published-products/40cb40e87270f5407d8821b45f883360edd439a1b525b7040d7a3732a9c458d0.webp",
    "sha256": "40cb40e87270f5407d8821b45f883360edd439a1b525b7040d7a3732a9c458d0"
  },
  "var_prob_wellgut_eczema": {
    "productKey": "family:zist-wellgut-eczema-30",
    "path": "/assets/images/published-products/24bdca5cf8253c8b77dc6b974d263ce04720a5ab4f3457e581877b3f66433e66.webp",
    "sha256": "24bdca5cf8253c8b77dc6b974d263ce04720a5ab4f3457e581877b3f66433e66"
  },
  "var_prob_wellgut_gg": {
    "productKey": "family:zist-wellgut-gum-gut-30",
    "path": "/assets/images/published-products/4c7fcbd02ca08235f4b28536d948f880555bcfe697fc57516993e88a2b29ea8d.webp",
    "sha256": "4c7fcbd02ca08235f4b28536d948f880555bcfe697fc57516993e88a2b29ea8d"
  },
  "var_iron_liposofer": {
    "productKey": "base:bsk-liposofer",
    "path": "/assets/images/published-products/e178c3d4adfdfc76f05eb9151f9e52d64d5e11aea023312b35370a93347be3c2.webp",
    "sha256": "e178c3d4adfdfc76f05eb9151f9e52d64d5e11aea023312b35370a93347be3c2"
  },
  "var_iron_liposofer_multi": {
    "productKey": "family:liposofer-multi",
    "sha256": "256d3f0e354330287ec61ddd0a15727391e7760d2389500eb3ee87e6db64f495",
    "path": "/assets/images/published-products/256d3f0e354330287ec61ddd0a15727391e7760d2389500eb3ee87e6db64f495.webp"
  },
  "var_multi_pediabest_drops": {
    "productKey": "family:pediabest-multivitamin-drops-30",
    "sha256": "bc2180cc4079f83fe2a35e220b914708875241e64af2412ae594f2705395dc2e",
    "path": "/assets/images/published-products/bc2180cc4079f83fe2a35e220b914708875241e64af2412ae594f2705395dc2e.webp"
  },
  "var_multi_sanostol": {
    "productKey": "base:multi-sanostol",
    "sha256": "92ccbac85607c121cb8fcd01852990a5bf7cb3b012ecc106b29e13ed4fa43edd",
    "path": "/assets/images/published-products/92ccbac85607c121cb8fcd01852990a5bf7cb3b012ecc106b29e13ed4fa43edd.png"
  },
  "var_multi_sanostol_plus_zinc": {
    "productKey": "base:sanostol-plus-zinc",
    "sha256": "db8f88caf1720998392e650e4093fbdf81d79b82acc05a3d5c8282c18bc1bfe3",
    "path": "/assets/images/published-products/db8f88caf1720998392e650e4093fbdf81d79b82acc05a3d5c8282c18bc1bfe3.png"
  },
  "var_multi_dearbear_gummies": {
    "productKey": "family:bsk-dear-bear-multi-60",
    "sha256": "393dec694b541e7595bc7c242affc719915356e4373368302721e2a33f0740a7",
    "path": "/assets/images/published-products/393dec694b541e7595bc7c242affc719915356e4373368302721e2a33f0740a7.webp"
  },
  "var_calc_coral_citrate": {
    "productKey": "family:coral-calcium-d-citrate-180",
    "sha256": "35627a3ab73baac835a7ff49463bc31c1bc0dc9f1fdbd233c427f7fe995dd702",
    "path": "/assets/images/published-products/35627a3ab73baac835a7ff49463bc31c1bc0dc9f1fdbd233c427f7fe995dd702.webp"
  },
  "var_growth_argitall_syrup": {
    "productKey": "base:healthaid-argitall",
    "sha256": "3bacbe20ee30a169606fdc2307e8ef82467ad0b3f703b1f4aef2c788727f6108",
    "path": "/assets/images/published-products/3bacbe20ee30a169606fdc2307e8ef82467ad0b3f703b1f4aef2c788727f6108.webp"
  },
  "var_growth_smartymax_arginine": {
    "productKey": "family:smartymax-arginine-lysine-150",
    "sha256": "2ca2e7acc1394eac337042f41b79e815e2823ddfbe69b7722b06b3d51eda0018",
    "path": "/assets/images/published-products/2ca2e7acc1394eac337042f41b79e815e2823ddfbe69b7722b06b3d51eda0018.webp"
  },
  "var_prob_pedilact": {
    "productKey": "base:zisttakhmir-pedilact",
    "sha256": "dce1ddd07519078a89e8db970810d9dac29b768b54155a98a86f6509868c0aa0",
    "path": "/assets/images/published-products/dce1ddd07519078a89e8db970810d9dac29b768b54155a98a86f6509868c0aa0.webp"
  },
  "var_prob_prokid_drop": {
    "productKey": "base:gmp-prokid-drops",
    "sha256": "a32868d8075c78a42634c95bf40421f77c137b948a172241857ad565e3c88219",
    "path": "/assets/images/published-products/a32868d8075c78a42634c95bf40421f77c137b948a172241857ad565e3c88219.webp"
  },
  "var_prob_biokid": {
    "productKey": "base:takgene-biokid",
    "sha256": "977e1dbaefe96617562ce1349612226a92db3366cedffdba15ba694e727d1171",
    "path": "/assets/images/published-products/977e1dbaefe96617562ce1349612226a92db3366cedffdba15ba694e727d1171.webp"
  },
  "var_prob_prokid_kidilact_sachet": {
    "productKey": "base:zisttakhmir-kidilact",
    "sha256": "f9910e3b42cd05114cb0545eb3b0ab0f250117c40ae3916b1c372045afea8055",
    "path": "/assets/images/published-products/f9910e3b42cd05114cb0545eb3b0ab0f250117c40ae3916b1c372045afea8055.webp"
  },
  "var_prob_yomogi_caps": {
    "productKey": "base:yomogi-capsule",
    "sha256": "31808e2503ffa2e3bd7b5ae17754465f70dfdf2d8ba8ce817eb9289059c96296",
    "path": "/assets/images/published-products/31808e2503ffa2e3bd7b5ae17754465f70dfdf2d8ba8ce817eb9289059c96296.webp"
  },
  "var_omega3_liposomeg": {
    "productKey": "family:nova-liposomag-omega3-120",
    "sha256": "4b72f3fd1ba52d3c11632ddee31d85f6e2072f2a6fe5900e041faaba238f902a",
    "path": "/assets/images/published-products/4b72f3fd1ba52d3c11632ddee31d85f6e2072f2a6fe5900e041faaba238f902a.webp"
  }
};
export function supplementPublishedVisualFor(variantId:string) {
  if (!Object.hasOwn(pins, variantId)) return undefined;
  const pin=pins[variantId];
  const matches=registry.entries.filter(row=>row.productKey===pin.productKey);
  if(matches.length!==1)return undefined;
  const row=matches[0];
  if(row.sha256!==pin.sha256||row.path!==pin.path||row.clinicalApprovalGranted!==false)return undefined;
  return {visual:row as PublishedPackageVisual,caption:publishedPackageVisualCaption(row as PublishedPackageVisual)+' · مرجع ظاهری محصول؛ تطابق بسته، فرمول و غلظت تأیید نشده است.'};
}
