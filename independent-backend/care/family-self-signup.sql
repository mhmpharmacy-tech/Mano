-- Optional family self-registration. Apply as the schema owner after family-password.sql.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner in mano_care required'; END IF;
END $$;
CREATE TABLE mano_care.family_signup_challenges (
 email_lookup text PRIMARY KEY CHECK(email_lookup ~ '^[0-9a-f]{64}$'),
 flow_digest text UNIQUE NOT NULL CHECK(flow_digest ~ '^[0-9a-f]{64}$'),
 code_digest text NOT NULL CHECK(code_digest ~ '^[0-9a-f]{64}$'),
 account_id uuid NOT NULL UNIQUE,
 email_cipher text NOT NULL CHECK(length(email_cipher) BETWEEN 40 AND 1024),
 created_at timestamptz NOT NULL DEFAULT now(),
 attempts integer NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5)
);
CREATE INDEX ON mano_care.family_signup_challenges(created_at);
REVOKE ALL ON mano_care.family_signup_challenges FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON mano_care.family_signup_challenges TO mano_care_app;

-- Shared, bounded pilot budget: one row per purpose across all web replicas.
-- No email, IP address or account identifier is stored here.
CREATE TABLE mano_care.family_signup_budget (
 purpose text PRIMARY KEY CHECK(purpose IN ('begin','finish')),
 window_start timestamptz NOT NULL,
 used integer NOT NULL CHECK(used BETWEEN 1 AND 30)
);
REVOKE ALL ON mano_care.family_signup_budget FROM PUBLIC, mano_care_app;
CREATE FUNCTION mano_care.consume_family_signup_budget(request_purpose text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $budget$
DECLARE cap integer; stamp timestamptz := statement_timestamp(); accepted integer;
BEGIN
 cap := CASE request_purpose WHEN 'begin' THEN 30 WHEN 'finish' THEN 20 ELSE NULL END;
 IF cap IS NULL THEN RETURN false; END IF;
 INSERT INTO mano_care.family_signup_budget AS budget(purpose,window_start,used)
 VALUES(request_purpose,stamp,1)
 ON CONFLICT(purpose) DO UPDATE SET
   window_start=CASE WHEN budget.window_start<=stamp-interval '60 seconds' THEN stamp ELSE budget.window_start END,
   used=CASE WHEN budget.window_start<=stamp-interval '60 seconds' THEN 1 ELSE budget.used+1 END
 WHERE budget.window_start<=stamp-interval '60 seconds' OR budget.used<cap
 RETURNING used INTO accepted;
 RETURN FOUND;
END $budget$;
REVOKE ALL ON FUNCTION mano_care.consume_family_signup_budget(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.consume_family_signup_budget(text) TO mano_care_app;

CREATE FUNCTION mano_care.finish_family_signup(flow text, proof text, password_salt text, password_hash text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE challenge mano_care.family_signup_challenges%ROWTYPE;
BEGIN
 SELECT * INTO challenge FROM mano_care.family_signup_challenges
   WHERE flow_digest=flow FOR UPDATE;
 IF NOT FOUND OR challenge.created_at<=now()-interval '10 minutes' OR challenge.attempts>=5 THEN
   RETURN NULL;
 END IF;
 IF challenge.code_digest IS DISTINCT FROM proof THEN
   UPDATE mano_care.family_signup_challenges SET attempts=attempts+1 WHERE flow_digest=flow;
   RETURN NULL;
 END IF;
 DELETE FROM mano_care.family_signup_challenges WHERE flow_digest=flow;
 PERFORM pg_advisory_xact_lock(hashtextextended(challenge.email_lookup,1));
 IF EXISTS(SELECT 1 FROM mano_care.family_email_bindings WHERE email_lookup=challenge.email_lookup) THEN RETURN NULL; END IF;
 BEGIN
   INSERT INTO mano_care.accounts(id,label,role) VALUES(challenge.account_id,'family-'||challenge.account_id::text,'family');
   INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher) VALUES(challenge.account_id,challenge.email_lookup,challenge.email_cipher);
   INSERT INTO mano_care.family_passwords(account_id,salt,hash) VALUES(challenge.account_id,password_salt,password_hash);
   INSERT INTO mano_care.family_auth_limits(account_id) VALUES(challenge.account_id);
 EXCEPTION WHEN unique_violation THEN RETURN NULL;
 END;
 RETURN challenge.account_id;
END $$;
REVOKE ALL ON FUNCTION mano_care.finish_family_signup(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.finish_family_signup(text,text,text,text) TO mano_care_app;
COMMIT;
