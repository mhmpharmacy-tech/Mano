-- Optional migration: queue generic care-update notifications after device registration.
-- No delivery worker, public API, or production enablement is installed here.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
END $$;

CREATE TABLE mano_care.notice_push_outbox (
 session_digest text NOT NULL REFERENCES mano_care.notice_push_devices(session_digest) ON DELETE CASCADE,
 case_id uuid NOT NULL REFERENCES mano_care.cases(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('card','message','recall')),
 event_id uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 expires_at timestamptz NOT NULL DEFAULT statement_timestamp()+interval '10 minutes',
 PRIMARY KEY(session_digest,kind,event_id),
 CHECK(expires_at>created_at)
);
CREATE INDEX notice_push_outbox_expiry ON mano_care.notice_push_outbox(expires_at);
CREATE INDEX notice_push_outbox_case ON mano_care.notice_push_outbox(case_id);
REVOKE ALL ON mano_care.notice_push_outbox FROM PUBLIC,mano_care_app;

-- Events carry no message body, medication, dose, or patient name.
CREATE FUNCTION mano_care.enqueue_push_notice() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE event_kind text; event_key uuid; target_case uuid;
BEGIN
 target_case:=NEW.case_id;
 event_key:=target_case;
 IF TG_TABLE_NAME='cards' THEN
   event_kind:='card';
 ELSIF TG_TABLE_NAME='messages' THEN
   IF NEW.author_role<>'pharmacist' THEN RETURN NEW; END IF;
   event_kind:='message'; event_key:=NEW.id;
 ELSIF TG_TABLE_NAME='card_recalls' THEN
   event_kind:='recall';
   DELETE FROM mano_care.notice_push_outbox WHERE case_id=target_case AND kind<>'recall';
 ELSE
   RAISE EXCEPTION 'Unsupported push source';
 END IF;
 DELETE FROM mano_care.notice_push_outbox WHERE expires_at<=statement_timestamp();
 INSERT INTO mano_care.notice_push_outbox(session_digest,case_id,kind,event_id)
 SELECT d.session_digest,c.id,event_kind,event_key
 FROM mano_care.cases c
 JOIN mano_care.eligible_accounts a ON a.id=c.family_id AND a.role='family'
 JOIN mano_care.pharmacies p ON p.id=c.pharmacy_id AND p.active
 JOIN mano_care.sessions s ON s.account_id=a.id
 JOIN mano_care.notice_push_devices d ON d.session_digest=s.digest
 WHERE c.id=target_case AND c.withdrawn_at IS NULL
   AND s.expires_at>statement_timestamp()
   AND s.last_seen>statement_timestamp()-interval '30 minutes'
   AND d.consent_at<=statement_timestamp()
   AND (event_kind='recall' OR NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id))
 ON CONFLICT(session_digest,kind,event_id) DO NOTHING;
 RETURN NEW;
END $$;

CREATE FUNCTION mano_care.cancel_withdrawn_push() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.withdrawn_at IS NOT NULL THEN
   DELETE FROM mano_care.notice_push_outbox WHERE case_id=NEW.id;
 END IF;
 RETURN NEW;
END $$;

-- Replacing a subscription requires a new consent boundary; do not transfer old jobs.
CREATE FUNCTION mano_care.cancel_replaced_push() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 DELETE FROM mano_care.notice_push_outbox WHERE session_digest=OLD.session_digest;
 RETURN NEW;
END $$;

CREATE FUNCTION mano_care.cancel_inactive_push() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF OLD.active AND NOT NEW.active THEN
   DELETE FROM mano_care.notice_push_devices d USING mano_care.sessions s
    WHERE d.session_digest=s.digest AND s.account_id=NEW.id;
 END IF;
 RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION mano_care.enqueue_push_notice(),mano_care.cancel_withdrawn_push(),mano_care.cancel_replaced_push(),mano_care.cancel_inactive_push() FROM PUBLIC,mano_care_app;
CREATE TRIGGER push_notice_card AFTER INSERT ON mano_care.cards FOR EACH ROW EXECUTE FUNCTION mano_care.enqueue_push_notice();
CREATE TRIGGER push_notice_message AFTER INSERT ON mano_care.messages FOR EACH ROW EXECUTE FUNCTION mano_care.enqueue_push_notice();
CREATE TRIGGER push_notice_recall AFTER INSERT ON mano_care.card_recalls FOR EACH ROW EXECUTE FUNCTION mano_care.enqueue_push_notice();
CREATE TRIGGER push_notice_withdraw AFTER UPDATE OF withdrawn_at ON mano_care.cases FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_withdrawn_push();
CREATE TRIGGER push_notice_replace AFTER UPDATE OF endpoint_digest,subscription_cipher,consent_at ON mano_care.notice_push_devices FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_replaced_push();
CREATE TRIGGER push_notice_disable AFTER UPDATE OF active ON mano_care.accounts FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_inactive_push();

-- Internal eligibility projection only. A future worker must recheck eligibility
-- immediately before claiming and sending under the same account lock as revocation.
CREATE VIEW mano_care.eligible_push_notices WITH (security_barrier=true) AS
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
 AND (q.kind='recall' OR NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id));
REVOKE ALL ON mano_care.eligible_push_notices FROM PUBLIC,mano_care_app;
COMMIT;
