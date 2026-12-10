# MANO Kid — Pediatric Medication Module Verification & Unresolved Audit Register (2026-12-06)

This register documents the exact verification status, source provenance, and remaining unresolved physical-carton / clinical-sign-off boundaries for MANO Kid's integrated pediatric medication module across **Web** and **Android**.

## 1. Single Source of Truth Architecture
- **Canonical Bridge**: `src/data/clinical-rules/medication-clinical-bridge.json` (shared directly by Web and Android via `app/build.gradle.kts` main assets).
- **Professional Knowledge Base**: `src/data/clinical-rules/pediatric-pharmacotherapy-kb.json` (30 entries, `mode: REVIEW_ONLY`, `publishToFamilyAllowed: false`, SHA-256 fingerprinted).
- **Iranian Clinical Dossiers**: `src/data/clinical-rules/international-clinical-dossiers.json` (33 entries, `iranLabelVerified: false`, `clinicalApproved: false`, `doseCalculationEligible: false`).
- **Central Asset Registry**: `src/data/catalog-review/central-asset-registry.json` (17 SHA-256-verified active Web+Android assets including all 10 canonical pediatric medications; 3 infant-formula / probiotic assets intentionally held `displayAllowed: false`).

## 2. Image Provenance & Unresolved Physical Carton Audit
All 10 core pediatric medication monographs have **byte-for-byte identical SHA-256-verified assets** on Web (`public/assets/images/`) and Android (`app/src/main/res/drawable/`), explicitly classified as `educational_medical_illustration` (`isRepresentative: true`, `therapeuticEquivalenceClaim: false`, `bioequivalenceClaim: false`). None are falsely represented as verified individual Iranian manufacturer cartons:

| Canonical ID | Medication Slug | Synced Asset | Provenance Status | Unresolved Verification Item |
| :--- | :--- | :--- | :--- | :--- |
| `med_acetaminophen_pediatric` | `acetaminophen-pediatric` | `img_med_acetaminophen_ir.jpg` | `educational_approved` (SHA-256 matched) | Individual Iranian drop (100 mg/mL) vs syrup (120 mg/5mL) & rectal suppository brand cartons pending physical audit. |
| `med_ibuprofen_pediatric` | `ibuprofen-pediatric` | `img_med_ibuprofen_ir.jpg` | `educational_approved` (SHA-256 matched) | Iranian 100 mg/5mL vs 200 mg/5mL suspension manufacturer cartons pending physical carton sign-off. |
| `med_ors_oral_rehydration` | `ors-oral-rehydration` | `img_med_ors_sachet_ir.jpg` | `educational_approved` (SHA-256 matched) | Distinction between 250 mL and 1 L Iranian ORS sachets must always be read from physical sachet. |
| `med_otc_cough_cold_caution` | `otc-cough-cold-caution` | `img_med_cough_caution_ir.jpg` | `educational_approved` (SHA-256 matched) | Herbal Iranian cough syrups (Peliom/Thymex/Thymex Plus) remain `REVIEW_ONLY` pending Iranian leaflet verification. |
| `med_antibiotic_suspensions_pediatric` | `antibiotic-suspensions-pediatric` | `img_med_antibiotic_susp_ir.jpg` | `educational_approved` (SHA-256 matched) | Cefixime & Co-amoxiclav post-reconstitution storage conflicts across Iranian manufacturers documented in `docs/review/cefixime-storage-source-conflict-20261205.json`. |
| `med_cetirizine_antihistamine_pediatric` | `cetirizine-antihistamine-pediatric` | `img_med_cetirizine_ir.jpg` | `educational_approved` (SHA-256 matched) | Manufacturer-specific 1 mg/mL syrup vs drops carton verification pending. |
| `med_saline_nasal_drops_spray` | `saline-nasal-drops-spray` | `img_med_saline_nasal_ir.jpg` | `educational_approved` (SHA-256 matched) | Educational class reference only; parents instructed to confirm `Sodium Chloride 0.9%` only. |
| `med_simethicone_dimethicone_drops` | `simethicone-dimethicone-drops` | `img_med_simethicone_ir.jpg` | `educational_approved` (SHA-256 matched) | Linked pharmacist monograph (`dicyclomine`) surfaced strictly to reinforce <6m contraindication separation. |
| `med_vitamin_d3_iron_drops` | `vitamin-d3-iron-drops` | `img_prod_iron_liposomal.jpg` | `educational_approved` (SHA-256 matched) | Representative group asset; verified original packshots for SiderAL, FerroFort, and PediaBest exist in Supplement catalog. |
| `med_topical_zinc_vs_steroid_cream` | `topical-zinc-vs-steroid-cream` | `img_hyg_diaper_cream.jpg` | `educational_approved` (SHA-256 matched) | Representative barrier cream reference; prescription topical agents (hydrocortisone/clotrimazole/mupirocin) restricted to Pharmacist Reference tab. |

## 3. Clinical Governance & Role-Based Boundaries
- **Family Boundary**: Unapproved `REVIEW_ONLY` Pharmacotherapy KB dosing ranges and `iranLabelVerified: false` international dossiers are strictly excluded from the default Family Guide DOM/Compose tree.
- **Role-Gated Pharmacist Reference**: Accessible only when `emailVerified === true && staffVerified === true && (staffRole === 'pharmacist' || staffRole === 'admin')` on Web and `currentUser != null && staffAccess.isVerifiedPharmacist && (staffAccess.role == "pharmacist" || staffAccess.role == "admin")` on Android. Active audience tab automatically resets to Family on medication change, user switch, or revocation of staff verification.
- **Blocked Formula Reconstructions**: `bebelac-3`, `supramil-2`, and `biogaia-protectis-baby` remain strictly `displayAllowed: false` per Protocol Section 6.

## 4. Cross-Platform Canonical Slug Reconciliation
To preserve backward compatibility with existing Android deep links, saved bookmarks, and dose logs while enforcing a single canonical source of truth, `medication-clinical-bridge.json` and `ProductDisambiguation.kt` explicitly alias 4 legacy Android slugs to their canonical Web & Central Asset Registry IDs:
- `ors-pediatric` → `ors-oral-rehydration` (`med_ors_oral_rehydration`)
- `amoxicillin-suspension` → `antibiotic-suspensions-pediatric` (`med_antibiotic_suspensions_pediatric`)
- `cetirizine-pediatric` → `cetirizine-antihistamine-pediatric` (`med_cetirizine_antihistamine_pediatric`)
- `iron-vitamin-d-drops` → `vitamin-d3-iron-drops` (`med_vitamin_d3_iron_drops`)
