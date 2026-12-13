# Family login, account management and live release — 2026-12-13

## Observed deployment

At inspection the public site was served by Liara v279, commit `0aefdef3222c1885d4fd17b5d52cd5222252fef1`, while main was `6540e17197c645ccaf5374e7e6f9783d0f2bb7ae`.
The ordinary health/readiness endpoints, family website, pharmacist portal, strict portal CSP and three pinned static assets passed `node scripts/liara-verify.mjs https://manokid.com`. The unauthenticated clinical AI route remained disabled. Android Digital Asset Links did not pass; this is not Android release verification.

The live family page still required a password. The separate email-only flag was absent and a read-only database check confirmed its migration had not been installed. Do not simply enable the flag: startup requires the additive migration and verified account provisioning. Existing password/passkey accounts must not be silently downgraded.

A live `check-connection` passed the restricted runtime role/schema checks and returned `databaseTls:false`. A second read-only query confirmed PostgreSQL's server TLS setting was off. The database public-network checkbox was unchecked. Private networking does not provide authenticated encryption. No TLS option was exposed in the inspected managed database settings. The owner reaffirmed the previously authorized private-network transport exception. Work continues using that explicit setting, with no claim that private networking encrypts traffic. TLS is not a new activation prerequisite for this agreed path. Never use the runtime credential as the operator or inject the operator URL into the website.

## Recovery drill with an actual provider backup

Downloaded the provider's 2026-12-13 06:28:49 backup through its signed-in console. The archive included a `mano_care.dump`. Restored that database into a separate local PostgreSQL 18 instance, bound only to loopback with a randomly generated SCRAM credential, no app connections, and runtime role NOLOGIN. No action was performed on the live database.

- Custom-format restore completed with `--exit-on-error --no-owner`.
- All 19 installation/grant/RLS checks passed; all restored constraints were validated.
- Rehearsed the additive `family-email-only.sql` migration successfully on this isolated copy only.
- Historical active authorizations initially failed the expected quarantine gates. Cleared authentication artifacts and disabled restored accounts/pharmacies in the isolated copy only.
- All 10 restore quarantine and 4 family quarantine checks then passed.
- Counts and content digests for all 11 clinical tables matched before and after quarantine. No row contents, email addresses, password, key, dump or digest is committed here.
- Stopped the isolated instance. It was never attached to the website.

Limits: this verifies one logical backup's restoration and quarantine. It does not prove equivalence with a later live database, end-to-end backup encryption, independent key recovery, deletion replay, a contracted RPO/RTO, a provider-hosted restore, or production reopen authorization.

## Owner account management

The separate loopback owner panel now lists synthetic family email accounts in pages of 50 and can disable a selected family with an explicit confirmation. Disabling revokes sessions/invitations/challenges, retains credentials and all clinical records, and blocks login through the account's inactive status. It does not reactivate accounts, change email bindings, grant pharmacist roles, or downgrade existing authentication.

The endpoints share the existing exact loopback peer/Host, same-origin JSON, bearer token, bounded body, no-store, CSP and one-operation-at-a-time protections. The owner token stays in JS memory after its fragment is removed. No admin handler is mounted in the public app. The owner process now follows the existing separate operator transport policy. TLS remains the default; the private exception requires both MANO_CARE_OPERATOR_TRANSPORT=liara-private and MANO_CARE_ACCEPT_UNENCRYPTED_OPERATOR_DB=true, with no CA file, exact mano-db:5432 target and verified owner role. Runtime flags cannot authorize this operator exception. The loopback peer/Host/token protections remain mandatory.

## Activation sequence on the agreed private-network path

1. Keep the existing provider backups and verify the private network and restricted runtime role. Configure the already authorized runtime and operator private transport exceptions separately; neither provides encryption or authenticates the server.
2. In the separate authorized owner environment run `node independent-backend/care/operator.mjs family-email-only-setup`. This was rehearsed on the isolated restored copy, not installed live.
3. Set `MANO_CARE_FAMILY_EMAIL_ONLY_REVIEW_ENABLED=true` alongside the existing family-auth settings for a controlled review build. The current mechanism deliberately remains synthetic; do not relabel it as production patient enrollment.
4. On the trusted owner workstation set `MANO_CARE_OWNER_PANEL_ENABLED=true` and run `npm run owner:accounts --prefix independent-backend`. Keep the operator URL/key private. The panel accepts only the separately authorized private exception or default verified TLS. It must run inside the trusted private environment with local-only access.
5. Verify an owner-controlled inbox receives the OTP, successful/replayed/expired code behavior, disable/relogin rejection and family isolation. SMTP acceptance alone is insufficient.
6. Production intake still needs the actual privacy/retention/deletion and operating workflow decisions. This change does not invent those decisions.
7. Release Android only after the actual release key/package/App Links and physical-device login, child save/reload and logout checks pass. A review APK or browser test is insufficient.

The footer no longer claims all child records remain on the device when an independent server-backed account is available.
