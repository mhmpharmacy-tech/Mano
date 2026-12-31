# Outpatient medication safety review · issue #804

Review date 2026-12-20. Scope follows the [owner clarification](https://github.com/mhmpharmacy-tech/Mano/issues/804#issuecomment-7877565504). These fixtures use synthetic observations and do not authorize an Iranian product, activate a medicine, calculate a dose or publish advice.

## What was reconciled

At main `6565a532ab19598916061f757e984741e6d547f5`, a normalized Persian and Latin name screen found no direct match for these 11 candidates in the 550 unified product records. The screen included beclometasone, aluminium hydroxide, selected brands and Persian spelling variants. It cannot establish completeness or current supply.

The 138 ingredient profiles, 30 pharmacotherapy entries, 34 international dossiers, 97 Iran product evidence rows and 97 pediatric catalog rows were also screened. Hydroxyzine occurs in cetirizine material. Clarithromycin and fluconazole occur in material about other drugs. Mentions are insufficient to create a product link. Both platforms read the same medication bridge. The tests exercise its real slug lookup, including the two alternate English spellings.

The changed paths in #1, #9, #623 and #631 contained no copy of these fixtures. Their triage, quarantine and experimental flows remain separate. No other branch or product asset was imported. Systemic methylprednisolone and natamycin remain deferred.

## Iranian identity leads

Directory entries may be historical. No current authorization, physical pack, stock or pediatric indication has been verified. Use the linked archive rows for brand, manufacturer and pack comparisons. Preserve the distinctions below in a future label audit.

| Candidate | Evidence and decision |
| --- | --- |
| Clindamycin | [Palmitate](https://www.daroosazi.com/drugs/clindamycin/) has separate powder for solution and suspension listings at 75 mg/5 mL. Confirm preparation on the local carton. Exclude capsules and topical products from this comparison. |
| Beclomethasone | [Beclex pulmonary](https://pillix.ir/medicine/med-sb8e) and [Jaber nasal](https://pillix.ir/medicine/med-tgdu) have distinct routes despite both listing 50 micrograms per actuation and 200 actuations. The [respiratory archive](respiratory-and-antipyretic-coverage-20261205.json) uses beclometasone. |
| Bisacodyl | [Tolid Darou enteric 5 mg](https://pillix.ir/medicine/med-w4pq) is oral. Do not link it to rectal products. |
| Dimenhydrinate | [Abidi 50 mg](https://pillix.ir/medicine/med-f3z5) is a historical tablet lead. Local liquid identity is unresolved. Keep diphenhydramine separate. |
| Diclofenac | [Darou Pakhsh 50 mg suppository](https://pillix.ir/medicine/med-yuj6) falls outside the pediatric strengths in the UK comparator. Hold for indication and product review. |
| Aluminum hydroxide | [Alborz Darou](https://pillix.ir/medicine/med-lxhf) lists aluminium hydroxide, magnesium hydroxide and simethicone together. Do not map this mixture to a single ingredient product or copy a foreign formulation. |
| Clarithromycin | Reuse the two strength records in the [antibiotic archive](five-antibiotic-groups-and-coamoxiclav-candidates-20261205.json). [Claricin](https://pillix.ir/medicine/med-vct0) is the Tehran Shimi 125 mg/5 mL, 60 mL lead. Keep the 250 mg/5 mL record separate. |
| Fluconazole | The [antifungal archive](gi-antiemetic-antihistamine-antifungal-candidates-20261205.json) leaves the suspension unresolved. A [generic listing](https://daroomaroo.com/product/fluconazole-200mg-5ml-suspension/) lacks sufficient evidence to release a named local pack. |
| Miconazole | The [same archive](gi-antiemetic-antihistamine-antifungal-candidates-20261205.json) lacks a verified oral gel. A [Daktarin cream listing](https://pillix.ir/medicine/med-1ddl) cannot establish oral gel identity. |
| Hydroxyzine | Reuse the four syrup leads in the [antihistamine archive](gi-antiemetic-antihistamine-antifungal-candidates-20261205.json), including [Tedazin](https://pillix.ir/medicine/med-pk15). The external tablet reference does not establish local syrup directions. |
| Terbutaline | The [respiratory archive](respiratory-and-antipyretic-coverage-20261205.json) has an empty group. The [Bricanyl tablet](https://pillix.ir/medicine/med-0khg) cannot establish inhaler availability or device identity. |

## Test boundary

- The two case files contain 34 primary scenarios and their external reference sections. The validation file contains 53 controls. The separate rule table contains no case IDs or expected outcomes.
- The seven additional safety topics are exposure checks only. Codeine and pseudoephedrine retain their [existing cough registry](../../src/data/clinical-rules/cough-review.json) entries. Nothing here replaces a clinical record.
- A fact is a synthetic observation. All required facts, any alternative fact if specified, and an exclusive age ceiling if specified must match. Matched reasons accumulate. Urgent assessment takes priority even with unknown age, drug or concentration. Every other result stays on hold, including an empty match.
- Both interpreters live exclusively in the test suites. They check the review criteria and the production lookup boundary. They do not validate a live prescribing workflow. Timing and course facts provide context and do not suppress red flags.
- The tests use no clinical dose thresholds. Dose units, interval, individual and daily limits, route, weight and local instructions require independent product-level validation and pharmacist approval before any calculation. No automatic conversion or dose release is permitted by this review.

Run `npx tsx --test src/domain/outpatientSafetyReview.test.ts` and `gradle :app:testDebugUnitTest --tests com.example.OutpatientSafetyReviewTest` with the repository's Android test configuration. Use the run for the exact commit as execution evidence.

## Product evidence follow-up · 2026-12-20

[Product identity records](outpatient-product-identities-804.json) group the 11 candidates by route, formulation, reported strength and pack. The 72 source rows across 25 groups are evidence leads. A row is neither a unique SKU nor proof of supply. Six source links point back to earlier archive records. The listed company can be an importer, holder or distributor. Missing pack information is represented by null.

From the repository root, search for a generic, brand, company or source with `node scripts/outpatient-product-review.mjs "بکلکس"`. Use `node scripts/outpatient-product-review.mjs --conflicts` for conflicting source identities. A matching brand returns the entire family for comparison. No result authorizes dosing or publication.

- **Local leads** may be expired or duplicated. The Behestan Dalacin entry lists Pfizer and a historical license date of 1396/06/31 in the Iranian calendar. Confirm current registration, physical carton, liquid preparation and local leaflet separately.
- **Conflicts** are outside the 72 rows. One Dalacin C source disagrees by a factor of 1,000 between the name and the generic field. Another says syrup in the title and suspension in the generic field. Neither is used as a strength or formulation match. The ADR inventory's conflicting dimenhydrinate name is also isolated.
- **Guard groups** document look-alike routes, strengths and different combinations. They do not enter the outpatient product list. Preserve the ingredient order of the two aluminum combinations.
- **Foreign references** record UK formulations separately for fluconazole, miconazole and terbutaline. The generic fluconazole listing remains unresolved. The topical cream and oral tablet listings cannot identify oral gel or inhalation powder.

The review reads public product metadata only. No patient data, prescribing rules, release switches or family assets are modified.

## Pharmacist review bridge · follow-up to #814

Both medication clinical bridges expose reviewOutpatientExposure. Pass an exact drug ID, completed months (null if unavailable) and observed fact tokens from the rule book. Android also needs the application asset manager. This API has no patient UI binding. It must not replace emergency triage. HOLD includes empty matches. URGENT is additive. Android UNAVAILABLE means assessment failed and requires independent review. No result clears a prescription or an exposure.

The shared asset src/data/clinical-rules/outpatient-review.json is a projection of the 52 reviewed candidate rules and the 11 + 7 IDs only. The offline product search rejects drift against the source rules and ID order. Keep the existing scenario interpreters separate as independent references. No drug registration, dose, family guidance or patient-facing alert was enabled.

The listingReview fields record one public cross-check per family, sometimes the same historical listing. These are not new SKUs. The two Dalacin conflicts remain excluded even where the US comparator reports mg. That comparator does not establish Iranian dosage form. The page 80 inventory row cannot supply an alias or adverse reaction for either ingredient. Require a traceable replacement before import.

## Production bridge parity · 2026-12-21

The existing 34 scenarios and 53 independent controls are also executed against the actual Web and Android pharmacist-review bridge, not merely the independent fixture interpreters. Tests require identical sorted reason codes and HOLD/URGENT disposition, invariant results for repeated and reordered facts, and false clinical-approval and dose-eligibility flags. Android verifies that the packaged asset matches the shared source. Invalid or missing age must not suppress the existing urgent exposure reasons; empty observations remain HOLD. No new clinical rule, product, patient UI, dose or activation is introduced. Test execution evidence must come from the exact PR/main CI; these tests establish implementation parity, not clinical or Iranian-label validation.
