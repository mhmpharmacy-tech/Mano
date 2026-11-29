# MANO pediatric catalog — evidence intake, not clinical release
This branch is isolated from the stabilization PR. No patient-facing routes, no changes to Liara or Firebase, no dose recommendation and no clinical activation.

## Inventory
The ten legacy educational slugs and legacy source identifiers are transcribed from src/data/medications.ts at b3de10a. They are unreviewed intake references, not verified evidence for a regimen. Only acetaminophen and ibuprofen are modeled as single ingredient records in this increment; broad medication groups remain topics or mixtures, never assumed equivalent to a product.

Two US DailyMed labels were consulted on 2026-11-29 solely for ingredient, oral suspension and labeled concentration. See exact label URLs in intake.json. The label examples are not evidence of Iranian availability, IRC, brand equivalence, or suitability of a dose. No dosing claims imported. No local product or clinical rule accepted by schema v1.

## Required next review
- Separate Iranian product ID/IRC, manufacturer, exact route/form/ingredient(s), strength numerator/denominator, official product label, retrieval date and product revision; verify against authoritative Iranian data and packaging. Do not map on name or concentration alone.
- Clinical evidence must be specific to indication, age band, route, formulation and patient population. Record source edition/revision, location in source, reviewer identity, date, conflicts and adjudication. Distinguish labeled vs off-label. No invented reviewer approval.
- Rules require explicit units and basis (per dose/day), frequency/interval, single/daily maximum, duration, contraindications, allergy, renal/hepatic requirements and defined handling of missing inputs. Independent pediatric review and executable boundary/adversarial tests before activation.
- A future server-side reviewed registry must bind immutable product and evidence versions to the card. Do not let free text, a chosen form, a foreign label or a user checkbox substitute for verified product identity. Current review-v1 and this intake are not joined.
- Fail closed if reference expires, is revoked, missing, conflicting, unverified or out of scope. No production deployment before real TLS, care backup/recovery, privacy/security review and device validation.

Run the existing unit suite in independent-backend. CI must validate the exact candidate SHA. This branch is not approval to merge or deploy.
