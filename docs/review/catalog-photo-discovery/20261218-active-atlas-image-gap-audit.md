# Active Atlas image coverage audit — 2026-12-18

Scope: current `main` product/photo registry and `atlasProductPhotoState`, not a census of all Iranian market registrations. The five input blobs were verified against main before this audit: `publicAtlasProduct.ts` 8b56088a8042b1c2a20c8462c1fc13a9e52ba48e, `unified-product-review.json` c96449e4c5d7dd871a5a7e9c2636efdc8898791e, `published-product-photos.json` a1a9db260861a6271d681e7ea4067d3d06919feb, `family-representative-visuals.json` acaf146bac31bd716624e2ca43ef7200d123da96, and `owner-catalog-scope-v71.json` e029cf6f06587318931e0223b08979d0d431cc25.

Active catalog: 537 of 550 review records; 13 excluded by owner scope. Runtime states: 371 `available`, 156 `missing`, 10 `different-strength`. Grouping unavailable records by exact active ingredient + form + strength for family medicines, as the public gallery does, leaves 19 distinct uncovered image units: 16 medicines, 2 supplements, 1 special formula. This grouping is a planning denominator, never permission to show a different brand's package as an exact branded image. The normalized-display registry contains 382 derivative entries but is not a product coverage denominator.

Uncovered representative records:

| Group | Catalog key | State | Review note |
| --- | --- | --- | --- |
| Medicine | family:acetaminophen-shafa | missing | Exact branded packshot needed |
| Medicine | family:amoxil-jaber | missing | Exact branded packshot needed |
| Medicine | family:famotidine-shayegan | missing | Exact branded packshot needed |
| Medicine | family:coamoxiclav-afachemi-125 | missing | Exact branded packshot needed |
| Medicine | family:loratadine-nixada-60 | missing | Exact branded packshot needed |
| Medicine | family:picodrop-nona-15 | missing | Exact branded packshot needed |
| Medicine | family:salbutamol-emad-120 | missing | Exact branded packshot needed |
| Medicine | family:dex-debet-alhavi-120 | missing | Exact branded packshot needed |
| Medicine | family:pulmicort-cobel-neb-025 | different-strength | Do not display 0.5 mg/mL as 0.25 mg/mL |
| Medicine | family:flutizox-jaber-mdi-50 | missing | Exact branded packshot needed |
| Medicine | family:flixotide-armad-mdi-125 | different-strength | Do not display 50 µg/dose as 125 µg/dose |
| Medicine | family:carbomer-sina-gel-10 | missing | Exact branded packshot needed |
| Medicine | family:trimizan-behvazan-oint-15 | missing | Related cream reference is a different dosage form |
| Medicine | family:mahbaflu-30 | different-strength | Verify exact 30 mg capsule |
| Medicine | family:oseltamivir-mahhakim-60 | missing | Related oral suspension is a different strength |
| Medicine | family:acetaminophen-daroupakhsh-rectal-325 | different-strength | Verify exact 325 mg suppository |
| Special formula | family:alfamino-400-recall-review | missing | Recall reference only; verify package, lot and current notice |
| Supplement | family:alltone-folimax-30 | missing | Gallery reference is not an exact product image |
| Supplement | family:vitabiotics-feroglobin-plus-liquid-200 | missing | General gallery reference; pediatric suitability unresolved |

Source rule: Pillix is an identity/variant cross-check only and must never be treated as an image source. Image acquisition requires an inspectable actual packshot from the manufacturer or a pharmacy/retailer, including retained original bytes, URL, package identity and publication review. Search result thumbnails and unrelated dosage forms or foreign packaging are ineligible.\n\nExternal market identity checks only: Pillix lists loratadine Nixada 5 mg/5 mL 60 mL (https://pillix.ir/medicine/med-36h8), Susfen 120 mg/5 mL 120 mL (https://pillix.ir/medicine/med-oqlp), and Velotyl oral solution 120 mg/5 mL 60 mL (https://pillix.ir/medicine/med-l3df). Susfen and Velotyl are examples of listed market SKUs, not necessarily uncovered image units under the grouping above. The Pillix pages do not establish usable source image bytes or publication permission. No packshot was imported or approved by this audit.

A total count of all real Iranian pediatric SKUs cannot be inferred from this repository or search snippets. A defensible comparison requires a current export from the official national product registry with defined child-use and product-category filters, active-status dates, and variant/package deduplication, then a keyed crosswalk to the 550 records. Do not equate 550 review records with the national-market total.
