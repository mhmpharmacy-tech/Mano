-- Optional, two independent channel proofs; no SMS-only family identity.
-- Owner-only after family-password, family-self-signup, family-sms and family-phone.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Care owner required'; END IF;
END $$;
CREATE TABLE mano_care.family_dual_signup_flows(
 id text PRIMARY KEY REFERENCES mano_care.family_sms_challenges(id) ON DELETE CASCADE,
 account_id uuid NOT NULL UNIQUE,
 email_lookup text NOT NULL UNIQUE CHECK(email_lookup ~ '^[0-9a-f]{64}$'),
 email_cipher text NOT NULL CHECK(length(email_cipher) BETWEEN 40 AND 1024),
 email_proof text NOT NULL CHECK(email_proof ~ '^[0-9a-f]{64}$'),
 recipient_digest text NOT NULL UNIQUE CHECK(recipient_digest ~ '^[0-9a-f]{64}$'),
 phone_cipher text NOT NULL CHECK(length(phone_cipher) BETWEEN 40 AND 512),
 consent_version text NOT NULL CHECK(consent_version='family-dual-signup-v1')
);
CREATE TABLE mano_care.family_dual_signup_email_budget(
 email_lookup text PRIMARY KEY CHECK(email_lookup ~ '^[0-9a-f]{64}$'),
 window_at timestamptz NOT NULL,
 used integer NOT NULL CHECK(used BETWEEN 1 AND 3)
);
REVOKE ALL ON mano_care.family_dual_signup_flows,mano_care.family_dual_signup_email_budget FROM PUBLIC,mano_care_app;
CREATE FUNCTION mano_care.begin_family_dual_signup(p_id text,p_recipient text,p_flow text,p_sms_code text,p_account uuid,p_lookup text,p_email_cipher text,p_email_proof text,p_phone_cipher text,p_consent text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE stamp timestamptz:=statement_timestamp(); accepted integer;
BEGIN
 IF p_consent IS DISTINCT FROM 'family-dual-signup-v1' OR p_id IS NULL OR p_id !~ '^[A-Za-z0-9_-]{43}$'
 OR p_recipient IS NULL OR p_recipient !~ '^[0-9a-f]{64}$' OR p_flow IS NULL OR p_flow !~ '^[0-9a-f]{64}$'
 OR p_sms_code IS NULL OR p_sms_code !~ '^[0-9a-f]{64}$' OR p_account IS NULL
 OR p_lookup IS NULL OR p_lookup !~ '^[0-9a-f]{64}$' OR p_email_proof IS NULL OR p_email_proof !~ '^[0-9a-f]{64}$'
 OR p_email_cipher IS NULL OR length(p_email_cipher) NOT BETWEEN 40 AND 1024
 OR p_phone_cipher IS NULL OR length(p_phone_cipher) NOT BETWEEN 40 AND 512 THEN RETURN false; END IF;
 IF NOT mano_care.consume_family_signup_budget('begin') THEN RETURN false; END IF;
 DELETE FROM mano_care.family_dual_signup_email_budget WHERE window_at<=stamp-interval '1 day';
 INSERT INTO mano_care.family_dual_signup_email_budget AS b(email_lookup,window_at,used) VALUES(p_lookup,stamp,1)
 ON CONFLICT(email_lookup) DO UPDATE SET window_at=CASE WHEN b.window_at<=stamp-interval '15 minutes' THEN stamp ELSE b.window_at END,
 used=CASE WHEN b.window_at<=stamp-interval '15 minutes' THEN 1 ELSE b.used+1 END
 WHERE b.window_at<=stamp-interval '15 minutes' OR b.used<3 RETURNING used INTO accepted;
 IF NOT FOUND THEN RETURN false; END IF;
 -- Accounts, including inactive accounts, are never replaced. Serialize against
 -- the existing email-only enrollment completion using its same lookup lock.
 PERFORM pg_advisory_xact_lock(hashtextextended(p_lookup,1));
 PERFORM pg_advisory_xact_lock(hashtextextended('dual-signup-mobile:'||p_recipient,0));
 DELETE FROM mano_care.family_dual_signup_flows f USING mano_care.family_sms_challenges c
 WHERE f.id=c.id AND c.expires_at<=stamp AND (f.email_lookup=p_lookup OR f.recipient_digest=p_recipient);
 IF EXISTS(SELECT 1 FROM mano_care.family_email_bindings WHERE email_lookup=p_lookup)
 OR EXISTS(SELECT 1 FROM mano_care.family_phone_bindings WHERE recipient_digest=p_recipient)
 OR EXISTS(SELECT 1 FROM mano_care.family_dual_signup_flows WHERE email_lookup=p_lookup OR recipient_digest=p_recipient)
 THEN RETURN false; END IF;
 IF NOT mano_care.issue_family_sms_challenge(p_id,'signup',p_recipient,p_flow,p_sms_code) THEN RETURN false; END IF;
 INSERT INTO mano_care.family_dual_signup_flows(id,account_id,email_lookup,email_cipher,email_proof,recipient_digest,phone_cipher,consent_version)
 VALUES(p_id,p_account,p_lookup,p_email_cipher,p_email_proof,p_recipient,p_phone_cipher,p_consent);
 RETURN true;
END $$;
CREATE FUNCTION mano_care.settle_family_dual_signup(p_id text,p_accepted boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM mano_care.family_dual_signup_flows WHERE id=p_id) THEN RETURN false; END IF;
 RETURN mano_care.settle_family_sms_challenge(p_id,p_accepted);
END $$;
CREATE FUNCTION mano_care.finish_family_dual_signup(p_id text,p_recipient text,p_flow text,p_sms_code text,p_email_proof text,p_salt text,p_hash text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE f mano_care.family_dual_signup_flows%ROWTYPE; lookup text; recipient text; proof text;
BEGIN
 IF NOT mano_care.consume_family_signup_budget('finish') THEN RETURN NULL; END IF;
 IF p_salt IS NULL OR p_salt !~ '^[0-9a-f]{32}$' OR p_hash IS NULL OR p_hash !~ '^[0-9a-f]{64}$' THEN RETURN NULL; END IF;
 SELECT email_lookup,recipient_digest INTO lookup,recipient FROM mano_care.family_dual_signup_flows WHERE id=p_id;
 IF NOT FOUND THEN RETURN NULL; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(lookup,1));
 PERFORM pg_advisory_xact_lock(hashtextextended('dual-signup-mobile:'||recipient,0));
 SELECT * INTO f FROM mano_care.family_dual_signup_flows WHERE id=p_id FOR UPDATE;
 IF NOT FOUND THEN RETURN NULL; END IF;
 -- Both independent proofs have one shared attempt budget and are consumed
 -- together. Correct SMS alone or correct email alone never creates identity.
 proof:=CASE WHEN f.email_proof IS DISTINCT FROM p_email_proof THEN NULL ELSE p_sms_code END;
 IF NOT mano_care.verify_family_sms_challenge(p_id,'signup',p_recipient,p_flow,proof) THEN RETURN NULL; END IF;
 DELETE FROM mano_care.family_dual_signup_flows WHERE id=p_id;
 IF EXISTS(SELECT 1 FROM mano_care.family_email_bindings WHERE email_lookup=f.email_lookup)
 OR EXISTS(SELECT 1 FROM mano_care.family_phone_bindings WHERE recipient_digest=f.recipient_digest) THEN RETURN NULL; END IF;
 BEGIN
  INSERT INTO mano_care.accounts(id,label,role) VALUES(f.account_id,'family-'||f.account_id::text,'family');
  INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher) VALUES(f.account_id,f.email_lookup,f.email_cipher);
  INSERT INTO mano_care.family_passwords(account_id,salt,hash) VALUES(f.account_id,p_salt,p_hash);
  INSERT INTO mano_care.family_auth_limits(account_id) VALUES(f.account_id);
  INSERT INTO mano_care.family_phone_bindings(account_id,recipient_digest,phone_cipher) VALUES(f.account_id,f.recipient_digest,f.phone_cipher);
 EXCEPTION WHEN unique_violation THEN RETURN NULL;
 END;
 RETURN f.account_id;
END $$;
REVOKE ALL ON FUNCTION mano_care.begin_family_dual_signup(text,text,text,text,uuid,text,text,text,text,text),
mano_care.settle_family_dual_signup(text,boolean),mano_care.finish_family_dual_signup(text,text,text,text,text,text,text) FROM PUBLIC,mano_care_app;
GRANT EXECUTE ON FUNCTION mano_care.begin_family_dual_signup(text,text,text,text,uuid,text,text,text,text,text),
mano_care.settle_family_dual_signup(text,boolean),mano_care.finish_family_dual_signup(text,text,text,text,text,text,text) TO mano_care_app;
COMMIT;
