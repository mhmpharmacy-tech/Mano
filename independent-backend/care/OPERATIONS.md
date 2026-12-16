# MANO Kid — operational acceptance (private, not a deployment)

The existing Liara database may be checked using the read-only installation-audit.sql in pgAdmin while connected as its owner to mano_care. Every check must be true. An error or false result is a blocker; do not blindly grant all permissions or re-run the one-time schema migration. This audit does not certify TLS, policy behavior, backups or clinical safety.

## Backup and recovery
- Confirm the provider's daily backup schedule, retention, encryption, access controls and logical database coverage. A listed backup or successful download alone does not demonstrate completeness or restorability.
- Keep a protected independent copy, with access restricted to the designated operator; no clinical backup or credential belongs in GitHub or chat.
- Ask the provider for a supported isolated restore target. Do not select restore on the running database and do not purchase a new service without authorization.
- Validate a synthetic recovery drill before actual data: compare expected tables and policies, check record and relationship integrity, verify roles and account recovery with new passkeys, revoke old sessions as appropriate, and record recovery duration and potential data loss. Confirm recoverability of encryption keys separately if used.
- Define a backup cadence and acceptable recovery point/time with the operator; daily backup alone can lose up to a day's changes. No guarantee of zero data loss.

## Live connection
- Default to authenticated TLS and keep the runtime account NOLOGIN until a reviewed connection is configured. Never place the owner URL in the web environment.
- Confirm TLS with certificate and hostname validation on the actual runtime and preserve the existing connection-preflight gate. Private network and website HTTPS are not substitutes.
- Rotate any exposed administrator credential with coordinated update of existing services. No plaintext passwords, certificates containing private keys or connection strings in public code or chat.
- Application-level encryption would require a separately designed key lifecycle, authenticated encryption, migration, backups and recovery tests. Do not claim that it substitutes for authenticated database transport.
- Release remains blocked on actual restore verification, clinical review, privacy review and real-device tests. This file authorizes no deployment or changes to the provider.

A disposable CI reconnect check now verifies committed child records and historical recall visibility through a newly created authenticated runtime connection. This is not a database restore or power-loss test.

## Explicit Liara private runtime transport exception (review only)
For the existing mano-db hostname and port 5432, the runtime can be configured with MANO_CARE_DB_TRANSPORT=liara-private and MANO_CARE_ACCEPT_UNENCRYPTED_DB=true, with MANO_CARE_DB_CA_FILE unset. The mode does not encrypt or authenticate the database connection, is not a fallback, and preserves runtime role checks. The readiness result explicitly reports databaseTls=false. Operator connections default to TLS and require their own explicit setting to use the private exception. The site still requires HTTPS and secure cookies. This exception is intended for synthetic private-network review pending privacy and security assessment; it does not certify suitability for real children's medical data. A single-label hostname does not itself prove network isolation. Confirm the provider network separately. Do not remove the pilot warning or enable real records merely because connectivity succeeds. No live configuration is modified by this change.

## Separate operator exception (review only)
For operator commands on the private mano-db:5432 endpoint, set MANO_CARE_OPERATOR_TRANSPORT=liara-private and MANO_CARE_ACCEPT_UNENCRYPTED_OPERATOR_DB=true in the separate operator environment only. Leave MANO_CARE_OPERATOR_DB_CA_FILE unset; no CA file is accepted for plaintext mode. Runtime flags do not enable operator plaintext. The operator URL must never be injected into the web application. Verify with node care/operator.mjs check-operator, which checks the actual database, schema owner or superuser and transport, and prints only booleans. The runtime can be checked with check-connection; check-tls still fails unless TLS is used. Operator actions print an explicit warning when plaintext. Use only a private authorized execution environment for synthetic tests. Administrative credentials and query contents can be exposed on an unencrypted connection, and the database server is not authenticated. This exception is not a clinical or privacy approval. Keep network exposure off, and rotate any exposed credentials before any actual operation.

The browser now distinguishes an uncertain write response from a confirmed write followed by a failed refresh. Identical retries of supported operations in the same mounted form reuse the operation ID. A disposable browser test simulates a committed child creation followed by a lost HTTP response. No persistent offline storage of clinical data is introduced; navigation/reload may discard unsent form input. Review existing records before resubmitting after navigation. This is not a guarantee of delivery or backup restoration.

