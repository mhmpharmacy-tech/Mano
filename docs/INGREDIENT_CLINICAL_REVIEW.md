# Ingredient clinical reference review — 2026-12-03

## Iranian product identities under review

Seven of the original 61 products now have structured identities in the shared catalog. Three are the photographed Iranian Sanostol syrups (plain, with Iron Plus, and Plus Zinc). Each has a separate [carton transcription](review/iran-cartons-20261203) with its photographed 155 mL pack, nutrient quantities per 5 mL, company roles and photo fingerprints. The plain pack resolves the retail size conflict for that presentation. Its panel does not list calcium. Older market reports are retained as history. No administration regimen has been added.

ZinkPlus Juice, Omega-3 Plus and OsteoJuice await their local quantitative labels. The [Fefol Kids carton panel](review/iran-cartons-20261203/intrapharm-fefol-kids.json) identifies 7 mg of liposomal iron per 1 mL. Seven flavors share one product record. The brand also lists 14 mg in five overlapping flavors; its volume basis is still unresolved. The remaining 54 members of the original cohort have source-attributed market worksheets. The current 62 unlinked items remain in the [product queue](review/clinical-coverage-reconciliation-20261203.json) for the relevant next review.

## Current inventory and scope

The shared web/Android review-only registry contains 136 unique ingredient profiles linked to 322 of 520 product records (118 original profiles plus eighteen new formulation-specific review drafts). Preliminary screening of the original 118 profiles is documented in [the clinical cross-reference audit](CLINICAL_CROSS_REFERENCE_AUDIT_2026-12-03.md); 113 profiles differ from the initial review baseline. This is an inventory and preliminary evidence-review milestone, not complete clinical validation.

Matching is by explicit product key, reported active ingredient and dosage form. 198 catalog records are not linked to an ingredient profile; this count includes records outside the medicinal/supplement review scope and is not a count of missing drug monographs. Local product strength, label, age, dose and clinical approval remain unverified. Incomplete interaction lists are explicitly identified.

## Source display and release safety

Web and Android pharmacist review interfaces expose independent deduplicated HTTPS links parsed from existing source and sourceSection fields. The original source descriptions remain visible. A link is not proof of source access or clinical approval. No automatic recommendation or dosing has been enabled.

The [publication review ledger](review/clinical-publication-authorizations-20261203.json) contains 45 educational candidates: 21 with direct authoritative-reference evidence verification and owner authorization of the educational wording, and 24 pending review. All 45 have releaseStatus not_authorized_for_release. UpToDate OR another appropriate authoritative reference is accepted under the revised owner policy; source verification is not independent clinician sign-off or approval of an entire product or dose. The ledger is review documentation, not a family-facing publication feed.

## Remaining release gates

- Direct evidence review of at least one appropriate authoritative reference for each remaining candidate, resolving conflicts and documenting exact citations.
- Pharmacist clinical review and reconciliation of Iranian product labels, strengths, dosage forms and age restrictions.
- Verification of web/Android source rendering and access controls; exact-head CI and real-device checks. Added regression tests cover link deduplication and rejection of unsafe schemes or credentialed URLs. Tests are not declared passed until actual execution is recorded.
- No deployment or merge into main as part of this review.

The review-only clinical registry, product catalog and publication ledger are separate. Do not change clinicalApproved, labelVerified or dose based on preliminary screening or conditional authorization alone.

## Coverage extension — 2026-12-03

All 240 medicine records are linked. Supplement coverage at the current milestone is 76/127 and cough coverage is 6/17. Four new review-only profiles are linked by exact reported active ingredient and dosage form. Three use manufacturer information for reported identity and one uses a retail report; physical labels, doses and clinical approval remain unverified.

The [coverage reconciliation queue](review/clinical-coverage-reconciliation-20261203.json) contains 68 remaining supplement and cough records: 63 need structured identity, 2 have source conflicts, and 3 require botanical/formulation reconciliation. No identity inferred from a product name. Source URL extraction is implemented in web and Android; static inspection is not equivalent to execution of the test suites or verification of live link availability.

## Legacy identity pilot

