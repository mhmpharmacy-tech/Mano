-- Optional, consented historical guest-card save; owner-only migration.
-- This never creates a child, treatment case, dose, notification or account.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Care owner required'; END IF;
END $$;
CREATE TABLE mano_care.guest_family_history(
 locator_digest text PRIMARY KEY CHECK(locator_digest ~ '^[0-9a-f]{64}$'),
 family_id uuid REFERENCES mano_care.accounts(id) ON DELETE SET NULL,
 issuer_id uuid NOT NULL REFERENCES mano_care.accounts(id),
 pharmacy_id uuid NOT NULL REFERENCES mano_care.pharmacies(id),
 card_cipher text CHECK(card_cipher IS NULL OR length(card_cipher) BETWEEN 40 AND 20000),
 issued_at timestamptz NOT NULL,
 saved_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 consent_version text NOT NULL CHECK(consent_version='guest-history-v1'),
 revoked_at timestamptz,discarded_at timestamptz,
 CHECK((card_cipher IS NULL)=(revoked_at IS NOT NULL OR discarded_at IS NOT NULL))
);
CREATE INDEX ON mano_care.guest_family_history(family_id,saved_at DESC,locator_digest);
CREATE INDEX ON mano_care.guest_family_history(issuer_id,issued_at DESC,locator_digest);
REVOKE ALL ON mano_care.guest_family_history FROM PUBLIC,mano_care_app;
CREATE FUNCTION mano_care.adopt_guest_history(p_locator text,p_view text,p_consent text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE family uuid; g mano_care.guest_handoffs%ROWTYPE;
BEGIN
 SELECT id INTO family FROM mano_care.actor() WHERE role='family';
 IF NOT FOUND OR p_consent IS DISTINCT FROM 'guest-history-v1' OR p_locator IS NULL OR p_locator !~ '^[0-9a-f]{64}$'
  OR p_view IS NULL OR p_view !~ '^[0-9a-f]{64}$' THEN RETURN false; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(family::text,0));
 -- Exact authenticated family session, independently verified mobile binding,
 -- and exact live guest-view proof. No association by possession of link alone.
 IF NOT EXISTS(SELECT 1 FROM mano_care.actor() a WHERE a.id=family AND a.role='family') THEN RETURN false; END IF;
 SELECT h.* INTO g FROM mano_care.guest_handoffs h
 JOIN mano_care.guest_view_sessions v ON v.locator_digest=h.locator_digest
 JOIN mano_care.family_phone_bindings b ON b.account_id=family AND b.recipient_digest=h.recipient_digest
 JOIN mano_care.eligible_accounts a ON a.id=h.issuer_id AND a.pharmacy_id=h.pharmacy_id AND a.role='pharmacist'
 WHERE h.locator_digest=p_locator AND v.digest=p_view AND v.expires_at>clock_timestamp()
 AND h.revoked_at IS NULL AND h.expires_at>clock_timestamp() AND h.consent_version='guest-sms-v1'
 FOR UPDATE OF h;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO mano_care.guest_family_history(locator_digest,family_id,issuer_id,pharmacy_id,card_cipher,issued_at,consent_version)
 VALUES(p_locator,family,g.issuer_id,g.pharmacy_id,g.card_cipher,g.created_at,p_consent)
 ON CONFLICT(locator_digest) DO NOTHING;
 IF FOUND THEN RETURN true; END IF;
 -- A retry by the same family is idempotent; another family or previously
 -- removed/withdrawn record never reassigns, even if a number is later rebound.
 RETURN EXISTS(SELECT 1 FROM mano_care.guest_family_history x WHERE x.locator_digest=p_locator
 AND x.family_id=family AND x.revoked_at IS NULL AND x.discarded_at IS NULL);
