# MANO Kid — private review release gates

This is a synthetic-only review, not production. No public ingress, clinical use, Firebase deletion, or main merge.

## Evidence
- Baseline 7d5787ca: Kotlin HTTP care loop and verified PostgreSQL TLS passed (46157188814); private React browser run failed with a generic error. Web and Kotlin validation passed (46157188799, 46157188805).
- 2b80ea3d: explicit production React environment in the isolated bundle, project-root resolution, and bounded diagnostic phase names. The fixed revision and follow-up 06de9c03 passed all CI jobs (46157575096, 46157575101, 46157575097). Do not waive the UI gate for later revisions.

## Private test sequence
1. Verify all CI jobs for the exact selected commit. Verify PostgreSQL care-card schema, care events, RLS, cross-pharmacy denial, consent revocation, Kotlin, and actual React buttons. Do not substitute an older green commit for current evidence.
2. On a dedicated synthetic execution environment only, use the existing liara-integration-check.mjs read-only check with the matching commit files and runtime role. Default verify-full. Explicit private-test is permitted only for synthetic data on the isolated private network. Never use real patient data in this mode. The check starts temporary loopback listeners and closes them. No deployment or database migration.
3. Before applying care-loop.sql, back up the dedicated synthetic database and verify restore, check that the schema owner (not mano_stage_app) runs the one-time migration, and review that the new tables/functions match the selected commit. Keep MANO_STAGE_CARE_ENABLED=false until verified. Do not apply schema.sql again to an existing database.
4. Only after provider confirmation of a TLS-capable endpoint, verified hostname and trusted CA, test actual Liara TLS with verify-full; do not expose PostgreSQL to the Internet as a workaround. Rotate any previously exposed admin credentials. Keep credentials out of the repository and client bundles.
5. Real account onboarding requires approved SMS provider credentials, registered sender/template, explicit identity proofing for pharmacists, abuse limits and reviewed account recovery. Existing demo OTP is not real registration. No SMS network calls in CI.
6. The React workspace is a private review component and Kotlin is a JVM-tested adapter. Real app screen wiring and full APK/device validation remain open. Do not claim that a synthetic browser run proves the live app works.
7. Rollback: leave the live application unchanged. Disable the care feature, stop the private process, revoke synthetic sessions, and preserve the synthetic database for investigation. Do not delete or migrate real records.

## Provider support question (Persian)
سلام. برای PostgreSQL مدیریت‌شده mano-db روی شبکه خصوصی، آیا TLS با اعتبارسنجی کامل گواهی و نام میزبان (verify-full) پشتیبانی می‌شود؟ در آزمون SSLRequest قبلی پاسخ عدم پشتیبانی دریافت شد. لطفاً روش رسمی فعال‌سازی TLS، نام میزبان معتبر، CA مورد اعتماد، نیاز به ری‌استارت یا تغییر پلن و هزینه احتمالی را اعلام کنید. بدون تأیید قبلی هیچ تغییر یا هزینه‌ای اعمال نشود. دیتابیس نباید عمومی شود.

## Operator visual review
The CI-only browser harness now uses the existing MANO stylesheet and a 390 × 844 RTL viewport. After the real synthetic flow succeeds, CI saves five screenshots and a sanitized result.json into a seven-day GitHub Actions artifact named mano-synthetic-care-review. No database dumps, session tokens, cookies, real identities or secrets in that artifact. Screenshots are review evidence, not a live or downloadable app. The public build remains unchanged. This change itself requires a fresh green CI run.

## Fallback when managed pgAdmin pg_dump is incompatible (synthetic only)
The operator reported PostgreSQL 18.7 vs pg_dump 17.5, missing v18 binaries, unavailable plan backup, and noexec /tmp plus read-only app filesystem. Do not bypass platform restrictions. The Node fallback uses the already supported Node runtime and pg dependency; no extra service or public endpoint.
- synthetic-db-backup.mjs reads the exact known v1/v2 synthetic tables and columns in a repeatable-read read-only transaction; excludes sessions and OTP challenges deliberately. Encrypted output uses scrypt-derived AES-256-GCM, random salt/nonce, authenticated format, no overwrites, private file mode. It is a bounded data snapshot, not a full PostgreSQL backup (no DDL/roles/sequence state/PITR). The matching reviewed SQL in this commit provides the schema.
- CLI backup is hard-coded to mano-db / mano_stage with MANO_BACKUP_OWNER (defaults to root; must own the schema); never use application role or root in app config. A 28P01 during database snapshot is a PostgreSQL login rejection. Confirm the exact database username in Liara and inject its current password as PGPASSWORD. The backup passphrase encrypts the file separately. Rotate exposed operator credentials before use. Private-test is exclusively synthetic. Prefer verify-full when the provider supports it.
- Rehearsal is hard-coded to a separately provisioned empty mano_stage_restore_check database, with matching schema and owner. Inserts and comparisons are rolled back; no restore to the source, no durable import, no auth state restored. CI verifies v1 and v2 rehearsal and tamper rejection. Real Liara rehearsal still required.
- Keep an independently retained encrypted copy outside the ephemeral container, verify its SHA256 and passphrase separately, and do not place secrets or backups in GitHub or chat. /tmp is not durable. Do not apply care-loop.sql until independent retention and restore rehearsal are confirmed. Production requires standard managed backup/TLS and an approved recovery plan.
