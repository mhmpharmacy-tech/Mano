-- Owner-only extension after notice-push-outbox.sql.
-- At-most-once best-effort notices: a claimed event is consumed before transport.
-- No delivery service, external transport or production activation is installed.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mano_care_push_worker' AND rolcanlogin
   AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls OR rolreplication)
   AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=pg_roles.oid)) THEN
   RAISE EXCEPTION 'Restricted push worker role required';
 END IF;
END $$;
CREATE FUNCTION mano_care.push_claim() RETURNS TABLE(session_digest text,subscription_cipher text,endpoint_digest text,valid_until timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE candidate record;
BEGIN
 -- Dedicated worker connection holds session locks until dispatch completes.
 IF NOT pg_try_advisory_lock(hashtextextended('mano-push-worker-v1',9)) THEN RETURN; END IF;
 SELECT e.session_digest,e.case_id,e.kind,e.event_id,c.family_id INTO candidate
 FROM mano_care.eligible_push_notices e JOIN mano_care.cases c ON c.id=e.case_id
 ORDER BY (e.kind='recall') DESC,e.created_at,e.event_id,e.session_digest LIMIT 1;
 IF NOT FOUND THEN RETURN; END IF;
 IF NOT pg_try_advisory_lock(hashtextextended(candidate.family_id::text,0)) THEN RETURN; END IF;
 IF NOT pg_try_advisory_lock(hashtextextended(candidate.case_id::text,1)) THEN RETURN; END IF;
 -- Recheck against current consent and session, not the pre-lock snapshot.
 -- Never expose case identifiers, clinical records or message text to the worker.
 RETURN QUERY
 DELETE FROM mano_care.notice_push_outbox q
 USING mano_care.eligible_push_notices e,mano_care.notice_push_devices d,mano_care.sessions s
 WHERE q.session_digest=candidate.session_digest AND q.kind=candidate.kind AND q.event_id=candidate.event_id
 AND e.session_digest=q.session_digest AND e.kind=q.kind AND e.event_id=q.event_id
 AND d.session_digest=q.session_digest AND s.digest=d.session_digest
 AND least(q.expires_at,s.expires_at,s.last_seen+interval '30 minutes')>clock_timestamp()
 RETURNING d.session_digest,d.subscription_cipher,d.endpoint_digest,
   least(q.expires_at,s.expires_at,s.last_seen+interval '30 minutes');
END $$;
REVOKE ALL ON FUNCTION mano_care.push_claim() FROM PUBLIC,mano_care_app;
GRANT USAGE ON SCHEMA mano_care TO mano_care_push_worker;
GRANT EXECUTE ON FUNCTION mano_care.push_claim() TO mano_care_push_worker;
COMMIT;
