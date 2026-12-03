# MANO Kid — release decision / independent challenge checklist

Date: 2026-12-03. Evidence snapshot: 88286675e6ca71094561879ad993e66c01638894. PR #69, target main, draft, mergeable=false as returned by GitHub. This document records a static repository review, not independent sign-off, deployment approval or successful execution. Decision: NO GO for public release or real patient data. Synthetic private review only, subject to environment validation.

## Evidence inventory

- 520 unified review records; 384 in the medicine, supplement and cough groups.
- 327 linked to ingredient references: medicine 240/240, supplement 81/127, cough 6/17. Remaining 57: 50 missing structured identity, 4 formulation reconciliation, 3 source conflict. 136 records outside the three eligible groups require category-specific review; they are not included in the 85.2% coverage metric.
- 138 profiles have documented core-safety evidence review. Static inspection of catalog-to-profile active and form mappings found no mismatches. The pending queue reconciles with unlinked eligible product keys. 69 linked products lack structured strength. No profile has executable dose, verified label or clinical approval. 45 educational claims are marked not_authorized_for_release. UpToDate/Medscape comprehensive professional text access and independent clinical verification remain unproven.
- 86 unified records have a photo reference, 434 lack one; zero photoApproved, labelVerified or clinicalApproved in this registry. A reference is not necessarily a downloaded, approved or displayed image; other image libraries are not counted by this metric.
- GitHub reported no workflow runs for this exact SHA under pull_request, push or workflow_dispatch. No cause was established. Source-level inspection and added tests are not executed tests.

## Prioritized release gates

| Priority | Axis | Evidence / risk | Required exit evidence |
|---|---|---|---|
| P0 | CI | No exact-head execution record | Resolve workflow triggering; pass full Web typecheck/lint/unit/build/browser, Android unit/assemble/emulator, private passkey/PostgreSQL integration and relevant Firebase emulator suites; record run links and test the intended integration SHA |
| P0 | Clinical | Ingredient linkage does not validate label, indication, dose or interaction for a child | Independent pediatric clinical review; scope and version sources; verify local products; keep unverified data out of executable guidance; publish only explicitly approved content |
| P0 | Privacy | Independent care is synthetic; retention and erasure incomplete | Approved retention/deletion and consent policy, operational handling, audit across local, Firebase, PostgreSQL and backup data; no real patient traffic until accepted |
| P0 | Security | Auth/RLS/request guards in code; actual environment unverified; plaintext private DB exception exists | Independent tests for authorization, session races, network and secrets; verified secure transport for real data or formally assessed secure alternative; rotate exposed credentials, verify operational grants; no secret disclosure |
| P0 | Recovery | Read-only restore quarantine audit is not a successful restore | Isolated restore with encrypted backup, key custody, RPO/RTO, revocation/deletion replay, historical recall integrity and controlled reactivation |
| P0 | Integration | Draft PR targets main; mergeability false | Resolve conflicts in approved integration branch; review exact diff, exact-head tests and independent acceptance; no direct main merge or deployment under this document |
| P1 | UX | Shared brand and review notices in code, no current-device evidence | RTL screenshot QA, accessibility, family comprehension, real-device tests, verified pharmacist workflow, stale/offline and failure states |
| P1 | Catalog | 57 eligible links unresolved and 136 outside scope; image rights/identity unresolved | Reconcile exact strengths, formulations and source conflicts; distinguish photo references from approved assets; scope excluded categories |
| P1 | Operations / commercial | No observed adoption, costs, conversion or actual pharmacist time savings | Synthetic usability drill, then authorized pilot with measured workflow outcomes; approved support/incident process and documented go/no-go |

## Evidence sources in this repository
- docs/review/clinical-coverage-reconciliation-20261203.json
- docs/review/profile-evidence-acceptance-20261203.json
- docs/review/clinical-publication-authorizations-20261203.json
- src/data/clinical-rules/unified-product-review.json
- src/data/clinical-rules/ingredient-clinical-review.json
- src/domain/ingredientClinicalReview.ts
- independent-backend/care/OPERATIONS.md
- independent-backend/care/installation-audit.sql
- independent-backend/care/restore-quarantine-audit.sql
- independent-backend/care/README.md
- independent-backend/care/pilot.test.mjs
- src/screens/IndependentAccount.tsx
- .github/workflows/mano-cross-platform-care.yml
- .github/workflows/mano-private-passkey-pilot.yml
- docs/PREMIUM_FAMILY_CARE_EXPANSION_2026-12-02.md

Do not interpret this report as approval of public release, medical advice, destructive migration, new cost, main modification, Firebase removal or Liara configuration change. Update evidence and reassess for each new candidate SHA.
