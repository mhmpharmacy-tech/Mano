# Path-aware CI rollout

Status: proposed; no existing checks disabled. Owner-approved objective: accelerate image-only merges without weakening clinical or privacy safeguards.

## Required rollout gates

1. Inventory current branch rules and Liara automatic deployment settings. Do not remove required checks until their replacements have passed on representative PRs.
2. Keep a stable always-running required gate. Classify changes against the current base, including deletions and renames; unknown paths, mixed changes, workflow changes and classification failures require full CI. Never treat all public/ or catalog data as image-only.
3. Image-only eligibility is restricted to verified package-image binaries and strictly validated image-only metadata. Require decoding, hashes, path integrity, catalog identity, exclusion and publication checks; any clinical field change requires full clinical validation.
4. Preserve all existing clinical, authentication, privacy, security, database and Android tests for relevant changes. Run comprehensive validation on main and nightly; retain full pre-merge validation until deployment is independently gated.
5. Verify Liara deploys only an explicitly validated SHA or artifact, not arbitrary main pushes. Failed or missing validation must prevent deployment. Keep prior healthy release available. If this cannot be established, do not relax pre-merge tests.
6. Enable auto-merge only after the required gate and existing applicable checks succeed. Never bypass branch protection.

## Acceptance

Exercise image-only, mixed, clinical, workflow, rename, deletion and failed-classifier PRs; verify no skipped required check remains pending and no failed validation can deploy. Measure CI duration before and after. This document alone does not activate the policy.