## Existing Liara Node application: opt-in review deployment
Liara runs the root package build/start scripts. The default website start remains unchanged unless MANO_CARE_LIARA_REVIEW=true. The opt-in build installs the locked independent backend dependencies, requires VITE_MANO_PRIVATE_CARE=true and VITE_MANO_ONLINE_ENABLED=false, and records a build marker. The opt-in runtime listens on the existing PORT (default 3000); site HTTPS is terminated by the provider, not disabled. It refuses to start without MANO_CARE_ENABLED=true, MANO_CARE_EDGE_CONFIRMED=true, an exact HTTPS MANO_CARE_ORIGIN, and MANO_CARE_EDGE_PROXY_IPS containing actual, provider-confirmed exact peer addresses. Never guess these addresses or trust all clients. The provider must confirm it overwrites the forwarded scheme header, preserves Host, and protects internal traffic; verify actual ingress and health probe compatibility before changing the existing service. The listener rejects untrusted peers, non-HTTPS forwarded schemes and wrong hosts. The operator URL is rejected in the web environment. Keep the existing service configuration and rollback available; this branch does not deploy. The connection checks and reviewed runtime transport configuration above still apply. The mode remains synthetic review only; the user-facing pilot warning is unchanged. No migration, deletion, new service, Firebase change or live account is performed automatically.


## Isolated restore quarantine — mandatory gate before any reconnection

A restored snapshot is historical, not current authorization. It can contain credentials and sessions revoked after the snapshot, withdrawn consent, disabled pharmacy assignments, superseded cards, or records subject to deletion. Never attach a restored database to the live runtime or accept patient traffic solely because installation-audit.sql passes.

1. Restore only to an isolated authorized target; keep its runtime role NOLOGIN and close all runtime connections. Preserve the original database and evidence. Do not execute the one-time schema migration on a restored schema.
2. Run restore-quarantine-audit.sql as the isolated database owner. It returns ten booleans only. The gate expects no active runtime connections, no restored authentication artifacts, and no active restored accounts or pharmacies. False or SQL error is a blocker; the audit does not modify anything. A separately approved operator procedure is required to establish quarantine; this branch contains no destructive restore command.
3. Independently reconcile the restored snapshot against trustworthy current account, staff, consent, recall and deletion decisions made after the backup. Missing evidence is a blocker, not permission to infer consent or reactivate records. Preserve clinical history separately from access authorization. Reissue fresh invitations and enroll fresh passkeys only through an approved identity and staff-verification process. Controlled reactivation is not implemented here.
4. Independently verify encryption at rest, authenticated transport, backup key custody, retention, deletion replay, referential integrity, RPO/RTO, and the installation audit. A green quarantine audit alone cannot prove network isolation or backup correctness, nor authorize reopening; obtain independent security, clinical and privacy approval. No real restore, provider configuration, or production data deletion is authorized by this document.

The disposable integration test checks that the running synthetic runtime fails the login and connection gates, and that seeded synthetic active accounts, invitations and pharmacies fail the corresponding gates. The fully isolated positive case still requires a separate drill. This is a guard test, not a full backup restore drill.


## Browser build secret boundary

Vite configuration rejects unreviewed VITE_ names and exact reuse of configured server-side secrets in permitted public variables. The public Firebase configuration and feature flags are the only allowlisted values. This is a build guard, not a secret scanner: it does not prove that an allowed public field contains appropriate data, detect transformed secrets, inspect historical commits or validate hosted secret stores. Local .env variants and common private key/keystore files are ignored by Git and excluded from Liara uploads; already tracked files remain tracked. Keep privileged credentials outside the source tree and web container. Audit repository history and deployed bundles using approved tools; rotate any known exposed credentials through their providers before production. Do not print secret values in logs or reports. No actual credentials, provider settings or runtime environment were accessed or changed by this code change.


## Pilot API request boundary

Care endpoints accept GET and POST only, require the care marker, reject an explicitly foreign Origin or cross-site/same-site Fetch Metadata, and require the exact origin and JSON on POST. These checks complement session and authorization checks; headers are not authentication. Authentication envelopes and logout reject unexpected top-level fields. Process-local per-peer/global budgets protect all care endpoints (600/1800 per minute), readiness (60/120 per minute) and the existing authentication limit (40/400 per minute); limits are independent and applied before JSON parsing or DB access. Behind a shared proxy, the actual socket peer may be common to all users, so this pilot guard may throttle legitimate traffic. Production needs reviewed ingress/distributed limits, fairness, monitoring and load tests; no forwarded IP is trusted here. No live service configuration changed.

