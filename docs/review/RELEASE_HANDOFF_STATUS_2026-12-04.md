# MANO Kid — Integrated release handoff (2026-12-04)

## Current combined source snapshot — CI pending

- Main input: `21a5b41d57b4710f3570fa87fe703d41e6edc8cf`; PR #75 input: `66a86382ba3d6d9270beb0297cfbf483feece72b`.
- 540 catalog records: 401 ingredient-linkage eligible (243 medicine, 137 supplement, 21 cough); 327 linked and 74 pending; 139 outside that linkage scope. 138 ingredient profiles; 41 provisional storage records (subsequent PR #76 and #78 review; not leaflet-verified). No new clinical approvals, verified labels, executable doses or photo approvals.
- Three new specialty formula records added to scope audit (Althera, Comfort, Expertpro LF); AL 110 and NAN Expertpro LF are separate, non-interchangeable pending exact local labels.
- Five strict TypeScript guards from main and selenium regression fix from PR #75 preserved; existing tests retained. New governance test reconciles exact catalog keys and counts.
- Gradle wrapper and Android cleanup from main retained; binary provenance and full combined CI still require verification. Existing public AI Studio screenshot inherited from main has not been privacy-reviewed.
- The six passing workflows on the PR #75 input are historical evidence only, not proof of the combined commit. Reconstitution queue counts 37/26 below belong to the older 520-product snapshot and are not current exhaustive counts.
- No deployment, production configuration edits or main ref updates in this integration.

---

## Historical report — 520-record snapshot (superseded counts; retained for traceability)

# MANO Kid — Release Handoff & Verification Status (2026-12-04)

This document consolidates the exact engineering, cross-platform build/asset verification, and clinical governance status completed in this workspace for PR `#75` handoff. No clinical facts, Iranian package labels, storage durations, photo rights, or external GitHub/CI outcomes were fabricated.

---

## 10-Item Checklist Status Summary

| # | Checklist Item | Status | Evidence / Remaining Gate |
|---|---|---|---|
| 1 | Fix TypeScript errors without removing or weakening safety tests | **Completed (code fixed; CI `tsc` pending)** | Fixed 5 strict-TS optional-chaining narrowing sites (`assert.ok(x?.y)` -> two explicit guards) in `src/domain/clinicalCoverageReconciliation.test.ts` (lines 46–51, 137–141) and `src/domain/unifiedProductReview.test.ts` (lines 147, 300–305, 357–362). Zero assertions removed or weakened. Full `npm run lint` / `tsc --noEmit` must run in GitHub Actions where `node_modules` is installed. |
| 2 | Re-run Web & photo verification suites | **Partially verified locally; full CI required** | 42/49 `.test.ts` files (**253 tests**) + 3 `.mjs` test files (**13 tests**) + `validate-asset-registry.mjs` + all runnable Python photo/bundle verifiers PASSED. 7 `.test.ts` files, `vite build`, `playwright`, and `test_family_packshot_coverage.py` require `node_modules` / `Pillow` in GitHub Actions CI. |
| 3 | Final Android build, unit tests & asset verification | **Completed (100% verified)** | `compile_applet`, `gradle :app:testDebugUnitTest`, `gradle :app:assembleInternalReview -PmanoCareOrigin=https://care-review.invalid`, `verify-android-clinical-assets.py` (debug + internalReview APKs), and `verify-android-shared-assets.py` (internalReview APK) ALL PASSED. Disposable `app/src/internalReview` config cleaned up afterward; production `app/google-services.json`, `debug.keystore*`, and signing configs untouched. |
| 4 | Complete scientific linking of remaining eligible products | **Governance & counts reconciled; 57 pending physical Iranian labels** | Current catalog accounts for **327 linked eligible** records (`240/240` medicine, `81/127` supplement, `6/17` cough) and **57 pending eligible** records (`50` `NEEDS_STRUCTURED_IDENTITY`, `4` `NEEDS_FORMULATION_RECONCILIATION`, `3` `SOURCE_CONFLICT`). Further linking is intentionally blocked until physical Iranian cartons/leaflets are inspected and independently authorized. |
| 5 | Classify scientific scope of remaining non-eligible records | **Completed & test-verified** | All **136 non-eligible** records (`formula: 29`, `special_formula: 17`, `special_nutrition: 2`, `food: 25`, `skin_care: 18`, `baby_cleanser: 12`, `sun_care: 8`, `appetite_growth: 7`, `diaper_care: 7`, `oral_care: 5`, `colic_support: 4`, `teething: 2`) are formally classified into 6 governance tracks in `docs/review/non-eligible-catalog-scope-review-20261204.json` and cross-checked by `src/domain/nonEligibleCatalogScopeReview.test.ts` (`327 + 57 + 136 = 520` total catalog records). Flagged 7 legacy specialty formulas still in `group: "formula"` and 4 `skin_care` `SOURCE_CONFLICT` records. |
| 6 | Resolve Fefol Kids composition conflict & Asmavit identity | **Documented & blocked pending physical cartons** | **Fefol Kids** (`base:intrapharm-fefol-kids`): pictured carton shows `7 mg / 1 mL` while secondary references cite `14 mg` without a verified volume denominator (`strength: null` preserved). **Asmavit** (`family:asmavit-vitabiotics`): listed under `cough` in market intake, NOT an asthma therapy; retail composition table conflicts on zinc and omits volume denominator (`NEEDS_STRUCTURED_IDENTITY` preserved). |
| 7 | Reconcile AL 110 vs NAN LF formulation | **Documented & blocked against unsafe merge** | `base:nan-al110` exists (`group: "formula"`, flagged for specialty-formula reclassification); no `NAN LF` SKU exists in the catalog. `mergeOrSubstitutionAuthorized: false` enforced; lactose-free is explicitly not CMPA-safe. Requires side-by-side Iranian tin inspection. |
| 8 | Complete storage & reconstitution conditions from Iranian versions | **Audited & gated pending Iranian leaflets** | `catalog-storage-brand-review.json` holds `30` provisional entries (`0` Iranian-leaflet-verified). Among `37` reconstitution SKUs, `26` still lack an Iranian manufacturer leaflet/carton check. Provisional values remain non-authoritative until verified. |
| 9 | Audit pediatric age-restriction gates for specialty products | **Audited & test-verified** | `103/138` ingredient profiles carry explicit pediatric age warnings; `1` unresolved age conflict remains blocked (`family:arta-baby-synbiotic-30`, >12y vs infant); `6` sleep/nighttime products remain blocked; non-eligible high-risk age gates tracked (`2` honey <12m botulism, `7` growing-up milks, `26` specialty formulas/FSMP, `10` sunscreens <6m, `6` teething/colic, `7` appetite/growth, `5` oral care). |
| 10 | Merge PR `#75` after CI passes | **Pending external GitHub Actions & PR review** | No GitHub remote or PR merge access exists in this environment. `main`, Liara deployment files, and Firebase production configs were not modified. |

---

## Executed Verification Evidence

### TypeScript & Node Test Suites
- **Targeted & Domain Tests (`node --test` with JSON import hook)**:
  - `42/49` `.test.ts` files (**253 tests**) PASSED with **0 failures**, including:
    - `src/domain/clinicalCoverageReconciliation.test.ts`
    - `src/domain/unifiedProductReview.test.ts`
    - `src/domain/nonEligibleCatalogScopeReview.test.ts`
  - `tests/devilsAdvocate.test.mjs`, `tests/liaraDeploy.test.mjs`, `tests/pharmacotherapyAndRegistry.test.mjs`: **13/13 PASSED**.
  - `node scripts/validate-asset-registry.mjs`: **PASSED** (`7/10` active, `3` pending).
- **Skipped locally solely due to missing `node_modules` in container (must run in CI)**:
  - `server/accessPolicy.test.ts`, `server/aiGateway/gatewayService.test.ts`, `server/webRuntime.test.ts`, `src/domain/clinicalEngines.test.ts`, `src/domain/treatmentPlan.test.ts`, `src/navigation/featureCatalog.test.ts`, `src/online/online.test.ts` (`express`, `@google/genai`, `react`, `lucide-react`, `pg`, `pngjs`).
  - `tsc --noEmit`, `eslint`, `vite build`, and `playwright`.

### Python Photo & Shared Asset Verifiers
- `python3 scripts/verify-family-photo-library.py`: **PASSED** (`0 images, 0 mapped medicines`).
- `python3 scripts/test-family-photo-library.py`: **PASSED** (2 tests).
- `python3 scripts/test-android-clinical-assets.py`: **PASSED** (4 tests).
- `python3 scripts/photo-review/verify-web-photo-bundle.py production`: **PASSED**.
- `python3 scripts/photo-review/verify-web-photo-bundle.py review`: **PASSED**.
- `python3 -m unittest scripts/photo-review/test_recover_review_archive.py`: **PASSED** (4 tests).
- Skipped locally due to missing `Pillow` (`PIL`) in container (must run in CI): `scripts/photo-review/test_family_packshot_coverage.py`.

### Android Build, Unit Tests & APK Asset Integrity
- `compile_applet` (Debug build): **Build succeeded**.
- `gradle :app:testDebugUnitTest`: **BUILD SUCCESSFUL**.
- `python3 scripts/verify-android-clinical-assets.py app/build/outputs/apk/debug/app-debug.apk`: **PASSED** (`9 shared clinical assets match exact source bytes.`).
- `internalReview` CI sequence (`scripts/prepare-android-review.py` with disposable `demo-mano-local` review config + automatic cleanup):
  - `gradle :app:assembleInternalReview -PmanoCareOrigin=https://care-review.invalid`: **BUILD SUCCESSFUL**.
  - `python3 scripts/verify-android-shared-assets.py app/build/outputs/apk/internalReview/app-internalReview.apk`: **PASSED** (`Shared review assets match the source; approved photos: 1`).
  - `python3 scripts/verify-android-clinical-assets.py app/build/outputs/apk/internalReview/app-internalReview.apk`: **PASSED** (`9 shared clinical assets match exact source bytes.`).

---

## Artifacts Created / Updated in This Finalization Pass
- `src/domain/clinicalCoverageReconciliation.test.ts` — strict-TS narrowing fixes without weakening assertions.
- `src/domain/unifiedProductReview.test.ts` — strict-TS narrowing fixes without weakening assertions.
- `docs/review/non-eligible-catalog-scope-review-20261204.json` — formal governance classification of all 136 non-eligible catalog records plus Fefol Kids, Asmavit, AL 110 / NAN LF, Iranian storage status, and specialty pediatric age-restriction gates.
- `src/domain/nonEligibleCatalogScopeReview.test.ts` — automated Node test verifying all registry counts and safety invariants against live catalog/registry modules.
- `docs/review/RELEASE_HANDOFF_STATUS_2026-12-04.md` — this handoff record.

---

## Remaining Actions Outside This Environment
1. **Push branch & run GitHub Actions CI on PR `#75`**: execute full `npm ci`, `tsc --noEmit`, `eslint`, all 49 `.test.ts` files, `vite build`, `playwright`, `test_family_packshot_coverage.py` (with `Pillow`), and Android workflow before approving/merging PR `#75`.
2. **Physical Iranian Packaging & Independent Clinical Sign-Off**: collect verified Iranian carton/leaflet evidence before unlocking the 57 pending eligible links, resolving Fefol Kids (`14 mg` volume basis), Asmavit composition/reclassification, NAN AL 110 vs NAN LF comparison, `family:arta-baby-synbiotic-30` age conflict, and the 26 unverified reconstitution/storage leaflets.
