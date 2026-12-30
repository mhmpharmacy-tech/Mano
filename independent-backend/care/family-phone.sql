-- Additive, default-off account-mobile authentication. Apply only as Care schema
-- owner after family-password.sql and family-sms-challenges.sql. No provider calls.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Care owner required'; END IF;
END $$;
CREATE TABLE mano_care.family_phone_bindings (
 account_id uuid PRIMARY KEY REFERENCES mano_care.family_email_bindings(account_id),
 recipient_digest text NOT NULL UNIQUE CHECK(recipient_digest ~ '^[0-9a-f]{64}$'),
 phone_cipher text NOT NULL CHECK(length(phone_cipher) BETWEEN 40 AND 512),
 verified_at timestamptz NOT NULL DEFAULT statement_timestamp()
);
CREATE TABLE mano_care.family_phone_flows (
 id text PRIMARY KEY REFERENCES mano_care.family_sms_challenges(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('bind','login','recovery')),
 account_id uuid NOT NULL REFERENCES mano_care.family_email_bindings(account_id),
 context uuid,
 credential_guard text NOT NULL CHECK(credential_guard ~ '^[0-9a-f]{64}$'),
 email_proof text,
 email_guard text,
 CHECK((kind='bind')=(context IS NOT NULL)),
 CHECK((kind='recovery' AND email_proof IS NOT NULL AND email_guard IS NOT NULL) OR
       (kind<>'recovery' AND email_proof IS NULL AND email_guard IS NULL)),
 CHECK(email_guard IS NULL OR email_guard ~ '^[0-9a-f]{64}$'),
 CHECK(email_proof IS NULL OR email_proof ~ '^[0-9a-f]{64}$')
);
REVOKE ALL ON mano_care.family_phone_bindings,mano_care.family_phone_flows FROM PUBLIC,mano_care_app;