### Disposable CI backup and restore drill
The CI-only `care/synthetic-restore-drill.sh` runs after the synthetic browser pilot. It creates a temporary logical backup, restores it into a new PostgreSQL 18 container with networking disabled and no published port, compares counts and content digests of 11 clinical tables, checks installation grants/RLS, rejects historical active authorizations and disables them only in the disposable target. It requires all quarantine checks to pass and rechecks clinical data integrity. The archive and target are cleaned up; no data or backup artifact is uploaded. This is a synthetic logical restore test, not a production restore, backup encryption or retention validation, RPO/RTO measurement, deletion replay, or approval to reopen the service. Run only in disposable CI; never run against a live database.

## Shared Liara listener recovery — 2026-12-12

When MANO_CARE_LIARA_REVIEW=true the root launcher starts the ordinary public HTTP listener first, with the clinical AI and legacy online API disabled for review. Only /api/care requests are dispatched to the existing exact-peer/Host/HTTPS-guarded care handler, after build-marker and runtime database verification. Unavailable care returns JSON 503 and never falls through to public routes. Public health/readiness do not imply care readiness. A failed optional dependency import or invalid care configuration must not stop the already-running public listener. Build failures still fail deployment; retain the prior healthy release. Keep review flags false until verified configuration and build are ready. No guessed proxy IPs, no bypass, no production patient-data approval. Existing review-only, TLS, privacy, retention, restore and independent approval gates remain unchanged.

## Root runtime dependency packaging

Liara's root Node application must contain pg and @simplewebauthn/server in root production dependencies and its committed lockfile, with the same exact versions as independent-backend. Do not rely on a nested prebuild installation surviving provider packaging, or install modules manually in a running container. The standalone backend retains its own lockfile. A full rebuild/deploy is required; changing runtime environment variables alone cannot install dependencies or create the private review build marker. The marker and verified ingress checks remain mandatory; the shared listener remains review-only, and patient data remains prohibited until all independent production release gates are met.


### Liara build/runtime separation

