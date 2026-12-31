-- Optional owner migration, after notice-worker.sql. No direct table grants.
BEGIN;
CREATE FUNCTION mano_care.notice_card_target(job_id uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT q.case_id FROM mano_care.notice_outbox q
 WHERE q.id=job_id AND q.state='sending' AND q.kind IN ('card','replacement')
$$;
REVOKE ALL ON FUNCTION mano_care.notice_card_target(uuid) FROM PUBLIC,mano_care_app;
GRANT EXECUTE ON FUNCTION mano_care.notice_card_target(uuid) TO mano_care_notice_worker;
COMMIT;