CREATE FUNCTION mano_care.family_phone_attempt(p_recipient text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE stamp timestamptz:=statement_timestamp();
BEGIN
 IF p_recipient IS NULL OR p_recipient !~ '^[0-9a-f]{64}$' THEN RETURN false; END IF;
 IF NOT mano_care.sms_consume_issue_budget('global',stamp,interval '1 minute',30) THEN RETURN false; END IF;
 RETURN mano_care.sms_consume_issue_budget('r:'||p_recipient,stamp,interval '10 minutes',5);
END $$;

-- Existing runtime can read the email/password records; expose no phone number,
-- no cipher and no broad list. Only exact previously verified phone lookup.
CREATE FUNCTION mano_care.family_phone_identity(p_recipient text)
RETURNS TABLE(account_id uuid,salt text,hash text,email_lookup text,email_cipher text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT a.id,p.salt,p.hash,e.email_lookup,e.email_cipher
 FROM mano_care.family_phone_bindings b
 JOIN mano_care.eligible_accounts a ON a.id=b.account_id AND a.role='family'
 JOIN mano_care.family_passwords p ON p.account_id=a.id
 JOIN mano_care.family_email_bindings e ON e.account_id=a.id
 WHERE b.recipient_digest=p_recipient
$$;

CREATE FUNCTION mano_care.family_phone_begin(
 p_id text,p_kind text,p_recipient text,p_flow text,p_code text,
 p_password_hash text,p_email_lookup text,p_email_proof text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE account uuid; session_context uuid; expected_hash text; expected_email text;
BEGIN
 IF p_kind IS NULL OR p_kind NOT IN ('bind','login','recovery') THEN RETURN false; END IF;
 IF p_kind='bind' THEN
   SELECT a.id,a.context INTO account,session_context FROM mano_care.actor() a WHERE a.role='family';
 ELSE
   SELECT a.id INTO account FROM mano_care.family_phone_bindings b
   JOIN mano_care.eligible_accounts a ON a.id=b.account_id AND a.role='family'
   WHERE b.recipient_digest=p_recipient;
 END IF;
 IF account IS NULL THEN RETURN false; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(account::text,0));
 SELECT p.hash,e.email_lookup INTO expected_hash,expected_email
 FROM mano_care.eligible_accounts a JOIN mano_care.family_passwords p ON p.account_id=a.id
 JOIN mano_care.family_email_bindings e ON e.account_id=a.id WHERE a.id=account AND a.role='family';
 IF NOT FOUND THEN RETURN false; END IF;
 IF p_kind='bind' THEN
   IF NOT EXISTS(SELECT 1 FROM mano_care.actor() a WHERE a.id=account AND a.context=session_context AND a.role='family')
     OR EXISTS(SELECT 1 FROM mano_care.family_phone_bindings b WHERE b.account_id=account OR b.recipient_digest=p_recipient) THEN RETURN false; END IF;
 ELSE
   IF NOT EXISTS(SELECT 1 FROM mano_care.family_phone_bindings b WHERE b.account_id=account AND b.recipient_digest=p_recipient) THEN RETURN false; END IF;
 END IF;
 IF p_kind='recovery' THEN
   IF p_email_lookup IS DISTINCT FROM expected_email OR p_email_proof IS NULL OR p_email_proof !~ '^[0-9a-f]{64}$' OR p_password_hash IS NOT NULL THEN RETURN false; END IF;
 ELSE
   IF p_password_hash IS DISTINCT FROM expected_hash OR p_email_lookup IS NOT NULL OR p_email_proof IS NOT NULL THEN RETURN false; END IF;
 END IF;
 IF NOT mano_care.issue_family_sms_challenge(p_id,CASE p_kind WHEN 'bind' THEN 'signup' ELSE p_kind END,p_recipient,p_flow,p_code) THEN RETURN false; END IF;
 INSERT INTO mano_care.family_phone_flows(id,kind,account_id,context,credential_guard,email_proof,email_guard)
 VALUES(p_id,p_kind,account,session_context,encode(sha256(convert_to(expected_hash,'UTF8')),'hex'),p_email_proof,CASE WHEN p_kind='recovery' THEN expected_email ELSE NULL END);
 RETURN true;
END $$;

CREATE FUNCTION mano_care.family_phone_finish(
 p_id text,p_kind text,p_recipient text,p_flow text,p_code text,p_email_proof text,
 p_phone_cipher text,p_session_digest text,p_previous_digest text,p_new_salt text,p_new_hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE f mano_care.family_phone_flows%ROWTYPE; account uuid; expected_hash text; expected_email text; proof text;
BEGIN
 SELECT account_id INTO account FROM mano_care.family_phone_flows WHERE id=p_id;
 IF NOT FOUND THEN RETURN false; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(account::text,0));
 SELECT * INTO f FROM mano_care.family_phone_flows WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR f.kind IS DISTINCT FROM p_kind THEN RETURN false; END IF;
 SELECT p.hash,e.email_lookup INTO expected_hash,expected_email FROM mano_care.family_passwords p
 JOIN mano_care.eligible_accounts a ON a.id=p.account_id
 JOIN mano_care.family_email_bindings e ON e.account_id=a.id
 WHERE a.id=account AND a.role='family';
 IF NOT FOUND OR f.credential_guard IS DISTINCT FROM encode(sha256(convert_to(expected_hash,'UTF8')),'hex') THEN RETURN false; END IF;
 IF p_kind='bind' THEN
   IF NOT EXISTS(SELECT 1 FROM mano_care.actor() a WHERE a.id=account AND a.context=f.context AND a.role='family')
     OR p_phone_cipher IS NULL OR length(p_phone_cipher) NOT BETWEEN 40 AND 512
     OR p_session_digest IS NOT NULL OR p_previous_digest IS NOT NULL OR p_new_salt IS NOT NULL OR p_new_hash IS NOT NULL OR p_email_proof IS NOT NULL THEN RETURN false; END IF;
 ELSE
   IF NOT EXISTS(SELECT 1 FROM mano_care.family_phone_bindings b WHERE b.account_id=account AND b.recipient_digest=p_recipient)
     OR p_phone_cipher IS NOT NULL THEN RETURN false; END IF;
   IF p_kind='login' THEN
     IF p_session_digest IS NULL OR p_session_digest !~ '^[0-9a-f]{64}$'
       OR (p_previous_digest IS NOT NULL AND p_previous_digest !~ '^[0-9a-f]{64}$')
       OR p_session_digest=p_previous_digest OR p_new_salt IS NOT NULL OR p_new_hash IS NOT NULL OR p_email_proof IS NOT NULL THEN RETURN false; END IF;
   ELSIF p_kind='recovery' THEN
     IF f.email_guard IS DISTINCT FROM expected_email OR p_session_digest IS NOT NULL OR p_previous_digest IS NOT NULL
       OR p_new_salt IS NULL OR p_new_salt !~ '^[0-9a-f]{32}$'
       OR p_new_hash IS NULL OR p_new_hash !~ '^[0-9a-f]{64}$' THEN RETURN false; END IF;
   ELSE RETURN false;
   END IF;
 END IF;
 -- A wrong independent email proof consumes an attempt, but cannot consume a
 -- correct SMS as a valid recovery. No valid transaction can replay either code.
 proof:=CASE WHEN p_kind='recovery' AND f.email_proof IS DISTINCT FROM p_email_proof THEN NULL ELSE p_code END;
 IF NOT mano_care.verify_family_sms_challenge(p_id,CASE p_kind WHEN 'bind' THEN 'signup' ELSE p_kind END,p_recipient,p_flow,proof) THEN RETURN false; END IF;
 DELETE FROM mano_care.family_phone_flows WHERE id=p_id;
 IF p_kind='bind' THEN
   BEGIN
     INSERT INTO mano_care.family_phone_bindings(account_id,recipient_digest,phone_cipher) VALUES(account,p_recipient,p_phone_cipher);
   EXCEPTION WHEN unique_violation THEN RETURN false; END;
 ELSIF p_kind='login' THEN
   IF p_previous_digest IS NOT NULL THEN DELETE FROM mano_care.sessions WHERE digest=p_previous_digest; END IF;
   INSERT INTO mano_care.sessions(digest,account_id) VALUES(p_session_digest,account);
 ELSE
   UPDATE mano_care.family_passwords SET salt=p_new_salt,hash=p_new_hash WHERE account_id=account;
   -- Independent recovery never creates a session. Invalidate previous sessions,
   -- all in-flight auth challenges and outstanding phone flows.
   DELETE FROM mano_care.sessions WHERE account_id=account;
   DELETE FROM mano_care.challenges WHERE account_id=account;
   DELETE FROM mano_care.family_login_challenges WHERE account_id=account;
   DELETE FROM mano_care.invitations WHERE account_id=account;
   DELETE FROM mano_care.family_phone_flows WHERE account_id=account;
   UPDATE mano_care.family_auth_limits SET attempts=0,window_at=statement_timestamp(),last_sent=NULL WHERE account_id=account;
 END IF;
 RETURN true;
END $$;

CREATE FUNCTION mano_care.family_phone_status()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT EXISTS(SELECT 1 FROM mano_care.actor() a JOIN mano_care.family_phone_bindings b ON b.account_id=a.id WHERE a.role='family')
$$;
CREATE FUNCTION mano_care.family_phone_revoke(p_password_hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE account uuid;
BEGIN
 SELECT a.id INTO account FROM mano_care.actor() a WHERE a.role='family';
 IF NOT FOUND THEN RETURN false; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(account::text,0));
 IF NOT EXISTS(SELECT 1 FROM mano_care.actor() a JOIN mano_care.family_passwords p ON p.account_id=a.id
 WHERE a.id=account AND a.role='family' AND p.hash=p_password_hash) THEN RETURN false; END IF;
 DELETE FROM mano_care.family_phone_flows WHERE account_id=account;
 DELETE FROM mano_care.family_phone_bindings WHERE account_id=account;
 DELETE FROM mano_care.sessions WHERE account_id=account AND digest<>current_setting('mano_care.session_digest',true);
 RETURN true;
END $$;

REVOKE ALL ON FUNCTION mano_care.family_phone_attempt(text),mano_care.family_phone_identity(text),
 mano_care.family_phone_begin(text,text,text,text,text,text,text,text),
 mano_care.family_phone_finish(text,text,text,text,text,text,text,text,text,text,text),
 mano_care.family_phone_status(),mano_care.family_phone_revoke(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.family_phone_attempt(text),mano_care.family_phone_identity(text),
 mano_care.family_phone_begin(text,text,text,text,text,text,text,text),
 mano_care.family_phone_finish(text,text,text,text,text,text,text,text,text,text,text),
 mano_care.family_phone_status(),mano_care.family_phone_revoke(text) TO mano_care_app;
COMMIT;
