# MANO dosage and interaction rules: first technical safety pass

Reviewed 25 December 2026 on main `f1930c10d7d6ac9db0b378575fae68deeb2c0e3e`. Draft; not approved for clinical publication.

## Interaction safeguards proposed
- The Web checker did prescribe a generic two-hour gap for an antibiotic group and a supplement group. Those choices do not identify their active ingredients. The [DailyMed CIPRO label, sections 2.4 and 7](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=888dc7f9-ad9c-4c00-8d50-8ddfd9bd27c0) illustrates a product-specific and directional instruction. The [amoxicillin suspension label, section 7](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=575f97d5-ea44-481f-977d-7a28300b2a5f) is a separate formulation and does not justify applying a single iron interval to the whole group. Neither is used as an Iranian pediatric instruction.
- Do not display clearance based on a general antibiotic choice with ORS, or a positive Android result merely because no name-based rule matched. Keep the existing dehydration and duplicate-ingredient warnings. This patch changes no dosages, contraindication rules or interaction timing for an exact pair.
- Separate review needed for broad topical ingredient matches and for other education pages that may still repeat generalized statements.

## Dose gate observed (not changed)
- Web calculator uses an input boundary of 3–40 kg; Android uses 2.5–75 kg. Both validate 0–144 months, with product-specific age rules, and the screens gate display on label confirmation. The effective numeric range discrepancy is a software finding, not a recommendation to use either limit.
- Next acceptance grid: 2.9/3 kg and 40/41 kg; exact mL denominator and syringe rounding; under/at age thresholds; conflicting saved age; stale weight; duplicate active ingredient; individual and daily ceilings. Reconcile with exact Iranian formulations and pharmacist review before changing any dosing rule.
- Keep catalog composition separate from pediatric dose eligibility.
