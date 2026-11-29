# MANO Kid — release decision, 2026-11-29
**Internal review only. NO MERGE / NO DEPLOY / NO REAL PATIENT DATA.**

## Evidence, not assumptions
- Operator console evidence: dedicated persistent disk mounted, synthetic v1 encrypted data snapshot authenticated, 7 tables and 21 rows rehearsed in separate empty target; rehearsal reported pass, persisted false, authRestored false. This is not a full database backup or a recovery exercise for the private care schema.
- Deployed configuration branch is separate from the independent integration branch. Do not replace the active application with the integration branch.
- Integration baseline 76320839: PostgreSQL and web validation succeeded (46249489057, 46249489053); Kotlin failed on Maven HTTP 429 (46249489008); APK workflow failed with no jobs (46249484689), and its emulator shell block was malformed. New revisions require fresh evidence.
- No verified Liara PostgreSQL TLS, off-host recovery copy, real-device test, or clinical approval has been established by this change.

## Stop/go gates (all mandatory for patient use)
| Gate | Evidence required |
|---|---|
| Transport | Provider-supported private PostgreSQL verify-full, correct hostname/CA; reject wrong CA; no private-test with patient data. Rotate exposed credentials. |
| Recovery | Full care database backup including schema, roles/grants and sequence state; independent encrypted retention; approved RPO/RTO, successful timed restore; invalidate restored authentication state. |
| Identity | Invitation delivery, verified pharmacist assignment, recovery and revocation, abuse controls beyond process-local limits. No root credentials in app runtime. |
| Authorization | Negative tests for two families and two pharmacies, concurrent withdrawal vs issuance, replay, and stale account context; no cross-account visibility. |
| Clinical safety | Pharmacist review before issue; medication, strength, dose units, age/weight and source verification; versioned corrections and withdrawal notifications; urgent symptom routing. No autonomous prescribing. |
| UX | Real device end-to-end: child record, pharmacy request with consent, issued card, continue care, messages, logout; offline must not falsely report successful saves. |
| Data lifecycle | Approved retention, deletion/export, access audit, incident response, privacy/legal review. |
| Release | Exact candidate commit CI, approved private environment, no public ingress, rollback drill and human approval. Firebase remains untouched. |

## Scope of this change
Repair APK workflow without weakening checks. Bound private passkey auth attempts per peer and globally before JSON parsing; add expiry/capacity tests. In-memory limits reset on restart and are shared by users behind a proxy; production needs reviewed distributed and account-aware enforcement. No claim of release readiness.

## Safety recall increment
- Immutable card_recalls row with case-scoped RLS; authorized pharmacist in active consent case can recall once, with required reason and confirmation. Original card remains in database, workspace suppresses original instructions after recall. No deletion, no automatic replacement or dosing. Family sees invalidation and contact prompt; messages are historical context, not valid medication orders.
- Browser test covers family denial, pharmacist recall, old instruction absent, original card retained, then consent withdrawal. UI polls visible workspace, bounds network requests, discards out-of-order responses and hides data when refresh fails/offline. This is not instant recall delivery, nor a substitute for direct contact.
- Fresh disposable schema only; existing database requires separately reviewed migration. The prior v1 synthetic backup does NOT cover this schema. Do not apply to Liara or patient data.
- Blocking residual risk: a recall after consent withdrawal requires a separately authorized safety-notification process; current implementation deliberately does not reopen access. Before patient use, add verified delivery/acknowledgment, versioned replacements, cross-pharmacy denial and concurrent recall tests, offline/stale-data and real-device validation. No inference of clinical safety from these commits alone.

## Warning receipt increment
- Explicit family acknowledgment, immutable database receipt with database timestamp, case-scoped RLS and idempotent retry. Staff cannot acknowledge on behalf of families. Existing recalls may be acknowledged by families after consent withdrawal without restoring staff access. Pending receipts sort ahead of routine cases (workspace remains limited to 30; pagination and dedicated escalation queue remain open).
- Receipt records only an explicit in-app acknowledgment, not delivery of an external notification, comprehension, adherence or clinical resolution. Direct follow-up remains essential. No SMS/push or actual patient rollout. New disposable schema; reviewed migrations and full care backup remain mandatory.
- Browser test exercises staff denial, family confirmation, staff visibility and stored receipt. Fresh CI required.

## Replacement increment (private synthetic review)
- Family can explicitly request a new case for a recalled card, with fresh consent for the same child and pharmacy. Transactional unique link, idempotent retry, no duplicate successor and no automatic copy of old instructions. Pharmacist must issue a new card with independent attestation. Original card and recall remain immutable. A new consent does not reopen the predecessor; RLS hides links if both cases are not visible. Browser test covers staff denial, missing consent, idempotent retry, duplicate rejection, new issue and old card suppression.
- This is a linked successor workflow, not a clinical dosage engine or complete longitudinal version history. It neither guarantees urgent contact nor offers automatic treatment, notifications, dosing calculations or production migration. One successor per recalled case; operational recovery after withdrawal of a successor and full version navigation require further review. Requires fresh CI and full care-schema backup before deployment.

## Liquid arithmetic consistency (experimental pharmacist tool)
- Added a pharmacist-only, session/context-bound server check and private desk component. Positive decimal strings (ASCII/Persian/Arabic digits, explicit dot/Arabic decimal separator, up to three decimals), exact BigInt cross multiplication of entered mg, mL and label ratio. Weight syntax is checked only. No derived dose, reference regimen, threshold or treatment recommendation; no patient identifier or result stored. Results clear on input edits. Tests include tenfold mismatch, ambiguous inputs and unauthorized family requests.
- This is not a card issuance gate: free-text instructions, clinical weight plausibility, measured-dose rounding, indication, age, renal function, frequency, maximum daily dose, allergy and product verification remain unvalidated. A consistent result can still be clinically dangerous. Do not present as clinical approval; do not enable for real patients. Existing fever engines unchanged and require their own clinical review. No schema change in this increment.

## Mandatory private card issuance review
- Server requires four explicit pharmacist attestations, reference text, formulation mode and final attestation on every new or replacement card. For declared mg/mL liquids, exact arithmetic mismatch blocks issuance; never trusts a client pass flag. Review stored atomically with the card; duplicate retry must match it. Browser clears attestations when fields are edited. New disposable schema only; no migration executed.
- Other dosage forms or units explicitly take a manual review path. This is not clinical validation: staff can enter wrong source, formulation, weight, free-text instructions or select another mode. No clinical database or dose limits introduced, no claim of verifying age/renal suitability or source validity. Review data is not returned in family workspace. Browser and unit tests cover tenfold mismatch, no card on failure, re-attestation and replacement card review. Fresh CI required. Before any patient use, structured instructions, independent review and validated clinical evidence remain blocking.

## Stabilization of review-v1
Baseline 91ade53: Android APK and emulator passed (46267070536). Web typecheck failed TS6133/TS2352 (46267070517); private browser test timed out locating issuance form (46267070534). Removed unused import, narrowed event target with DOM instanceof and assigned a stable case-form test ID. Browser test checks all five attestations clear after editing, with original mismatch and successful issuance assertions retained. Fresh CI required; no release or schema change.
