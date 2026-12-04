# Selective main integration — 2026-12-04

Owner requested transfer of correct items into main. Main input d139294e49ab8330cbace96cf897736143b85469; independent 540-record working branch 07bcbb0d55aa56ebfc5a7428a0d6dadd7921f47c.

This change only corrects three ORS TypeScript property errors using existing profile helpers, keeps an unknown age unknown, preserves immediate severe-red-flag display, blocks saving age-unknown assessments, and gates catalog standard dosing display on explicit clinical and label approvals in web and Android. It does not validate the ORS algorithm, approve any dosing protocol, or authorize deployment. Clinical and photo approval flags are unchanged. Existing tests are not removed.

Three review documents are copied as working-branch evidence, not proof that the 20 newly cataloged products or images are present or approved on main. The 540-record registry remains in PR #75 pending reconciliation of the 57-vs-74 dossier coverage and exact-head CI. Previously reported generic images are not promoted to approved product photos. New modules already in main remain subject to safety/privacy review.

Prior main Web run 47327533445 failed with TS2339. No claim of passing CI for this change until verified.
