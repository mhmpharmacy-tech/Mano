-- Optional, separately consented reminder scheduling; session expiry is not extended.
-- Install after notice-push-worker.sql. Never derive timing from a medicine or dose.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
END $$;
CREATE TABLE mano_care.push_reminder_consent (
 session_digest text PRIMARY KEY REFERENCES mano_care.notice_push_devices(session_digest) ON DELETE CASCADE,
 consent_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE mano_care.push_reminder_slots (
 session_digest text NOT NULL REFERENCES mano_care.notice_push_devices(session_digest) ON DELETE CASCADE,
 case_id uuid NOT NULL REFERENCES mano_care.cases(id) ON DELETE CASCADE,
 due_at timestamptz NOT NULL,
 event_id uuid NOT NULL DEFAULT gen_random_uuid(),
 PRIMARY KEY(session_digest,case_id,due_at)
);
REVOKE ALL ON mano_care.push_reminder_consent,mano_care.push_reminder_slots FROM PUBLIC,mano_care_app,mano_care_push_worker;
ALTER TABLE mano_care.notice_push_outbox DROP CONSTRAINT notice_push_outbox_kind_check;
ALTER TABLE mano_care.notice_push_outbox ADD CHECK(kind IN ('card','message','recall','reminder'));

CREATE FUNCTION mano_care.push_reminder_preference() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM mano_care.push_reminder_consent p
 WHERE p.session_digest=current_setting('mano_care.session_digest',true)
 AND EXISTS(SELECT 1 FROM mano_care.actor() WHERE role='family'))
