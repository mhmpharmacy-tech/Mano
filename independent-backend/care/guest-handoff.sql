-- Optional guest handoff, dependent on family-sms-challenges.sql.
-- Not a public route. Uses existing active pharmacist session and SMS proof.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner in mano_care required'; END IF;
END $$;
CREATE TABLE mano_care.guest_handoffs(
 locator_digest text PRIMARY KEY CHECK(locator_digest ~ '^[a-f0-9]{64}$'),
 issuer_id uuid NOT NULL REFERENCES mano_care.accounts(id),
 pharmacy_id uuid NOT NULL REFERENCES mano_care.pharmacies(id),
 recipient_digest text NOT NULL CHECK(recipient_digest ~ '^[a-f0-9]{64}$'),
 phone_cipher text NOT NULL CHECK(length(phone_cipher) BETWEEN 40 AND 512),
 card_cipher text NOT NULL CHECK(length(card_cipher) BETWEEN 40 AND 20000),
 consent_version text NOT NULL CHECK(consent_version='guest-sms-v1'),
 created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
 expires_at timestamptz NOT NULL DEFAULT statement_timestamp()+interval '24 hours',
 revoked_at timestamptz,
 CHECK(expires_at=created_at+interval '24 hours')
);
CREATE INDEX ON mano_care.guest_handoffs(expires_at);
CREATE TABLE mano_care.guest_sms_bindings(
 challenge_id text PRIMARY KEY REFERENCES mano_care.family_sms_challenges(id) ON DELETE CASCADE,
 locator_digest text NOT NULL REFERENCES mano_care.guest_handoffs(locator_digest) ON DELETE CASCADE
);
CREATE TABLE mano_care.guest_view_sessions(
 digest text PRIMARY KEY CHECK(digest ~ '^[a-f0-9]{64}$'),
 locator_digest text NOT NULL REFERENCES mano_care.guest_handoffs(locator_digest) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE INDEX ON mano_care.guest_view_sessions(expires_at);
REVOKE ALL ON mano_care.guest_handoffs,mano_care.guest_sms_bindings,mano_care.guest_view_sessions FROM PUBLIC,mano_care_app;

CREATE FUNCTION mano_care.create_guest_handoff(p_locator text,p_recipient text,p_phone text,p_card text,p_consent text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE staff record;
BEGIN
 SELECT * INTO staff FROM mano_care.actor() WHERE role='pharmacist' AND pharmacy_id IS NOT NULL;
 IF NOT FOUND OR p_consent IS DISTINCT FROM 'guest-sms-v1' OR p_locator IS NULL OR p_locator !~ '^[a-f0-9]{64}$'
 OR p_recipient IS NULL OR p_recipient !~ '^[a-f0-9]{64}$'
 OR p_phone IS NULL OR length(p_phone) NOT BETWEEN 40 AND 512 OR p_card IS NULL OR length(p_card) NOT BETWEEN 40 AND 20000 THEN RETURN false; END IF;
 INSERT INTO mano_care.guest_handoffs(locator_digest,issuer_id,pharmacy_id,recipient_digest,phone_cipher,card_cipher,consent_version)
 VALUES(p_locator,staff.id,staff.pharmacy_id,p_recipient,p_phone,p_card,p_consent) ON CONFLICT(locator_digest) DO NOTHING;
 RETURN FOUND;
END $fn$;

-- Internal server-only read for delivering an OTP to a previously recorded recipient.
-- The client never receives ciphertext, digest or phone number.
CREATE FUNCTION mano_care.guest_handoff_destination(p_locator text)
RETURNS TABLE(recipient_digest text,phone_cipher text,issuer_id uuid,pharmacy_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT g.recipient_digest,g.phone_cipher,g.issuer_id,g.pharmacy_id FROM mano_care.guest_handoffs g
 JOIN mano_care.eligible_accounts a ON a.id=g.issuer_id AND a.pharmacy_id=g.pharmacy_id AND a.role='pharmacist'
 WHERE g.locator_digest=p_locator AND g.revoked_at IS NULL AND g.expires_at>statement_timestamp();
$fn$;

CREATE FUNCTION mano_care.bind_guest_sms_challenge(p_locator text,p_challenge text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE guest mano_care.guest_handoffs%ROWTYPE;
BEGIN
 SELECT g.* INTO guest FROM mano_care.guest_handoffs g
 JOIN mano_care.eligible_accounts a ON a.id=g.issuer_id AND a.pharmacy_id=g.pharmacy_id AND a.role='pharmacist'
 WHERE g.locator_digest=p_locator AND g.revoked_at IS NULL AND g.expires_at>clock_timestamp() FOR UPDATE OF g;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM mano_care.family_sms_challenges c WHERE c.id=p_challenge AND c.purpose='guest-preview'
 AND c.recipient_digest=guest.recipient_digest AND c.state='pending' AND c.expires_at>clock_timestamp()) THEN RETURN false; END IF;
 INSERT INTO mano_care.guest_sms_bindings(challenge_id,locator_digest) VALUES(p_challenge,p_locator)
 ON CONFLICT(challenge_id) DO NOTHING;
 RETURN FOUND;
END $fn$;

-- Redeem proof and create a scoped, temporary viewing session in one transaction.
-- A family account/session is never created by this operation.
CREATE FUNCTION mano_care.redeem_guest_sms(p_locator text,p_challenge text,p_recipient text,p_flow text,p_code text,p_session text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE guest mano_care.guest_handoffs%ROWTYPE;
BEGIN
 IF p_session IS NULL OR p_session !~ '^[a-f0-9]{64}$' THEN RETURN false; END IF;
 SELECT g.* INTO guest FROM mano_care.guest_handoffs g
 JOIN mano_care.eligible_accounts a ON a.id=g.issuer_id AND a.pharmacy_id=g.pharmacy_id AND a.role='pharmacist'
 WHERE g.locator_digest=p_locator AND g.revoked_at IS NULL AND g.expires_at>clock_timestamp() FOR UPDATE OF g;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM mano_care.guest_sms_bindings b WHERE b.locator_digest=p_locator AND b.challenge_id=p_challenge) THEN RETURN false; END IF;
 IF NOT mano_care.verify_family_sms_challenge(p_challenge,'guest-preview',p_recipient,p_flow,p_code) THEN RETURN false; END IF;
 INSERT INTO mano_care.guest_view_sessions(digest,locator_digest,expires_at)
 VALUES(p_session,p_locator,least(guest.expires_at,clock_timestamp()+interval '10 minutes')) ON CONFLICT(digest) DO NOTHING;
 RETURN FOUND;
END $fn$;

CREATE FUNCTION mano_care.read_guest_handoff(p_locator text,p_session text)
RETURNS TABLE(card_cipher text,issuer_id uuid,pharmacy_id uuid,issued_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT g.card_cipher,g.issuer_id,g.pharmacy_id,g.created_at FROM mano_care.guest_handoffs g
 JOIN mano_care.guest_view_sessions s ON s.locator_digest=g.locator_digest
 JOIN mano_care.eligible_accounts a ON a.id=g.issuer_id AND a.pharmacy_id=g.pharmacy_id AND a.role='pharmacist'
 WHERE g.locator_digest=p_locator AND s.digest=p_session AND s.expires_at>statement_timestamp()
 AND g.revoked_at IS NULL AND g.expires_at>statement_timestamp();
$fn$;

CREATE FUNCTION mano_care.revoke_guest_handoff(p_locator text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE staff record;
BEGIN
 SELECT * INTO staff FROM mano_care.actor() WHERE role='pharmacist' AND pharmacy_id IS NOT NULL;
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE mano_care.guest_handoffs SET revoked_at=clock_timestamp()
 WHERE locator_digest=p_locator AND pharmacy_id=staff.pharmacy_id AND revoked_at IS NULL;
 IF NOT FOUND THEN RETURN false; END IF;
 DELETE FROM mano_care.guest_view_sessions WHERE locator_digest=p_locator;
 RETURN true;
END $fn$;

CREATE FUNCTION mano_care.purge_guest_handoffs()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE removed integer;
BEGIN
 DELETE FROM mano_care.guest_view_sessions WHERE expires_at<=statement_timestamp();
 DELETE FROM mano_care.guest_handoffs WHERE expires_at<=statement_timestamp() OR revoked_at IS NOT NULL;
 GET DIAGNOSTICS removed=ROW_COUNT;
 RETURN removed;
END $fn$;
REVOKE ALL ON FUNCTION mano_care.create_guest_handoff(text,text,text,text,text),
mano_care.guest_handoff_destination(text),mano_care.bind_guest_sms_challenge(text,text),
mano_care.redeem_guest_sms(text,text,text,text,text,text),mano_care.read_guest_handoff(text,text),
mano_care.revoke_guest_handoff(text),mano_care.purge_guest_handoffs() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.create_guest_handoff(text,text,text,text,text),
mano_care.guest_handoff_destination(text),mano_care.bind_guest_sms_challenge(text,text),
mano_care.redeem_guest_sms(text,text,text,text,text,text),mano_care.read_guest_handoff(text,text),
mano_care.revoke_guest_handoff(text),mano_care.purge_guest_handoffs() TO mano_care_app;
COMMIT;
