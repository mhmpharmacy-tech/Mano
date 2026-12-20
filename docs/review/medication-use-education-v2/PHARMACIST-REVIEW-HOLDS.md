# Pharmacist review holds — medication-use education

Status: **professional review only**. Do not copy this preview into family content. No clinical approval, local label verification, or publication is implied.

## Oral suspension
The [cited US cefdinir SPL](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0d1212c9-604f-4999-8f7d-e7cf300705ef) contains inconsistent preparation quantities between the directions table and the package panel for the same listed package. It is not authoritative for Iranian SKUs. Neither value is an allowed fallback. If any carton, leaflet, or source conflicts, block the preparation instruction; refer the discrepancy to the dispensing pharmacist and manufacturer. Do not infer a mixing quantity from another product, strength, bottle size, or market.

Acceptance case: a synthetic pair of conflicting leaflet/carton records exposes no preparation amount, makes no calculation, and is flagged for pharmacist resolution. A source from another market never clears this hold.

## Eye and ear
Pharmacist to review the no-automatic-repeat wording and when a suspected or known eardrum perforation or tube makes generic ear-drop guidance inappropriate. See the [AAO-HNSF acute otitis externa guideline summary](https://www.entnet.org/resource/aao-hnsf-updated-cpg-acute-otitis-externa-press-release-fact-sheet/) for review context. Before family release, confirm the official current Iranian labels for all included products and have a pharmacist sign off on the final wording and visible warnings. Keep this branch's approval/publication flags false meanwhile.

## Offline review check
Run `python3 docs/review/medication-use-education-v2/check-review.py`. This verifies the preview is review-only, warnings are visible before the illustrated steps, and no product-specific preparation data is present. The synthetic negative cases are not clinical sign-off or runtime validation.
