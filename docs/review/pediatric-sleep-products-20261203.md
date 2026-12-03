# Pediatric sleep products — clinical and identity review

Date: 2026-12-03  
Branch: `feature/premium-family-care-20261202`  
Status: review-only; not a prescribing protocol, product approval, or family-facing recommendation.

## Executive decision

No sleep product in this batch is promoted to a clinically approved profile, no dose is enabled, and no pediatric recommendation is authorized. The exact Iranian labels and quantitative formulations are not established for the products below. The clinical registry and unified product catalog remain unchanged; evidence is recorded in the reconciliation queue only.

## Clinical framework

1. **Assess the sleep complaint before considering a product.** Distinguish sleep-onset difficulty, night waking, circadian delay, insufficient sleep opportunity, sleep-disordered breathing, pain, pruritus, medication effects, anxiety, neurodevelopmental conditions and other medical causes.
2. **Behavioral and environmental measures are first-line.** Regular routines, consistent wake time, age-appropriate sleep opportunity, a quiet/dark sleep environment and reducing screens before bedtime should be addressed before pharmacotherapy.
3. **Melatonin is not a routine pediatric sleeping pill.** Consider only in selected cases after clinician assessment, with a specific treatment goal, timing rationale, review date and adverse-effect monitoring. The evidence and safety of prolonged use in typically developing children remain limited.
4. **Do not extrapolate doses across products.** mg/mL, mg per serving, mg per drop and total daily amount are different quantities. A product's concentration is not an administration dose. Never infer drop volume without a verified dropper calibration.
5. **Secure storage is a core safety control.** Keep melatonin and all sleep supplements locked or otherwise inaccessible to children; accidental ingestion can cause clinically important toxicity.
6. **Herbal monographs are preparation- and age-specific.** A traditional-use monograph for an isolated plant does not establish safety or efficacy of a multi-ingredient pediatric syrup.

## Reference assessment

- **UpToDate:** *Pharmacotherapy for insomnia in children and adolescents*, topic metadata indicates literature current through October 2026 and last updated 3 August 2026. The accessible abstract/search excerpt supports behavioral interventions as first-line and pharmacotherapy only as a selected adjunct. The full subscriber text was not accessible for line-by-line verification in this review; therefore this is not represented as a complete UpToDate sign-off.
- **AAP / HealthyChildren:** *Melatonin for Kids: What Parents Should Know About This Sleep Aid*, updated 22 January 2026. It advises establishing healthy sleep habits and discussing use with the pediatrician; it describes uncertainty about long-term use, possible morning sleepiness/drowsiness and increased urination, possible medication interactions, and accidental poisoning / supplement-label variability. It explicitly notes there are no specific pediatric dosing guidelines.
- **NCCIH:** *Melatonin: What You Need To Know*. It recommends that parents consult a healthcare provider before giving melatonin to children; long-term pediatric effects remain uncertain. It reports mislabeling in a US gummy-product study and accidental-ingestion concerns. Gummy findings must not be generalized quantitatively to Iranian liquid drops.
- **Medscape:** *Majority of Melatonin Gummies in the US Inaccurately Labeled* (26 April 2023) reports substantial label-content mismatch in a study of US gummies. This is a product-quality warning, not a pediatric dosing guideline and not direct evidence about Iranian liquid formulations.
- **EMA / HMPC:** Passionflower (*Passiflora incarnata*) traditional-use preparations for mild stress / sleep are restricted to adults and adolescents over 12 years. Melissa leaf (*Melissa officinalis*) use below 12 years is not established because of inadequate data. Chamomile (*Matricaria recutita*) recommendations vary by preparation, route and indication; this does not establish a general pediatric sedative indication.

## Product-by-product findings

| Product key | Reported identity / source finding | Decision |
|---|---|---|
| `base:pediabest-sleep` | Official PediaBest page confirms 150 mL, strawberry syrup and +2 years, and gives international directions. It does not expose a readable active-ingredient quantity table. Iranian retail sources report melatonin, lemon balm, passionflower, B1, B6 and zinc and list >3 years with different fixed-volume directions. | Source conflict. Do not import either market's directions into the other. Exact local label and melatonin / extract quantities required. |
| `base:arsham-baby-sleep` | Retail sources report passionflower, chamomile, lemon balm, B1, B6, phosphorus and magnesium in 120 mL; no verified amounts, botanical species, extract ratios or manufacturer label. | Formulation reconciliation required. No pediatric sleep claim or dose. |
| `base:kharazmi-meldox` | Retail sources identify Kharazmi 30 mL drops with melatonin and B6. One source reports 2.3 mg melatonin and 4.8 mg B6 per 1 mL; another presents the values as a daily-serving table. | Denominator conflict. Do not store 2.3 mg/mL as verified strength or use retailer age/dose text. Manufacturer label required. |
| `base:amivital-melatonin-25` | One retail page reports 2.5 mg/mL and 30 mL; a separate AmiVital 1 mg/mL SKU exists. | Keep the 2.5 and 1 mg/mL products separate. Concentration only; no dose or age authorization. Manufacturer label required. |
| `base:vitaviva-melatonight` | Retail sources report 1 mg/mL, 30 mL. Age, duration and interaction statements are retail claims only. | Reported strength not label-verified. No pediatric recommendation or dose. |
| `family:aras-co-night-60` | Iranian retailer reports thyme extract, marshmallow, German chamomile and honey in 60 mL; Aras company social page describes Co-Night as the night-time member of a day/night cough-and-cold system for children over 3 years. Quantitative label remains unavailable. | Keep in cough / botanical review. It is not a melatonin product; nighttime marketing does not establish a sedative or insomnia indication. EMA single-ingredient thyme monographs do not validate this combination or its age/dose. |

## Safety boundaries to preserve in MANO

- Never generate a melatonin dose from age or weight alone.
- Never derive a dose from a retail page, product name, concentration or international brand directions.
- Never auto-recommend passionflower or lemon balm products to children under 12 on the basis of EMA adult/adolescent traditional-use monographs.
- Do not infer a pediatric sedative effect from chamomile or mixed-herb marketing.
- Avoid unqualified claims such as “safe”, “non-habit forming”, “improves growth”, “increases growth hormone” or “no adverse effects”.
- Flag additive sedation and possible interactions for pharmacist review; do not present an incomplete interaction list as exhaustive.
- Screen for concurrent melatonin products, sedating antihistamines, CNS depressants, anticonvulsants, anticoagulants and relevant comorbidities / other medicines.
- Keep overdose / accidental ingestion counseling and secure storage visible to the pharmacist.
- If snoring, witnessed apnoea, restless legs, severe daytime sleepiness, developmental regression, pain, breathing difficulty or persistent sleep disturbance is reported, route to clinical assessment rather than a supplement recommendation.

## Release gate

Before a product-specific profile can be linked:
1. Obtain the current Iranian manufacturer / authorization-holder label and verify exact SKU, GTIN/IRC, pack, age, full quantitative composition, active form, excipient list, serving denominator, dropper calibration and after-opening storage.
2. Reconcile all differences against the actual Iranian package; international brand pages and retail listings remain supporting leads only.
3. Complete claim-specific review against the full UpToDate and Medscape references, documenting topic/article, version/date, section and the exact supported claim. Public snippets alone are not sufficient for a clinical approval.
4. Obtain independent pharmacist clinical sign-off and a second reviewer for pediatric safety.
5. Run exact-HEAD TypeScript tests, web build, Android tests and real-device verification. No merge or release until checks are green and explicitly reviewed.

Current queue outcome: six records annotated; zero new product links; zero new clinical approvals; zero executable doses.