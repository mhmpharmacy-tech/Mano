-- Optional additive outbox. Owner-only installation after family-password.sql.
-- No consent is inferred from login or case sharing. No worker or mail dispatch is enabled here.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
END $$;

CREATE TABLE mano_care.notice_email_consent (
 account_id uuid PRIMARY KEY REFERENCES mano_care.family_email_bindings(account_id),
 binding_lookup text NOT NULL CHECK(binding_lookup ~ '^[a-f0-9]{64}$'),
 revision uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
 granted_at timestamptz NOT NULL DEFAULT now(),
 revoked_at timestamptz,
 CHECK(revoked_at IS NULL OR revoked_at>=granted_at)
);
CREATE TABLE mano_care.notice_outbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 case_id uuid NOT NULL REFERENCES mano_care.cases,
 family_id uuid NOT NULL REFERENCES mano_care.accounts,
 consent_revision uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('card','replacement','recall','message')),
 event_id uuid NOT NULL,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','cancelled','sending','accepted','uncertain')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(kind,event_id)
);
CREATE INDEX notice_outbox_pending ON mano_care.notice_outbox(created_at,id) WHERE state='pending';
REVOKE ALL ON mano_care.notice_email_consent,mano_care.notice_outbox FROM PUBLIC,mano_care_app;
-- Restricted runtime has no direct consent/queue access. Only triggers on actual persisted
-- clinical events can enqueue; existing RLS, case locks and immutable card rules remain intact.
CREATE FUNCTION mano_care.enqueue_notice() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE event_kind text; event_key uuid; target_case uuid;
BEGIN
 target_case:=NEW.case_id;
 event_key:=target_case;
 IF TG_TABLE_NAME='cards' THEN
   event_kind:=CASE WHEN EXISTS(SELECT 1 FROM mano_care.case_replacements WHERE next_case_id=target_case) THEN 'replacement' ELSE 'card' END;
 ELSIF TG_TABLE_NAME='card_recalls' THEN
   event_kind:='recall';
   UPDATE mano_care.notice_outbox SET state='cancelled' WHERE case_id=target_case AND state='pending' AND kind<>'recall';
 ELSIF TG_TABLE_NAME='messages' THEN
   IF NEW.author_role<>'pharmacist' THEN RETURN NEW; END IF;
   event_kind:='message'; event_key:=NEW.id;
   IF EXISTS(SELECT 1 FROM mano_care.card_recalls WHERE case_id=target_case) THEN RETURN NEW; END IF;
 ELSE
   RAISE EXCEPTION 'Unsupported notice source';
 END IF;
 INSERT INTO mano_care.notice_outbox(case_id,family_id,consent_revision,kind,event_id)
 SELECT c.id,c.family_id,p.revision,event_kind,event_key
 FROM mano_care.cases c
 JOIN mano_care.eligible_accounts a ON a.id=c.family_id AND a.role='family'
 JOIN mano_care.family_email_bindings b ON b.account_id=a.id
 JOIN mano_care.notice_verified_binding v ON v.account_id=b.account_id AND v.binding_lookup=b.email_lookup
 JOIN mano_care.notice_email_consent p ON p.account_id=b.account_id AND p.binding_lookup=b.email_lookup AND p.revoked_at IS NULL
 WHERE c.id=target_case AND c.withdrawn_at IS NULL
 ON CONFLICT(kind,event_id) DO NOTHING;
 RETURN NEW;
END $$;
CREATE FUNCTION mano_care.cancel_withdrawn_notices() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.withdrawn_at IS NOT NULL AND OLD.withdrawn_at IS NULL THEN
   UPDATE mano_care.notice_outbox SET state='cancelled' WHERE case_id=NEW.id AND state='pending';
 END IF;
 RETURN NEW;
END $$;
CREATE FUNCTION mano_care.cancel_revoked_notices() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF TG_OP='DELETE' THEN
   UPDATE mano_care.notice_outbox SET state='cancelled' WHERE family_id=OLD.account_id AND state='pending';
   RETURN OLD;
 END IF;
 IF NEW.revoked_at IS NOT NULL OR NEW.revision<>OLD.revision OR NEW.binding_lookup<>OLD.binding_lookup THEN
   UPDATE mano_care.notice_outbox SET state='cancelled' WHERE family_id=OLD.account_id AND state='pending';
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION mano_care.enqueue_notice(),mano_care.cancel_withdrawn_notices(),mano_care.cancel_revoked_notices() FROM PUBLIC,mano_care_app;
CREATE TRIGGER notice_card AFTER INSERT ON mano_care.cards FOR EACH ROW EXECUTE FUNCTION mano_care.enqueue_notice();
CREATE TRIGGER notice_recall AFTER INSERT ON mano_care.card_recalls FOR EACH ROW EXECUTE FUNCTION mano_care.enqueue_notice();
CREATE TRIGGER notice_message AFTER INSERT ON mano_care.messages FOR EACH ROW EXECUTE FUNCTION mano_care.enqueue_notice();
CREATE TRIGGER notice_withdraw AFTER UPDATE OF withdrawn_at ON mano_care.cases FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_withdrawn_notices();
CREATE TRIGGER notice_consent_cancel AFTER UPDATE OR DELETE ON mano_care.notice_email_consent FOR EACH ROW EXECUTE FUNCTION mano_care.cancel_revoked_notices();