Liara Node build hooks do not receive panel runtime environment variables (https://docs.liara.ir/paas/nodejs/how-tos/use-hooks/). The checked-in post-build hook explicitly produces a separate `dist-care-review` artifact using reviewed non-secret browser flags, while the normal public build remains in `dist`. No runtime flag or secret is baked into the review bundle. The runtime selects only an artifact with a valid build marker and HTML entry; it does not synthesize markers. The old explicitly built `dist` review artifact remains compatible. If the artifact is missing or invalid, the public fallback remains online and Care returns 503. The startup log contains a fixed redacted error code; no raw exception or database URL is logged. Review activation still requires the exact trusted proxy allowlist and confirmation, exact HTTPS origin and verified database role/transport/schema. The review remains synthetic only, and the absence of TLS on the database path is not a production approval. CI exercises the actual post-build hook with runtime flags absent and verifies the unchanged public artifact plus review assets and secret exclusion.


## Email invitation delivery (synthetic pilot, operator only)

Liara supports transactional mail through its HTTPS mail API (https://docs.liara.ir/email-server/how-tos/connect-via-platform/nodejs/).
Configure an existing authorized MANO-domain sender and verify provider DNS. No automatic purchase or DNS change.
Use only a separate authorized operator environment, not the public web app: `MANO_CARE_EMAIL_REVIEW_ENABLED=true`, `MANO_CARE_MAIL_SERVER_ID`, `MANO_CARE_MAIL_API_TOKEN`, `MANO_CARE_MAIL_FROM` (a registered @manokid.com or @manokid.ir address). Keep the API token in the operator secret store; if a narrowly scoped token is unavailable, do not use a broad token in the web runtime. No VITE_ secrets. Existing operator DB verification and transport policy still apply.

The operator CLI accepts `family-email` with JSON stdin fields label (demo- prefix) and email; `pharmacist-email` additionally requires pharmacyId for a synthetic pharmacy and verificationRef "SYNTHETIC-TEST". Use a dedicated test pharmacy and synthetic account, not an actual staff assignment. Operator verifies the recipient before issuance. A successful provider HTTP 201 means accepted for delivery, not delivered to the inbox. The one-time 128-bit enrollment invitation expires after 15 minutes; only its digest is stored. The CLI prints no invitation or mail credential; provider rejection/ambiguous acceptance disables the newly created account and revokes its credentials. Do not blindly retry; reconcile operator state before a new issuance. No account creation from an anonymous web request. No patient or clinical details in email. Staff Passkey authentication remains required. The default-off family password/email flow uses dedicated SMTPS credentials; see [family setup](../../docs/review/FAMILY_EMAIL_PASSWORD_SETUP_FA.md). Migration, private configuration and intentional inbox delivery checks remain necessary.


## Multi-medicine care cards (synthetic pilot)
- `MANO_CARE_MULTI_CARD_ENABLED` is default-off. Only the exact value `true` enables the issuance endpoint in the direct HTTPS and guarded Liara care hosts. Do not set it in a real-patient environment on the basis of source integration alone.
- With issuance disabled, an assigned pharmacist can review a temporary 2–8-item draft but cannot issue it. With issuance explicitly enabled for a disposable pilot, each item requires its own reference, attestation and review; the combined review and a separate final confirmation are mandatory.
- The complete instructions must fit the existing 1,500-character legacy representation. Reject oversized drafts; never remove a medicine or truncate a necessary instruction. Liquid input checks verify arithmetic consistency and correspondence with the printed amount, not the clinical correctness of a dose.
- The immutable record retains every item and its private review; authorized family output contains only the public medicine fields. Recall and withdrawal retain their existing restrictions. A separate label is printed per medicine.
- No care-card email, image binding, push notification, clinical authorization, real-data release or deployment is enabled by this feature.
- Verify unit, disposable PostgreSQL/HTTP, browser and Android compatibility checks before any release decision.


## Family care email notices (optional, synthetic review only)

- This feature emails a generic notice of an issued card, replacement, pharmacist message or recall. Clinical instructions, child identity, dose, private reviews and login tokens stay inside the authenticated care account. The Persian RTL MIME template uses the canonical local mascot; no remote tracking image is loaded.
- Owner-only setup order: existing family email authentication migration, then `notice-outbox.sql`; for actual worker use provision a dedicated least-privilege `mano_care_notice_worker` login and install `notice-worker.sql`. Do not apply these migrations to a real-patient environment on the basis of source integration alone.
- An OTP-verified current email binding and separately granted family consent are required. No historical event is replayed. Revocation, changed binding, account disable, withdrawal and recall cancel applicable pending notices. A notice already handed to SMTP cannot be recalled.
- The worker is an independent process, default-off, started using `node independent-backend/care/notice-worker.mjs` only after a validated build and explicit `MANO_CARE_NOTICE_WORKER_ENABLED=true` and `MANO_CARE_NOTICE_EMAIL_ENABLED=true`. Configure its dedicated database URL, family encryption key, verified TLS settings and dedicated sender/SMTPS credentials through protected environment variables. Do not copy actual values into source, logs or pull requests. The worker must not be given operator or application database privileges.
- An accepted notice is not proof of mailbox delivery or reading. Ambiguous SMTP results are marked uncertain, never blindly retried. Urgent safety communication still requires direct contact.
- Release remains blocked pending disposable PostgreSQL consent/queue tests, role isolation and worker SQL checks, controlled synthetic email delivery, real-device/browser validation and operator review. No live SMTP messages or migrations are performed by source integration.


## Optional package visual on care cards

- The care-card selector derives its options from the current published photo registry and current catalog metadata, exclusions and unresolved identity conflicts. A published gallery image alone is not sufficient. For this initial integration, require complete medicine name, form, strength, pack and manufacturer, an exact individual published reference, and matching immutable image bytes. Family representatives and reconstructions stay in the gallery, not this selector.
- A pharmacist must physically compare the dispensed package and explicitly confirm the selected visual. The server independently checks the exact current key, name, strength, hash and asset bytes. A stale selection or mismatched visual rejects the request; an unselected visual does not block card issuance. Each medication in a multi-card is checked separately.
- Issued cards retain only a visual key and hash alongside their immutable review. The family display checks that the current registry still contains that exact binding; a removed or changed photo is hidden, never silently replaced. Directions remain available and no private review is exposed. Photos do not authorize a dose, clinical content, substitution, real-data release or deployment.


## Explicit care-card reminder plans (synthetic review)

- A pharmacist may optionally set a finite daily check-in plan for an individual medication in a single or multi-medicine card. The exact fixed daily frequency must appear in the confirmed written directions; the pharmacist selects and confirms every time. No frequency, dose, duration or times are inferred. As-needed or variable-interval directions must not use this feature.
- Version one accepts one to four distinct times, an explicit Gregorian start/end date and a maximum 30 calendar days, in Asia/Tehran. Full instructions and the complete schedule must fit the legacy card; reject overflow rather than truncate.
- Family-visible plans are immutable with the issued card. Foreground checks use a fresh authenticated family workspace and server time; no alerts for withdrawn, recalled, expired or pre-issuance slots. Only a ten-minute check window is shown, not a record of consumption or an instruction to catch up a missed dose.
- Foreground polling is opt-in while the account page is visible and connected. There is no background notification, SMS, push delivery, automatic adherence recording or clinical approval. Use disposable synthetic tests before release.


## Optional private push registration (no delivery)

- The owner-only migration `notice-push-devices.sql` installs a session-bound registry. A dedicated 32-byte encryption key and valid P-256 public key are required; registration defaults off unless `MANO_CARE_PUSH_REGISTRATION_ENABLED=true`. No push sender is installed or started.
- Explicit browser permission and family consent are mandatory. The server validates allowed HTTPS providers, public keys and the authenticated session, encrypts subscription data and denies endpoint reuse across sessions. Runtime access is limited to scoped functions. Logout deletes the session-bound registry entry; expired sessions are pruned. Revocation deletes only the current session's registration.
- The scoped service worker has no cache or background sync. It accepts a fixed generic notification payload only, without clinical or identifying content, and opens the same origin. Device registration is not delivery and cannot be relied on for adherence or urgent safety communication.
- Run disposable HTTP/database tests and browser/device verification before any production rollout. No real subscriptions, delivery or production migration performed by this integration.


## Scheduled case follow-up (synthetic review)

The pharmacist may explicitly choose one follow-up day, 1–30 calendar days after card issuance in Asia/Tehran, and confirm the choice. This is separate from individual medication reminders and does not change treatment duration. No timing is inferred from clinical text. Both single and multi-card issuance persist the schedule in the immutable review; older clients retain their original written follow-up instruction.

The authorized workspace derives the status from server date and a report linked to the same case and child on or after the scheduled day. A private or earlier report does not satisfy the scheduled check. A reported status means a family report was recorded, not reviewed or resolved. Recall and withdrawal remove the active schedule from view. The family action opens the existing report form with the correct case and child selected. No automatic clinical escalation, background messages, or production activation is provided.

## Optional push claim and transport boundary (synthetic only)
- After the optional device and outbox migrations, an owner may install `notice-push-worker.sql` in a disposable database with a dedicated non-owner LOGIN role `mano_care_push_worker` without memberships or inherited grants. Never give that role table access or the application/owner credentials. The sole added operation is `push_claim()`.
- A claim locks the worker, account and case, rechecks live eligibility, and consumes one queue item before transport. The dedicated connection must be destroyed after each attempt. This intentionally permits missed notices after a crash and avoids retrying ambiguous sends. It is not an adherence system or urgent notification guarantee.
- `push-dispatch.mjs` is an injectable, non-executable transport boundary. Only the fixed generic payload is sent; it verifies the encrypted subscription binding and remaining session/event lifetime. A real adapter must enforce the supplied absolute timeout and TTL, forbid redirects, verify TLS and use reviewed standard Web Push encryption and VAPID. No actual provider adapter, process startup, runtime flag change or deployment is supplied here.
- The current session expires after inactivity; this mechanism does not deliver long-term medication schedules after sign-out or expiration. Those require a separate explicitly consented device-lifetime design and clinical/privacy review.

## Optional session-bound Web Push worker
- Install the locked dependencies in independent-backend and independent-backend/push-transport separately with npm ci. The optional worker entry is npm start --prefix independent-backend/push-transport. It is never started by the web host.
- Startup requires explicit MANO_CARE_PUSH_WORKER_ENABLED, MANO_CARE_PUSH_DELIVERY_ENABLED and MANO_CARE_PUSH_REGISTRATION_ENABLED flags, all true; a dedicated mano_care_push_worker database URL, authenticated TLS (optional CA file), the matching registration encryption key and VAPID key pair, and an authorized MANO contact subject. Store keys only in protected deployment secrets; never put them in this repository. No plaintext database fallback.
- The worker verifies its restricted grants and TLS before claiming. It processes one event at a time; graceful shutdown stops new claims. The generic Web Push provider result is not proof of receipt. No retries of consumed events.
- Before enabling any real sending, verify grants on the actual installed schema, live provider connectivity, consent/revocation and same-origin receipt on authorized synthetic devices. These tests are not evidence of production readiness. Keep delivery disabled until approved. Session expiry still ends delivery; this is not a durable medication-reminder service.
