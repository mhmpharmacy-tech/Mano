import atopixReceipt from '../../docs/review/catalog-photo-discovery/20261224-atopic-irox-intake.json';
import { correctedPackageVisualFor } from './correctedPackageVisuals.ts';
import registry from '../data/catalog-review/published-product-photos.json';
import { publishedPackageVisualCaption, type PublishedPackageVisual } from './publishedPackageVisual.ts';

// Explicit visual-only associations. Never infer product identity from names or photo paths.
const pins: Record<string,{productKey:string;sha256:string;path:string}> = {
  "hyg_hydroderm_diaper": {"productKey":"family:hydroderm-diaper-75","sha256":"197ece27d2b4ec1112e3ca4f2815a5efbcfd243e8fa8bc0ad3e99798c26854d7","path":"/assets/images/published-products/197ece27d2b4ec1112e3ca4f2815a5efbcfd243e8fa8bc0ad3e99798c26854d7.png"},
  "hyg_hydroderm_sunblock_spray": {"productKey":"family:hydroderm-baby-sun-spray-100","sha256":"2737f9bb85b6304e44530f8cf871854b499478e2597d0a1af9387472ac1fafec","path":"/assets/images/published-products/2737f9bb85b6304e44530f8cf871854b499478e2597d0a1af9387472ac1fafec.png"},
  "hyg_misswake_kids_toothpaste": {"productKey":"family:misswake-kitty-50","sha256":"433104c6f9ac3200fc9ca281ba5d2ad939a63d00f8d0fb4bbf4a2f7e77726611","path":"/assets/images/published-products/433104c6f9ac3200fc9ca281ba5d2ad939a63d00f8d0fb4bbf4a2f7e77726611.webp"},
  "hyg_ardene_solaris_kids": {"productKey":"family:ardene-solaris-newgen-kids-100","sha256":"337d09b04c1f69f649e20932ce38d96c87d88b3d2a2d167fb2108c17e69ed319","path":"/assets/images/published-products/337d09b04c1f69f649e20932ce38d96c87d88b3d2a2d167fb2108c17e69ed319.png"},
  "hyg_irox_body_lotion_100": {"productKey":"base:irox-baby-body-lotion","sha256":"274455500c0bba15692ca1ba54c141f2cbe2f0b6c920602e7c9a775c23f39c50","path":"/assets/images/published-products/274455500c0bba15692ca1ba54c141f2cbe2f0b6c920602e7c9a775c23f39c50.webp"},
  "hyg_matilda_gentle_shampoo": {"productKey":"family:matilda-gentle-shampoo","sha256":"302f981ac532ec05ddeafbd5d51c2601d522153707a95f78d0f7a7511f22a4f0","path":"/assets/images/published-products/302f981ac532ec05ddeafbd5d51c2601d522153707a95f78d0f7a7511f22a4f0.webp"},
  "hyg_matilda_sun_rollon": {"productKey":"family:matilda-kids-roll-spf50plus","sha256":"418d6a06e4f453087d5a948cd4ca9923c6f3502bb5c3d917db4414678efe2cfb","path":"/assets/images/published-products/418d6a06e4f453087d5a948cd4ca9923c6f3502bb5c3d917db4414678efe2cfb.webp"},
  "hyg_matilda_atopic_cleansing": {"productKey":"family:matilda-atopic-cleanser","sha256":"474f4e44027cff7bc3e7c530ff0797a3b33c848b5c9f9560f9636a8a12e86330","path":"/assets/images/published-products/474f4e44027cff7bc3e7c530ff0797a3b33c848b5c9f9560f9636a8a12e86330.webp"},
  "var_vit_ad_hph": {
    "productKey": "base:hegmatan-ad-drops",
    "path": "/assets/images/published-products/858540d2849907216babfb9422e5b959ac2aea1c3e9ddf2fbccd75c9a55703d5.webp",
    "sha256": "858540d2849907216babfb9422e5b959ac2aea1c3e9ddf2fbccd75c9a55703d5"
  },
  "var_food_cerelac_almond": {
    "productKey": "family:cerelac-almond-puree",
    "path": "/assets/images/published-products/4c7529d06451e84ed2a76ab320878183a3a7b025b2f15b33a083045f0523b70d.webp",
    "sha256": "4c7529d06451e84ed2a76ab320878183a3a7b025b2f15b33a083045f0523b70d"
  },
  "var_iron_lipiferr_forte": {
    "productKey": "base:kimiakala-lipiferr-forte",
    "path": "/assets/images/published-products/8cf4687df67fa91aba6b29b84e73dd435c55396bebd5504f1330663839094548.webp",
    "sha256": "8cf4687df67fa91aba6b29b84e73dd435c55396bebd5504f1330663839094548"
  },
  "var_iron_lipoferrous": {
    "productKey": "base:freshmorning-lipoferrous",
    "path": "/assets/images/published-products/7102fa5577504741b7479ae819beed05013e0339966f2283afdf633f4865bdde.webp",
    "sha256": "7102fa5577504741b7479ae819beed05013e0339966f2283afdf633f4865bdde"
  },
  "var_iron_felip_fort": {
    "productKey": "family:hihealth-felip-fort-30",
    "path": "/assets/images/published-products/2b5e9f36bc9453b8e883a37cfad32cc682c57d80b7de3f24e0c42b4933936eae.webp",
    "sha256": "2b5e9f36bc9453b8e883a37cfad32cc682c57d80b7de3f24e0c42b4933936eae"
  },
  "var_vit_ad_vivakids": {
    "productKey": "base:vivakids-ad-drops",
    "path": "/assets/images/published-products/2e7e7c76fba68237d467eeb0d5744b49a4e58a68c7bd63540237941f8ce3da18.webp",
    "sha256": "2e7e7c76fba68237d467eeb0d5744b49a4e58a68c7bd63540237941f8ce3da18"
  },
  "var_vit_ad_camvit": {
    "productKey": "base:hihealth-camvit-ad",
    "path": "/assets/images/published-products/51cd70b92e440ab59899f1c1a8077c6b306cd80af77481a79231282921dcd6a9.webp",
    "sha256": "51cd70b92e440ab59899f1c1a8077c6b306cd80af77481a79231282921dcd6a9"
  },
  "var_vit_ad_dayonix": {
    "productKey": "base:dayonix-kidssi-ad",
    "path": "/assets/images/published-products/2126103fc0bdba526ef1938362f928c2d8925d72b1c634507a8cf773aefd6a70.webp",
    "sha256": "2126103fc0bdba526ef1938362f928c2d8925d72b1c634507a8cf773aefd6a70"
  },
  "var_vit_ad_eurhovital": {
    "productKey": "base:eurhovital-ad-drops",
    "path": "/assets/images/published-products/41a3cda66abee24738c08f39e2a9daa439146a1a2c8dd5d73f480a640980627c.webp",
    "sha256": "41a3cda66abee24738c08f39e2a9daa439146a1a2c8dd5d73f480a640980627c"
  },
  "var_omega3_syrup": {
    "productKey": "base:pediabest-omega3",
    "path": "/assets/images/published-products/4aedb3153e0d6ccdce501e75f71500991a742f678f7e40dd922feea6712e6526.webp",
    "sha256": "4aedb3153e0d6ccdce501e75f71500991a742f678f7e40dd922feea6712e6526"
  },
  "var_multi_vivakids_liquid": {
    "productKey": "base:vivakids-multivitamin-liquid",
    "path": "/assets/images/published-products/72231eed3abe12068ad76330315ea5ee0f4dcbf37df7be3188a665a0e3e4a1f4.webp",
    "sha256": "72231eed3abe12068ad76330315ea5ee0f4dcbf37df7be3188a665a0e3e4a1f4"
  },
  "var_multi_vitokid_drops": {
    "productKey": "base:alhavi-vitokid",
    "path": "/assets/images/published-products/9207c7a8e43d37c957d7c58ed43d71dbad2c11bae8e10f2654b71d5ccbb6ff87.webp",
    "sha256": "9207c7a8e43d37c957d7c58ed43d71dbad2c11bae8e10f2654b71d5ccbb6ff87"
  },
  "var_multi_eurhovital_babyjuice": {
    "productKey": "base:eurhovital-baby-juice",
    "path": "/assets/images/published-products/41641de7e012e7c7ca4cddda36568ef4d96eaa562c8824b956a57cc284c7e7db.webp",
    "sha256": "41641de7e012e7c7ca4cddda36568ef4d96eaa562c8824b956a57cc284c7e7db"
  },
  "var_zinc_razak_10mg_syrup": {
    "productKey": "base:razak-zinc-sulfate-10",
    "path": "/assets/images/published-products/8caa10bb4895ac48befba108ade77bcb0259fdffab9973a17861bfc11b89790d.jpg",
    "sha256": "8caa10bb4895ac48befba108ade77bcb0259fdffab9973a17861bfc11b89790d"
  },
  "var_zinc_alborz_5mg_syrup": {
    "productKey": "base:alborzdarou-zinc-sulfate",
    "path": "/assets/images/published-products/c6b1d1949af48f63a3bd1181e62cfca83e0ca7967cabb2c44e01187098a488ad.webp",
    "sha256": "c6b1d1949af48f63a3bd1181e62cfca83e0ca7967cabb2c44e01187098a488ad"
  },
  "var_zinc_neozinc_syrup": {
    "productKey": "base:alhavi-neo-zinc",
    "path": "/assets/images/published-products/dd442c8d8fb2c7670e6adf7e57aacb47a4c814872773cef8e6f58be440af5bb3.jpg",
    "sha256": "dd442c8d8fb2c7670e6adf7e57aacb47a4c814872773cef8e6f58be440af5bb3"
  },
  "var_zinc_liqozinc_syrup": {
    "productKey": "base:abyan-liqo-zinc",
    "path": "/assets/images/published-products/a9ce68580abd0dafb7a5754468c7d332407a41dbcdf52493b5223c5f3531ccf1.webp",
    "sha256": "a9ce68580abd0dafb7a5754468c7d332407a41dbcdf52493b5223c5f3531ccf1"
  },
  "var_zinc_vivakids_plus": {
    "productKey": "base:vivakids-zinc-plus",
    "path": "/assets/images/published-products/1d2a51a4668596f241c59d78fe71be58a3a3979d5f74072290313f1806a9a376.webp",
    "sha256": "1d2a51a4668596f241c59d78fe71be58a3a3979d5f74072290313f1806a9a376"
  },
  "var_zinc_sandrous_syrup": {
    "productKey": "base:sandrous-multivitamin-zinc",
    "path": "/assets/images/published-products/de5b5c50e70396350d3fc7f80d85b7876cc26eac45306739f24706ef436dc952.png",
    "sha256": "de5b5c50e70396350d3fc7f80d85b7876cc26eac45306739f24706ef436dc952"
  },
  "var_multi_pediabest_syrup": {
    "productKey": "family:pediabest-multivitamin",
    "path": "/assets/images/published-products/30d15f9af9f2be7dcaaa407e379e5978d911473607eed5e511cfbeb8c20ac9aa.webp",
    "sha256": "30d15f9af9f2be7dcaaa407e379e5978d911473607eed5e511cfbeb8c20ac9aa"
  },
  "var_zinc_quatrekids_drops": {
    "productKey": "family:shayegan-quatrekids-zinc-30",
    "path": "/assets/images/published-products/310f2fdd46bf9e3ea1289e5f6db0c7cd113c86b53878728df94c34244f56b8b1.webp",
    "sha256": "310f2fdd46bf9e3ea1289e5f6db0c7cd113c86b53878728df94c34244f56b8b1"
  },
  "var_form_bebelac_lf": {"productKey":"base:bebelac-lf","path":"/assets/images/published-products/a0dd9786c63dcb57bf9bacb2ab3dd84ef7b216148ae050e105906cd2a57c11ee.png","sha256":"a0dd9786c63dcb57bf9bacb2ab3dd84ef7b216148ae050e105906cd2a57c11ee"},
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
  if (variantId === 'hyg_irox_atopix') {
    const row = atopixReceipt.photo;
    const path = '/assets/images/products/irox-atopix-75g-archive.webp';
    const sha256 = '9ffe5292cd87797e3a787bd677d6f8adbe5bc93ec98a031150c711dee5ee83a5';
    if (atopixReceipt.schemaVersion !== 1 || row.existingProductId !== variantId ||
      row.webPath !== 'public' + path || row.webSha256 !== sha256 ||
      row.labelVerified !== false || row.clinicalApproved !== false) return undefined;
    const visual: PublishedPackageVisual = {
      productKey: 'variant:hyg_irox_atopix',
      name: 'نمای آرشیوی تیوب آتوپیکس ایروکس',
      path, sha256, visualKind: 'photographic_reference',
      publicationAuthorizedOn: '2026-12-24', clinicalApprovalGranted: false, labelTextVerified: false,
    };
    return { visual, caption: 'عکس آرشیوی تیوب؛ وزن و متن کامل برچسب از روی عکس تأیید نشده است.' };
  }
  if (variantId === 'var_multi_vitokid_drops') {
    const visual = correctedPackageVisualFor('base:alhavi-vitokid');
    if (visual) return {visual, caption: publishedPackageVisualCaption(visual) + ' · متن برچسب و مصرف بالینی تأیید نشده است.'};
  }
  if (!Object.hasOwn(pins, variantId)) return undefined;
  const pin=pins[variantId];
  const matches=registry.entries.filter(row=>row.productKey===pin.productKey);
  if(matches.length!==1)return undefined;
  const row=matches[0];
  if(row.sha256!==pin.sha256||row.path!==pin.path||row.clinicalApprovalGranted!==false||('identityConflictReferenceOnly' in row && row.identityConflictReferenceOnly===true))return undefined;
  const presentation=variantId==='var_food_cerelac_almond'?' · نمای قوطی حریره بادام؛ تصویر ساشه نیست.'
    : variantId==='var_vit_ad_hph'?' · نمای بطری ۳۰ میلی‌لیتری، بدون تصویر جعبه.':'';
  return {visual:row as PublishedPackageVisual,caption:publishedPackageVisualCaption(row as PublishedPackageVisual)+presentation+' · مرجع ظاهری محصول؛ تطابق بسته، فرمول و غلظت تأیید نشده است.'};
}
