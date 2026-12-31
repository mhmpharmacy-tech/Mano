-- Scoped foundation for an owner panel on the existing web service.
-- Deliberately NOLOGIN; do not activate until the separate authenticated owner
-- gateway, per-role client identity and complete end-to-end tests are ready.
BEGIN;
DO $$
BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' OR
    to_regclass('mano_care.owner_audit') IS NULL OR to_regclass('mano_care.staff_email_bindings') IS NULL
 THEN RAISE EXCEPTION 'Verified database owner and migrations required'; END IF;
END $$;
CREATE ROLE mano_care_owner_web NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE SCHEMA mano_owner_web;
REVOKE ALL ON SCHEMA mano_owner_web FROM PUBLIC,mano_care_app;
GRANT USAGE ON SCHEMA mano_owner_web TO mano_care_owner_web;

CREATE FUNCTION mano_owner_web.overview() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT jsonb_build_object(
 'families',(SELECT count(*) FROM mano_care.accounts WHERE role='family' AND active AND label !~ '^demo-[a-z0-9-]{1,40}$'),
 'staff',(SELECT count(*) FROM mano_care.eligible_accounts WHERE role='pharmacist'),
 'pending',(SELECT count(*) FROM mano_care.accounts WHERE role='pharmacist' AND NOT active AND verification_ref='OWNER-APPROVAL-PENDING'),
 'suspended',(SELECT count(*) FROM mano_care.accounts WHERE role='pharmacist' AND NOT active AND verification_ref<>'OWNER-APPROVAL-PENDING'),
 'pharmacies',(SELECT count(*) FROM mano_care.pharmacies WHERE active))
$$;
CREATE FUNCTION mano_owner_web.staff_page(after_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(page) ORDER BY page.id),'[]'::jsonb) FROM (
 SELECT a.id,a.label,a.active,p.name AS pharmacy,p.active AS pharmacy_active,
 a.verification_ref='OWNER-APPROVAL-PENDING' AS pending,
 EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id) AS has_key,
 EXISTS(SELECT 1 FROM mano_care.staff_passwords s WHERE s.account_id=a.id) AS has_password
 FROM mano_care.accounts a JOIN mano_care.pharmacies p ON p.id=a.pharmacy_id
 WHERE a.role='pharmacist' AND (after_id IS NULL OR a.id>after_id) ORDER BY a.id LIMIT 51
 ) page
$$;
CREATE FUNCTION mano_owner_web.pharmacy_page(after_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(page) ORDER BY page.id),'[]'::jsonb) FROM (
 SELECT id,name,active FROM mano_care.pharmacies WHERE after_id IS NULL OR id>after_id ORDER BY id LIMIT 51
 ) page
$$;
CREATE FUNCTION mano_owner_web.staff_audit(before_id bigint) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT coalesce(jsonb_agg(to_jsonb(page) ORDER BY page.id::bigint DESC),'[]'::jsonb) FROM (
 SELECT id::text,event_at,subject_id,kind FROM mano_care.owner_audit
 WHERE kind IN ('staff_created','staff_approved','staff_suspended','staff_verification_changed','pharmacy_created','pharmacy_enabled','pharmacy_disabled')
 AND (before_id IS NULL OR id<before_id) ORDER BY owner_audit.id DESC LIMIT 51
 ) page