$$;
CREATE FUNCTION mano_care.set_push_reminder_preference(enabled boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE sid text:=current_setting('mano_care.session_digest',true);
BEGIN
 IF enabled IS NULL OR NOT EXISTS(SELECT 1 FROM mano_care.actor() WHERE role='family') THEN
   RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501';
 END IF;
 IF enabled THEN
   IF NOT EXISTS(SELECT 1 FROM mano_care.notice_push_devices d WHERE d.session_digest=sid) THEN
     RAISE EXCEPTION 'Device registration required' USING ERRCODE='42501';
   END IF;
   INSERT INTO mano_care.push_reminder_consent(session_digest) VALUES(sid) ON CONFLICT DO NOTHING;
 ELSE
   DELETE FROM mano_care.push_reminder_consent WHERE session_digest=sid;
   DELETE FROM mano_care.notice_push_outbox WHERE session_digest=sid AND kind='reminder';
 END IF;
 RETURN mano_care.push_reminder_preference();
END $$;
CREATE FUNCTION mano_care.clear_push_reminder_consent() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 DELETE FROM mano_care.push_reminder_consent WHERE session_digest=OLD.session_digest;
 RETURN NEW;
END $$;
CREATE TRIGGER push_reminder_renewal AFTER UPDATE OF endpoint_digest,subscription_cipher,consent_at ON mano_care.notice_push_devices
 FOR EACH ROW EXECUTE FUNCTION mano_care.clear_push_reminder_consent();

-- Validate the persisted explicit plan again. Bad or malformed rows fail closed.
CREATE FUNCTION mano_care.push_due_slots(plan jsonb,issued timestamptz,at_time timestamptz)
RETURNS SETOF timestamptz LANGUAGE plpgsql STABLE SET search_path=pg_catalog AS $$
DECLARE first_day date; last_day date; day_local date; t text; due timestamptz;
BEGIN
 IF plan IS NULL OR jsonb_typeof(plan)<>'object' OR plan->>'version' IS DISTINCT FROM 'daily-check-v1'
 OR plan->>'zone' IS DISTINCT FROM 'Asia/Tehran' OR issued IS NULL OR at_time IS NULL
 OR jsonb_typeof(plan->'times') IS DISTINCT FROM 'array' THEN RETURN; END IF;
 IF COALESCE(plan->>'startDate','') !~ '^20[2-9][0-9]-[0-9]{2}-[0-9]{2}$'
 OR COALESCE(plan->>'endDate','') !~ '^20[2-9][0-9]-[0-9]{2}-[0-9]{2}$'
 OR jsonb_array_length(plan->'times') NOT BETWEEN 1 AND 4 THEN RETURN; END IF;
 BEGIN
   first_day:=(plan->>'startDate')::date; last_day:=(plan->>'endDate')::date;
 EXCEPTION WHEN datetime_field_overflow OR invalid_datetime_format THEN RETURN;
 END;
 IF last_day-first_day NOT BETWEEN 0 AND 29 OR
 EXISTS(SELECT 1 FROM jsonb_array_elements(plan->'times') v WHERE jsonb_typeof(v)<>'string' OR (v#>>'{}') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
 OR (SELECT count(DISTINCT v) FROM jsonb_array_elements_text(plan->'times') v)<>jsonb_array_length(plan->'times') THEN RETURN; END IF;
 day_local:=(at_time AT TIME ZONE 'Asia/Tehran')::date;
 IF day_local<first_day OR day_local>last_day THEN RETURN; END IF;
 FOR t IN SELECT value FROM jsonb_array_elements_text(plan->'times') LOOP
   due:=(day_local+t::time) AT TIME ZONE 'Asia/Tehran';
   IF due>=issued AND due<=at_time AND at_time<due+interval '10 minutes' THEN RETURN NEXT due; END IF;
 END LOOP;
END $$;

CREATE FUNCTION mano_care.enqueue_due_push_reminders() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 WITH candidates AS (
 SELECT DISTINCT d.session_digest,c.id AS case_id,slot.due_at
 FROM mano_care.push_reminder_consent p
 JOIN mano_care.notice_push_devices d ON d.session_digest=p.session_digest
 JOIN mano_care.sessions s ON s.digest=d.session_digest
 JOIN mano_care.eligible_accounts a ON a.id=s.account_id AND a.role='family'
 JOIN mano_care.cases c ON c.family_id=a.id AND c.withdrawn_at IS NULL
 JOIN mano_care.pharmacies ph ON ph.id=c.pharmacy_id AND ph.active
 JOIN mano_care.cards k ON k.case_id=c.id
 CROSS JOIN LATERAL jsonb_array_elements(CASE
   WHEN k.review->'multiMedicine'->>'version'='multi-medicine-v1'
    AND jsonb_typeof(k.review->'multiMedicine'->'items')='array'
   THEN k.review->'multiMedicine'->'items'
   ELSE jsonb_build_array(k.review) END) AS item(value)
 CROSS JOIN LATERAL mano_care.push_due_slots(item.value->'reminder',k.issued_at,statement_timestamp()) AS slot(due_at)
 WHERE s.expires_at>statement_timestamp() AND s.last_seen>statement_timestamp()-interval '30 minutes'
 AND slot.due_at>=greatest(p.consent_at,d.consent_at)
 AND NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM mano_care.push_reminder_slots z WHERE z.session_digest=d.session_digest AND z.case_id=c.id AND z.due_at=slot.due_at)
 ORDER BY slot.due_at,d.session_digest,c.id LIMIT 120
 ), reserved AS (
 INSERT INTO mano_care.push_reminder_slots(session_digest,case_id,due_at)
 SELECT session_digest,case_id,due_at FROM candidates
 ON CONFLICT DO NOTHING RETURNING session_digest,case_id,due_at,event_id
 )
 INSERT INTO mano_care.notice_push_outbox(session_digest,case_id,kind,event_id,created_at,expires_at)
 SELECT session_digest,case_id,'reminder',event_id,statement_timestamp(),due_at+interval '10 minutes'
 FROM reserved WHERE due_at+interval '10 minutes'>statement_timestamp()
 ON CONFLICT DO NOTHING
$$;

CREATE OR REPLACE VIEW mano_care.eligible_push_notices WITH (security_barrier=true) AS
 SELECT q.session_digest,q.case_id,q.kind,q.event_id,q.created_at,q.expires_at
 FROM mano_care.notice_push_outbox q
 JOIN mano_care.notice_push_devices d ON d.session_digest=q.session_digest
 JOIN mano_care.sessions s ON s.digest=d.session_digest
 JOIN mano_care.cases c ON c.id=q.case_id AND c.family_id=s.account_id
 JOIN mano_care.eligible_accounts a ON a.id=c.family_id AND a.role='family'
 JOIN mano_care.pharmacies p ON p.id=c.pharmacy_id AND p.active
 WHERE q.expires_at>statement_timestamp()
 AND s.expires_at>statement_timestamp()
 AND s.last_seen>statement_timestamp()-interval '30 minutes'
 AND d.consent_at<=q.created_at AND c.withdrawn_at IS NULL
 AND (q.kind='recall' OR NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id))
 AND (q.kind<>'reminder' OR EXISTS(SELECT 1 FROM mano_care.push_reminder_consent x WHERE x.session_digest=q.session_digest AND x.consent_at<=q.created_at));
REVOKE ALL ON FUNCTION mano_care.push_reminder_preference(),mano_care.set_push_reminder_preference(boolean),mano_care.clear_push_reminder_consent(),mano_care.push_due_slots(jsonb,timestamptz,timestamptz),mano_care.enqueue_due_push_reminders() FROM PUBLIC,mano_care_app,mano_care_push_worker;
GRANT EXECUTE ON FUNCTION mano_care.push_reminder_preference(),mano_care.set_push_reminder_preference(boolean) TO mano_care_app;
CREATE OR REPLACE FUNCTION mano_care.push_claim() RETURNS TABLE(session_digest text,subscription_cipher text,endpoint_digest text,valid_until timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $push_claim$
DECLARE candidate record;
BEGIN
 -- Dedicated worker connection holds session locks until dispatch completes.
 IF NOT pg_try_advisory_lock(hashtextextended('mano-push-worker-v1',9)) THEN RETURN; END IF;
 PERFORM mano_care.enqueue_due_push_reminders();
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
END $push_claim$;
COMMIT;
