# MANO Reconcile — isolated synthetic lab

Decision MIC-20261216-02 revision 1. Owner approved the prototype, 12 fictional cases, and preparation of the integration-ready experiment. Rechecked Card, CardItem and Row fields in src/screens/IndependentAccount.tsx at main 84431e8ba4e77ae6d079716af982929f8d35e32f. No production routes or imports, authentication, database, clinical calculations, product mappings, or live patient activation. SYN prefixes and flags are only fixture guards, not production access control.

## Reproduce
From this directory, in a disposable local checkout, run:
- node adapter-test.cjs (12 fixtures + 16 guards; produces local adapter-results.json)
- node score-test.cjs (10 scoring and trial contract checks using invented timing only)
- node score-trial.cjs trial-record.csv (blank template must return incomplete)

Keep participant measurements local and never commit completed forms, real patient data or identifiers. The exact offline human-trial HTML is now versioned beside these scripts. The full Persian trial protocol remains in the owner-delivered package.

## Human validation gate
Compare the same twelve fictional cases between manual and assisted modes with balanced A/B assignments and opposite case orders. Each participant sees each case once. Anonymous participant codes only; no real prescriptions. Record actual observed time and pharmacist-reported findings; auto-shown flags alone do not count. Stop on unsafe observation or missed required discrepancy. Require no missed or extra findings in assisted mode, median case-matched added time at most 30 seconds, and at least one measured accuracy or speed benefit. If manual is as accurate and equally fast/faster, do not build. This small experiment is not evidence of clinical efficacy.

## Limits
Card text copied unchanged; ingredient, form, route and delivered identity are separate supplied annotations, never inferred from packaging. No dosage recommendation or assurance of absence of interactions. Actual pharmacist review, server authorization, version binding, privacy controls, and independent clinical assessment remain required before any runtime integration. Release blocker #317 remains separate. No human comparison has been executed by the assistant.

Dedicated `MANO Reconcile synthetic validation` checks the 28 adapter cases, ten scoring and trial contract checks, and blank observation template on relevant changes. It never uses live accounts, external patient data, or deployment credentials.

## Run the offline human trial
Open `MANO-Reconcile-Human-Trial.html` locally in a browser; no login, API, server or deployment is required. The observer assigns two pharmacists to groups A and B using anonymous codes T01 and T02. Before timing, train both on an unrelated fictional example. Each completes 12 cases (six manual and six assisted, complementary assignments and opposite orders). Case data appears only after Start. Record the participant's own findings, not just displayed suggestions. Use the safety-stop checkbox if any unsafe interpretation is observed. Export each CSV locally; do not commit participant results or upload patient information. Keep the header only once when combining both CSVs and score locally with `node score-trial.cjs combined-local.csv`. The output is a preliminary usability comparison, not clinical validation. No human timing results are available yet. Do not deploy the HTML or connect it to live accounts.

HTML source is the owner-delivered synthetic trial file with participant-code validation aligned to the scorer (Git blob 9c93c3f4a95ceaffce43ecb4430e2f6e48ca07ff). Anonymous codes must match T followed by 2–4 digits. It is isolated under scripts, not public assets. Its embedded engine is the same comparison logic as engine.cjs with the independent delivery-check loop compressed to one line. Any future engine changes must be reflected in the offline HTML and re-tested before the experiment is run.
