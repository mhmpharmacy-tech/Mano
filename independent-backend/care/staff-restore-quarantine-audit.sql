-- Read-only on quarantined restore, after staff migration is present.
SELECT check_name,passed FROM (
 SELECT '01_no_staff_setup' AS check_name, NOT EXISTS(SELECT 1 FROM mano_care.staff_setup_tokens) AS passed
 UNION ALL SELECT '02_no_staff_challenges',NOT EXISTS(SELECT 1 FROM mano_care.staff_login_challenges)
 UNION ALL SELECT '03_no_staff_passwords',NOT EXISTS(SELECT 1 FROM mano_care.staff_passwords)
 UNION ALL SELECT '04_no_staff_limits',NOT EXISTS(SELECT 1 FROM mano_care.staff_auth_limits)
 UNION ALL SELECT '05_no_staff_email_bindings',NOT EXISTS(SELECT 1 FROM mano_care.staff_email_bindings)
) checks ORDER BY check_name;
