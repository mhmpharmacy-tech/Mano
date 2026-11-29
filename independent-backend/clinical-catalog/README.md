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

## Iranian candidate inventory (2026-11-29)
Eight secondary-directory candidates are recorded separately in iran-candidates.json. The official NFI portal https://nfi.ttac.ir/ could not be inspected through the research environment. The reported names, companies, forms, strengths and any reported pack volumes are research leads only; exact company role and Iranian registration are not verified. IRC and official label URL are intentionally null. The validator rejects attempts to fill or promote those fields in this research-only schema. No automatic name-based product matching, dosing or clinical card integration. Duplicate candidate detection is limited to exact reported identity; manual registry reconciliation remains necessary. Clinical resolver still blocks every ID. Independent review and authoritative product evidence are required before a future separate verified registry is designed.

## Clinical evidence intake increment
Four source records and eleven Persian research summaries scoped by ingredient, label ID where applicable, source type, URL, source update date, access date and section locator. Sources were inspected on 2026-11-29. US parent guidance is not a product label or Iranian prescribing guideline. No numerical dosing rules extracted. Evidence remains awaiting clinical review, and coverage reports partial research or not extracted across 15 monograph sections, never complete. Validator does not verify truth of a clinical statement or authenticity of review; it rejects promotion entirely. No runtime card integration, patient data or production migration. Source update date is metadata, not a guarantee of immutability; obtain a versioned snapshot and independent review before future activation. Existing legacy educational and dosing engines are outside the scope of this increment and not certified by it.
