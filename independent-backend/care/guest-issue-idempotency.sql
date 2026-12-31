-- Optional after guest-handoff.sql. Exact retry without creating another guest card.
BEGIN;
DO $guard$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner in mano_care required'; END IF;
END $guard$;
ALTER TABLE mano_care.guest_handoffs ADD COLUMN request_fingerprint text CHECK(request_fingerprint ~ '^[a-f0-9]{64}$');
CREATE FUNCTION mano_care.issue_guest_handoff_retry(p_locator text,p_recipient text,p_phone text,p_card text,p_consent text,p_fingerprint text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE staff record;
BEGIN
 SELECT * INTO staff FROM mano_care.actor() WHERE role='pharmacist' AND pharmacy_id IS NOT NULL;
 IF NOT FOUND OR p_consent IS DISTINCT FROM 'guest-sms-v1' OR p_locator IS NULL OR p_locator !~ '^[a-f0-9]{64}$'
 OR p_recipient IS NULL OR p_recipient !~ '^[a-f0-9]{64}$' OR p_fingerprint IS NULL OR p_fingerprint !~ '^[a-f0-9]{64}$'
 OR p_phone IS NULL OR length(p_phone) NOT BETWEEN 40 AND 512 OR p_card IS NULL OR length(p_card) NOT BETWEEN 40 AND 20000 THEN RETURN false; END IF;
 INSERT INTO mano_care.guest_handoffs(locator_digest,issuer_id,pharmacy_id,recipient_digest,phone_cipher,card_cipher,consent_version,request_fingerprint)
 VALUES(p_locator,staff.id,staff.pharmacy_id,p_recipient,p_phone,p_card,p_consent,p_fingerprint)
 ON CONFLICT(locator_digest) DO NOTHING;
 IF FOUND THEN RETURN true; END IF;
 RETURN EXISTS(SELECT 1 FROM mano_care.guest_handoffs g
 WHERE g.locator_digest=p_locator AND g.issuer_id=staff.id AND g.pharmacy_id=staff.pharmacy_id
 AND g.recipient_digest=p_recipient AND g.consent_version=p_consent AND g.request_fingerprint=p_fingerprint
 AND g.revoked_at IS NULL AND g.expires_at>clock_timestamp());
END $fn$;
REVOKE ALL ON FUNCTION mano_care.issue_guest_handoff_retry(text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.issue_guest_handoff_retry(text,text,text,text,text,text) TO mano_care_app;
COMMIT;
