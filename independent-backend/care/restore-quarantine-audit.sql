-- Read-only quarantine audit for an ISOLATED restore target, as database owner.
-- It does not restore, delete, revoke, grant, or authorize opening the service.
-- A false result or SQL error blocks reconnection. No patient content is returned.
SELECT check_name, passed FROM (
 SELECT '01_correct_database' AS check_name, current_database()='mano_care' AS passed
 UNION ALL SELECT '02_owner_or_superuser', EXISTS (
  SELECT 1 FROM pg_roles r JOIN pg_namespace n ON n.nspname='mano_care'
  WHERE r.rolname=current_user AND (r.rolsuper OR n.nspowner=r.oid)
    AND r.rolname<>'mano_care_app')
 UNION ALL SELECT '03_runtime_login_disabled', EXISTS (
  SELECT 1 FROM pg_roles WHERE rolname='mano_care_app' AND NOT rolcanlogin)
 UNION ALL SELECT '04_no_runtime_connections', NOT EXISTS (
  SELECT 1 FROM pg_stat_activity WHERE datname=current_database() AND usename='mano_care_app')
 UNION ALL SELECT '05_no_restored_sessions', NOT EXISTS (SELECT 1 FROM mano_care.sessions)
 UNION ALL SELECT '06_no_restored_credentials', NOT EXISTS (SELECT 1 FROM mano_care.credentials)
 UNION ALL SELECT '07_no_restored_invitations', NOT EXISTS (SELECT 1 FROM mano_care.invitations)
 UNION ALL SELECT '08_no_restored_challenges', NOT EXISTS (SELECT 1 FROM mano_care.challenges)
 UNION ALL SELECT '09_no_active_restored_accounts', NOT EXISTS (SELECT 1 FROM mano_care.accounts WHERE active)
 UNION ALL SELECT '10_no_active_restored_pharmacies', NOT EXISTS (SELECT 1 FROM mano_care.pharmacies WHERE active)
) checks ORDER BY check_name;
