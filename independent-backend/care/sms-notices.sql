-- Optional, default-off SMS notice queue and restricted independent worker role.
-- Apply as the dedicated database/schema owner after family-phone.sql.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Care owner required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mano_care_sms_notice_worker') THEN
   CREATE ROLE mano_care_sms_notice_worker NOLOGIN NOINHERIT;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles r WHERE rolname='mano_care_sms_notice_worker'
  AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls OR rolreplication OR rolinherit OR rolcanlogin)
  AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid)) THEN RAISE EXCEPTION 'Restricted NOLOGIN worker required'; END IF;
END $$;
CREATE SCHEMA mano_sms_delivery;
REVOKE ALL ON SCHEMA mano_sms_delivery FROM PUBLIC,mano_care_app;
CREATE TABLE mano_care.family_sms_notice_consent(
 account_id uuid PRIMARY KEY REFERENCES mano_care.family_phone_bindings(account_id) ON DELETE CASCADE,
 recipient_digest text NOT NULL CHECK(recipient_digest ~ '^[0-9a-f]{64}$'),
 revision uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
 granted_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 revoked_at timestamptz
);
CREATE TABLE mano_care.sms_notice_jobs(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 case_id uuid NOT NULL REFERENCES mano_care.cases,
 family_id uuid NOT NULL REFERENCES mano_care.accounts,
 consent_revision uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('card','reply')),
 event_id uuid NOT NULL,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','cancelled','sending','accepted','uncertain')),
 created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 attempted_at timestamptz,settled_at timestamptz,
 UNIQUE(kind,event_id)
);
CREATE INDEX ON mano_care.sms_notice_jobs(created_at,id) WHERE state='pending';
CREATE INDEX ON mano_care.sms_notice_jobs(family_id,created_at);
CREATE INDEX ON mano_care.sms_notice_jobs(attempted_at) WHERE attempted_at IS NOT NULL;
REVOKE ALL ON mano_care.family_sms_notice_consent,mano_care.sms_notice_jobs FROM PUBLIC,mano_care_app,mano_care_sms_notice_worker;

CREATE FUNCTION mano_care.family_sms_notice_preference() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT jsonb_build_object('verified',EXISTS(SELECT 1 FROM mano_care.family_phone_bindings b WHERE b.account_id=a.id),
 'enabled',EXISTS(SELECT 1 FROM mano_care.family_phone_bindings b JOIN mano_care.family_sms_notice_consent c
 ON c.account_id=b.account_id AND c.recipient_digest=b.recipient_digest AND c.revoked_at IS NULL WHERE b.account_id=a.id))
 FROM mano_care.actor() a WHERE a.role='family'
$$;
CREATE FUNCTION mano_care.set_family_sms_notice_preference(p_enabled boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE family uuid; recipient text;
BEGIN
 SELECT id INTO family FROM mano_care.actor() WHERE role='family';
 IF NOT FOUND OR p_enabled IS NULL THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(family::text,0));
 IF NOT EXISTS(SELECT 1 FROM mano_care.actor() a WHERE a.id=family AND a.role='family') THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF p_enabled THEN
   SELECT recipient_digest INTO recipient FROM mano_care.family_phone_bindings WHERE account_id=family;
   IF NOT FOUND THEN RAISE EXCEPTION 'Verified phone required' USING ERRCODE='42501'; END IF;
   INSERT INTO mano_care.family_sms_notice_consent(account_id,recipient_digest) VALUES(family,recipient)
   ON CONFLICT(account_id) DO UPDATE SET recipient_digest=excluded.recipient_digest,revision=gen_random_uuid(),granted_at=statement_timestamp(),revoked_at=NULL
   WHERE mano_care.family_sms_notice_consent.revoked_at IS NOT NULL OR mano_care.family_sms_notice_consent.recipient_digest<>excluded.recipient_digest;
 ELSE
   UPDATE mano_care.family_sms_notice_consent SET revoked_at=statement_timestamp() WHERE account_id=family AND revoked_at IS NULL;
 END IF;
 RETURN mano_care.family_sms_notice_preference();
