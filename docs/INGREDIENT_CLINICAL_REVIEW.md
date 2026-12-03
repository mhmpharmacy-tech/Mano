# Ingredient clinical reference review — 2026-12-03

## Current inventory and scope

The shared web/Android review-only registry contains 118 unique ingredient profiles linked to 301 of 520 product records. Preliminary screening of all 118 profiles is documented in [the clinical cross-reference audit](CLINICAL_CROSS_REFERENCE_AUDIT_2026-12-03.md); 113 profiles differ from the initial review baseline. This is an inventory and preliminary evidence-review milestone, not complete clinical validation.

Matching is by explicit product key, reported active ingredient and dosage form. 219 catalog records are not linked to an ingredient profile; this count includes records outside the medicinal/supplement review scope and is not a count of missing drug monographs. Local product strength, label, age, dose and clinical approval remain unverified. Incomplete interaction lists are explicitly identified.

## Source display and release safety

Web and Android pharmacist review interfaces expose independent deduplicated HTTPS links parsed from existing source and sourceSection fields. The original source descriptions remain visible. A link is not proof of source access or clinical approval. No automatic recommendation or dosing has been enabled.

The [publication review ledger](review/clinical-publication-authorizations-20261203.json) contains 38 educational candidates: 2 with conditional owner authorization and 36 in pending review. All 38 have releaseStatus not_authorized_for_release. Conditional authorization applies only after verification against both requested sources (UpToDate and Medscape), not to an entire product or dose. Full direct claim-specific confirmation is not established. The ledger is review documentation, not a family-facing publication feed.

## Remaining release gates

- Direct evidence review of both requested references for each candidate, resolving conflicts and documenting exact citations.
- Pharmacist clinical review and reconciliation of Iranian product labels, strengths, dosage forms and age restrictions.
- Verification of web/Android source rendering and access controls; exact-head CI and real-device checks. Added regression tests cover link deduplication and rejection of unsafe schemes or credentialed URLs. Tests are not declared passed until actual execution is recorded.
- No deployment or merge into main as part of this review.

The review-only clinical registry, product catalog and publication ledger are separate. Do not change clinicalApproved, labelVerified or dose based on preliminary screening or conditional authorization alone.
