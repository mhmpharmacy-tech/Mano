# CI execution evidence — 2026-12-03

Candidate inspected: d886bf1edca12b608e5715935b9516f657913cbc; base 544f0517ed65d2cdc80e152e5ab3036aa53c43d8; compare ahead 584, behind 0, 126 changed files. PR #69 open/draft, mergeable=false. This does not prove file conflicts. No exact-head push, pull_request or workflow_dispatch runs or combined statuses were returned by GitHub. The connector exposes rerun actions for existing jobs, but no workflow dispatch action. No cause for missing runs has been established; no auto-merge, new paid runner, workflow trigger expansion or deployment is authorized.

## Executed focused local tests

Node v22.16.0, isolated temporary workspace, no credentials, no network or DB. Four fetched files were reproduced byte-for-byte and checked with git hash-object:

| Path | Git blob SHA |
|---|---|
| independent-backend/care/request-policy.mjs | bc0cd5340bb63a12e8e5a455b24a85594f117488 |
| independent-backend/care/auth-limiter.mjs | feaf0bb78b4fa529ca7788a9077b215548cbc74e |
| scripts/public-build-env.ts | 4bb7cdf8d676da77411ea2e6494838329e7dbc9e |
| src/domain/publicBuildEnv.test.ts | ec8a7f85f5d27fb2ca36e0ef8fa8715ea37cf80c |

Three tests copied from the final API-security section of independent-backend/unit.test.mjs (source blob 8f66e2be6f5b557e97568ae37e00537bb2824591) into a focused standalone test with node:test and node:assert/strict imports; the entire unit file was not executed. The publicBuildEnv.test.ts file was executed in full. Command: node --experimental-strip-types --test independent-backend/focused.test.mjs src/domain/publicBuildEnv.test.ts.

TAP: tests 5; pass 5; fail 0; skipped 0; duration 188.774376 ms. Passed: origin/fetch metadata/method boundary, strict body fields, limiter quotas/capacity/expiry, public Vite key allowlist, exact server-secret reuse rejection. These are focused checks under Node 22, not the prescribed Node 24 repository CI, not an HTTP integration test, and not proof of current deployment readiness.

## Next execution sequence (existing workflows, no deployment)

1. Authorized maintainer checks repository Actions settings, organization policy, workflow availability and event delivery. Do not assume Draft status is the cause. Confirm runner quota before triggering. Do not change main just to trigger jobs.
2. In GitHub Actions, if Run workflow is available, select feature/premium-family-care-20261202 and use existing workflow_dispatch for MANO shared photo library and review, MANO Android recovery build and tests, MANO cross-platform synthetic care contract, and MANO private passkey pilot (disposable). If a workflow is not available for dispatch, investigate default-branch registration and permissions; do not bypass protection. Trigger only within the approved budget. These jobs use synthetic fixtures and must not touch production.
3. Verify each run head_sha against the candidate actually tested; distinguish pull_request synthetic merge checkout from branch HEAD. Preserve logs, artifact hashes and test results. Run required Web build/typecheck/lint/browser, Android APK/unit/emulator, PostgreSQL and Firebase emulator tests; do not consider a partial run green for other suites.
4. Resolve failures and repeat for each new candidate. The previous report's candidate changes with this documentation-only commit; no full CI evidence transfers automatically. Independently review the exact intended integration SHA. Do not merge PR #69 into main or deploy on the basis of this focused result.

No actual environment, credential, provider, Firebase, database, deployment, or main change was made.