END $$;
CREATE FUNCTION mano_care.list_my_guest_history(p_before timestamptz,p_digest text)
RETURNS TABLE(locator_digest text,card_cipher text,issuer_id uuid,pharmacy_id uuid,issued_at text,saved_at text,status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT h.locator_digest,CASE WHEN h.revoked_at IS NULL AND issuer.id IS NOT NULL THEN h.card_cipher ELSE NULL END,
 h.issuer_id,h.pharmacy_id,h.issued_at::text,h.saved_at::text,
 CASE WHEN h.revoked_at IS NOT NULL THEN 'withdrawn' WHEN issuer.id IS NULL THEN 'unavailable' ELSE 'saved' END
 FROM mano_care.guest_family_history h JOIN mano_care.actor() a ON a.id=h.family_id AND a.role='family'
 LEFT JOIN mano_care.eligible_accounts issuer ON issuer.id=h.issuer_id AND issuer.pharmacy_id=h.pharmacy_id AND issuer.role='pharmacist'
 WHERE h.discarded_at IS NULL
 AND ((p_before IS NULL AND p_digest IS NULL) OR (p_before IS NOT NULL AND p_digest ~ '^[0-9a-f]{64}$' AND (h.saved_at,h.locator_digest)<(p_before,p_digest)))
 ORDER BY h.saved_at DESC,h.locator_digest DESC LIMIT 20
$$;
CREATE FUNCTION mano_care.discard_my_guest_history(p_digest text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE family uuid;
BEGIN
 SELECT id INTO family FROM mano_care.actor() WHERE role='family';
 IF NOT FOUND OR p_digest IS NULL OR p_digest !~ '^[0-9a-f]{64}$' THEN RETURN false; END IF;
 UPDATE mano_care.guest_family_history SET discarded_at=clock_timestamp(),card_cipher=NULL
 WHERE locator_digest=p_digest AND family_id=family AND discarded_at IS NULL;
 IF FOUND THEN RETURN true; END IF;
 RETURN EXISTS(SELECT 1 FROM mano_care.guest_family_history h WHERE h.locator_digest=p_digest AND h.family_id=family AND h.discarded_at IS NOT NULL);
END $$;
CREATE FUNCTION mano_care.guest_history_source_revoke() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.revoked_at IS NOT NULL AND OLD.revoked_at IS NULL THEN
 UPDATE mano_care.guest_family_history SET revoked_at=NEW.revoked_at,card_cipher=NULL
 WHERE locator_digest=NEW.locator_digest AND revoked_at IS NULL;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guest_history_source_revocation AFTER UPDATE OF revoked_at ON mano_care.guest_handoffs FOR EACH ROW EXECUTE FUNCTION mano_care.guest_history_source_revoke();
CREATE FUNCTION mano_care.guest_history_owner_removed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF OLD.family_id IS NOT NULL AND NEW.family_id IS NULL THEN NEW.card_cipher=NULL; NEW.discarded_at=coalesce(NEW.discarded_at,clock_timestamp()); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guest_history_owner_removal BEFORE UPDATE OF family_id ON mano_care.guest_family_history FOR EACH ROW EXECUTE FUNCTION mano_care.guest_history_owner_removed();
-- The original issuer's existing directory now includes non-expired original
-- cards AND saved records. No family label, phone, ID or new clinical action.
CREATE OR REPLACE FUNCTION mano_care.list_my_guest_handoffs(p_before timestamptz,p_digest text)
RETURNS TABLE(locator_digest text,card_cipher text,issuer_id uuid,pharmacy_id uuid,created_at text,expires_at text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT x.locator_digest,x.card_cipher,x.issuer_id,x.pharmacy_id,x.created_at::text,x.expires_at::text
 FROM (
  SELECT g.locator_digest,g.card_cipher,g.issuer_id,g.pharmacy_id,g.created_at,g.expires_at
  FROM mano_care.guest_handoffs g
  WHERE g.revoked_at IS NULL AND g.expires_at>statement_timestamp()
  AND NOT EXISTS(SELECT 1 FROM mano_care.guest_family_history h WHERE h.locator_digest=g.locator_digest AND h.revoked_at IS NULL AND h.discarded_at IS NULL)
  UNION ALL
  SELECT h.locator_digest,h.card_cipher,h.issuer_id,h.pharmacy_id,h.issued_at,NULL::timestamptz
  FROM mano_care.guest_family_history h WHERE h.revoked_at IS NULL AND h.discarded_at IS NULL
 ) x JOIN mano_care.actor() a ON a.role='pharmacist' AND a.id=x.issuer_id AND a.pharmacy_id=x.pharmacy_id
 WHERE ((p_before IS NULL AND p_digest IS NULL) OR
      (p_before IS NOT NULL AND p_digest ~ '^[a-f0-9]{64}$' AND (x.created_at,x.locator_digest)<(p_before,p_digest)))
 ORDER BY x.created_at DESC,x.locator_digest DESC LIMIT 50
$$;
CREATE OR REPLACE FUNCTION mano_care.revoke_my_guest_handoff(p_digest text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE staff record; original boolean; saved boolean;
BEGIN
 SELECT * INTO staff FROM mano_care.actor() WHERE role='pharmacist' AND pharmacy_id IS NOT NULL;
 IF NOT FOUND OR p_digest IS NULL OR p_digest !~ '^[a-f0-9]{64}$' THEN RETURN false; END IF;
 UPDATE mano_care.guest_handoffs SET revoked_at=clock_timestamp()
 WHERE locator_digest=p_digest AND pharmacy_id=staff.pharmacy_id AND issuer_id=staff.id AND revoked_at IS NULL
 AND (expires_at>statement_timestamp() OR EXISTS(SELECT 1 FROM mano_care.guest_family_history h WHERE h.locator_digest=p_digest AND h.revoked_at IS NULL AND h.discarded_at IS NULL));
 original:=FOUND;
 UPDATE mano_care.guest_family_history SET revoked_at=clock_timestamp(),card_cipher=NULL
 WHERE locator_digest=p_digest AND pharmacy_id=staff.pharmacy_id AND issuer_id=staff.id AND revoked_at IS NULL AND discarded_at IS NULL;
 saved:=FOUND;
 IF original THEN DELETE FROM mano_care.guest_view_sessions WHERE locator_digest=p_digest; END IF;
 RETURN original OR saved;
END $$;
REVOKE ALL ON FUNCTION mano_care.adopt_guest_history(text,text,text),mano_care.list_my_guest_history(timestamptz,text),mano_care.discard_my_guest_history(text),
mano_care.guest_history_source_revoke(),mano_care.guest_history_owner_removed() FROM PUBLIC,mano_care_app;
GRANT EXECUTE ON FUNCTION mano_care.adopt_guest_history(text,text,text),mano_care.list_my_guest_history(timestamptz,text),mano_care.discard_my_guest_history(text) TO mano_care_app;
COMMIT;
