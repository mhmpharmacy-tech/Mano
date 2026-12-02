# MANO Kid — expanded clinical and pharmacy scope, 2026-12-02

## Source and scope
Owner's handwritten clinical-documentation note, received 2026-12-02. This is a work register, not a clinically approved treatment protocol. All items start NEEDS_CLINICAL_REVIEW. Preserve the existing MANO visual identity, age-aware family workflow, pharmacist-first approach and source validation. No personal details or image of the note are committed.

| ID | Priority | Work package | Required deliverable / acceptance gate |
|---|---|---|---|
| CL-01 | P0 | G6PD / فاویسم | Evidence-graded ingredient-specific risk and uncertainty, local product reconciliation, distinguish confirmed deficiency from unknown status. No unreviewed universal safe list. |
| CL-02 | P0 | Infant formula / شیرخشک | Local exact product, type and composition, age label, instructions for preparation, storage, hygiene and special formulas; distinguish manufacturer instructions from public-health guidance. No age-only clinical recommendation. |
| CL-03 | P1 | Multivitamins / مولتی | Ingredient and strength per serving, age-specific label, overlap with other supplements, actual Iranian SKU/IRC and manufacturer. |
| CL-04 | P0 | Pediatric medicines and antibiotics / داروها و توصیه‌های مهم آنتی‌بیوتیک | Product-specific reconstitution, dose/formulation instructions, duration as prescribed, storage before and after reconstitution, discard date, measuring device, missed dose and counseling. No universal storage/duration rule. |
| CL-05 | P0 | Cough syrups / شربت‌های سرفه | Distinguish herbal and chemical products, individual active ingredients, age/label, indications, interactions, duplication, red flags and evidence quality; distinguish products with uncertain ingredients. |
| CL-06 | P1 | Product topic preceding diapers, handwritten reading uncertain | May read شیرگیر; confirm exact meaning with owner before implementation. Do not silently substitute another product category. |
| CL-07 | P1 | Diapers / پوشک | Product and material guidance, hygiene, prevention of irritant rash and when to seek care. |
| CL-08 | P0 | Neonatal drops / قطره‌های نوزاد | Explicit ingredient, strength, age restrictions, product-specific administration, warnings, packaging and measuring device. |
| CL-09 | P0 | Pediatric syrups / شربت کودک | Exact product strength, composition, units, measuring device, route, age restrictions and counseling; no brand inference. |
| CL-10 | P0 | mL-to-drops / هر سی‌سی چند قطره است | Product-specific validated drops/mL or measured volume per drop and device, provenance and confidence; unknown conversion remains unknown. No assumed universal factor. |
| CL-11 | P1 | Pediatric shampoos / انواع شامپوهای کودکان | Product type, ingredients, relevant allergies/irritation, age/label, use and warnings, separate cosmetic claims from medical claims. |
| CL-12 | P0 | Per-drug counseling / توصیه‌های هنگام مصرف هر دارو | Structured counseling record for each exact formulation: administration, measuring, storage, missed dose, adverse reactions, interactions, referral and follow-up. No clinical content goes live before sign-off. |
| CL-13 | P0 | Antipyretics and active safety program | Continue the existing PR 66 fever safety work, not a new confirmed transcription of the ambiguous handwritten word. |

## Product names awaiting verification
Handwritten final line appears to list «کیدو مولتی» (tentative reading) and two other product names that cannot be read reliably. Do not invent brand spelling, product composition, SKU, or clinical guidance. Verify exact packages, brand names, Iranian manufacturer and IRC before creating individual product records.

## Common data contract
For each exact item: generic/brand, manufacturer, formulation, strength and units, age/indication, administration and measuring, storage/unopened/opened/reconstituted, precautions, contraindications, interactions, counseling, relevant sources and date/edition/page, Iranian label reference, evidence uncertainty, content revision/hash, reviewer identities/roles/dates, review due date, status. A source citation alone is not a sign-off. Distinguish medicines, foods, supplements, devices and cosmetics. No automatic activation or patient information in the review register.

## Execution order (proposed)
P0: stabilize existing PR and tests, then G6PD, formula preparation, antibiotic/syrup/infant-drop counseling and exact measuring device. P1: multivitamins, diaper and shampoo product guidance. Complete brand transcription and product reconciliation separately. Build parent-facing guidance only from reviewed records; keep pharmacotherapy-specific rules behind independent clinical review.

