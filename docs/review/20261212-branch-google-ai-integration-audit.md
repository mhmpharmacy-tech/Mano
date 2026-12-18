# Branch integration review — 2026-12-12

Reviewed main: 03173ddcd5e70f774434da75440ae6f1b3986e8e (PR #364 merged after 8/8 checks).

## Scope
362 named refs enumerated via paginated GitHub branch listings; all open PR titles enumerated and prioritized. This is not a full diff audit of every historical ref. Compare outstanding PRs and Google AI named refs before importing changes. Main is an automatic deployment trigger per owner; do not bypass CI.

## Selective evidence transfer
Retain the exact three historical source plans from #354, #356 and #359 in documentation only. The overlapping sets (8, 33, 27) must not be added as independent coverage. V14 supersedes earlier search attempts where overlapping. URLs and hashes are candidate/provenance evidence, not approvals. Actolukast remains held; all quarantines and current catalog exclusions take precedence. No one-time acquisition workflow, expiring certificate, or image binaries imported by this change.

## Google AI Studio
- [e4a378e](https://github.com/mhmpharmacy-tech/Mano/commit/e4a378ec0061ad5baf2c7756ea33a9f872e26b1b), fix/google-ai-recovery-parity-20261205 (985ba7e), [d794a85](https://github.com/mhmpharmacy-tech/Mano/commit/d794a853d8eaf4d8248d088eeb8d0c2fe77b97c8): each 0 commits ahead of reviewed main.
- feat/aistudio-care-home-web-2026-11-24 (be5f880): 21 commits ahead, 1940 behind; legacy index/app.js/server/build tooling conflicts with current Vite React application. Do not merge wholesale.
- Existing incremental reviews dated Dec 4 document high-risk trackers, ORS, G6PD, exact dose matching and data isolation concerns. No new clinical authorization inferred. Actual AI Studio workspace not accessible here; unpushed edits not assessed.
- #29 legacy dose proposal includes unresolved references and would replace stronger current age-conflict/child-specific confirmation/administration safeguards. Do not import wholesale. #27 legacy screen changes also require compatibility with modern navigation.
- #68 encrypted one-time delivery explicitly excluded. #47 compare returns no changed files. #1/#2/#3/#4/#8/#9/#10 are old diverged proposals; no wholesale imports or closure based only on age. #345 historical quarantine remains preserved; #357/#358/#362 exact contents reconciled via #364 and closed earlier. #360 is addressed separately by #365 (CI not yet complete at audit).
- Private care profile, passkey, family isolation and data access tests remain synthetic. Real Liara database TLS, role, migrations, privacy lifecycle, backups/restore and real-device checks are not established by this audit. No account or real record created.