$$;
CREATE FUNCTION mano_owner_web.create_pharmacy(p_name text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE new_id uuid;
BEGIN
 IF p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Invalid name'; END IF;
 p_name:=btrim(p_name);
 PERFORM pg_advisory_xact_lock(hashtextextended(lower(p_name),3));
 IF EXISTS(SELECT 1 FROM mano_care.pharmacies WHERE lower(name)=lower(p_name)) THEN RAISE EXCEPTION 'Existing pharmacy'; END IF;
 INSERT INTO mano_care.pharmacies(name) VALUES(p_name) RETURNING id INTO new_id;
 RETURN new_id;
END $$;
CREATE FUNCTION mano_owner_web.create_staff(p_label text,p_pharmacy uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE new_id uuid;
BEGIN
 IF p_label IS NULL OR length(btrim(p_label)) NOT BETWEEN 1 AND 80 OR btrim(p_label) ~* '^demo-' OR p_pharmacy IS NULL THEN RAISE EXCEPTION 'Invalid pharmacist'; END IF;
 p_label:=btrim(p_label);
 PERFORM pg_advisory_xact_lock(hashtextextended(p_pharmacy::text,2));
 PERFORM 1 FROM mano_care.pharmacies WHERE id=p_pharmacy AND active FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Active pharmacy required'; END IF;
 IF EXISTS(SELECT 1 FROM mano_care.accounts WHERE role='pharmacist' AND pharmacy_id=p_pharmacy AND lower(label)=lower(p_label)) THEN RAISE EXCEPTION 'Existing account'; END IF;
 INSERT INTO mano_care.accounts(label,role,pharmacy_id,verification_ref,active)
 VALUES(p_label,'pharmacist',p_pharmacy,'OWNER-APPROVAL-PENDING',false) RETURNING id INTO new_id;
 RETURN new_id;
END $$;
CREATE FUNCTION mano_owner_web.staff_access(p_account uuid,p_action text,p_reference text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE account record;
BEGIN
 IF p_account IS NULL OR p_action IS NULL OR p_action NOT IN ('approve','suspend') THEN RAISE EXCEPTION 'Invalid action'; END IF;
 IF p_action='approve' AND (p_reference IS NULL OR length(btrim(p_reference)) NOT BETWEEN 8 AND 160 OR btrim(p_reference) ~* '^(SYNTHETIC|DEMO|TEST|OWNER-APPROVAL-PENDING)') THEN RAISE EXCEPTION 'Verification required'; END IF;
 IF p_action='suspend' AND p_reference IS NOT NULL THEN RAISE EXCEPTION 'Unexpected reference'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_account::text,0));
 SELECT a.active,a.verification_ref,p.active AS pharmacy_active INTO account
 FROM mano_care.accounts a JOIN mano_care.pharmacies p ON p.id=a.pharmacy_id
 WHERE a.id=p_account AND a.role='pharmacist' FOR UPDATE OF a;
 IF NOT FOUND THEN RAISE EXCEPTION 'Pharmacist unavailable'; END IF;
 IF p_action='approve' THEN
  IF account.active OR NOT account.pharmacy_active OR account.verification_ref ~* '^SYNTHETIC-TEST$' THEN RAISE EXCEPTION 'Separate review required'; END IF;
  UPDATE mano_care.accounts SET active=true,verification_ref=btrim(p_reference) WHERE id=p_account;
  RETURN 'approved';
 END IF;
 UPDATE mano_care.accounts SET active=false WHERE id=p_account;
 DELETE FROM mano_care.sessions WHERE account_id=p_account;
 DELETE FROM mano_care.invitations WHERE account_id=p_account;
 DELETE FROM mano_care.challenges WHERE account_id=p_account;
 DELETE FROM mano_care.staff_login_challenges WHERE account_id=p_account;
 DELETE FROM mano_care.staff_setup_tokens WHERE account_id=p_account;
 RETURN CASE WHEN account.active THEN 'suspended' ELSE 'already_suspended' END;
END $$;
CREATE FUNCTION mano_owner_web.setup_staff(p_account uuid,p_lookup text,p_cipher text,p_digest text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE present_lookup text;
BEGIN
 IF p_account IS NULL OR p_lookup IS NULL OR p_lookup !~ '^[a-f0-9]{64}$' OR p_digest IS NULL OR p_digest !~ '^[a-f0-9]{64}$' OR p_cipher IS NULL OR length(p_cipher) NOT BETWEEN 40 AND 1024 THEN RAISE EXCEPTION 'Invalid setup'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_account::text,0));
 PERFORM 1 FROM mano_care.accounts a JOIN mano_care.pharmacies p ON p.id=a.pharmacy_id
 WHERE a.id=p_account AND a.role='pharmacist' AND a.active AND p.active AND a.label !~* '^demo-'
 AND a.verification_ref !~* '^(SYNTHETIC|DEMO|TEST|OWNER-APPROVAL-PENDING)'
 AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)
 AND NOT EXISTS(SELECT 1 FROM mano_care.staff_passwords s WHERE s.account_id=a.id) FOR UPDATE OF a;
 IF NOT FOUND THEN RAISE EXCEPTION 'Approved uncredentialed pharmacist required'; END IF;
 SELECT email_lookup INTO present_lookup FROM mano_care.staff_email_bindings WHERE account_id=p_account;
 IF FOUND THEN
  IF present_lookup<>p_lookup THEN RAISE EXCEPTION 'Separate identity recovery required'; END IF;
 ELSE
  INSERT INTO mano_care.staff_email_bindings(account_id,email_lookup,email_cipher) VALUES(p_account,p_lookup,p_cipher);
  INSERT INTO mano_care.staff_auth_limits(account_id) VALUES(p_account);
 END IF;
 DELETE FROM mano_care.invitations WHERE account_id=p_account;
 DELETE FROM mano_care.challenges WHERE account_id=p_account;
 INSERT INTO mano_care.staff_setup_tokens(account_id,digest) VALUES(p_account,p_digest)
 ON CONFLICT(account_id) DO UPDATE SET digest=EXCLUDED.digest,expires_at=now()+interval '15 minutes';
 RETURN 'setup_issued';