## Current engineering blockers
Previous head 71fe8b9 web static check failed TS6133 (unused React import in ClinicalRuleReviewDesk.tsx); fix removes only unused default import. Android recovery run 46828516081 passed build/unit test stages but failed my-child emulator screen check. Diagnostic artifact 15579311580 UI hierarchy shows system dialog "Pixel Launcher isn't responding", not a verified MANO application defect. Require a successful fresh run; preserve smoke test and do not certify Android on that evidence. No production deploy, rule activation, infrastructure or database changes.

## CL-01 implementation checkpoint
Added a shared, read-only G6PD review dataset (12 selected exact generic ingredients; CPIC 2023 Table 2 and sulfamethoxazole discussion), exact-name search in verified pharmacist workspaces, distinct risk and recommendation strength, and fail-closed invalid-manifest handling. Primaquine and aspirin are deferred because classification depends on regimen/dose. Unknown, partial names, brands and combinations are never mapped to a risk category automatically. Local labeling, phenotype, clinical review, full product reconciliation, family-facing module and actual clinical activation are pending. No treatment recommendation or patient information is recorded.

## CL-02 implementation checkpoint: safety correction, 2026-12-02
Removed blanket 40°C, heaped scoops, 30 mL/scoop and universal opened-can shelf life from existing web and native formula guide. Separate WHO and CDC public-health guidance; CDC identifies young, premature and immunocompromised infants needing extra precautions; RTF may reduce powdered-formula contamination risk. Clarify water first, exact product instructions, preparation/feeding/refrigeration time limits, discard leftovers, hygiene and no microwaving. Age-stage highlight/filter is commercial classification, not suitability. Specialty products require clinician assessment; do not infer equivalent allergy formulas or modify nipple openings. References (accessed 2026-12-02):
- CDC: https://www.cdc.gov/infant-toddler-nutrition/formula-feeding/preparation-and-storage.html
- WHO: https://www.who.int/publications/i/item/9789241595414
- FDA: https://www.fda.gov/food/buy-store-serve-safe-food/handling-infant-formula-safely-what-you-need-know
The exact Iranian product label, preparation ratio, manufacturer instructions, composition, stage suitability, full clinical sign-off and all other surfaces remain pending. The existing legacy identifier VERIFIED_* is retained only for compatibility, not evidence of review. No new product recommendation or production activation.

## CL-04 checkpoint — antibiotic suspension safety, 2026-12-02
Revised web and native guides for amoxicillin, amoxicillin/clavulanate, azithromycin and cefixime. Reference label examples only: compare storage, discard time and strength across labels; never infer Iranian brand instructions. Preserve actual prescription, exact diluent quantity, both active ingredients, actual measuring device and discard date. Distinguish final bottle volume from water to add and stability from prescribed treatment duration. No universal dosing frequency or post-opening lifetime. Sources inspected 2026-12-02:
- susp_amoxicillin: https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=88e76bdd-39f2-48c4-91ca-609511afd382
- susp_co_amoxiclav: https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=04a31a42-d79e-bbb4-e063-6394a90a63ee
- susp_co_amoxiclav: https://www.medicines.org.uk/emc/product/10038/smpc
- susp_azithromycin: https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=99e5bd22-a721-4e2e-a46c-d61a53c25c3d
- susp_azithromycin: https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?audience=professional&setid=6cb41b00-0589-42d0-9e3e-230385768875
- susp_cefixime: https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6d68dbd9-7d75-4ff1-91db-79ff8ae879ec
Local Iranian SKU, package leaflet, lot-specific instructions, signed review, product-specific reconstitution workflow and patient-facing care-card integration remain pending. No new dose algorithm, publication or clinical sign-off.

## CL-05 checkpoint — cough evidence review
11 selected substances across non-herbal medicines, herbal preparations and honey (food), shared review-only data with exact generic lookup, category filter, per-entry linked evidence and age-context warnings. FDA, NICE, EMA, CDC and example DailyMed label scope is explicit. No automated age eligibility, treatment ranking, dosing, Iranian brand mapping or interaction clearance. Exact local labels, combination ingredient reconciliation, clinician review, and patient-facing activation remain separate release gates.

## CL-08/10 checkpoint — neonatal drops review
Five review-only groups (D3, A+D, elemental iron, strain-specific probiotics, simethicone) with shared linked references. Removed universal 20 drops/mL from legacy fever calculator and its caregiver report, generic vitamin D drop count and generic probiotic drop counts in selected web/native guides; replaced broad iron prophylaxis claim with review context and removed advice to give water/food solely after medication to infants. Pharmacist-only theoretical arithmetic requires explicit exact product, device, source, volume and documented drops/mL; no rounding or dose authorization. Confirmation is self-reported, not verification. Exact Iran labels, remaining product-specific catalog surfaces, clinical sign-off and actual device calibration remain pending.
- CDC / AAP — Vitamin D and breastfeeding: https://www.cdc.gov/breastfeeding-special-circumstances/hcp/diet-micronutrients/vitamin-d.html
- NIH ODS — Vitamin A and carotenoids: https://ods.od.nih.gov/factsheets/vitamina-HealthProfessional/
- NIH ODS — Iron: https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/
- FDA — Preterm infant probiotic warning: https://www.fda.gov/safety/medical-product-safety-information/risk-invasive-disease-preterm-infants-given-probiotics-formulated-contain-live-bacteria-or-yeast
- DailyMed — example simethicone drops label: https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9b0fde90-35ae-498e-99cc-d120f1a87182