END $$;
CREATE FUNCTION mano_care.enqueue_family_sms_notice() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE k text; event_key uuid; family uuid; s timestamptz:=statement_timestamp();
BEGIN
 IF TG_TABLE_NAME='cards' THEN k:='card';event_key:=NEW.case_id;
 ELSIF TG_TABLE_NAME='messages' THEN
   IF NEW.author_role<>'pharmacist' THEN RETURN NEW; END IF;
   k:='reply';event_key:=NEW.id;
 ELSE RAISE EXCEPTION 'Unexpected SMS notice source'; END IF;
 SELECT c.family_id INTO family FROM mano_care.cases c WHERE c.id=NEW.case_id AND c.withdrawn_at IS NULL;
 IF NOT FOUND THEN RETURN NEW; END IF;
 -- Serialize only enqueue budgets on a distinct namespace; no provider contact
 -- inside a clinical transaction. Excess alert volume remains in the account.
 PERFORM pg_advisory_xact_lock(hashtextextended('mano-sms-queue:'||family::text,0));
 IF (SELECT count(*) FROM mano_care.sms_notice_jobs q WHERE q.family_id=family AND q.created_at>s-interval '15 minutes')>=5
 OR (SELECT count(*) FROM mano_care.sms_notice_jobs q WHERE q.family_id=family AND q.created_at>s-interval '1 day')>=20 THEN RETURN NEW; END IF;
 INSERT INTO mano_care.sms_notice_jobs(case_id,family_id,consent_revision,kind,event_id)
 SELECT c.id,c.family_id,p.revision,k,event_key
 FROM mano_care.cases c JOIN mano_care.eligible_accounts a ON a.id=c.family_id AND a.role='family'
 JOIN mano_care.pharmacies ph ON ph.id=c.pharmacy_id AND ph.active
 JOIN mano_care.family_phone_bindings b ON b.account_id=a.id
 JOIN mano_care.family_sms_notice_consent p ON p.account_id=b.account_id AND p.recipient_digest=b.recipient_digest AND p.revoked_at IS NULL
 WHERE c.id=NEW.case_id AND c.withdrawn_at IS NULL
 AND NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id)
 ON CONFLICT(kind,event_id) DO NOTHING;
 RETURN NEW;
END $$;
CREATE FUNCTION mano_care.cancel_family_sms_case() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF TG_TABLE_NAME='card_recalls' THEN
   UPDATE mano_care.sms_notice_jobs SET state='cancelled',settled_at=clock_timestamp() WHERE case_id=NEW.case_id AND state='pending';
 ELSIF NEW.withdrawn_at IS NOT NULL AND OLD.withdrawn_at IS NULL THEN
   UPDATE mano_care.sms_notice_jobs SET state='cancelled',settled_at=clock_timestamp() WHERE case_id=NEW.id AND state='pending';
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION mano_care.cancel_family_sms_consent() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF TG_OP='DELETE' THEN
   UPDATE mano_care.sms_notice_jobs SET state='cancelled',settled_at=clock_timestamp() WHERE family_id=OLD.account_id AND state='pending';
   RETURN OLD;
 END IF;
 IF NEW.revoked_at IS NOT NULL OR NEW.revision<>OLD.revision OR NEW.recipient_digest<>OLD.recipient_digest THEN
   UPDATE mano_care.sms_notice_jobs SET state='cancelled',settled_at=clock_timestamp() WHERE family_id=OLD.account_id AND state='pending';
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION mano_care.invalidate_inactive_sms_consent() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF OLD.active AND NOT NEW.active THEN DELETE FROM mano_care.family_sms_notice_consent WHERE account_id=OLD.id; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER family_sms_notice_card AFTER INSERT ON mano_care.cards FOR EACH ROW EXECUTE FUNCTION mano_care.enqueue_family_sms_notice();
CREATE TRIGGER family_sms_notice_reply AFTER INSERT ON mano_care.messages FOR EACH ROW EXECUTE FUNCTION mano_care.enqueue_family_sms_notice();
CREATE TRIGGER family_sms_notice_recall AFTER INSERT ON mano_care.card_recalls FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_family_sms_case();
CREATE TRIGGER family_sms_notice_withdraw AFTER UPDATE OF withdrawn_at ON mano_care.cases FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_family_sms_case();
CREATE TRIGGER family_sms_notice_revoke AFTER UPDATE OR DELETE ON mano_care.family_sms_notice_consent FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_family_sms_consent();
CREATE TRIGGER family_sms_notice_deactivate AFTER UPDATE OF active ON mano_care.accounts FOR EACH ROW EXECUTE FUNCTION mano_care.invalidate_inactive_sms_consent();
REVOKE ALL ON FUNCTION mano_care.family_sms_notice_preference(),mano_care.set_family_sms_notice_preference(boolean),
 mano_care.enqueue_family_sms_notice(),mano_care.cancel_family_sms_case(),mano_care.cancel_family_sms_consent(),mano_care.invalidate_inactive_sms_consent()
 FROM PUBLIC,mano_care_app,mano_care_sms_notice_worker;
