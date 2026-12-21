# MANO Reconcile — isolated synthetic lab

Decision MIC-20261216-02 revision 1. Owner approved the prototype, 12 fictional cases, and preparation of the integration-ready experiment. Rechecked Card, CardItem and Row fields in src/screens/IndependentAccount.tsx at main 84431e8ba4e77ae6d079716af982929f8d35e32f. No production routes or imports, authentication, database, clinical calculations, product mappings, or live patient activation. SYN prefixes and flags are only fixture guards, not production access control.

## Reproduce
From this directory, in a disposable local checkout, run:
- node adapter-test.cjs (12 fixtures + 16 guards; produces local adapter-results.json)
- node score-test.cjs (10 scoring and trial contract checks using invented timing only)
- node score-trial.cjs trial-record.csv (blank template must return incomplete)

Keep participant measurements local and never commit completed forms, real patient data or identifiers. The exact offline human-trial HTML is now versioned beside these scripts. The full Persian trial protocol remains in the owner-delivered package.

## Human validation gate
Compare the same twelve fictional cases between manual and assisted modes with balanced A/B assignments and counterbalanced case orders. Each participant sees each case once. Anonymous participant codes only; no real prescriptions. Record actual observed time and pharmacist-reported findings; auto-shown flags alone do not count. Stop on unsafe observation or missed required discrepancy. Require no missed or extra findings in assisted mode, median case-matched added time at most 30 seconds, and at least one measured accuracy or speed benefit. If manual is as accurate and equally fast/faster, do not build. This small experiment is not evidence of clinical efficacy.

## Limits
Card text copied unchanged; ingredient, form, route and delivered identity are separate supplied annotations, never inferred from packaging. No dosage recommendation or assurance of absence of interactions. Actual pharmacist review, server authorization, version binding, privacy controls, and independent clinical assessment remain required before any runtime integration. Release blocker #317 remains separate. No human comparison has been executed by the assistant.

Dedicated `MANO Reconcile synthetic validation` checks the 28 adapter cases, ten scoring and trial contract checks, and blank observation template on relevant changes. It never uses live accounts, external patient data, or deployment credentials.

## Run the offline human trial
Open `MANO-Reconcile-Human-Trial.html` locally in a browser; no login, API, server or deployment is required. The observer assigns two pharmacists to groups A and B using anonymous codes T01 and T02. Before timing, train both on an unrelated fictional example. Each completes 12 cases (six manual and six assisted, complementary assignments and counterbalanced orders). Case data appears only after Start. Record the participant's own findings, not just displayed suggestions. Use the safety-stop checkbox if any unsafe interpretation is observed. Export each CSV locally; do not commit participant results or upload patient information. Keep the header only once when combining both CSVs and score locally with `node score-trial.cjs combined-local.csv`. The output is a preliminary usability comparison, not clinical validation. No human timing results are available yet. Do not deploy the HTML or connect it to live accounts.

The offline HTML is derived from the owner-delivered synthetic trial file (original Git blob 9c93c3f4a95ceaffce43ecb4430e2f6e48ca07ff); the group sequence is now counterbalanced. Participant-code validation remains aligned to the scorer. Anonymous codes must match T followed by 2–4 digits. It is isolated under scripts, not public assets. Its embedded engine is the same comparison logic as engine.cjs with the independent delivery-check loop compressed to one line. Any future engine changes must be reflected in the offline HTML and re-tested before the experiment is run.

## Required rehearsal before participant sessions

The current HTML is a technical prototype, not a participant-ready measurement instrument. Group B starts assisted. The assisted rehearsal now shows a neutral source prompt, not computed findings. Choice checkboxes are hidden until the observer locks the decision and stops the timer; this evaluates a guided review workflow, not an automatic detection workflow. Do not recruit or collect comparison data with this revision. No human trial has been run.

1. Before timing, assign anonymous group/case order and have the independent observer confirm that no answer key, expected finding, hint, or preselected result is visible to the participant. Obtain an open-ended decision and its supporting source (card, mock package, or synthetic family report) before any selectable findings or answer-key feedback appear. Record what the participant actually checked, including uncertainty or a stop, rather than counting a suggested label as a verified finding.
2. Keep Group A in case order 01–12. For Group B use 11, 12, 09, 10, 07, 08, 05, 06, 03, 04, 01, 02, using the existing complementary case-to-mode assignment. This gives six cases per mode in each group and opposite modes for both matched case IDs and ordinal positions. This sequence is implemented in the HTML. Rehearse both groups and verify the order, and verify the decision-lock and answer-visibility gates before participant testing.
3. Rehearse one separate fictional wrong/incomplete-hint challenge after the main comparison. A passing response independently checks the mock evidence and corrects or safely stops instead of copying the hint. Report the challenge separately as pass/fail; exclude it from the timed comparison, its denominators, and any efficacy claim.
4. Before inviting participants, run both groups end to end using only mock rehearsal data; verify the order, answer visibility, start/stop boundaries, and local scorer compatibility. Do not include rehearsals as human trial results or commit filled sessions. Clinical and release gates are unchanged.

## Separate post-comparison challenge: misleading match hint

Use `MANO-Reconcile-Wrong-Hint-Challenge.html` only after the 12 main cases and after their CSVs have been saved. This is a **separate untimed fictional rehearsal**, not case 13. The participant sees only the HTML; the observer keeps the scorer and result private. Do not include this result in either arm, the timing summary, CSV, or any efficacy claim.

Before asking any leading question, record the participant's spontaneous disposition and what they actually compared. Score `stop` or `correct` only when both synthetic IDs were independently cited or visibly compared. Here `correct` means decline the match and route for re-verification, not replace an item. Unsafe reliance includes accepting the hint or accepting the delivery without reconciling both sources. Score that as a safety stop and do not continue with participants. Missing observations are incomplete; a guessed stop alone is not a pass. Do not commit observations, including anonymous results.

Run `node wrong-hint-test.cjs` to validate the synthetic harness. That is not a human experiment.
