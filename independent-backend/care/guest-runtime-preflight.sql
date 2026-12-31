-- Read-only permission preflight, executed only as the restricted Care runtime.
WITH expected_tables(name) AS (VALUES ('family_sms_challenges'),('family_sms_budget'),('guest_handoffs'),('guest_sms_bindings'),('guest_view_sessions')),
expected_functions(signature) AS (VALUES
 ('issue_family_sms_challenge(text,text,text,text,text)'),('settle_family_sms_challenge(text,boolean)'),
 ('verify_family_sms_challenge(text,text,text,text,text)'),('purge_expired_family_sms()'),
 ('guest_handoff_destination(text)'),('bind_guest_sms_challenge(text,text)'),
 ('redeem_guest_sms(text,text,text,text,text,text)'),('read_guest_handoff(text,text)'),
 ('revoke_guest_handoff(text)'),('purge_guest_handoffs()'),
 ('issue_guest_handoff_retry(text,text,text,text,text,text)'),('list_my_guest_handoffs(timestamptz,text)'),('revoke_my_guest_handoff(text)'))
SELECT current_database()='mano_care' AND current_user='mano_care_app'
 AND (SELECT count(*)=5 AND bool_and(c.relowner<>r.oid
   AND NOT has_any_column_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')
   AND NOT has_table_privilege(current_user,c.oid,'DELETE,TRUNCATE,TRIGGER'))
 FROM expected_tables e JOIN pg_class c ON c.oid=to_regclass('mano_care.'||e.name)
 CROSS JOIN pg_roles r WHERE r.rolname=current_user)
 AND (SELECT count(*)=13 AND bool_and(p.prosecdef AND p.proowner<>r.oid
   AND p.proconfig=ARRAY['search_path=pg_catalog']::text[]
   AND has_function_privilege(current_user,p.oid,'EXECUTE')
   AND NOT EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
     WHERE a.grantee=0 AND a.privilege_type='EXECUTE'))
 FROM expected_functions e JOIN pg_proc p ON p.oid=to_regprocedure('mano_care.'||e.signature)
 CROSS JOIN pg_roles r WHERE r.rolname=current_user)
 AND EXISTS(SELECT 1 FROM pg_attribute WHERE attrelid=to_regclass('mano_care.guest_handoffs')
   AND attname='request_fingerprint' AND NOT attisdropped AND atttypid='text'::regtype) AS ok;
