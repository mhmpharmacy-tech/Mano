-- Optional independent-of-session, generic email reminder extension.
-- Install AFTER notice-outbox.sql and notice-worker.sql. Never infer a dose or time.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
END $$;
CREATE TABLE mano_care.notice_reminder_consent (
 account_id uuid PRIMARY KEY REFERENCES mano_care.notice_email_consent(account_id) ON DELETE CASCADE,
 consent_revision uuid NOT NULL,
 granted_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE mano_care.notice_reminder_slots (
 account_id uuid NOT NULL REFERENCES mano_care.accounts(id),
 case_id uuid NOT NULL REFERENCES mano_care.cases(id),
 due_at timestamptz NOT NULL,
 event_id uuid NOT NULL DEFAULT gen_random_uuid(),
 PRIMARY KEY(account_id,case_id,due_at)
);
REVOKE ALL ON mano_care.notice_reminder_consent,mano_care.notice_reminder_slots FROM PUBLIC,mano_care_app,mano_care_notice_worker;
ALTER TABLE mano_care.notice_outbox DROP CONSTRAINT notice_outbox_kind_check;
ALTER TABLE mano_care.notice_outbox ADD CHECK(kind IN ('card','replacement','recall','message','reminder'));
ALTER TABLE mano_care.notice_outbox ADD COLUMN expires_at timestamptz;
ALTER TABLE mano_care.notice_outbox ADD CHECK((kind='reminder')=(expires_at IS NOT NULL));

CREATE FUNCTION mano_care.notice_reminder_preference() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM mano_care.actor() a
 JOIN mano_care.notice_reminder_consent n ON n.account_id=a.id
 JOIN mano_care.notice_email_consent p ON p.account_id=a.id AND p.revision=n.consent_revision AND p.revoked_at IS NULL
 JOIN mano_care.family_email_bindings b ON b.account_id=a.id AND b.email_lookup=p.binding_lookup
 JOIN mano_care.notice_verified_binding v ON v.account_id=a.id AND v.binding_lookup=b.email_lookup
 WHERE a.role='family')
$$;
CREATE FUNCTION mano_care.cancel_reminder_consent() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 UPDATE mano_care.notice_outbox SET state='cancelled',settled_at=clock_timestamp()
 WHERE family_id=OLD.account_id AND kind='reminder' AND state='pending';
 RETURN OLD;
END $$;
CREATE TRIGGER notice_reminder_cancel AFTER DELETE ON mano_care.notice_reminder_consent
 FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_reminder_consent();
CREATE FUNCTION mano_care.invalidate_reminder_consent() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.revoked_at IS NOT NULL OR NEW.revision<>OLD.revision OR NEW.binding_lookup<>OLD.binding_lookup THEN
  DELETE FROM mano_care.notice_reminder_consent WHERE account_id=OLD.account_id;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER notice_reminder_invalidate AFTER UPDATE ON mano_care.notice_email_consent
 FOR EACH ROW EXECUTE FUNCTION mano_care.invalidate_reminder_consent();