END $$;
CREATE FUNCTION mano_owner_web.pharmacy_access(p_pharmacy uuid,p_action text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE account_id uuid;ids uuid[];was_active boolean;
BEGIN
 IF p_pharmacy IS NULL OR p_action IS NULL OR p_action NOT IN ('suspend','reopen') THEN RAISE EXCEPTION 'Invalid action'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_pharmacy::text,2));
 SELECT active INTO was_active FROM mano_care.pharmacies WHERE id=p_pharmacy;
 IF NOT FOUND THEN RAISE EXCEPTION 'Pharmacy unavailable'; END IF;
 SELECT coalesce(array_agg(id ORDER BY id),'{}'::uuid[]) INTO ids
 FROM mano_care.accounts WHERE pharmacy_id=p_pharmacy AND role='pharmacist';
 FOREACH account_id IN ARRAY ids LOOP PERFORM pg_advisory_xact_lock(hashtextextended(account_id::text,0)); END LOOP;
 IF p_action='reopen' AND (was_active OR EXISTS(SELECT 1 FROM mano_care.accounts WHERE id=ANY(ids) AND active)) THEN RAISE EXCEPTION 'Separate review required'; END IF;
 UPDATE mano_care.accounts SET active=false WHERE id=ANY(ids) AND role='pharmacist' AND active;
 DELETE FROM mano_care.sessions WHERE sessions.account_id=ANY(ids);
 DELETE FROM mano_care.invitations WHERE invitations.account_id=ANY(ids);
 DELETE FROM mano_care.challenges WHERE challenges.account_id=ANY(ids);
 DELETE FROM mano_care.staff_login_challenges WHERE staff_login_challenges.account_id=ANY(ids);
 DELETE FROM mano_care.staff_setup_tokens WHERE staff_setup_tokens.account_id=ANY(ids);
 UPDATE mano_care.pharmacies SET active=(p_action='reopen') WHERE id=p_pharmacy;
 RETURN jsonb_build_object('status',CASE WHEN p_action='reopen' THEN 'reopened' ELSE 'suspended' END,'staffCount',cardinality(ids));
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA mano_owner_web FROM PUBLIC,mano_care_app;
GRANT EXECUTE ON FUNCTION mano_owner_web.overview(),mano_owner_web.staff_page(uuid),mano_owner_web.pharmacy_page(uuid),mano_owner_web.staff_audit(bigint),mano_owner_web.create_pharmacy(text),mano_owner_web.create_staff(text,uuid),mano_owner_web.staff_access(uuid,text,text),mano_owner_web.setup_staff(uuid,text,text,text),mano_owner_web.pharmacy_access(uuid,text) TO mano_care_owner_web;
-- No direct SELECT/UPDATE/INSERT/DELETE in mano_care, no family or clinical write.
COMMIT;
