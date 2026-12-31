-- Read-only installation audit. Run as database owner in mano_care.
-- Only names of checks and booleans are returned; no clinical rows are queried.
WITH base_tables(name) AS (
  VALUES ('pharmacies'),('accounts'),('invitations'),('credentials'),('challenges'),('sessions'),
    ('children'),('cases'),('cards'),('messages'),('card_recalls'),('recall_receipts'),('case_replacements'),
    ('lab_records'),('followup_records'),('child_profile_revisions'),('child_tracking_records')
), family_tables(name) AS (
  VALUES ('family_email_bindings'),('family_passwords'),('family_auth_limits'),('family_login_challenges')
), staff_tables(name) AS (
  VALUES ('staff_email_bindings'),('staff_setup_tokens'),('staff_passwords'),('staff_auth_limits'),('staff_login_challenges')
), signup_tables(name) AS (
  VALUES ('family_signup_challenges'),('family_signup_budget')
), notice_tables(name) AS (
  VALUES ('notice_email_consent'),('notice_outbox'),('notice_verified_binding')
), additional_tables(layer,name) AS (
  VALUES ('sms','family_sms_challenges'),
    ('sms','family_sms_budget'),
    ('guest','guest_handoffs'),
    ('guest','guest_sms_bindings'),
    ('guest','guest_view_sessions'),
    ('phone','family_phone_bindings'),
    ('phone','family_phone_flows'),
    ('sms_notices','family_sms_notice_consent'),
    ('sms_notices','sms_notice_jobs'),
    ('guest_invite','guest_invite_jobs'),
    ('guest_history','guest_family_history'),
    ('dual_signup','family_dual_signup_flows'),
    ('dual_signup','family_dual_signup_email_budget')
), installed_layers(layer) AS (
  SELECT DISTINCT layer FROM additional_tables WHERE to_regclass(format('mano_care.%I',name)) IS NOT NULL
), additional_api(layer,signature) AS (
  VALUES ('sms','mano_care.issue_family_sms_challenge(text,text,text,text,text)'),
    ('sms','mano_care.settle_family_sms_challenge(text,boolean)'),
    ('sms','mano_care.verify_family_sms_challenge(text,text,text,text,text)'),
    ('sms','mano_care.purge_expired_family_sms()'),
    ('guest','mano_care.create_guest_handoff(text,text,text,text,text)'),
    ('guest','mano_care.guest_handoff_destination(text)'),
    ('guest','mano_care.bind_guest_sms_challenge(text,text)'),
    ('guest','mano_care.redeem_guest_sms(text,text,text,text,text,text)'),
    ('guest','mano_care.read_guest_handoff(text,text)'),
    ('guest','mano_care.revoke_guest_handoff(text)'),
    ('guest','mano_care.purge_guest_handoffs()'),
    ('phone','mano_care.family_phone_attempt(text)'),
    ('phone','mano_care.family_phone_identity(text)'),
    ('phone','mano_care.family_phone_begin(text,text,text,text,text,text,text,text)'),
    ('phone','mano_care.family_phone_finish(text,text,text,text,text,text,text,text,text,text,text)'),
    ('phone','mano_care.family_phone_status()'),
    ('phone','mano_care.family_phone_revoke(text)'),
    ('sms_notices','mano_care.family_sms_notice_preference()'),
    ('sms_notices','mano_care.set_family_sms_notice_preference(boolean)'),
    ('guest_invite','mano_care.queue_guest_invite(text,uuid)'),
    ('guest_history','mano_care.adopt_guest_history(text,text,text)'),
    ('guest_history','mano_care.list_my_guest_history(timestamptz,text)'),
    ('guest_history','mano_care.discard_my_guest_history(text)'),
    ('guest_history','mano_care.list_my_guest_handoffs(timestamptz,text)'),
    ('guest_history','mano_care.revoke_my_guest_handoff(text)'),
    ('dual_signup','mano_care.begin_family_dual_signup(text,text,text,text,uuid,text,text,text,text,text)'),
    ('dual_signup','mano_care.settle_family_dual_signup(text,boolean)'),
    ('dual_signup','mano_care.finish_family_dual_signup(text,text,text,text,text,text,text)')
), expected_tables(name) AS (
  SELECT name FROM base_tables
  UNION ALL SELECT name FROM family_tables WHERE to_regclass('mano_care.family_passwords') IS NOT NULL
  UNION ALL SELECT name FROM staff_tables WHERE to_regclass('mano_care.staff_email_bindings') IS NOT NULL
  UNION ALL SELECT name FROM signup_tables WHERE EXISTS (
    SELECT 1 FROM signup_tables t WHERE to_regclass(format('mano_care.%I',t.name)) IS NOT NULL)
  UNION ALL SELECT name FROM notice_tables WHERE EXISTS (
    SELECT 1 FROM notice_tables t WHERE to_regclass(format('mano_care.%I',t.name)) IS NOT NULL)
  UNION ALL SELECT t.name FROM additional_tables t JOIN installed_layers l USING(layer)
  UNION ALL SELECT 'owner_audit' WHERE to_regclass('mano_care.owner_audit') IS NOT NULL
  UNION ALL SELECT 'handover_consent_events' WHERE to_regclass('mano_care.handover_consent_events') IS NOT NULL
  UNION ALL SELECT 'followup_review_receipts' WHERE to_regclass('mano_care.followup_review_receipts') IS NOT NULL
), protected_optional_tables(name) AS (
  SELECT name FROM expected_tables WHERE name IN
    ('family_signup_budget','notice_email_consent','notice_outbox','notice_verified_binding','owner_audit')
  UNION ALL SELECT t.name FROM additional_tables t JOIN installed_layers l USING(layer)
), optional_api_functions(signature) AS (
  SELECT signature FROM (VALUES
    ('mano_care.consume_family_signup_budget(text)'),
    ('mano_care.finish_family_signup(text,text,text,text)')) f(signature)
    WHERE EXISTS (SELECT 1 FROM expected_tables WHERE name='family_signup_budget')
  UNION ALL
  SELECT signature FROM (VALUES
    ('mano_care.record_notice_email_proof()'),
    ('mano_care.notice_email_preference()'),
    ('mano_care.set_notice_email_preference(boolean)'),
    ('mano_care.notice_case_status()')) f(signature)
    WHERE EXISTS (SELECT 1 FROM expected_tables WHERE name='notice_outbox')
  UNION ALL SELECT a.signature FROM additional_api a JOIN installed_layers l USING(layer)
  UNION ALL SELECT 'mano_care.issue_guest_handoff_retry(text,text,text,text,text,text)'
    WHERE to_regprocedure('mano_care.issue_guest_handoff_retry(text,text,text,text,text,text)') IS NOT NULL
  UNION ALL SELECT signature FROM (VALUES
    ('mano_care.list_my_guest_handoffs(timestamptz,text)'),
    ('mano_care.revoke_my_guest_handoff(text)')) f(signature)
    WHERE NOT EXISTS (SELECT 1 FROM installed_layers WHERE layer='guest_history')
    AND to_regprocedure(f.signature) IS NOT NULL
), expected_rls(name) AS (
  VALUES ('children'),('cases'),('cards'),('messages'),('card_recalls'),('recall_receipts'),('case_replacements'),
    ('lab_records'),('followup_records'),('child_profile_revisions'),('child_tracking_records')
  UNION ALL SELECT 'handover_consent_events' WHERE to_regclass('mano_care.handover_consent_events') IS NOT NULL
  UNION ALL SELECT 'followup_review_receipts' WHERE to_regclass('mano_care.followup_review_receipts') IS NOT NULL
), required_table_grants(rel,priv) AS (
  VALUES ('eligible_accounts','SELECT'),('pharmacies','SELECT'),('credentials','SELECT'),
    ('invitations','SELECT'),('challenges','SELECT'),('challenges','INSERT'),
    ('challenges','DELETE'),('invitations','DELETE'),('credentials','INSERT'),
    ('children','SELECT'),('cases','SELECT'),('cards','SELECT'),('messages','SELECT'),
    ('card_recalls','SELECT'),('recall_receipts','SELECT'),('case_replacements','SELECT'),
    ('lab_records','SELECT'),('followup_records','SELECT'),('child_profile_revisions','SELECT'),('child_tracking_records','SELECT')
), required_columns(rel,col,priv) AS (
  VALUES ('credentials','counter','UPDATE'),('sessions','digest','INSERT'),('sessions','account_id','INSERT'),
    ('children','id','INSERT'),('children','family_id','INSERT'),('children','alias','INSERT'),('children','age_months','INSERT'),
    ('cases','id','INSERT'),('cases','child_id','INSERT'),('cases','family_id','INSERT'),('cases','pharmacy_id','INSERT'),
    ('cases','question','INSERT'),('cases','consent_version','INSERT'),('cases','withdrawn_at','UPDATE'),
    ('cards','case_id','INSERT'),('cards','author_id','INSERT'),('cards','medicine','INSERT'),('cards','strength','INSERT'),
    ('cards','instructions','INSERT'),('cards','follow_up','INSERT'),('cards','attested','INSERT'),('cards','review','INSERT'),
    ('messages','id','INSERT'),('messages','case_id','INSERT'),('messages','author_id','INSERT'),('messages','author_role','INSERT'),
    ('messages','body','INSERT'),('card_recalls','case_id','INSERT'),('card_recalls','author_id','INSERT'),('card_recalls','reason','INSERT'),
    ('recall_receipts','case_id','INSERT'),('recall_receipts','family_id','INSERT'),
    ('case_replacements','previous_case_id','INSERT'),('case_replacements','next_case_id','INSERT'),
    ('lab_records','id','INSERT'),('lab_records','child_id','INSERT'),('lab_records','family_id','INSERT'),
    ('lab_records','panel_id','INSERT'),('lab_records','panel_label','INSERT'),('lab_records','summary_text','INSERT'),
    ('lab_records','urgency','INSERT'),('lab_records','measured_date','INSERT'),
    ('followup_records','id','INSERT'),('followup_records','child_id','INSERT'),('followup_records','family_id','INSERT'),
    ('followup_records','case_id','INSERT'),('followup_records','symptom_trend','INSERT'),('followup_records','adherence','INSERT'),
    ('followup_records','action_level','INSERT'),('followup_records','note_text','INSERT'),('followup_records','share_consent_version','INSERT'),
    ('child_profile_revisions','id','INSERT'),('child_profile_revisions','child_id','INSERT'),('child_profile_revisions','family_id','INSERT'),
    ('child_profile_revisions','profile_alias','INSERT'),('child_profile_revisions','birth_date','INSERT'),('child_profile_revisions','exact_age_months','INSERT'),
    ('child_profile_revisions','weight_grams','INSERT'),('child_profile_revisions','weight_date','INSERT'),
    ('child_profile_revisions','allergy_status','INSERT'),('child_profile_revisions','allergen','INSERT'),('child_profile_revisions','reaction','INSERT'),('child_profile_revisions','allergies','INSERT'),
    ('child_profile_revisions','past_history_status','INSERT'),('child_profile_revisions','past_medical_history','INSERT'),
    ('child_tracking_records','id','INSERT'),('child_tracking_records','child_id','INSERT'),('child_tracking_records','family_id','INSERT'),('child_tracking_records','kind','INSERT'),('child_tracking_records','event_date','INSERT'),('child_tracking_records','value_units','INSERT'),('child_tracking_records','vaccine_label','INSERT')
), actual_tables AS (
  SELECT c.relname::text AS name,c.relrowsecurity,c.relforcerowsecurity,c.relowner
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='mano_care' AND c.relkind='r'
), runtime_role AS (
  SELECT * FROM pg_roles WHERE rolname='mano_care_app'
)
SELECT check_name,passed FROM (
  SELECT '01_correct_database' AS check_name,current_database()='mano_care' AS passed
  UNION ALL SELECT '02_limited_role',EXISTS(SELECT 1 FROM runtime_role
    WHERE NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
    AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=runtime_role.oid))
  UNION ALL SELECT '03_exact_tables', (SELECT count(*) FROM actual_tables)=(SELECT count(*) FROM expected_tables)
    AND NOT EXISTS(SELECT name FROM expected_tables EXCEPT SELECT name FROM actual_tables)
  UNION ALL SELECT '04_rls_tables', (SELECT count(*) FROM actual_tables WHERE relrowsecurity)=(SELECT count(*) FROM expected_rls)
    AND NOT EXISTS(SELECT name FROM expected_rls EXCEPT SELECT name FROM actual_tables WHERE relrowsecurity)
    AND (SELECT count(*) FROM actual_tables WHERE name IN ('lab_records','followup_records','child_profile_revisions','child_tracking_records') AND relforcerowsecurity)=4
    AND NOT EXISTS(SELECT 1 FROM actual_tables WHERE name IN ('handover_consent_events','followup_review_receipts') AND NOT relforcerowsecurity)
  UNION ALL SELECT '05_nonruntime_table_owners',NOT EXISTS(SELECT 1 FROM actual_tables t JOIN runtime_role r ON r.oid=t.relowner)
  UNION ALL SELECT '06_schema_usage',has_schema_privilege('mano_care_app','mano_care','USAGE')
  UNION ALL SELECT '07_no_schema_create',NOT has_schema_privilege('mano_care_app','mano_care','CREATE')
    AND NOT EXISTS(SELECT 1 FROM pg_namespace n WHERE n.nspname IN ('mano_sms_delivery','mano_guest_delivery','mano_owner_web')
      AND has_schema_privilege('mano_care_app',n.oid,'USAGE,CREATE'))
  UNION ALL SELECT '08_no_database_create',NOT has_database_privilege('mano_care_app',current_database(),'CREATE')
  UNION ALL SELECT '09_required_table_grants',NOT EXISTS(SELECT 1 FROM required_table_grants
    WHERE NOT has_table_privilege('mano_care_app',format('mano_care.%I',rel),priv))
    AND CASE WHEN to_regclass('mano_care.family_signup_challenges') IS NULL THEN true ELSE (
      NOT EXISTS(SELECT 1 FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) AS p(priv)
        WHERE NOT has_table_privilege('mano_care_app','mano_care.family_signup_challenges',priv))
      AND NOT has_table_privilege('mano_care_app','mano_care.family_signup_challenges','TRUNCATE,REFERENCES,TRIGGER')
    ) END
    AND NOT EXISTS(SELECT 1 FROM protected_optional_tables t WHERE
      has_table_privilege('mano_care_app',to_regclass(format('mano_care.%I',t.name)),'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
      OR has_any_column_privilege('mano_care_app',to_regclass(format('mano_care.%I',t.name)),'SELECT,INSERT,UPDATE,REFERENCES'))
  UNION ALL SELECT '10_required_column_grants',NOT EXISTS(SELECT 1 FROM required_columns
    WHERE NOT has_column_privilege('mano_care_app',format('mano_care.%I',rel),col,priv))
  UNION ALL SELECT '11_no_account_updates',NOT has_any_column_privilege('mano_care_app','mano_care.accounts','UPDATE')
  UNION ALL SELECT '12_no_session_reads',NOT has_any_column_privilege('mano_care_app','mano_care.sessions','SELECT')
  UNION ALL SELECT '13_immutable_cards',NOT has_any_column_privilege('mano_care_app','mano_care.cards','UPDATE')
    AND NOT has_table_privilege('mano_care_app','mano_care.cards','DELETE')
    AND NOT has_any_column_privilege('mano_care_app','mano_care.lab_records','UPDATE')
    AND NOT has_any_column_privilege('mano_care_app','mano_care.followup_records','UPDATE')
    AND NOT has_column_privilege('mano_care_app','mano_care.followup_records','created_at','INSERT')
    AND NOT has_any_column_privilege('mano_care_app','mano_care.child_profile_revisions','UPDATE')
    AND NOT has_any_column_privilege('mano_care_app','mano_care.child_tracking_records','UPDATE')
    AND CASE WHEN to_regclass('mano_care.handover_consent_events') IS NULL THEN true ELSE (
      has_table_privilege('mano_care_app','mano_care.handover_consent_events','SELECT')
      AND NOT has_any_column_privilege('mano_care_app','mano_care.handover_consent_events','UPDATE')
      AND NOT has_column_privilege('mano_care_app','mano_care.handover_consent_events','created_at','INSERT')
      AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['id','case_id','actor_id','source','decision','version']) AS col(name)
        WHERE NOT has_column_privilege('mano_care_app','mano_care.handover_consent_events',col.name,'INSERT'))
    ) END
    AND CASE WHEN to_regclass('mano_care.followup_review_receipts') IS NULL THEN true ELSE (
      has_table_privilege('mano_care_app','mano_care.followup_review_receipts','SELECT')
      AND NOT has_any_column_privilege('mano_care_app','mano_care.followup_review_receipts','UPDATE')
      AND NOT has_column_privilege('mano_care_app','mano_care.followup_review_receipts','created_at','INSERT')
      AND has_column_privilege('mano_care_app','mano_care.followup_review_receipts','followup_id','INSERT')
      AND has_column_privilege('mano_care_app','mano_care.followup_review_receipts','reviewer_id','INSERT')
    ) END
    AND NOT has_any_column_privilege('mano_care_app','mano_care.messages','UPDATE')
    AND CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='messages' AND column_name='followup_id') THEN (
      has_column_privilege('mano_care_app','mano_care.messages','followup_id','INSERT')
      AND EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='mano_care' AND tablename='messages' AND policyname='message_followup_scope' AND permissive='RESTRICTIVE' AND cmd='INSERT')
    ) ELSE true END
  UNION ALL SELECT '14_required_functions',NOT EXISTS (
    SELECT 1 FROM (VALUES ('actor'),('touch_session'),('logout'),('prune_expired')) f(name)
    WHERE NOT has_function_privilege('mano_care_app',format('mano_care.%I()',f.name),'EXECUTE'))
    AND NOT EXISTS (
      SELECT 1 FROM optional_api_functions f
      LEFT JOIN pg_proc p ON p.oid=to_regprocedure(f.signature)
      WHERE p.oid IS NULL OR NOT p.prosecdef
        OR p.proowner=(SELECT oid FROM runtime_role)
        OR NOT COALESCE(p.proconfig @> ARRAY['search_path=pg_catalog'],false)
        OR NOT has_function_privilege('mano_care_app',p.oid,'EXECUTE')
        OR EXISTS(SELECT 1 FROM aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) acl
          WHERE acl.grantee=0 AND acl.privilege_type='EXECUTE'))
    AND NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname IN ('mano_sms_delivery','mano_guest_delivery','mano_owner_web')
      AND (has_function_privilege('mano_care_app',p.oid,'EXECUTE')
        OR EXISTS(SELECT 1 FROM aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) acl
          WHERE acl.grantee=0 AND acl.privilege_type='EXECUTE')))
  UNION ALL SELECT '15_no_clinical_table_delete',NOT EXISTS(SELECT 1 FROM expected_rls
    WHERE has_table_privilege('mano_care_app',format('mano_care.%I',name),'DELETE'))
  UNION ALL SELECT '16_no_public_clinical_grants',NOT EXISTS(
    SELECT 1 FROM information_schema.table_privileges
    WHERE table_schema='mano_care' AND grantee='PUBLIC')
    AND NOT EXISTS(SELECT 1 FROM information_schema.column_privileges
      WHERE table_schema='mano_care' AND grantee='PUBLIC')
  UNION ALL SELECT '17_no_direct_account_access',NOT has_any_column_privilege('mano_care_app','mano_care.accounts','SELECT')
    AND NOT has_any_column_privilege('mano_care_app','mano_care.accounts','INSERT')
    AND NOT has_table_privilege('mano_care_app','mano_care.accounts','DELETE,TRUNCATE')
  UNION ALL SELECT '18_no_direct_session_mutation',NOT has_any_column_privilege('mano_care_app','mano_care.sessions','UPDATE')
    AND NOT has_table_privilege('mano_care_app','mano_care.sessions','DELETE,TRUNCATE')
  UNION ALL SELECT '19_no_clinical_truncate',NOT EXISTS(SELECT 1 FROM expected_rls
    WHERE has_table_privilege('mano_care_app',format('mano_care.%I',name),'TRUNCATE'))
) checks ORDER BY check_name;