The optional `reportedIdentityEvidence` object on the original base ledger requires a manufacturer reference, an exact URL already present in the same row's sources, an access date, unverified status and a complete six-field identity shape. Web and Android validators compare the resulting identity to the unified catalog; missing evidence must preserve null identity. Conflicted or retail-only legacy evidence cannot use this path. Pilot: regular BSK Liposofer drops linked to the existing liposomal iron review profile; reported iron strength remains in original source text, not a numeric strength/dosing field. Actual manufacturing site and physical label remain unverified. Regression tests added; full builds and CI are not yet verified.

## Iron identity extension

The Forte Lipiferr source row now links to the existing nanoliposomal iron/B12/folate review profile; ordinary and Forte product keys stay separate. BSK Liposofer Multi drops have a distinct iron/multivitamin review profile. Manufacturer compositions are reported, not verified local labels. Strength stays null in both identities; the multi drop and syrup must not be interchanged. Ferrokids remains in reconciliation due to version uncertainty. No dose or clinical approval.

## Probiotic and cough identity extension

Kidi Flora is linked to a species-only L. reuteri profile, explicitly not DSM 17938. The manufacturer indexed text reports 100 million CFU per sachet, but direct page and physical label verification are incomplete. Pelargin Kids syrup has a separate retail-reported Pelargonium/honey review profile. Do not use honey below 12 months. Pelargin drops remain unlinked pending extraction and age-specific label evidence. All additions remain review only; requested professional dual-source confirmation and exact-head CI outstanding.

## Native legacy evidence reader compatibility — 2026-12-03

The legacy identity pilot introduced `reportedIdentityEvidence` in the base evidence ledger. The separate Android Kotlin serialization model did not accept this field, so its strict decoder could reject the entire ledger. The model now accepts the optional JSON object, and the original JSON rows are checked using the same fail-closed identity validator shared by the unified native catalog. Unknown fields remain rejected by strict decoding. An explicitly null, malformed, credentialed/non-HTTPS, mismatched-source, conflicted or approval-bearing identity is not accepted. No change to clinical approval, stock, label verification or dose policy.

Regression tests cover successful decoding of the actual ledger and rejection of altered source, status, extra dose field, explicit null identity and retail-only identity. These tests are added but not yet executed in full Android CI.

The coverage queue now records manufacturer evidence for standard BioGaia Protectis Baby drops (DSM 17938, no added D3) and the international Osteocare Liquid composition. The 5 mL local BioGaia package and viable CFU still require label verification; Osteocare's international formulation must not be copied to the locally manufactured product without matching the local label. Ferrokids remains blocked by source/version uncertainty, not by the previously resolved legacy schema limitation. Inventory counts remain 125 profiles, 310 linked products, 74 outstanding supplement/cough records.

## Herbal cough coverage extension

Pedi Cough and Ivoramy Kids have retail-reported identities and separate non-executable review profiles, with EMA ingredient-specific references. Tussian and BB Cold remain in the reconciliation queue due to botanical/extract or package/age uncertainty. Counts: 127 profiles, 312 links, 72 outstanding supplement/cough records. No verified labels, executable doses or new publication authorizations. CI pending.

## Vitamin A+D and zinc evidence extension

Kidssi A+D is linked for review only on the basis of brand-reported ingredients and local market identity; Iranian strength and label remain unverified. Seven other zinc/multivitamin rows have additional source notes but remain unlinked. Current counts: 128 profiles, 313 links, 71 outstanding supplement/cough records. No release approval or dosing. CI not yet verified.

## Viva Kids and multivitamin evidence extension

Viva Kids multivitamin liquid and A+D drops are linked for review only on international brand evidence matched to local reported identity. The A+D profile is reused; no verified local concentration. Five other products have documented formulation uncertainties. Current counts: 129 profiles, 315 links, 69 outstanding supplement/cough records. No release approval or dosing. CI not yet verified.

## PediaBest formulation review

Multivitamin syrup linked for review only at the broad ingredient-class level; official brand and Iranian retail age/flavor/serving discrepancies are explicitly recorded. PediaBest Iron and Cough remain in reconciliation pending local formulation and quantitative labels. No approval or automated dose. Current counts: 130 profiles, 316 links, 68 outstanding. CI not verified.

## Pediatric sleep-product review — 2026-12-03

