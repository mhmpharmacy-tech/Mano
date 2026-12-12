-- Additive family-only password/email pilot. Apply as owner; never with runtime credentials.
BEGIN;
DO $$ BEGIN
  IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner in mano_care required'; END IF;
END $$;
CREATE TABLE mano_care.family_email_bindings (
 account_id uuid PRIMARY KEY REFERENCES mano_care.accounts,
 email_lookup text NOT NULL UNIQUE CHECK(email_lookup ~ '^[a-f0-9]{64}$'),
 email_cipher text NOT NULL CHECK(length(email_cipher) BETWEEN 40 AND 1024)
);
CREATE TABLE mano_care.family_passwords (
 account_id uuid PRIMARY KEY REFERENCES mano_care.family_email_bindings(account_id),
 salt text NOT NULL CHECK(salt ~ '^[a-f0-9]{32}$'),
 hash text NOT NULL CHECK(hash ~ '^[a-f0-9]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE mano_care.family_auth_limits (
 account_id uuid PRIMARY KEY REFERENCES mano_care.family_email_bindings(account_id),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 10),
 window_at timestamptz NOT NULL DEFAULT now(),
 last_sent timestamptz
);
CREATE TABLE mano_care.family_login_challenges (
 digest text PRIMARY KEY CHECK(digest ~ '^[a-f0-9]{64}$'),
 account_id uuid NOT NULL UNIQUE REFERENCES mano_care.family_passwords(account_id) ON DELETE CASCADE,
 code_digest text NOT NULL CHECK(code_digest ~ '^[a-f0-9]{64}$'),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '10 minutes'
);
REVOKE ALL ON mano_care.family_email_bindings,mano_care.family_passwords,mano_care.family_auth_limits,mano_care.family_login_challenges FROM PUBLIC;
GRANT SELECT ON mano_care.family_email_bindings,mano_care.family_passwords,mano_care.family_auth_limits,mano_care.family_login_challenges TO mano_care_app;
GRANT INSERT(account_id,salt,hash) ON mano_care.family_passwords TO mano_care_app;
GRANT UPDATE(attempts,window_at,last_sent) ON mano_care.family_auth_limits TO mano_care_app;
GRANT INSERT(digest,account_id,code_digest),DELETE ON mano_care.family_login_challenges TO mano_care_app;
GRANT UPDATE(attempts) ON mano_care.family_login_challenges TO mano_care_app;
CREATE OR REPLACE FUNCTION mano_care.prune_expired() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  DELETE FROM mano_care.challenges WHERE expires_at<=now();
  DELETE FROM mano_care.sessions WHERE expires_at<=now() OR last_seen<=now()-interval '30 minutes';
  DELETE FROM mano_care.invitations WHERE expires_at<=now();
  DELETE FROM mano_care.family_login_challenges WHERE expires_at<=now();
END $$;
REVOKE ALL ON FUNCTION mano_care.prune_expired() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.prune_expired() TO mano_care_app;
COMMIT;
