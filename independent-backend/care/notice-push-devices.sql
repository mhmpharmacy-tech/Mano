-- Optional device registry; no dispatch worker enabled by this migration.
-- Subscription records are bound to an existing session, not a long-lived account grant.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
END $$;
CREATE TABLE mano_care.notice_push_devices (
 session_digest text PRIMARY KEY REFERENCES mano_care.sessions(digest) ON DELETE CASCADE,
 endpoint_digest text NOT NULL UNIQUE CHECK(endpoint_digest ~ '^[a-f0-9]{64}$'),
 subscription_cipher text NOT NULL CHECK(length(subscription_cipher) BETWEEN 80 AND 8192),
 consent_at timestamptz NOT NULL DEFAULT statement_timestamp()
);
REVOKE ALL ON mano_care.notice_push_devices FROM PUBLIC,mano_care_app;
CREATE FUNCTION mano_care.set_notice_push_device(endpoint_hash text,cipher text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM mano_care.actor() WHERE role='family') THEN
   RAISE EXCEPTION 'Not allowed' USING ERRCODE='42501';
 END IF;
 IF endpoint_hash IS NULL OR endpoint_hash !~ '^[a-f0-9]{64}$' OR cipher IS NULL OR length(cipher) NOT BETWEEN 80 AND 8192 THEN
   RAISE EXCEPTION 'Invalid subscription' USING ERRCODE='22023';
 END IF;
 INSERT INTO mano_care.notice_push_devices(session_digest,endpoint_digest,subscription_cipher)
 VALUES(current_setting('mano_care.session_digest',true),endpoint_hash,cipher)
 ON CONFLICT(session_digest) DO UPDATE SET endpoint_digest=excluded.endpoint_digest,subscription_cipher=excluded.subscription_cipher,consent_at=statement_timestamp();
 RETURN true;
END $$;
CREATE FUNCTION mano_care.revoke_notice_push_device() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 DELETE FROM mano_care.notice_push_devices WHERE session_digest=current_setting('mano_care.session_digest',true)
 AND EXISTS(SELECT 1 FROM mano_care.actor() WHERE role='family')
$$;
REVOKE ALL ON FUNCTION mano_care.set_notice_push_device(text,text),mano_care.revoke_notice_push_device() FROM PUBLIC,mano_care_app;
CREATE FUNCTION mano_care.notice_push_device_status() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM mano_care.notice_push_devices d
  WHERE d.session_digest=current_setting('mano_care.session_digest',true)
  AND EXISTS(SELECT 1 FROM mano_care.actor() WHERE role='family'))
$$;
REVOKE ALL ON FUNCTION mano_care.notice_push_device_status() FROM PUBLIC;
-- Scoped functions only. Direct table grants remain prohibited.
GRANT EXECUTE ON FUNCTION mano_care.set_notice_push_device(text,text),mano_care.revoke_notice_push_device(),mano_care.notice_push_device_status() TO mano_care_app;
-- Session deletion automatically revokes; no sender is installed by this migration.
COMMIT;
