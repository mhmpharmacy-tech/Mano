# MANO catalog branch closure gate — 2027-01-01

## Consolidation
- PR #1279, branch `fix/catalog-pack-stale-flags-20270101`.
- Last audited commit: `39eef3975702b5f85f63a41d26b9485042c22137`.
- Evidence from historical branches was preserved without clinical activation.
- Aptamil FMS evidence was restored from current main to avoid losing manufacturer comparison and formulation-discrepancy hold.
- Owner-confirmed pack sizes are restricted to package metadata; they are not clinical approvals.

## Active work that must not be deleted
- PR #1276: approved visual reconstructions, source files, WebP derivatives and runtime UI.
- PR #1278: Tacril notice display changes.
- PR #1260: original owner-storage evidence archive.
- PR #1242: storage display runtime changes, clinical and UI review required.
- `images/tacril-reconstruction-20270101`: source JPG, generated PNG, public WebP and manifest. The manifest is preserved in #1279; binary files are NOT copied.
- `review/remaining-reconstructed-packshots-20270101`: image originals, WebP and runtime code; only Clomazol review evidence preserved in #1279.
- `review/tacril-source-quality-20270101`: review JSON preserved in #1279; dedicated script and workflow remain in source branch.

## Required closure sequence
1. Finish review of image originals and derivatives, verify hashes, Iranian package identity and rights; do not confuse visual approval with label or clinical approval.
2. Resolve PR #1276 and #1278 against current main with exact-head UI and image checks; preserve original images.
3. Review #1242 storage-specific runtime changes separately from #1260 review-only evidence; never infer storage after opening.
4. Wait for required GitHub Actions on #1279 to finish successfully; do not bypass branch protection. At audit time nine workflow runs for `39eef397` were queued.
5. Merge verified PRs, run final tests on the resulting main HEAD, compare historical branches to main again, then delete only branches with no unique work.

## Limits
No GitHub branch deletion operation is available through the current connector. No merge or deletion is asserted. No patient-facing clinical activation is authorized by this ledger.
