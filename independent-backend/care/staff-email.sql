-- Additive, owner-applied. No changes to family authentication or patient records.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
END $$;
CREATE TABLE mano_care.staff_email_bindings (
 account_id uuid PRIMARY KEY REFERENCES mano_care.accounts(id),
 email_lookup text NOT NULL UNIQUE CHECK(email_lookup ~ '^[a-f0-9]{64}$'),
 email_cipher text NOT NULL CHECK(length(email_cipher) BETWEEN 40 AND 1024)
);
CREATE TABLE mano_care.staff_setup_tokens (
 account_id uuid PRIMARY KEY REFERENCES mano_care.staff_email_bindings(account_id),
 digest text NOT NULL UNIQUE CHECK(digest ~ '^[a-f0-9]{64}$'),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '15 minutes'
);
CREATE TABLE mano_care.staff_passwords (
 account_id uuid PRIMARY KEY REFERENCES mano_care.staff_email_bindings(account_id),
 salt text NOT NULL CHECK(salt ~ '^[a-f0-9]{32}$'),
 hash text NOT NULL CHECK(hash ~ '^[a-f0-9]{64}$')
);
CREATE TABLE mano_care.staff_auth_limits (
 account_id uuid PRIMARY KEY REFERENCES mano_care.staff_email_bindings(account_id),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 10),
 window_at timestamptz NOT NULL DEFAULT now(), last_sent timestamptz
);
CREATE TABLE mano_care.staff_login_challenges (
 account_id uuid PRIMARY KEY REFERENCES mano_care.staff_passwords(account_id),
 digest text NOT NULL UNIQUE CHECK(digest ~ '^[a-f0-9]{64}$'),
 code_digest text NOT NULL CHECK(code_digest ~ '^[a-f0-9]{64}$'),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '5 minutes'
);
REVOKE ALL ON mano_care.staff_email_bindings,mano_care.staff_setup_tokens,mano_care.staff_passwords,mano_care.staff_auth_limits,mano_care.staff_login_challenges FROM PUBLIC;
GRANT SELECT ON mano_care.staff_email_bindings,mano_care.staff_setup_tokens,mano_care.staff_passwords,mano_care.staff_auth_limits,mano_care.staff_login_challenges TO mano_care_app;
GRANT DELETE ON mano_care.staff_setup_tokens TO mano_care_app;
GRANT INSERT(account_id,salt,hash) ON mano_care.staff_passwords TO mano_care_app;
GRANT UPDATE(attempts,window_at,last_sent) ON mano_care.staff_auth_limits TO mano_care_app;
GRANT INSERT(account_id,digest,code_digest),DELETE ON mano_care.staff_login_challenges TO mano_care_app;
GRANT UPDATE(attempts) ON mano_care.staff_login_challenges TO mano_care_app;
COMMIT;
