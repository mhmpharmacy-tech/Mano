# MANO Reconcile — isolated synthetic lab

Decision MIC-20261216-02 revision 1. Owner approved the prototype, 12 fictional cases, and preparation of the integration-ready experiment. Rechecked Card, CardItem and Row fields in src/screens/IndependentAccount.tsx at main 84431e8ba4e77ae6d079716af982929f8d35e32f. No production routes or imports, authentication, database, clinical calculations, product mappings, or live patient activation. SYN prefixes and flags are only fixture guards, not production access control.

## Reproduce
From this directory, in a disposable local checkout, run:
- node adapter-test.cjs (12 fixtures + 16 guards; produces local adapter-results.json)
- node score-test.cjs (7 scoring checks using invented timing only)
- node score-trial.cjs trial-record.csv (blank template must return incomplete)

Keep participant measurements local and never commit completed forms, real patient data or identifiers. The standalone HTML prototype and full Persian trial protocol remain in the owner-delivered Phase 2 package.

## Human validation gate
Compare the same twelve fictional cases between manual and assisted modes with balanced A/B assignments and opposite case orders. Each participant sees each case once. Anonymous participant codes only; no real prescriptions. Record actual observed time and pharmacist-reported findings; auto-shown flags alone do not count. Stop on unsafe observation or missed required discrepancy. Require no missed or extra findings in assisted mode, median case-matched added time at most 30 seconds, and at least one measured accuracy or speed benefit. If manual is as accurate and equally fast/faster, do not build. This small experiment is not evidence of clinical efficacy.

## Limits
Card text copied unchanged; ingredient, form, route and delivered identity are separate supplied annotations, never inferred from packaging. No dosage recommendation or assurance of absence of interactions. Actual pharmacist review, server authorization, version binding, privacy controls, and independent clinical assessment remain required before any runtime integration. Release blocker #317 remains separate. No human comparison has been executed by the assistant.

Dedicated `MANO Reconcile synthetic validation` checks the 28 adapter cases, seven scoring checks, and blank observation template on relevant changes. It never uses live accounts, external patient data, or deployment credentials.
