# Product master | review only

One data branch: data/mano-product-master. These are not published labels or dose instructions. Baseline: 711 active reference profiles, not all image-only or historical variants. A field being present does not verify it.

Join records by exact key to src/data/clinical-rules/catalog-reference-profiles.json (including sources) at baseCommit; apply src/data/catalog-review/20261225-reviewed-profile-display.json, catalog-owner-confirmed-packs.json and the holds in src/domain/catalogReferenceProfiles.ts. Keep indications, administration and timing as separate source fields until review. Do not use raw text for family display. Manufacturer is not license holder. FR candidates are based on reported brand origin, not verified licenses. Unknown does not mean not licensed.

amountsByServing = [ingredient, amount with unit, reference basis]. No conversions or patient dosing. Preserve the package, formulation and market. Age boundaries use explicit operators; target ages on toothbrushes are model recommendations. An adult indication does not imply an approved pediatric cutoff. Opening, preparation and treatment durations are separate. Preserve foreign-only and edition restrictions. Never rank products using completeness or a study of an ingredient. Literature IDs link to staged studies, not approval of use.

Next: complete source verification and applicable missing fields across all six categories plus cross-platform QA. Hold UI #1308. Do not publish this review file.
