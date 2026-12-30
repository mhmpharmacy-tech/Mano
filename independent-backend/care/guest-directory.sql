-- Scoped staff directory and cancellation, independently staged.
BEGIN;
DO $guard$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner in mano_care required'; END IF;
END $guard$;
CREATE FUNCTION mano_care.list_my_guest_handoffs(p_before timestamptz,p_digest text)
RETURNS TABLE(locator_digest text,card_cipher text,issuer_id uuid,pharmacy_id uuid,created_at text,expires_at text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT g.locator_digest,g.card_cipher,g.issuer_id,g.pharmacy_id,
  g.created_at::text,g.expires_at::text
 FROM mano_care.guest_handoffs g
 JOIN mano_care.actor() a ON a.role='pharmacist' AND a.id=g.issuer_id AND a.pharmacy_id=g.pharmacy_id
 WHERE g.revoked_at IS NULL AND g.expires_at>statement_timestamp()
 AND ((p_before IS NULL AND p_digest IS NULL) OR
      (p_before IS NOT NULL AND p_digest ~ '^[a-f0-9]{64}$' AND (g.created_at,g.locator_digest)<(p_before,p_digest)))
 ORDER BY g.created_at DESC,g.locator_digest DESC LIMIT 50;
$fn$;
CREATE FUNCTION mano_care.revoke_my_guest_handoff(p_digest text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE staff record;
BEGIN
 SELECT * INTO staff FROM mano_care.actor() WHERE role='pharmacist' AND pharmacy_id IS NOT NULL;
 IF NOT FOUND OR p_digest IS NULL OR p_digest !~ '^[a-f0-9]{64}$' THEN RETURN false; END IF;
 UPDATE mano_care.guest_handoffs SET revoked_at=clock_timestamp()
 WHERE locator_digest=p_digest AND pharmacy_id=staff.pharmacy_id AND issuer_id=staff.id
 AND revoked_at IS NULL AND expires_at>statement_timestamp();
 IF NOT FOUND THEN RETURN false; END IF;
 DELETE FROM mano_care.guest_view_sessions WHERE locator_digest=p_digest;
 RETURN true;
END $fn$;
REVOKE ALL ON FUNCTION mano_care.list_my_guest_handoffs(timestamptz,text),mano_care.revoke_my_guest_handoff(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.list_my_guest_handoffs(timestamptz,text),mano_care.revoke_my_guest_handoff(text) TO mano_care_app;
COMMIT;
