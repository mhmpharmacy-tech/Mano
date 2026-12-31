# Issue 804 — evidence reconciliation
Review date 2026-12-26. Scope: pediatric outpatient community pharmacy in Iran. REVIEW_ONLY. Clinical approval, dosing eligibility and Iranian label verification remain false. No patient activation.

## P0 evidence
| Ingredient | Reference and scope | Remaining action |
|---|---|---|
| Codeine | [DailyMed oral](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=40d4a71e-341e-48b3-b925-ba35b7910dff), [FDA prescription cough](https://www.fda.gov/files/drugs/published/Drug-Safety-Communication--Opioid-Cough-and-Cold-Meds.pdf). Distinguish analgesia and cough, postoperative restrictions and respiratory risk. | Obtain exact Iranian combination leaflet and reconcile aliases. |
| Tramadol | [DailyMed oral tablet](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=007bf37f-0e46-426a-ac8c-be63d4b7414c). Pediatric and post-tonsillectomy restrictions. | Match release type and combination to local label. |
| Promethazine | [Oral solution](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=28793bd2-bd40-4571-e063-6394a90ae789), [tablet](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5ce082e9-13eb-4e63-a9e2-657d3ef0e9f8). Both US labels restrict use below 2 years. Existing exposure token only covers solution. | Review tablet token and separate product scope. [Chemoprozin](https://pillix.ir/medicine/med-nq4y) and [Emad](https://pillix.ir/medicine/med-2l6o) are local syrup leads, not verified leaflets. |
| Benzocaine | [FDA teething](https://www.fda.gov/consumers/consumer-updates/safely-soothing-teething-pain-infants-and-children). Oral topical teething and methemoglobinemia concern. | Identify exact Iranian oral product and separate skin preparations. |
| Lidocaine | [FDA teething](https://www.fda.gov/consumers/consumer-updates/safely-soothing-teething-pain-infants-and-children), [viscous label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=75f2d450-aa2e-4a09-b4f7-4fcbcbf8b205). | Review other indications below age 3 against exact label; separate route and accidental ingestion. |
| Doxycycline | [DailyMed](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3e7cf78f-3b48-4614-9fa4-c6d1e0c05a35), [CDC RMSF](https://www.cdc.gov/rocky-mountain-spotted-fever/hcp/clinical-care/). Label wording includes age 8 or less; CDC recommends doxycycline for suspected RMSF at all ages. | Resolve age representation before changing the current under-96-month review rule. Preserve urgent referral at any age. |
| Pseudoephedrine | [FDA cough/cold](https://www.fda.gov/drugs/safe-use-over-counter-otc-medicines-children/use-caution-when-giving-cough-and-cold-products-kids), [sample label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=52e9307b-ad38-4f65-bb2f-4fa262e82010), [EMA](https://www.ema.europa.eu/en/medicines/human/referrals/pseudoephedrine-containing-medicinal-products). | Separate general warning from product-specific age limits and combination ingredients. |

## Outpatient candidates
All 11 retain HOLD_NO_VERIFIED_CARTON in the [identity register](outpatient-product-identities-804.json). Existing sources and formulation groups remain in that register.

| Candidate | Next evidence requirement |
|---|---|
| Clindamycin | Resolve Dalacin mass-unit and syrup/suspension conflicts using exact carton and preparation leaflet. |
| Beclomethasone | Separate nasal and pulmonary devices, actuation strength and age. Normalize beclometasone spelling. |
| Bisacodyl | Match enteric tablet and suppository separately. |
| Dimenhydrinate | Verify local liquid availability and distinguish diphenhydramine. |
| Diclofenac | Match local strength and route, pediatric indication and NSAID duplication. |
| Aluminum hydroxide | Verify Al/Mg and simethicone components and interaction-specific separation. |
| Clarithromycin | Separate 125 and 250 mg/5 mL suspensions, local preparation and QT/renal review. |
| Fluconazole | Verify named suspension, final concentration and indication. |
| Miconazole | Verify oral gel independently of skin cream, age and swallowing criteria. |
| Hydroxyzine | Verify local syrup strength and QT/sedation warnings. |
| Terbutaline | Verify local inhalation device and pediatric label. Tablet evidence cannot identify an inhaler. |

## Existing mentions
Dicyclomine: reuse existing KB identifier and separate from simethicone text. Diphenoxylate: verify atropine combination identity. Naphazoline: search local ocular/nasal brands separately. Cyproheptadine: reuse dossier and verify indication. Aspirin: keep dose-dependent G6PD assessment separate. Tetracycline: distinguish the ingredient from doxycycline and class aliases. Catalog, monograph and safety coverage require separate confirmation.

## Deferred
Systemic methylprednisolone and natamycin require evidence of routine pediatric outpatient relevance and exact local identity before inclusion.

## Verification
PR 1128 added 25 synthetic P0 controls for Web and Android. Continue testing missing age, unknown route, duplicate observations, urgent exposure, missing assets and no dose eligibility. Record exact source, section, date, country, formulation, route, indication, exceptions and reviewer decision for each future rule change. Iranian directory entries are discovery leads. Current supply and exact local leaflets remain unverified. No clinical approval or family-facing activation is granted by this document.
