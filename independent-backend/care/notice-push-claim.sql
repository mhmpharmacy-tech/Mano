-- Optional extension of notice-push-outbox.sql. No sender or provider configuration.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user IN ('mano_care_app','mano_care_push_worker') THEN RAISE EXCEPTION 'Owner required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mano_care_push_worker' AND rolcanlogin
  AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls OR rolreplication)
  AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=pg_roles.oid))
 THEN RAISE EXCEPTION 'Restricted push worker required'; END IF;
END $$;
-- Destructive claim: generic hints are best effort, never replayed after a crash.
-- Hold the existing account and case session locks until the transport finishes.
CREATE FUNCTION mano_care.claim_push_notice() RETURNS TABLE(session_digest text,subscription_cipher text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE candidate record;
BEGIN
 SELECT e.session_digest,e.kind,e.event_id,e.case_id,s.account_id INTO candidate
 FROM mano_care.eligible_push_notices e JOIN mano_care.sessions s ON s.digest=e.session_digest
 ORDER BY (e.kind='recall') DESC,e.created_at,e.event_id,e.session_digest LIMIT 1;
 IF NOT FOUND THEN RETURN; END IF;
 IF NOT pg_try_advisory_lock(hashtextextended(candidate.account_id::text,0)) THEN RETURN; END IF;
 IF NOT pg_try_advisory_lock(hashtextextended(candidate.case_id::text,1)) THEN RETURN; END IF;
 -- Re-read eligibility under the locks. Never hand a revoked, replaced, expired
 -- or withdrawn subscription to the transport.
 RETURN QUERY WITH taken AS (
  DELETE FROM mano_care.notice_push_outbox q
  USING mano_care.eligible_push_notices e
  WHERE q.session_digest=e.session_digest AND q.kind=e.kind AND q.event_id=e.event_id
   AND q.session_digest=candidate.session_digest AND q.kind=candidate.kind AND q.event_id=candidate.event_id
  RETURNING q.session_digest
 )
 SELECT t.session_digest,d.subscription_cipher FROM taken t
 JOIN mano_care.notice_push_devices d ON d.session_digest=t.session_digest;
END $$;
REVOKE ALL ON FUNCTION mano_care.claim_push_notice() FROM PUBLIC,mano_care_app;
GRANT USAGE ON SCHEMA mano_care TO mano_care_push_worker;
GRANT EXECUTE ON FUNCTION mano_care.claim_push_notice() TO mano_care_push_worker;
COMMIT;
