# MANO Care — simpler sign-in and email enrollment

Status: first implementation slice only; not a release approval. Current pilot DB connection is plaintext; no real patient records.

## Intended user flow
- Family: verified invitation to email; choose a password; complete an authenticator setup (TOTP) or optional Passkey. A verified family account can sign in without device-specific Passkey support. Email can carry invitation/verification and notification codes but is not proof of possession of a separate authenticator.
- Pharmacist: verified operator-approved staff account linked to an active pharmacy. Email invitation only after independent professional identity and recipient address verification; password + TOTP or verified Passkey for subsequent login. Role selection never grants professional rights.
- Recovery: independently verify identity, revoke existing sessions/authenticators and issue a fresh enrollment invitation. No email-only recovery of privileged accounts. Never include medical data in email.
- Persian form: simple email input, password field, verification code, explicit resend/expiry, accessible errors, optional Passkey. No manual SQL for routine enrollment after approved operator UI is built.

## Next implementation and required review
1. Add additive migration for verified identity binding, password hashes (memory-hard KDF with unique salts), encrypted TOTP seeds with separate key custody, replay-resistant counter and bounded persistent throttles. Runtime role cannot grant roles or alter account identity. Migration and rollback reviewed in disposable PostgreSQL.
2. Add gated enrollment/login endpoints preserving exact Host, Origin, same-site session cookies, rate limits, consent/RLS, role binding, session rotation/revocation and audit. Default off; do not authorize based on email alone. Existing Passkeys unchanged.
3. Implement family and verified staff UI, operator issuance/revocation UI, anti-enumeration and account recovery. Verify password policy and breach screening, email proofing, secret handling, accessibility and translated error cases.
4. Test wrong/expired/reused codes, resend throttling, concurrent attempts, wrong role/tenant, replay, disabled accounts, recovery invalidation, cross-origin, no secret logs/bundles; test physical Android and Windows without Passkey.
5. Verify provider delivery, DNS/SPF/DKIM/DMARC and scoped credentials without sending clinical information. No paid service or deployment without authorization.

NIST SP 800-63B-4 does not treat email as an acceptable out-of-band authenticator (https://pages.nist.gov/800-63-4/sp800-63b.html). The invitation transport in this PR does not implement new login factors, self-service registration or delivery confirmation. All production patient-data gates remain unchanged.
