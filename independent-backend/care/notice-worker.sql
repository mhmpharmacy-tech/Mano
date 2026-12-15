-- Optional worker extension. Install only after notice-outbox.sql and after provisioning
-- a dedicated non-owner LOGIN role mano_care_notice_worker (no inherited privileges).
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mano_care_notice_worker' AND rolcanlogin
   AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls OR rolreplication)
   AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=pg_roles.oid)) THEN
   RAISE EXCEPTION 'Restricted notice worker role required';
 END IF;
END $$;
ALTER TABLE mano_care.notice_outbox ADD COLUMN attempted_at timestamptz;
ALTER TABLE mano_care.notice_outbox ADD COLUMN settled_at timestamptz;
CREATE FUNCTION mano_care.notice_claim() RETURNS TABLE(id uuid,family_id uuid,kind text,email_cipher text,email_lookup text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE candidate record;
BEGIN
 SELECT q.id,q.case_id,q.family_id INTO candidate FROM mano_care.notice_outbox q
 WHERE q.state='pending' ORDER BY (q.kind='recall') DESC,q.created_at,q.id
 LIMIT 1 FOR UPDATE SKIP LOCKED;
 IF NOT FOUND THEN RETURN; END IF;
 -- Session locks survive the committed claim and are released when the dedicated
 -- worker connection is closed. Try-lock avoids deadlocking a clinical transaction.
 IF NOT pg_try_advisory_lock(hashtextextended(candidate.family_id::text,0)) THEN RETURN; END IF;
 IF NOT pg_try_advisory_lock(hashtextextended(candidate.case_id::text,1)) THEN RETURN; END IF;
 RETURN QUERY
 WITH eligible AS (
  SELECT q.id,q.family_id,q.kind,b.email_cipher,b.email_lookup
  FROM mano_care.notice_outbox q JOIN mano_care.cases c ON c.id=q.case_id AND c.family_id=q.family_id
  JOIN mano_care.eligible_accounts a ON a.id=q.family_id AND a.role='family'
  JOIN mano_care.family_email_bindings b ON b.account_id=a.id
  JOIN mano_care.notice_verified_binding v ON v.account_id=b.account_id AND v.binding_lookup=b.email_lookup
  JOIN mano_care.notice_email_consent p ON p.account_id=b.account_id AND p.binding_lookup=b.email_lookup
   AND p.revision=q.consent_revision AND p.revoked_at IS NULL
  JOIN mano_care.pharmacies ph ON ph.id=c.pharmacy_id AND ph.active
  WHERE q.id=candidate.id AND q.state='pending' AND c.withdrawn_at IS NULL
   AND (q.kind='recall' OR NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id))
 ), claimed AS (
  UPDATE mano_care.notice_outbox q SET state='sending',attempted_at=clock_timestamp()
  FROM eligible e WHERE q.id=e.id AND q.state='pending' RETURNING e.*
 ) SELECT x.id,x.family_id,x.kind,x.email_cipher,x.email_lookup FROM claimed x;
 IF NOT FOUND THEN UPDATE mano_care.notice_outbox q SET state='cancelled',settled_at=clock_timestamp()
   WHERE q.id=candidate.id AND q.state='pending'; END IF;
END $$;
CREATE FUNCTION mano_care.notice_settle(job_id uuid,outcome text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF outcome NOT IN ('accepted','uncertain') OR outcome IS NULL THEN RAISE EXCEPTION 'Invalid outcome'; END IF;
 UPDATE mano_care.notice_outbox q SET state=outcome,settled_at=clock_timestamp() WHERE q.id=job_id AND q.state='sending';
 RETURN FOUND;
END $$;
-- Only call while holding the worker-wide session lock. A prior process might
-- have reached SMTP before crashing. Never automatically replay those events.
CREATE FUNCTION mano_care.notice_recover_uncertain() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 UPDATE mano_care.notice_outbox SET state='uncertain',settled_at=clock_timestamp() WHERE state='sending'
$$;
REVOKE ALL ON FUNCTION mano_care.notice_claim(),mano_care.notice_settle(uuid,text),mano_care.notice_recover_uncertain() FROM PUBLIC,mano_care_app;
GRANT USAGE ON SCHEMA mano_care TO mano_care_notice_worker;
GRANT EXECUTE ON FUNCTION mano_care.notice_claim(),mano_care.notice_settle(uuid,text),mano_care.notice_recover_uncertain() TO mano_care_notice_worker;
COMMIT;
