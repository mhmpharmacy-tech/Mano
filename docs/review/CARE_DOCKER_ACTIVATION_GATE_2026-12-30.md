# Care Docker activation gate — operator handoff (2026-12-30)

Goal: keep the current public app healthy, replace dependence on the managed database's unavailable TLS with authenticated PostgreSQL TLS in the existing isolated Docker app, then enable approved family, pharmacist and owner flows separately. This is a gate/checklist, **not an authorization to expose real records**. No second paid service or DNS change is required to continue the existing isolated candidate evaluation.

## Already verified; do not repeat these disposable tests merely to advance a checklist

- Main 927a2a523af46727444e709e8d7f55be4cfec97b includes #1191 and the public release manifest matched that SHA. This does not certify private Care runtime.
- Candidate 6bbe83b7e9fca6d46ce42680019642231448920e: [Docker and migration CI](https://github.com/mhmpharmacy-tech/Mano/actions/runs/52716714693), [web CI](https://github.com/mhmpharmacy-tech/Mano/actions/runs/52716714673) passed. This is disposable PG18, not a production database.
- A separate isolated provider canary preserved a synthetic record on its mounted disk after PostgreSQL restart. Actual Node client reached it over strict CA/hostname validation and unauthorised login was denied. An isolated logical restore reproduced that record; no successful approved runtime SQL session or live accounts were established. Do not copy the disposable cert/key or record to a production cluster.

## One-pass cutover sequence (only after the prerequisite to each step is verified)

| Stage | Required evidence before moving forward |
|---|---|
| 1. Provider | Independently protected runtime secret material; restricted private ingress and actual stable source identity; single writer; persistent disk; backup/restore capability. Check service already exists, no public DB port and no added cost. |
| 2. Database | Deploy the pinned candidate only into an isolated synthetic environment, using reviewed secret mounts and approved source restrictions in [candidate README](../../infra/care-postgres-candidate/README.md). Never reuse canary CA or credentials. Verify the TLS hostname and CA, authorized dedicated app/worker connections, denial of wrong credentials/CA/host/source/plaintext, and durable restart. No live data. |
| 3. Schema and roles | Follow [operations](../../independent-backend/care/OPERATIONS.md). For a clean disposable DB, schema.sql → family-password.sql → family-self-signup.sql → notice-outbox.sql → notice-worker.sql → notice-card-link.sql have passed PG18 CI. Complete other required owner/auth migrations per OPERATIONS.md and independently review grants and installation audit before any actual operation. Use separately provisioned app, owner and notice-worker identities; owner URL must never enter web runtime. Never blindly replay a migration on an existing schema or restored database. |
| 4. Recovery | Independently prove encrypted backup with separate failure boundary, restore to isolated target with runtime NOLOGIN, quarantine all historical authentication and consent artifacts, reconcile staff/guardian/recall/deletion changes after snapshot and verify clinical integrity. Record measured recovery time/point. Never restore over the running service. |
| 5. Private Care runtime | Obtain provider-confirmed exact edge peer addresses and HTTPS origin. Keep current public build intact and rollback available. With a reviewed, isolated runtime, run the read-only `connection-preflight.mjs` with `MANO_CARE_PREFLIGHT_READONLY=true`, verified TLS CA and restricted runtime DB URL in the protected environment; expect all booleans true, including databaseTls. No query/body/sensitive values in logs. |
| 6. Identity and email | Owner sets strong credentials and TOTP privately. Approval/suspension of staff stays owner-only. Verify guardian identity and consent separately from email possession. Prove family signup and persistence after logout and re-login with authorized synthetic identities; prove wrong-code/replay and cross-family access denial. Verify consented direct-card email with a dedicated sender restricted worker, the authorized test inbox, actual link/login, family isolation, replacement/withdrawal and staff denial. No health data or bearer tokens in emails. |
| 7. Release | Obtain independent privacy/security and clinical approval plus real-device synthetic workflow evidence. Record exact deployed SHA, database backup/recovery checkpoints and all required checks. Only then enable the narrowly scoped flags for approved roles. Keep unauthorized family/clinical capabilities closed. |

The provider's ordinary HTTPS edge is not a substitute for verified database transport. A review-only plaintext exception is not a production configuration. The candidate's synthetic-only startup guard must be retained until reviewed production configuration is separately approved and verified.

## Rollback and verification

Keep the existing public release serving. If private preflight, owner identity, email, or data isolation fails, disable the affected Care route and worker/feature flags, stop pending notices without losing records, retain audit evidence, and restore only to a separate authorized target following the quarantine/reconciliation procedure. Do not delete clinical history or reset credentials from backup. Confirm public health independently of Care readiness.

A pending provider answer, a green synthetic CI, an SMTP accepted receipt, an apparently healthy public page, or a code merge cannot be substituted for completion of stages 1–7. Avoid new charges and do not send secrets to GitHub or chat.

## Fresh volume startup and rollback

A provider trial failed to create the PostgreSQL 18 directory because the mount root was not writable by the database user. The previous synthetic restart test had pre-created the directory. [Fresh-volume CI](https://github.com/mhmpharmacy-tech/Mano/actions/runs/52730115880) exercised the updated entrypoint with a root-owned 0755 mount, including authenticated restart and isolated restore.

- Confirm the persistent volume, separate protected secret mount, and absence of a competing writer before starting the candidate. Keep the existing cluster and backup intact.
- The entrypoint creates only missing version and data directories, refuses symlinks and checks ownership and write access as postgres. It requires bootstrap permission to create missing directories. If the provider forces an unprivileged user on a non-writable mount, stop and request provider provisioning of those exact directories. Never use recursive permission changes on the mounted disk.
- After any rollback, verify the mounted paths again. A passing temporary canary cannot attest the long-running database. Require a new restricted Care connection preflight and a successful isolated recovery before switching the application.
