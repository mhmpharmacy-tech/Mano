# MANO guarded branch retirement — RG-015

Owner authorization is recorded in issue #650, RG-014. The fixed manifest contains 272 ancestor candidates and 18 content-equivalent candidates, with their audited SHA values. These are **candidates**, not unconditional deletion targets.

## Manual operation only

After reviewing and merging the tooling PR, open the repository Actions tab and select **MANO guarded branch retirement** on main. Run once with `apply=false` (default). Review the retirement-plan.json artifact. Verify external scheduled tasks, Liara/deployment configuration, team dependencies and archive retention before proceeding; these external dependencies cannot be inferred from GitHub alone.

For equivalent branches with distinct commit histories, download the verified full Git bundle from the preview and retain it in durable authorized storage. Do not enable `include_equivalent` for deletion until that backup is confirmed. GitHub workflow artifacts expire after 30 days; they are not a permanent archive.

Start with `apply=true`, `external_dependencies_verified=true` and `max_deletions=25`, leaving equivalent branches disabled unless their backup is preserved. Re-run as needed; maximum 290 candidates per run. Protected, active, referenced, changed-tip and non-equivalent branches are skipped. If a dependency API fails or main moves, the run stops. All mutations use normal GitHub repository permissions and rules; no protection bypass.

The local equivalent, from an authenticated full clone of the exact repository, is:

```sh
python3 scripts/governance/retire-audited-branches.py
```

Use the manual workflow for actual deletion unless local origin and permissions have independently been verified.

## Recovery

For an ancestor branch, recreate its ref at the exact manifest SHA from the retained main history. For a content-equivalent branch, use the permanently retained verified bundle to retrieve its original commit and recreate the branch. Never rewrite main or delete release/backup refs as part of this procedure.

The exact lease primitive was tested on a disposable local Git repository: stale lease rejected; current lease deleted only the designated ref; main remained intact. This is not an end-to-end GitHub workflow run or proof of deletion permissions.

No image approvals, clinical decisions, deployment, runtime code or patient data are changed by this workflow.
