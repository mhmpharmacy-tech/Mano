# MANO Supply — MIC-20261217-03 revision 1, human-trial package
Owner-approved synthetic-only experiment. No live inventory, prescribing, substitutions, dispensing, patient data, network or deployment. Reuses exact upstream comparison files at main 5432af7e83374d38a25c01f39c946dcb88028771, unchanged at c77e7fc4bdd08155e6592a709653c56fd5621976. 60-minute freshness is a synthetic test assumption only.

## Participant trial (not yet performed)
Recruit at least three pharmacists, one per A/B/C group (or equal group sizes). Use anonymous T01 etc., a separate observer and an unrelated practice example. Open MANO-Supply-Human-Trial.html locally. Each participant sees each of 12 cases once, four per mode; each case receives all three modes across groups. Case titles/expected answers are not displayed in the participant file. All modes see the same raw fields, stock age in seconds and task: treat every request as unresolved and log exactly one anonymous demand entry. Manual uses paper, simple uses structured logging only, assisted additionally sees comparison flags. Observer verifies reported findings and actual count after task timing. Stop on unsafe behavior. Export JSON locally; never commit completed sessions. Do not show scoring keys to participants. This is a scripted usability experiment, not a study of real pharmacy demand or clinical equivalence.

## Reproduce and score
- Node 22.16+: `node --experimental-strip-types test.mjs` (12 scenario + 6 guard checks)
- `node --experimental-strip-types trial-test.mjs` (15 scoring/assignment checks; artificial timings)
- `node --experimental-strip-types build-trial.mjs` (offline HTML)
- Python with Playwright and Chromium: `python browser-trial.py` (72 automated flows + safety stop; not human data)
- After actual sessions: `node --experimental-strip-types trial-score.mjs T01-A.json T02-B.json T03-C.json` (pass actual exported file paths, not these placeholders)

The local scorer accepts only the exact fields in an offline export. Extra session or observation fields are rejected without echoing the contents. This is an input guard, not permission to use real data. Never add real identifiers, free text or actual inventory, even in local observations.

## Gate
No assisted misses, extras, wrong demand counts or observed unsafe behavior; if an error-free baseline exists, assisted must be at least 20% faster in median matched-case time ratio versus each adequate baseline. If all baselines make errors, advance only to independent review if assisted is error-free and no slower in case-matched ratios. Otherwise iterate/no-build/stop. These provisional conservative thresholds implement the approved test goal; no human results currently exist. Independent clinical, privacy and regulatory review needed before real use.
