-- Runtime preflight: exact tables and SECURITY DEFINER functions, no direct data grants.
WITH tables(name) AS (VALUES ('family_phone_bindings'),('family_phone_flows'),('family_sms_challenges'),('family_sms_budget')),
functions(sig) AS (VALUES ('family_phone_attempt(text)'),('family_phone_identity(text)'),
 ('family_phone_begin(text,text,text,text,text,text,text,text)'),
 ('family_phone_finish(text,text,text,text,text,text,text,text,text,text,text)'),
 ('family_phone_status()'),('family_phone_revoke(text)'),
 ('settle_family_sms_challenge(text,boolean)'))
SELECT current_database()='mano_care' AND current_user='mano_care_app'
 AND (SELECT count(*)=4 AND bool_and(c.relowner<>r.oid
 AND NOT has_any_column_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')
 AND NOT has_table_privilege(current_user,c.oid,'DELETE,TRUNCATE,TRIGGER'))
 FROM tables t JOIN pg_class c ON c.oid=to_regclass('mano_care.'||t.name)
 CROSS JOIN pg_roles r WHERE r.rolname=current_user)
 AND (SELECT count(*)=7 AND bool_and(p.prosecdef AND p.proowner<>r.oid
 AND p.proconfig=ARRAY['search_path=pg_catalog']::text[]
 AND has_function_privilege(current_user,p.oid,'EXECUTE')
 AND NOT EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
 WHERE a.grantee=0 AND a.privilege_type='EXECUTE'))
 FROM functions f JOIN pg_proc p ON p.oid=to_regprocedure('mano_care.'||f.sig)
 CROSS JOIN pg_roles r WHERE r.rolname=current_user) AS ok;