GRANT EXECUTE ON FUNCTION mano_care.family_sms_notice_preference(),mano_care.set_family_sms_notice_preference(boolean) TO mano_care_app;

-- Worker receives only a bound encrypted destination, keyed digest, kind and
-- opaque case locator. Hold the same family/case locks used by consent and care
-- changes until provider acceptance/uncertainty is settled; release the dedicated
-- DB connection, not just its transaction.
CREATE FUNCTION mano_sms_delivery.claim() RETURNS TABLE(id uuid,family_id uuid,case_id uuid,kind text,phone_cipher text,recipient_digest text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE candidate record;
BEGIN
 UPDATE mano_care.sms_notice_jobs q SET state='cancelled',settled_at=clock_timestamp()
 WHERE q.state='pending' AND q.created_at<=statement_timestamp()-interval '1 hour';
 -- Shared global spend/abuse ceiling; expired excess alerts remain visible inside Care.
 IF (SELECT count(*) FROM mano_care.sms_notice_jobs q WHERE q.attempted_at>statement_timestamp()-interval '1 day')>=200 THEN RETURN; END IF;
 SELECT q.id,q.case_id,q.family_id INTO candidate FROM mano_care.sms_notice_jobs q
 WHERE q.state='pending' ORDER BY q.created_at,q.id LIMIT 1 FOR UPDATE SKIP LOCKED;
 IF NOT FOUND THEN RETURN; END IF;
 IF NOT pg_try_advisory_lock(hashtextextended(candidate.family_id::text,0)) THEN RETURN; END IF;
 IF NOT pg_try_advisory_lock(hashtextextended(candidate.case_id::text,1)) THEN RETURN; END IF;
 RETURN QUERY WITH eligible AS (
  SELECT q.id,q.family_id,q.case_id,q.kind,b.phone_cipher,b.recipient_digest
  FROM mano_care.sms_notice_jobs q JOIN mano_care.cases c ON c.id=q.case_id AND c.family_id=q.family_id
  JOIN mano_care.eligible_accounts a ON a.id=q.family_id AND a.role='family'
  JOIN mano_care.pharmacies ph ON ph.id=c.pharmacy_id AND ph.active
  JOIN mano_care.family_phone_bindings b ON b.account_id=a.id
  JOIN mano_care.family_sms_notice_consent p ON p.account_id=b.account_id AND p.recipient_digest=b.recipient_digest
   AND p.revision=q.consent_revision AND p.revoked_at IS NULL
  WHERE q.id=candidate.id AND q.state='pending' AND c.withdrawn_at IS NULL
   AND NOT EXISTS(SELECT 1 FROM mano_care.card_recalls r WHERE r.case_id=c.id)
 ), claimed AS (
  UPDATE mano_care.sms_notice_jobs q SET state='sending',attempted_at=clock_timestamp()
  FROM eligible e WHERE q.id=e.id AND q.state='pending' RETURNING e.*
 ) SELECT x.id,x.family_id,x.case_id,x.kind,x.phone_cipher,x.recipient_digest FROM claimed x;
 IF NOT FOUND THEN UPDATE mano_care.sms_notice_jobs q SET state='cancelled',settled_at=clock_timestamp()
 WHERE q.id=candidate.id AND q.state='pending'; END IF;
END $$;
CREATE FUNCTION mano_sms_delivery.settle(p_id uuid,p_outcome text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF p_outcome IS NULL OR p_outcome NOT IN ('accepted','uncertain') THEN RETURN false; END IF;
 UPDATE mano_care.sms_notice_jobs q SET state=p_outcome,settled_at=clock_timestamp() WHERE q.id=p_id AND q.state='sending';
 RETURN FOUND;
END $$;
CREATE FUNCTION mano_sms_delivery.recover_uncertain() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 UPDATE mano_care.sms_notice_jobs SET state='uncertain',settled_at=clock_timestamp() WHERE state='sending'
$$;
REVOKE ALL ON FUNCTION mano_sms_delivery.claim(),mano_sms_delivery.settle(uuid,text),mano_sms_delivery.recover_uncertain()
 FROM PUBLIC,mano_care_app;
GRANT USAGE ON SCHEMA mano_sms_delivery TO mano_care_sms_notice_worker;
GRANT EXECUTE ON FUNCTION mano_sms_delivery.claim(),mano_sms_delivery.settle(uuid,text),mano_sms_delivery.recover_uncertain()
 TO mano_care_sms_notice_worker;
COMMIT;
