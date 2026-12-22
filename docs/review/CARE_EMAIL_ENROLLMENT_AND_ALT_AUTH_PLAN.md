# MANO Care — email and family password sign-in

Family password sign-in is implemented behind a server-side default-off gate. See [the Persian setup and activation guide](FAMILY_EMAIL_PASSWORD_SETUP_FA.md).

An operator binds a recipient to a new synthetic family account and sends a single-use invitation using dedicated SMTPS credentials. The family chooses a password, then signs in with email, password and an eight-digit email code. Existing Passkeys and staff professional-role checks are preserved. Email is not an independent authenticator for an AAL2 or phishing-resistant MFA claim; TOTP and an operator web UI are outside this change.

Salted scrypt hashes, account-bound AES-256-GCM recipient encryption, keyed email lookup, persistent account throttles, code expiry/attempt bounds, secure cookies and session rotation are implemented. Recovery and disable revoke both old and new credentials. Restore quarantine removes the added authentication records. Incomplete optional setup disables only this login method and preserves existing Care availability.

Disposable PostgreSQL and mobile Chromium checks cover invitation, password enrollment, wrong/expired/replayed codes, concurrent consumption, cooldowns, mail failures, recovery, disabled accounts, role isolation, same-origin secure cookies and absence of credentials from browser storage. Existing two-role Passkey and clinical-history browser tests are retained.

The owner confirmed that no mail service is active. No real mail was sent, no production database was migrated and no DNS or paid service was created. Activation requires verified provider DNS, a dedicated SMTP account, a separate identity key, the additive migration and intentional inbox testing. The current database transport and real-patient-data restrictions remain unchanged. Physical device checks and stronger production password screening remain necessary before a clinical production release.

NIST SP 800-63B-4 does not treat email as an acceptable out-of-band authenticator: https://pages.nist.gov/800-63-4/sp800-63b.html
