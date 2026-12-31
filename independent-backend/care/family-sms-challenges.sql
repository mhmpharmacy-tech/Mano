-- Optional, isolated SMS challenge migration. Do not apply to a real database
-- before verified encrypted transport, owner backup/restore and provider integration.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner in mano_care required'; END IF;
END $$;
CREATE TABLE mano_care.family_sms_challenges (
 id text PRIMARY KEY CHECK(id ~ '^[A-Za-z0-9_-]{43}$'),
 purpose text NOT NULL CHECK(purpose IN ('login','recovery','signup','guest-preview')),
 recipient_digest text NOT NULL CHECK(recipient_digest ~ '^[a-f0-9]{64}$'),
 flow_digest text NOT NULL CHECK(flow_digest ~ '^[a-f0-9]{64}$'),
 code_digest text NOT NULL CHECK(code_digest ~ '^[a-f0-9]{64}$'),
 created_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL,
 attempts_remaining integer NOT NULL DEFAULT 5 CHECK(attempts_remaining BETWEEN 0 AND 5),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sent','used','invalid')),
 CHECK(expires_at=created_at+interval '5 minutes')
);
CREATE INDEX ON mano_care.family_sms_challenges(recipient_digest,purpose,created_at);
CREATE INDEX ON mano_care.family_sms_challenges(expires_at);
CREATE TABLE mano_care.family_sms_budget(
 bucket text PRIMARY KEY CHECK(bucket='global' OR bucket ~ '^r:[a-f0-9]{64}$'),
 window_start timestamptz NOT NULL,
 used integer NOT NULL CHECK(used BETWEEN 1 AND 30)
);
REVOKE ALL ON mano_care.family_sms_challenges,mano_care.family_sms_budget FROM PUBLIC,mano_care_app;

-- Fixed window shared across all replicas. No phone number, IP or account ID.
CREATE FUNCTION mano_care.sms_consume_issue_budget(b text, stamp timestamptz, span interval, cap integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE accepted integer;
BEGIN
 INSERT INTO mano_care.family_sms_budget AS budget(bucket,window_start,used)
 VALUES(b,stamp,1)
 ON CONFLICT(bucket) DO UPDATE SET
 window_start=CASE WHEN budget.window_start<=stamp-span THEN stamp ELSE budget.window_start END,
 used=CASE WHEN budget.window_start<=stamp-span THEN 1 ELSE budget.used+1 END
 WHERE budget.window_start<=stamp-span OR budget.used<cap RETURNING used INTO accepted;
 RETURN FOUND;
END $fn$;
REVOKE ALL ON FUNCTION mano_care.sms_consume_issue_budget(text,timestamptz,interval,integer) FROM PUBLIC,mano_care_app;

CREATE FUNCTION mano_care.issue_family_sms_challenge(p_id text,p_purpose text,p_recipient text,p_flow text,p_code text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE stamp timestamptz:=statement_timestamp(); accepted boolean;
BEGIN
 IF p_id IS NULL OR p_id !~ '^[A-Za-z0-9_-]{43}$'
 OR p_purpose IS NULL OR p_purpose NOT IN ('login','recovery','signup','guest-preview')
 OR p_recipient IS NULL OR p_recipient !~ '^[a-f0-9]{64}$' OR p_flow IS NULL OR p_flow !~ '^[a-f0-9]{64}$'
 OR p_code IS NULL OR p_code !~ '^[a-f0-9]{64}$' THEN RETURN false; END IF;
 -- Global budget bounds unique-recipient storage even while the provider fails.
 IF NOT mano_care.sms_consume_issue_budget('global',stamp,interval '1 minute',30) THEN RETURN false; END IF;
 IF NOT mano_care.sms_consume_issue_budget('r:'||p_recipient,stamp,interval '10 minutes',5) THEN RETURN false; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('mano-sms:'||p_recipient,0));
 -- One outstanding challenge per recipient and purpose; no resend within 60s.
 IF EXISTS(SELECT 1 FROM mano_care.family_sms_challenges WHERE recipient_digest=p_recipient AND purpose=p_purpose AND created_at>stamp-interval '60 seconds') THEN RETURN false; END IF;
 -- Correctly handle collision without invalidating the existing challenge.
 INSERT INTO mano_care.family_sms_challenges(id,purpose,recipient_digest,flow_digest,code_digest,created_at,expires_at)
 VALUES(p_id,p_purpose,p_recipient,p_flow,p_code,stamp,stamp+interval '5 minutes')
 ON CONFLICT(id) DO NOTHING;
 accepted:=FOUND;
 IF NOT accepted THEN RETURN false; END IF;
 UPDATE mano_care.family_sms_challenges SET state='invalid'
 WHERE recipient_digest=p_recipient AND purpose=p_purpose AND id<>p_id AND state IN ('pending','sent');
 RETURN true;
END $fn$;

CREATE FUNCTION mano_care.settle_family_sms_challenge(p_id text,p_accepted boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE result text;
BEGIN
 UPDATE mano_care.family_sms_challenges SET state=CASE WHEN p_accepted IS TRUE AND expires_at>statement_timestamp() THEN 'sent' ELSE 'invalid' END
 WHERE id=p_id AND state='pending' RETURNING state INTO result;
 RETURN COALESCE(result='sent',false);
END $fn$;

CREATE FUNCTION mano_care.verify_family_sms_challenge(p_id text,p_purpose text,p_recipient text,p_flow text,p_code text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE challenge mano_care.family_sms_challenges%ROWTYPE; matched boolean;
BEGIN
 SELECT * INTO challenge FROM mano_care.family_sms_challenges WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR challenge.state<>'sent' THEN RETURN false; END IF;
 IF challenge.expires_at<=clock_timestamp() OR challenge.attempts_remaining<=0 THEN
 UPDATE mano_care.family_sms_challenges SET state='invalid' WHERE id=p_id;
 RETURN false;
 END IF;
 matched:=COALESCE(challenge.purpose=p_purpose AND challenge.recipient_digest=p_recipient AND challenge.flow_digest=p_flow AND challenge.code_digest=p_code,false);
 UPDATE mano_care.family_sms_challenges
 SET attempts_remaining=challenge.attempts_remaining-1,
 state=CASE WHEN matched THEN 'used' WHEN challenge.attempts_remaining<=1 THEN 'invalid' ELSE 'sent' END
 WHERE id=p_id;
 RETURN matched;
END $fn$;

-- No direct SELECT to app or worker. Explicit cleanup must be supervised before activation.
CREATE FUNCTION mano_care.purge_expired_family_sms()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE removed integer; 
BEGIN
 DELETE FROM mano_care.family_sms_challenges WHERE expires_at<=statement_timestamp();
 GET DIAGNOSTICS removed=ROW_COUNT;
 DELETE FROM mano_care.family_sms_budget WHERE window_start<=statement_timestamp()-interval '10 minutes';
 RETURN removed;
END $fn$;
REVOKE ALL ON FUNCTION mano_care.issue_family_sms_challenge(text,text,text,text,text),
mano_care.settle_family_sms_challenge(text,boolean),
mano_care.verify_family_sms_challenge(text,text,text,text,text),
mano_care.purge_expired_family_sms() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION mano_care.issue_family_sms_challenge(text,text,text,text,text),
mano_care.settle_family_sms_challenge(text,boolean),
mano_care.verify_family_sms_challenge(text,text,text,text,text),
mano_care.purge_expired_family_sms() TO mano_care_app;
COMMIT;
