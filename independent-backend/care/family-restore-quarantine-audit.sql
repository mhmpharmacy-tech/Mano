-- Owner-only audit on an isolated, quarantined restore with family-password.sql applied.
SELECT check_name,passed FROM (
 SELECT '01_no_family_passwords' AS check_name, NOT EXISTS(SELECT 1 FROM mano_care.family_passwords) AS passed
 UNION ALL SELECT '02_no_family_login_challenges',NOT EXISTS(SELECT 1 FROM mano_care.family_login_challenges)
 UNION ALL SELECT '03_no_family_email_bindings',NOT EXISTS(SELECT 1 FROM mano_care.family_email_bindings)
 UNION ALL SELECT '04_no_family_auth_limits',NOT EXISTS(SELECT 1 FROM mano_care.family_auth_limits)
) checks ORDER BY check_name;
