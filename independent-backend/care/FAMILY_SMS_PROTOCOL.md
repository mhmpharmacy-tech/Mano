# Family SMS access and notifications — staged protocol proposal

Owner requirements, 2026-12-30: identity verification, recovery, opening an account, pharmacist response/notifications, and viewing the first approved instruction before deciding whether to register. Account is optional for first viewing; real private instructions are never shown to the open public or embedded in SMS.

| User journey | SMS purpose | Safety boundary |
|---|---|---|
| First pharmacy handoff | Guest invitation (opaque locator), then guest-preview OTP | No durable account needed. Only current issued card after possession verification and scoped guest session. No treatment in SMS. |
| Sign-up | signup OTP | Family only; voluntary; verified phone, separate consent, after optional first view. |
| Existing account login | login OTP | Only previously verified bound phone; current email/passkey fallback remains. |
| Recovery | recovery OTP | Not sole recovery proof; require independent existing verified channel/recovery method. Revoke existing sessions after secure reset, never change privileged roles. |
| Pharmacist answer | generic reply notification | Consent and correct family binding; content only after authorized login. |
| Card issued/replaced | generic exact card link | Current card only; linked case requires owner authentication; recall/withdrawal supersedes old data. |

This PR implements server-side purpose-specific challenges, fixed SMS templates, an optional restricted PostgreSQL migration and a server-only parameterized store. The migration and concurrent redemption are exercised in disposable CI; local tests use no provider. It is **not wired to a phone provider, HTTP routes or production authentication**, and the migration has not been applied to any live database. The guest-preview proof is deliberately not a login/account grant; the guest invite link generator stays unavailable until a private guest-card route exists.

## Integration order
1. Exact HostIran provider API contract, line approval, registered sender, approved text/link and actual test credit; configure encrypted server secrets, never client-side. Official docs: https://hashe.me/docs/sms. Do not send live messages until separately-authorized pilot.
2. Dedicated persistent guest drafts bound to verified active pharmacist/pharmacy and exact issued version. Store a random guest locator digest, encrypted phone, consent/version, expiration and recall; no account or canonical child record is created yet. A short-lived guest session follows phone OTP verified against the bound phone and browser. Do not render a guessed or superseded card. Rate limits by invite, recipient digest and shared budget; response uniform, no information about account existence.
3. Persist SMS challenge records using restrictive grants and atomic compare-and-set/row locks for attempts, verification, acceptance and single-use redemption across replicas. Store recipient only encrypted, with derived lookup key; never persist a clear OTP. Purpose and role are chosen server-side, not supplied by untrusted browser. Provider rejection/uncertainty locks challenge; don't retry automatically. A provider receipt means accepted, not delivered.
4. Provide mobile guest page with read-only approved care card and urgent warnings, then optional "ساخت حساب برای ذخیره و پیگیری". Confirm linked phone and a separately verified account credential, ask specific consent, atomically migrate only that guest card to rightful family; never silently attach from URL alone. Family may decline.
5. Connect authenticated family login/signup/recovery and reply/card notices to dedicated consented outbox with idempotent jobs, redacted audit and recovery controls. Preserve owner-only pharmacist access and existing stronger authentication; SMS alone must never recover owner or pharmacist access. Verify secure edge, database TLS, logout, expiration, recall, recipient mismatch, wrong-role, replay, duplicate sends, opt-out and backup/restore with synthetic records.
6. Run a separately authorized one-recipient real SMS test on the existing provider and verify handset arrival; keep service flag off until all gates pass. No new spend or DNS change.