-- Binding proof is created only after the server successfully consumes an email OTP.
CREATE TABLE mano_care.notice_verified_binding (
 account_id uuid PRIMARY KEY REFERENCES mano_care.family_email_bindings(account_id),
 binding_lookup text NOT NULL CHECK(binding_lookup ~ '^[a-f0-9]{64}$'),
 verified_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON mano_care.notice_verified_binding FROM PUBLIC,mano_care_app;
CREATE FUNCTION mano_care.record_notice_email_proof() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 INSERT INTO mano_care.notice_verified_binding(account_id,binding_lookup)
 SELECT a.id,b.email_lookup FROM mano_care.actor() a
 JOIN mano_care.family_email_bindings b ON b.account_id=a.id WHERE a.role='family'
 ON CONFLICT(account_id) DO UPDATE SET binding_lookup=excluded.binding_lookup,verified_at=now()
$$;
CREATE FUNCTION mano_care.notice_email_preference() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT jsonb_build_object('verified',EXISTS(
   SELECT 1 FROM mano_care.family_email_bindings b JOIN mano_care.notice_verified_binding v
   ON v.account_id=b.account_id AND v.binding_lookup=b.email_lookup WHERE b.account_id=a.id),
 'enabled',EXISTS(
   SELECT 1 FROM mano_care.family_email_bindings b JOIN mano_care.notice_verified_binding v
   ON v.account_id=b.account_id AND v.binding_lookup=b.email_lookup JOIN mano_care.notice_email_consent p
   ON p.account_id=b.account_id AND p.binding_lookup=b.email_lookup AND p.revoked_at IS NULL WHERE b.account_id=a.id))
 FROM mano_care.actor() a WHERE a.role='family'
$$;
CREATE FUNCTION mano_care.set_notice_email_preference(enabled boolean) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE family uuid; lookup text;
BEGIN
 SELECT id INTO family FROM mano_care.actor() WHERE role='family';
 IF family IS NULL OR enabled IS NULL THEN RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501'; END IF;
 IF enabled THEN
   SELECT b.email_lookup INTO lookup FROM mano_care.family_email_bindings b
    JOIN mano_care.notice_verified_binding v ON v.account_id=b.account_id AND v.binding_lookup=b.email_lookup
    WHERE b.account_id=family;
   IF lookup IS NULL THEN RAISE EXCEPTION 'Email proof required' USING ERRCODE='42501'; END IF;
   INSERT INTO mano_care.notice_email_consent(account_id,binding_lookup) VALUES(family,lookup)
   ON CONFLICT(account_id) DO UPDATE SET binding_lookup=excluded.binding_lookup,revision=gen_random_uuid(),granted_at=now(),revoked_at=NULL
   WHERE mano_care.notice_email_consent.revoked_at IS NOT NULL OR mano_care.notice_email_consent.binding_lookup<>excluded.binding_lookup;
 ELSE
   UPDATE mano_care.notice_email_consent SET revoked_at=now() WHERE account_id=family AND revoked_at IS NULL;
 END IF;
 RETURN mano_care.notice_email_preference();
END $$;
CREATE FUNCTION mano_care.notice_case_status() RETURNS TABLE(case_id uuid,kind text,state text,created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT q.case_id,q.kind,q.state,q.created_at
 FROM mano_care.notice_outbox q JOIN mano_care.cases c ON c.id=q.case_id
 JOIN mano_care.actor() a ON a.role='pharmacist' AND a.pharmacy_id=c.pharmacy_id
 WHERE c.withdrawn_at IS NULL AND q.family_id=c.family_id
 ORDER BY q.created_at DESC,q.id DESC LIMIT 120
$$;
REVOKE ALL ON FUNCTION mano_care.record_notice_email_proof(),mano_care.notice_email_preference(),mano_care.set_notice_email_preference(boolean),mano_care.notice_case_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.record_notice_email_proof(),mano_care.notice_email_preference(),mano_care.set_notice_email_preference(boolean),mano_care.notice_case_status() TO mano_care_app;
-- Email address recovery/rotation must never revive an earlier verified binding
-- or consent, even if an old address is subsequently restored.
CREATE FUNCTION mano_care.invalidate_notice_binding() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF TG_OP='UPDATE' AND NEW.email_lookup=OLD.email_lookup AND NEW.email_cipher=OLD.email_cipher THEN
   RETURN NEW;
 END IF;
 DELETE FROM mano_care.family_login_challenges WHERE account_id=OLD.account_id;
 DELETE FROM mano_care.notice_email_consent WHERE account_id=OLD.account_id;
 DELETE FROM mano_care.notice_verified_binding WHERE account_id=OLD.account_id;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION mano_care.invalidate_notice_binding() FROM PUBLIC,mano_care_app;
CREATE TRIGGER notice_binding_invalidate BEFORE UPDATE OF email_lookup,email_cipher OR DELETE ON mano_care.family_email_bindings
 FOR EACH ROW EXECUTE FUNCTION mano_care.invalidate_notice_binding();
-- Deactivation must not leave an opt-in ready to revive on later reactivation.
CREATE FUNCTION mano_care.invalidate_inactive_notice_account() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF OLD.active AND NOT NEW.active THEN
   DELETE FROM mano_care.notice_email_consent WHERE account_id=OLD.id;
   DELETE FROM mano_care.notice_verified_binding WHERE account_id=OLD.id;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION mano_care.invalidate_inactive_notice_account() FROM PUBLIC,mano_care_app;
CREATE TRIGGER notice_account_inactive AFTER UPDATE OF active ON mano_care.accounts
 FOR EACH ROW EXECUTE FUNCTION mano_care.invalidate_inactive_notice_account();
COMMIT;
