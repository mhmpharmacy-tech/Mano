# Pediatric cough and cold evidence — batch 07 (2026-12-03)

Review only. No dose for a combination is inferred from single-component labeling. All local identities remain reported market evidence, not verified packaging. No automated duplicate-exposure clearance or treatment recommendation.

- FDA: do not recommend OTC cough/cold medicines under 2; US voluntary labels say not to use under 4. Screen all simultaneous products for duplicate active ingredients. https://www.fda.gov/consumers/consumer-updates/should-you-give-kids-medicine-coughs-and-colds
- FDA oral phenylephrine: proposed removal for nasal congestion because efficacy evidence does not support that use. The FDA public page still describes a proposal; this is not a claim of final withdrawal or Iranian authorization. https://www.fda.gov/drugs/understanding-over-counter-medicines/key-information-about-nonprescription-over-counter-otc-oral-phenylephrine
- Diphenhydramine selected US oral solution: no use to induce sleep; no use with another diphenhydramine-containing product including topical products; under 2 do not use, 2 to under 6 only as directed by a doctor. Single ingredient evidence only, not a dose for Stadin D. https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7406e4e4-3093-4cd1-80ce-93f7b6db2a87
- Guaifenesin: selected foreign single-component 100 mg/5 mL solution label advises assessment if cough persists beyond 7 days, recurs, or accompanies fever, rash or persistent headache. https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=034d39c0-9aad-4dff-a158-a041b9f0504f
- Bromhexine: New Zealand Medsafe 2016 reminder limits oral cough/cold medicines including bromhexine to age 6 and older; EMA reports small risk of severe allergy and severe cutaneous reactions. https://www.medsafe.govt.nz/profs/PUArticles/June2016/CoughAndColdMedicinesInChildrenInappropriate.htm ; https://www.ema.europa.eu/is/news/ambroxol-and-bromhexine-expectorants-safety-information-be-updated
- Ivy leaf: EMA contraindicates use below 2 because respiratory symptoms may worsen; verify extract and local labeling, do not infer interchangeable extract doses. https://www.ema.europa.eu/en/medicines/herbal/hederae-helicis-folium

## Reported combination component review
- guaifenesin-chlorpheniramine-phenylephrine: guaifenesin + chlorpheniramine + phenylephrine (family:cofex-toliddaru-60)
- acetaminophen-guaifenesin-phenylephrine: acetaminophen + guaifenesin + phenylephrine (family:stadin-g-raha-200, family:tidiflu-toliddaru-120)
- acetaminophen-chlorpheniramine-dextromethorphan-phenylephrine: acetaminophen + chlorpheniramine + dextromethorphan + phenylephrine (family:stadin-dc-raha-200, family:dextacold-c-amin-60, family:fourcold-tidi-120)
- acetaminophen-diphenhydramine-phenylephrine: acetaminophen + diphenhydramine + phenylephrine (family:stadin-d-raha-200)
- dextromethorphan-guaifenesin-phenylephrine: dextromethorphan + guaifenesin + phenylephrine (family:stadex-raha-200)

Structured review inventory: `src/data/clinical-rules/scientific-review/cough-combination-overlap.json`. It is not wired into a clinical decision engine. Examples: Stadin G and Stadin DC share reported acetaminophen and phenylephrine; Stadin DC and Stadex share dextromethorphan and phenylephrine. The lack of shared active ingredients does not imply compatibility. Verify the actual package and quantities separately. Ketotifen oral and other herbal products require separate formulation-specific source review; not claimed complete here.

Sources accessed via current search excerpts on 2026-12-03; complete foreign and local label verification remains outstanding. All profiles retain dose=null, clinicalApproved=false and labelVerified=false.
