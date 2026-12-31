BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' THEN RAISE EXCEPTION 'Disposable mano_care required'; END IF;
END $$;
INSERT INTO mano_care.accounts(id,label,role) VALUES('10000000-0000-4000-8000-000000000001','Synthetic family hidden','family');
SET LOCAL ROLE mano_care_owner_web;
DO $$
DECLARE pharmacy uuid; staff uuid; result text; data jsonb;
BEGIN
 IF EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='mano_care' AND c.relname IN ('accounts','children','cards','staff_passwords') AND has_table_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,DELETE')) THEN RAISE EXCEPTION 'Direct access must be denied'; END IF;
 IF (mano_owner_web.overview()->>'families')::int<>1 THEN RAISE EXCEPTION 'Family count incorrect'; END IF;
 IF mano_owner_web.staff_page(NULL)::text LIKE '%Synthetic family hidden%' THEN RAISE EXCEPTION 'Leaked family'; END IF;
 pharmacy:=mano_owner_web.create_pharmacy('Fixture pharmacy');
 staff:=mano_owner_web.create_staff('Fixture pharmacist',pharmacy);
 data:=mano_owner_web.staff_page(NULL);
 IF NOT (data @> jsonb_build_array(jsonb_build_object('id',staff,'active',false,'pending',true))) THEN RAISE EXCEPTION 'Pending account missing'; END IF;
 BEGIN PERFORM mano_owner_web.staff_access('10000000-0000-4000-8000-000000000001','suspend',NULL);RAISE EXCEPTION USING ERRCODE='P9999',MESSAGE='Family action accepted';EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL;END;
 BEGIN PERFORM mano_owner_web.staff_access(staff,'approve','SYNTHETIC');RAISE EXCEPTION USING ERRCODE='P9999',MESSAGE='Fake verification accepted';EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL;END;
 BEGIN PERFORM mano_owner_web.setup_staff(staff,repeat('a',64),repeat('c',64),repeat('b',64));RAISE EXCEPTION USING ERRCODE='P9999',MESSAGE='Locked enrollment accepted';EXCEPTION WHEN SQLSTATE 'P0001' THEN NULL;END;
 result:=mano_owner_web.staff_access(staff,'approve','fixture-review-reference');
 IF result<>'approved' THEN RAISE EXCEPTION 'Approval failed'; END IF;
 IF mano_owner_web.setup_staff(staff,repeat('a',64),repeat('c',64),repeat('b',64))<>'setup_issued' THEN RAISE EXCEPTION 'Setup failed'; END IF;
 PERFORM set_config('mano_test.owner_staff_id',staff::text,true);
 PERFORM set_config('mano_test.owner_pharmacy_id',pharmacy::text,true);
END $$;
RESET ROLE;
INSERT INTO mano_care.sessions(digest,account_id) VALUES('fixture-digest',current_setting('mano_test.owner_staff_id')::uuid);
SET LOCAL ROLE mano_care_owner_web;
DO $$ BEGIN
 IF mano_owner_web.staff_access(current_setting('mano_test.owner_staff_id')::uuid,'suspend',NULL)<>'suspended' THEN RAISE EXCEPTION 'Suspension failed'; END IF;
 IF mano_owner_web.staff_audit(NULL)::text LIKE '%family_created%' THEN RAISE EXCEPTION 'Family audit exposed'; END IF;
 IF mano_owner_web.pharmacy_access(current_setting('mano_test.owner_pharmacy_id')::uuid,'suspend')->>'status'<>'suspended' THEN RAISE EXCEPTION 'Pharmacy suspend failed'; END IF;
 IF mano_owner_web.pharmacy_access(current_setting('mano_test.owner_pharmacy_id')::uuid,'reopen')->>'status'<>'reopened' THEN RAISE EXCEPTION 'Pharmacy reopen failed'; END IF;
 IF mano_owner_web.staff_page(NULL) @> jsonb_build_array(jsonb_build_object('id',current_setting('mano_test.owner_staff_id')::uuid,'active',true)) THEN RAISE EXCEPTION 'Reopen bypassed individual approval'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM mano_care.sessions WHERE digest='fixture-digest') OR EXISTS(SELECT 1 FROM mano_care.staff_setup_tokens WHERE account_id=current_setting('mano_test.owner_staff_id')::uuid) THEN RAISE EXCEPTION 'Revocation failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM mano_care.accounts WHERE id='10000000-0000-4000-8000-000000000001' AND active) THEN RAISE EXCEPTION 'Family changed'; END IF;
 IF has_schema_privilege('mano_care_app','mano_owner_web','USAGE') OR has_function_privilege('mano_care_app','mano_owner_web.overview()','EXECUTE') THEN RAISE EXCEPTION 'Public role may use owner API'; END IF;
 IF (SELECT rolcanlogin FROM pg_roles WHERE rolname='mano_care_owner_web') THEN RAISE EXCEPTION 'Role prematurely activated'; END IF;
END $$;
ROLLBACK;
