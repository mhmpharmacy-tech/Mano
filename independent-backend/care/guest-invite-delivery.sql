-- Optional first guest invitation queue. Apply after guest handoff, retry,
-- directory, and SMS notice migrations. No provider, grants or login at runtime.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' OR NOT EXISTS(
 SELECT 1 FROM pg_roles WHERE rolname='mano_care_sms_notice_worker') THEN
 RAISE EXCEPTION 'Care owner and restricted SMS worker required'; END IF;
END $$;
CREATE SCHEMA mano_guest_delivery;
REVOKE ALL ON SCHEMA mano_guest_delivery FROM PUBLIC,mano_care_app;
CREATE TABLE mano_care.guest_invite_jobs(
 locator_digest text PRIMARY KEY CHECK(locator_digest ~ '^[0-9a-f]{64}$'),
 request_id uuid,
 issuer_id uuid NOT NULL REFERENCES mano_care.accounts(id),
 recipient_digest text NOT NULL CHECK(recipient_digest ~ '^[0-9a-f]{64}$'),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','cancelled','sending','accepted','uncertain')),
 created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 attempted_at timestamptz,settled_at timestamptz,
 CHECK((state IN ('pending','sending'))=(request_id IS NOT NULL))
);
CREATE INDEX ON mano_care.guest_invite_jobs(created_at,locator_digest) WHERE state='pending';
CREATE INDEX ON mano_care.guest_invite_jobs(recipient_digest,created_at);
CREATE INDEX ON mano_care.guest_invite_jobs(issuer_id,created_at);
CREATE INDEX ON mano_care.guest_invite_jobs(attempted_at) WHERE attempted_at IS NOT NULL;
REVOKE ALL ON mano_care.guest_invite_jobs FROM PUBLIC,mano_care_app,mano_care_sms_notice_worker;
CREATE FUNCTION mano_care.queue_guest_invite(p_digest text,p_request uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE staff record; g mano_care.guest_handoffs%ROWTYPE; prior text; s timestamptz:=statement_timestamp();
BEGIN
 SELECT * INTO staff FROM mano_care.actor() WHERE role='pharmacist' AND pharmacy_id IS NOT NULL;
 IF NOT FOUND OR p_request IS NULL OR p_digest IS NULL OR p_digest !~ '^[0-9a-f]{64}$' THEN RETURN NULL; END IF;
 SELECT * INTO g FROM mano_care.guest_handoffs WHERE locator_digest=p_digest AND issuer_id=staff.id
 AND pharmacy_id=staff.pharmacy_id AND consent_version='guest-sms-v1' AND request_fingerprint IS NOT NULL
 AND revoked_at IS NULL AND expires_at>s;
 IF NOT FOUND THEN RETURN NULL; END IF;
 -- Stable budget and one logical automatic invitation per handoff, including uncertain outcome.
 PERFORM pg_advisory_xact_lock(hashtextextended('guest-invite-issuer:'||staff.id::text,0));
 PERFORM pg_advisory_xact_lock(hashtextextended('guest-invite-recipient:'||g.recipient_digest,0));
 SELECT state INTO prior FROM mano_care.guest_invite_jobs WHERE locator_digest=p_digest AND issuer_id=staff.id;
 IF FOUND THEN RETURN prior; END IF;
 IF (SELECT count(*) FROM mano_care.guest_invite_jobs q WHERE q.recipient_digest=g.recipient_digest AND q.created_at>s-interval '10 minutes')>=1
 OR (SELECT count(*) FROM mano_care.guest_invite_jobs q WHERE q.recipient_digest=g.recipient_digest AND q.created_at>s-interval '1 day')>=3
 OR (SELECT count(*) FROM mano_care.guest_invite_jobs q WHERE q.issuer_id=staff.id AND q.created_at>s-interval '1 day')>=20 THEN RETURN NULL; END IF;
 INSERT INTO mano_care.guest_invite_jobs(locator_digest,request_id,issuer_id,recipient_digest)
 VALUES(p_digest,p_request,staff.id,g.recipient_digest) ON CONFLICT(locator_digest) DO NOTHING;
 RETURN 'pending';
END $$;
CREATE FUNCTION mano_care.cancel_pending_guest_invite() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF TG_OP='DELETE' OR (NEW.revoked_at IS NOT NULL AND OLD.revoked_at IS NULL) THEN
   -- Order a committed cancellation before a send claim; a provider acceptance
   -- cannot be unsent, but the guest link is still revoked by the original flow.
   PERFORM pg_advisory_xact_lock(hashtextextended(OLD.locator_digest,19));
   UPDATE mano_care.guest_invite_jobs SET state='cancelled',request_id=NULL,settled_at=clock_timestamp()
   WHERE locator_digest=OLD.locator_digest AND state='pending';
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER cancel_guest_invite_on_revoke BEFORE UPDATE OF revoked_at OR DELETE ON mano_care.guest_handoffs
FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_pending_guest_invite();
REVOKE ALL ON FUNCTION mano_care.queue_guest_invite(text,uuid),mano_care.cancel_pending_guest_invite() FROM PUBLIC,mano_care_app,mano_care_sms_notice_worker;
GRANT EXECUTE ON FUNCTION mano_care.queue_guest_invite(text,uuid) TO mano_care_app;
CREATE FUNCTION mano_guest_delivery.claim() RETURNS TABLE(locator_digest text,request_id uuid,issuer_id uuid,pharmacy_id uuid,recipient_digest text,phone_cipher text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE candidate text;
BEGIN
 UPDATE mano_care.guest_invite_jobs q SET state='cancelled',request_id=NULL,settled_at=clock_timestamp()
 WHERE q.state='pending' AND q.created_at<=statement_timestamp()-interval '1 hour';
 DELETE FROM mano_care.guest_invite_jobs q WHERE q.created_at<=statement_timestamp()-interval '2 days' AND q.state NOT IN ('pending','sending');
 -- Separate bounded first-invite budget; no automatic retry or bulk marketing.
 IF (SELECT count(*) FROM mano_care.guest_invite_jobs q WHERE q.attempted_at>statement_timestamp()-interval '1 day')>=30 THEN RETURN; END IF;
 SELECT q.locator_digest INTO candidate FROM mano_care.guest_invite_jobs q WHERE q.state='pending'
 ORDER BY q.created_at,q.locator_digest LIMIT 1 FOR UPDATE SKIP LOCKED;
 IF NOT FOUND OR NOT pg_try_advisory_lock(hashtextextended(candidate,19)) THEN RETURN; END IF;
 RETURN QUERY WITH eligible AS (
  SELECT q.locator_digest,q.request_id,q.issuer_id,g.pharmacy_id,q.recipient_digest,g.phone_cipher
  FROM mano_care.guest_invite_jobs q JOIN mano_care.guest_handoffs g ON g.locator_digest=q.locator_digest AND g.issuer_id=q.issuer_id AND g.recipient_digest=q.recipient_digest
  JOIN mano_care.eligible_accounts a ON a.id=g.issuer_id AND a.pharmacy_id=g.pharmacy_id AND a.role='pharmacist'
  WHERE q.locator_digest=candidate AND q.state='pending' AND g.consent_version='guest-sms-v1' AND g.revoked_at IS NULL AND g.expires_at>statement_timestamp()
 ), claimed AS (
  UPDATE mano_care.guest_invite_jobs q SET state='sending',attempted_at=clock_timestamp()
  FROM eligible e WHERE q.locator_digest=e.locator_digest AND q.state='pending' RETURNING e.*
 ) SELECT e.locator_digest,e.request_id,e.issuer_id,e.pharmacy_id,e.recipient_digest,e.phone_cipher FROM claimed e;
 IF NOT FOUND THEN UPDATE mano_care.guest_invite_jobs q SET state='cancelled',request_id=NULL,settled_at=clock_timestamp()
 WHERE q.locator_digest=candidate AND q.state='pending'; END IF;
END $$;
CREATE FUNCTION mano_guest_delivery.settle(p_digest text,p_outcome text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF p_outcome IS NULL OR p_outcome NOT IN ('accepted','uncertain') THEN RETURN false; END IF;
 UPDATE mano_care.guest_invite_jobs q SET state=p_outcome,request_id=NULL,settled_at=clock_timestamp()
 WHERE q.locator_digest=p_digest AND q.state='sending';
 RETURN FOUND;
END $$;
CREATE FUNCTION mano_guest_delivery.recover_uncertain() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 UPDATE mano_care.guest_invite_jobs SET state='uncertain',request_id=NULL,settled_at=clock_timestamp() WHERE state='sending'
$$;
REVOKE ALL ON FUNCTION mano_guest_delivery.claim(),mano_guest_delivery.settle(text,text),mano_guest_delivery.recover_uncertain() FROM PUBLIC,mano_care_app;
GRANT USAGE ON SCHEMA mano_guest_delivery TO mano_care_sms_notice_worker;
GRANT EXECUTE ON FUNCTION mano_guest_delivery.claim(),mano_guest_delivery.settle(text,text),mano_guest_delivery.recover_uncertain() TO mano_care_sms_notice_worker;
COMMIT;
