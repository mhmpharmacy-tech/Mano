# MANO Care — owner account panel

Only for an authorized owner on a trusted workstation with authenticated database TLS. It is not a public route, not a pharmacist credential elevation, and not a production-patient-data approval. No physician account. Do not copy the owner DB URI or panel link into the public service or chat.

After the independently approved family migrations, configure the existing owner DB URI and CA and family auth key in the separate workstation environment. Set MANO_CARE_OWNER_PANEL_ENABLED=true, MANO_CARE_FAMILY_PASSWORD_ENABLED=true, MANO_CARE_FAMILY_EMAIL_ONLY_REVIEW_ENABLED=true; run npm run owner:accounts from independent-backend. The process opens a random loopback port and prints a local capability URL (fragment only). Enter the verified email and confirm the identity check; click once. Close the process when finished. Do not expose the port via proxy/tunnel. No owner credentials are served to the browser. The panel refuses unencrypted DB transport.

The provision operation is transactional and email-key serialized. It creates a new synthetic account or activates a prebound synthetic family without password/passkey; already enabled accounts are unchanged. Existing password/passkey accounts and disabled accounts are refused. No invite is emailed automatically; family requests the normal one-time login code from the existing family sign-in page. This avoids separate SQL, duplicate accounts, and lost invitation files.

The existing operator CLI has an additional family-email-only-provision command for the same operation. The old enable-only command is unchanged. No schema changes beyond the already required family-email-only migration.

The owner panel intentionally does not allow access to records, account deletion, pharmacist provisioning, user email rebinding or live patient signup. Before production use: authenticate the real deployment and backup/restore, approve an identity-proofing process and privacy policy, independently review permissions and require stronger patient data authentication. No Liara or actual DB changes were made by this PR.
