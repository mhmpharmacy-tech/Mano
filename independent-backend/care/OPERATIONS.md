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
