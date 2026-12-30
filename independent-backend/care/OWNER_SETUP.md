# Permanent private owner / pharmacist administrator

This is **not** a public staff registration path. The sole MANO owner sets up a separate identity; staff and family accounts cannot create or assume that identity. The private owner panel permits pharmacy registration, creation of locked pharmacist accounts, verified approval, suspension, one-time pharmacist enrollment and audit review. It does not expose medical records.

## Installation
1. Keep the owner gateway separate from the public Care host. Use the existing dedicated private/VPN interface and authenticated TLS; do not put the database operator URL into the public web environment. Apply and verify the owner audit migration and staff-email migration on the exact database before startup.
2. On the isolated owner gateway host, create a directory owned by its runtime UID with permissions 0700, on a private persistent mount. Do not store credentials in Git, public web directories, shared browser sessions, deployment logs or chat.
3. In the actual owner's own private interactive terminal, run:
   `node independent-backend/care/owner-setup.mjs /absolute/private/owner-credentials.json`
   Choose a username (default admin), display name and unique password (at least 15 characters). Add the displayed secret to your authenticator and confirm its current code. Only the salted hash and TOTP seed are stored in the 0600 file; the script never accepts a password on the command line.
4. Configure `MANO_OWNER_CREDENTIALS_FILE` with that path on **only** the private gateway. Clear legacy owner salt/hash/TOTP environment entries to avoid ambiguity. Configure gateway origin/bind, TLS server certificates, separate authenticated operator database transport and the existing owner and staff flags as documented in the owner gateway source. Start `node independent-backend/care/owner-remote.mjs`.
5. On the configured private HTTPS origin, check that the owner username, password and live authenticator are all required; verify protected staff routes fail without an owner session. Open the dashboard and verify the personalized profile. Do not perform credential setup on behalf of the owner or create a real pharmacist before verifying identity and authorization.

For rotation, the authorized owner can run the same private setup command with `--rotate`, then restart the private gateway (existing sessions expire). Never copy the TOTP seed or password to chat. A missing private gateway or an inaccessible owner network is an installation blocker, not evidence that an owner account is live. This change does not add a public admin route, disclose credentials or alter public Care flags.