## CL-03 checkpoint — label-based supplement comparison
Web and native pharmacist desk accepts two explicitly identified liquid product labels, reference/version and serving volume. Four fixed units: elemental iron and zinc mg, vitamin D IU, vitamin A declared µg RAE. No inferred IU-to-RAE conversion, no salt-to-elemental conversion, no unknown-to-zero coercion. Values normalized per mL; shared nutrient flag is descriptive, not a daily exposure or safety assessment. Optional same-currency pack price/volume gives toman per mL, not a therapeutic value score. Input is self-attested and ephemeral, with no patient data or server approval. Ten multivitamin names already exist in unverified intake: multi-sanostol, sanostol-plus-iron, sanostol-plus-zinc, vivakids-multivitamin-liquid, eurhovital-kinder-multivitamin, eurhovital-baby-juice, alhavi-vitokid, meyer-mim-drops, meyer-mim-syrup, sandrous-multivitamin-zinc. None has an independently matched exact label in this comparison; no numerical label data were invented. Legacy generic drop equivalences and administration advice removed in two additional catalog surfaces; other legacy grouped composition claims still need separate reconciliation. References: NIH ODS iron, zinc and vitamin A health-professional fact sheets. No deployment or activation.

## Iranian product evidence requirement — 2026-12-02
Every clinical work package must include exact product identity, manufacturer, strength or ingredients, pack units, label source/revision, verified IRC/GTIN where available, and packaging photo comparison. Keep availability, identity, clinical sign-off and image permissions separate. Registry `src/data/clinical-rules/iran-product-evidence.json` covers 97 intake names. Four baby-care records have initial research, including one conflicting strength and one visually matched front-photo candidate. Images are referenced for review, not copied or cleared for release. No stock confirmation or clinical approval. The current product ledger is a draft, not yet connected to UI.
Clinical source: https://www.healthychildren.org/English/ages-stages/baby/diapers-clothing/Pages/Diaper-Rash.aspx — frequent changes, gentle cleansing, barrier zinc oxide/petrolatum, fragrance-free preference; skin fold involvement and satellite lesions may suggest yeast, but clinical assessment is required. No automatic antifungal, steroid or antibiotic recommendation.

## Product counseling worksheet checkpoint — 2026-12-02
The existing 97-item Iranian intake ledger can produce unsigned product-specific evidence worksheets in web and native pharmacist desks. Common identity, label, provenance, storage, warnings, packaging and independent review gaps remain explicitly open. Category-specific fields distinguish formula, baby-care items and supplements. Existing research remains provisional; no instructions, thresholds, SKU or approvals are invented. This is preparatory documentation, not completion of CL-12 drug-specific counseling or a persistent signed clinical workflow. No patient fields, writes, production deployment or rule activation.

## CL-04 — structured exact-package antibiotic transcription, 2026-12-02
Shared review-only dataset for amoxicillin, amoxicillin/clavulanate, azithromycin and cefixime references the existing foreign label examples. Web and native pharmacist forms collect exact product/label reference, separate ingredient strengths, basis volume, final volume, optional explicit diluent amount, preparation, storage, discard and counseling text. No default concentrations, inferred water volume, patient-specific prescription, dosing algorithm, or clinical approval. Missing/invalid required data and missing second component prevent draft creation. Draft is ephemeral, unsigned and blocked from family care-card transfer; Iranian product verification, independent sign-off and a server-authorized workflow remain pending. No deployed changes.

## CL-12 — structured counseling draft, 2026-12-02
Shared eight-section counseling template in verified pharmacist desks: administration, food, missed dose, interactions, adverse effects, urgent referral, storage and follow-up. Every documented or not-applicable claim requires a separate source and note/reason; unknown stays unknown. Exact formulation identity and label reference are required before copying an unsigned draft. Draft remains ephemeral; no patient fields, clinical rules, source verification, signature, automatic care-card transfer or release. Existing care-card authorization is untouched. Independent evidence review and server-side versioned approval are still necessary.
