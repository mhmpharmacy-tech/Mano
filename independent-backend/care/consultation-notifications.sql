-- Apply as database owner after staff-email.sql. No historic requests are emailed.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
END $$;
CREATE TABLE mano_care.consultation_notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), case_id uuid NOT NULL REFERENCES mano_care.cases,
 account_id uuid NOT NULL REFERENCES mano_care.accounts,
 created_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz,
 attempts integer NOT NULL DEFAULT 0, next_attempt_at timestamptz NOT NULL DEFAULT now(),
 lease uuid, lease_until timestamptz, email_accepted_at timestamptz,
 UNIQUE(case_id,account_id)
);
REVOKE ALL ON mano_care.consultation_notifications FROM PUBLIC,mano_care_app;
CREATE INDEX ON mano_care.consultation_notifications(next_attempt_at) WHERE email_accepted_at IS NULL;
CREATE FUNCTION mano_care.enqueue_consultation_notification() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 INSERT INTO mano_care.consultation_notifications(case_id,account_id)
 SELECT NEW.id,a.id FROM mano_care.eligible_accounts a
 WHERE a.role='pharmacist' AND a.pharmacy_id=NEW.pharmacy_id AND a.label !~* '^demo-';
 RETURN NEW;
END $$;
CREATE TRIGGER consultation_notification AFTER INSERT ON mano_care.cases
 FOR EACH ROW EXECUTE FUNCTION mano_care.enqueue_consultation_notification();
CREATE FUNCTION mano_care.consultation_inbox() RETURNS TABLE(id uuid,case_id uuid,created_at timestamptz,read_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT n.id,n.case_id,n.created_at,n.read_at FROM mano_care.consultation_notifications n
 JOIN mano_care.cases c ON c.id=n.case_id CROSS JOIN mano_care.actor() a
 WHERE a.role='pharmacist' AND a.id=n.account_id AND a.pharmacy_id=c.pharmacy_id AND c.withdrawn_at IS NULL
 ORDER BY n.created_at DESC,n.id LIMIT 100
$$;
CREATE FUNCTION mano_care.read_consultation_notification(notification uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 UPDATE mano_care.consultation_notifications n SET read_at=coalesce(n.read_at,now())
 FROM mano_care.actor() a,mano_care.cases c WHERE n.id=notification AND n.account_id=a.id
 AND a.role='pharmacist' AND c.id=n.case_id AND c.pharmacy_id=a.pharmacy_id AND c.withdrawn_at IS NULL
$$;
-- Workers hold a short lease; SMTP runs outside the database transaction.
CREATE FUNCTION mano_care.claim_consultation_email() RETURNS TABLE(id uuid,account_id uuid,email_cipher text,lease uuid)
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 WITH job AS (
 SELECT n.id FROM mano_care.consultation_notifications n
 JOIN mano_care.cases c ON c.id=n.case_id
 JOIN mano_care.eligible_accounts a ON a.id=n.account_id AND a.pharmacy_id=c.pharmacy_id AND a.role='pharmacist'
 JOIN mano_care.staff_email_bindings e ON e.account_id=a.id
 WHERE n.email_accepted_at IS NULL AND n.attempts<12 AND n.next_attempt_at<=now()
 AND (n.lease_until IS NULL OR n.lease_until<now()) AND c.withdrawn_at IS NULL AND a.label !~* '^demo-'
 ORDER BY n.next_attempt_at,n.created_at LIMIT 1 FOR UPDATE OF n SKIP LOCKED
 ), claimed AS (
 UPDATE mano_care.consultation_notifications n SET attempts=n.attempts+1,lease=gen_random_uuid(),lease_until=now()+interval '2 minutes'
 FROM job WHERE n.id=job.id RETURNING n.id,n.account_id,n.lease
 ) SELECT n.id,n.account_id,e.email_cipher,n.lease FROM claimed n JOIN mano_care.staff_email_bindings e ON e.account_id=n.account_id
$$;
CREATE FUNCTION mano_care.finish_consultation_email(notification uuid,claim uuid,accepted boolean) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 UPDATE mano_care.consultation_notifications SET email_accepted_at=CASE WHEN accepted THEN now() ELSE NULL END,
 lease=NULL,lease_until=NULL,next_attempt_at=now()+least(interval '1 hour',interval '15 seconds'*power(2,least(attempts,8)))
 WHERE id=notification AND lease=claim
$$;
REVOKE ALL ON FUNCTION mano_care.enqueue_consultation_notification(),mano_care.consultation_inbox(),mano_care.read_consultation_notification(uuid),mano_care.claim_consultation_email(),mano_care.finish_consultation_email(uuid,uuid,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.consultation_inbox(),mano_care.read_consultation_notification(uuid),mano_care.claim_consultation_email(),mano_care.finish_consultation_email(uuid,uuid,boolean) TO mano_care_app;
COMMIT;
