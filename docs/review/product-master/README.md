# Product master | review only

One data branch: data/mano-product-master. These are not published labels or dose instructions. Baseline: 711 active reference profiles, not all image-only or historical variants. A field being present does not verify it.

Join records by exact key to src/data/clinical-rules/catalog-reference-profiles.json (including sources) at baseCommit; apply src/data/catalog-review/20261225-reviewed-profile-display.json, catalog-owner-confirmed-packs.json and the holds in src/domain/catalogReferenceProfiles.ts. Keep indications, administration and timing as separate source fields until review. Do not use raw text for family display. Manufacturer is not license holder. FR candidates are based on reported brand origin, not verified licenses. Unknown does not mean not licensed.

amountsByServing = [ingredient, amount with unit, reference basis]. No conversions or patient dosing. Preserve the package, formulation and market. Age boundaries use explicit operators; target ages on toothbrushes are model recommendations. An adult indication does not imply an approved pediatric cutoff. Opening, preparation and treatment durations are separate. Preserve foreign-only and edition restrictions. Never rank products using completeness or a study of an ingredient. Literature IDs link to staged studies, not approval of use.

Next: complete source verification and applicable missing fields across all six categories plus cross-platform QA. Hold UI #1308. Do not publish this review file.

## 2027-01-02 · concentration transcription

104 single-strength records had an explicit ratio in both the title and reportedStrengthFa and a matching generic name. The two fields are not independent evidence. Each amountReview links back to the same key in the baseline catalog-reference-profiles.json; referenceLead is for follow-up, not verification. A bare denominator mL or dose means 1 mL or 1 metered dose, not a dose for the child. No salt conversion, daily dosing, age inference, or label approval. The resulting 259 profiles with structured amounts (504 entries) are a coverage count only.

## Review integrity

Run `node docs/review/product-master/validate.mjs src/data/clinical-rules/catalog-reference-profiles.json` against the pinned baseline checkout. The check covers active-key coverage, tuple shape, review-only approval flags, evidence file existence, duplicate evidence IDs and reciprocal links where linkedProfileKeys is present. It does not validate clinical accuracy. Composition transcription retains partial-composition flags. BioGaia US evidence is a foreign-label lead only; match the Iranian pack before approval.