Six sleep-adjacent product records were reviewed and annotated in the [coverage reconciliation queue](review/clinical-coverage-reconciliation-20261203.json), with a dedicated [pediatric sleep clinical review](review/pediatric-sleep-products-20261203.md). PediaBest Sleep has an international/local age and instruction conflict; Arsham Baby Sleep has unstandardized botanical reports; Meldox has an unresolved melatonin/B6 serving denominator; AmiVital 2.5 mg/mL and Melatonight 1 mg/mL remain retail-reported strengths only. Co-Night remains a thyme/cough record and is not classified as a melatonin sleep product based on its name.

The current UpToDate topic supports behavioral interventions as first-line and pharmacotherapy only in selected cases; full subscriber text was not accessible for line-by-line verification. AAP and NCCIH note limited long-term pediatric safety data, adverse effects, interaction potential, accidental-ingestion risk and product-label variability. Medscape's label-accuracy report concerns US gummies and is not quantitatively generalizable to Iranian liquids. EMA monographs are preparation- and age-specific: passionflower traditional use is restricted to people over 12 years, and Melissa use under 12 years is not established due to inadequate data. These monographs do not validate mixed pediatric syrups.

No new ingredient profiles or product links were created. All six products remain unapproved, label-unverified and without executable doses. No product-specific pediatric sleep recommendation is authorized. Current inventory remains 130 profiles, 316 links and 68 outstanding supplement/cough records. Exact-HEAD CI and independent clinical sign-off remain outstanding.

## Pediatric sleep safety follow-up

Four non-product educational candidates (behavioral first-line, safe storage and accidental ingestion response, formulation accuracy, herbal age-evidence boundaries) were added to the publication ledger, all blocked from release. AAP guidance updated January 22, 2026 and CDC's March 7, 2024 US surveillance report were incorporated into five unresolved sleep-product records. The CDC estimate of approximately 11,000 emergency visits among children aged five and younger in 2019–2022 is specific to the US and is not an Iranian incidence estimate. UpToDate indexed text and Medscape indexed news were available but direct professional source verification remains incomplete. No new profiles, links, label approvals, doses or release authorizations. Inventory remains 130 profiles, 316 linked records and 68 outstanding supplement/cough records.

## Additional pediatric iron formulation review

Five outstanding iron products have identity and evidence annotations in the reconciliation queue. SiderAL Gocce INT local bottle+sachet must not inherit international standard/Forte instructions; Fefol Kids initially had two brand-listed strengths without a confirmed denominator (the subsequent carton review identifies the 7 mg/mL presentation); Lipoferrous carrier and strength remain unknown; Iranian Ferosis Liposomal Liquid differs from official international ordinary ferrous fumarate liquid and liposomal sachet. Children Ferro Fort Abidi has product-specific evidence from Monazah et al., J Compr Ped 2026;17(1):e165482, DOI 10.5812/jcp-165482 (single-blind randomized trial, 68 exclusively breastfed infants aged 4–6 months with IDA; unequal elemental iron amounts; adjusted Hb advantage at six months; similar ferritin and MCV). Trial results do not establish current product labeling, general pediatric superiority or interchangeable doses. AAP June 22 2026 continues to recommend ferrous sulfate as initial treatment for nutritional IDA in young children. Other comparative pediatric trials report mixed results. Two educational candidates added, both release-blocked. No manufacturer-confirmed exact identity for these five rows, no new product links, no approved doses. Direct UpToDate/Medscape confirmation and CI remain outstanding. Inventory: 130 profiles, 316 links, 68 outstanding supplement/cough rows.

## Probiotic identity reconciliation follow-up — 2026-12-03

Seven more pending product records now have reported identity evidence: KidiLact, KidiLact Zinc, KidiGuard, BioLact, BioKid, ProKid drops and Yomogi. Retail descriptions do not establish strain IDs, viable CFU, current local labels or exact formulation. KidiLact Zinc has inconsistent strain/species counts. German Yomogi CBS 5926 identity must not be transferred without local label confirmation. The K12 evidence includes negative primary prevention trials in 2023 (827 children) and 2026 (428 randomized, 368 with outcome data, rate ratio 0.84, 95% CI 0.57–1.24). One non-product educational candidate added, release-blocked. No new links or clinical approvals. Counts: 130 profiles, 316 linked records, 68 pending (43 have identity-evidence annotations; 25 do not), 45 educational candidates, all release-blocked. Direct UpToDate/Medscape confirmation and CI still outstanding.