CREATE FUNCTION mano_care.set_notice_reminder_preference(enabled boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE family uuid; rev uuid;
BEGIN
 SELECT id INTO family FROM mano_care.actor() WHERE role='family';
 IF family IS NULL OR enabled IS NULL THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF enabled THEN
  SELECT p.revision INTO rev FROM mano_care.notice_email_consent p
  JOIN mano_care.family_email_bindings b ON b.account_id=p.account_id AND b.email_lookup=p.binding_lookup
  JOIN mano_care.notice_verified_binding v ON v.account_id=b.account_id AND v.binding_lookup=b.email_lookup
  WHERE p.account_id=family AND p.revoked_at IS NULL;
  IF rev IS NULL THEN RAISE EXCEPTION 'Verified email consent required' USING ERRCODE='42501'; END IF;
  INSERT INTO mano_care.notice_reminder_consent(account_id,consent_revision) VALUES(family,rev)
  ON CONFLICT(account_id) DO NOTHING;
 ELSE
  DELETE FROM mano_care.notice_reminder_consent WHERE account_id=family;
 END IF;
 RETURN mano_care.notice_reminder_preference();
END $$;

CREATE FUNCTION mano_care.notice_due_reminder_slots(plan jsonb,issued timestamptz,at_time timestamptz)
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


CREATE FUNCTION mano_care.enqueue_due_email_reminders() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 WITH candidates AS (
 SELECT DISTINCT a.id AS account_id,c.id AS case_id,slot.due_at,p.revision
 FROM mano_care.notice_reminder_consent n
 JOIN mano_care.notice_email_consent p ON p.account_id=n.account_id AND p.revision=n.consent_revision AND p.revoked_at IS NULL
 JOIN mano_care.eligible_accounts a ON a.id=p.account_id AND a.role='family'
 JOIN mano_care.family_email_bindings b ON b.account_id=a.id AND b.email_lookup=p.binding_lookup
 JOIN mano_care.notice_verified_binding v ON v.account_id=b.account_id AND v.binding_lookup=b.email_lookup
 JOIN mano_care.cases c ON c.family_id=a.id AND c.withdrawn_at IS NULL
 JOIN mano_care.pharmacies ph ON ph.id=c.pharmacy_id AND ph.active
 JOIN mano_care.cards k ON k.case_id=c.id
 CROSS JOIN LATERAL jsonb_array_elements(CASE
  WHEN k.review->'multiMedicine'->>'version'='multi-medicine-v1'
   AND jsonb_typeof(k.review->'multiMedicine'->'items')='array'
  THEN k.review->'multiMedicine'->'items' ELSE jsonb_build_array(k.review) END) AS item(value)
 CROSS JOIN LATERAL mano_care.notice_due_reminder_slots(item.value->'reminder',k.issued_at,statement_timestamp()) AS slot(due_at)
 WHERE slot.due_at>=greatest(n.granted_at,p.granted_at,v.verified_at)
 AND NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id)
 AND NOT EXISTS(SELECT 1 FROM mano_care.notice_reminder_slots z WHERE z.account_id=a.id AND z.case_id=c.id AND z.due_at=slot.due_at)
 ORDER BY slot.due_at,a.id,c.id LIMIT 120
 ), reserved AS (
 INSERT INTO mano_care.notice_reminder_slots(account_id,case_id,due_at)
 SELECT account_id,case_id,due_at FROM candidates
 ON CONFLICT DO NOTHING RETURNING account_id,case_id,due_at,event_id
 )
 INSERT INTO mano_care.notice_outbox(case_id,family_id,consent_revision,kind,event_id,created_at,expires_at)
 SELECT z.case_id,z.account_id,c.revision,'reminder',z.event_id,statement_timestamp(),z.due_at+interval '10 minutes'
 FROM reserved z JOIN candidates c USING(account_id,case_id,due_at)
 WHERE z.due_at+interval '10 minutes'>statement_timestamp()
 ON CONFLICT DO NOTHING
$$;

REVOKE ALL ON FUNCTION mano_care.notice_reminder_preference(),mano_care.set_notice_reminder_preference(boolean),mano_care.cancel_reminder_consent(),mano_care.invalidate_reminder_consent(),mano_care.notice_due_reminder_slots(jsonb,timestamptz,timestamptz),mano_care.enqueue_due_email_reminders() FROM PUBLIC,mano_care_app,mano_care_notice_worker;
GRANT EXECUTE ON FUNCTION mano_care.notice_reminder_preference(),mano_care.set_notice_reminder_preference(boolean) TO mano_care_app;
CREATE OR REPLACE FUNCTION mano_care.notice_claim() RETURNS TABLE(id uuid,family_id uuid,kind text,email_cipher text,email_lookup text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE candidate record;
BEGIN
 PERFORM mano_care.enqueue_due_email_reminders();
 UPDATE mano_care.notice_outbox q SET state='cancelled',settled_at=clock_timestamp()
 WHERE q.kind='reminder' AND q.state='pending' AND q.expires_at<=clock_timestamp();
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
   AND (q.kind<>'reminder' OR (q.expires_at>clock_timestamp() AND EXISTS(
     SELECT 1 FROM mano_care.notice_reminder_consent n WHERE n.account_id=q.family_id
       AND n.consent_revision=q.consent_revision AND n.granted_at<=q.created_at)))
   AND (q.kind='recall' OR NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id))
 ), claimed AS (
  UPDATE mano_care.notice_outbox q SET state='sending',attempted_at=clock_timestamp()
  FROM eligible e WHERE q.id=e.id AND q.state='pending' RETURNING e.*
 ) SELECT x.id,x.family_id,x.kind,x.email_cipher,x.email_lookup FROM claimed x;
 IF NOT FOUND THEN UPDATE mano_care.notice_outbox q SET state='cancelled',settled_at=clock_timestamp()
   WHERE q.id=candidate.id AND q.state='pending'; END IF;
END $$;
COMMIT;