## Probiotic, omega-3 and bone supplement reconciliation — 2026-12-03

Eleven new identity-evidence annotations cover ProKid sachets, Protect Pouya drops, five omega-3 formulations and four bone mineral formulations. The original 2025-05-27 reported recall of ProKid Pouya lot 14035 is recorded as a historical lot-specific safety signal, pending current official regulator confirmation; the notice does not establish exact dosage form or recall of other lots. Sanostol omega-3 retailer tables disagree (600 versus 6000 mg and duplicated DHA heading); no quantity adopted. Vitalogic's official Osteo WellChild table lists calcium 500 mg, magnesium 150 mg, zinc 6 mg and vitamin D3 400 IU per 2 x 5 mL, but this is not a verified physical label or dose recommendation. No automatic linkage, dose, label approval, or publication added. 54 of 68 outstanding rows now have identity-evidence annotations; 14 remain without such annotations. Inventory remains 130 profiles, 316 linked records and 45 release-blocked educational candidates. Direct UpToDate/Medscape confirmation and exact-head CI remain outstanding.

## Completion of outstanding product evidence annotations — 2026-12-03

The final 14 pending records were annotated, bringing review-only identity-evidence coverage to 68/68 outstanding supplement and cough products. All 68 remain unlinked pending local label and formulation verification. The Zadiron retail table reports vitamin D 600 IU and 10 mcg simultaneously (10 mcg equals 400 IU); neither amount is accepted. Honey-containing formulations are unsuitable below 12 months; herbal species and extract-specific pediatric evidence must not be extrapolated from Thymus vulgaris/zygis to Zataria multiflora. Asmavit and Respovit must not be presented as substitutes for evidence-based asthma treatment. No new dose, product approval, label verification or release authorization. Inventory remains 130 review profiles, 316 linked records and 45 release-blocked educational candidates. This milestone is complete preliminary documentation, not complete clinical validation. Direct UpToDate/Medscape confirmation, local product-label reconciliation and exact-head CI remain outstanding.

## Authoritative-reference policy and six review-only links

On 2026-12-03 the owner authorized claim-specific evidence verification using UpToDate OR another appropriate authoritative reference. Twenty-one educational claims have directly reviewed supporting references and owner authorization for the educational wording; 24 await review. None is deployed or independently signed off by a clinician. Six reported identities (three Sanostol carton variants and three Eurho Vital products) are now linked to separate review-only profiles. 136 profiles, 322 links, 62 outstanding supplement/cough records. No label approval, executable dose or deployment. Exact-head CI remains outstanding. Earlier dated inventory sections are historical.

## BioGaia Protectis and Zadiron reported identity linkage

Two additional review-only links: BioGaia ordinary Protectis Baby DSM 17938 (separate from D3) and Zadiron iron/zinc/A/D drops. Brand pages directly confirm core ingredients; current Iranian quantitative labels remain unverified. Zadiron vitamin D unit discrepancy is retained, not resolved by choosing a value. 138 profiles, 324 links, 60 pending. No new product approval, label verification, executable dose or deployment. CI not verified.

## Completion of educational evidence acceptance — 2026-12-03

All 45 educational candidates are now individually evidence-verified and owner-authorized at the initial educational level, with zero candidates awaiting first-pass reference verification. Final three checked directly: GINA 2026 Summary Guide p.28 (text and page image), AAO Conjunctivitis PPP 2024 highlights p.P144 (parsed text plus direct CDC guidance), and AAP June 22 2026 iron clinical report recommendation 5 p.12 (parsed text). PDF image retrieval for the latter two failed. Prior wording changes and source limitations are preserved in the ledger. The accepted educational text is not equivalent to an independent clinician sign-off, local label approval or automated dose. Controlled code merge may precede independent audit under the owner's policy; public clinical release remains blocked. Inventory: 138 review profiles, 324 product links, 60 outstanding supplement/cough records; exact-HEAD CI and publication integration remain unverified.
