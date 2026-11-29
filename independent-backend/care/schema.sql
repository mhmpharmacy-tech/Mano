-- One-time migration, run by the database owner on the dedicated logical database.
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'mano_care' OR current_user = 'mano_care_app' THEN
    RAISE EXCEPTION 'Apply this migration as owner in mano_care';
  END IF;
END $$;

CREATE SCHEMA mano_care;
REVOKE ALL ON SCHEMA mano_care FROM PUBLIC;
SET LOCAL search_path = mano_care, pg_catalog;

CREATE TABLE pharmacies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), label text NOT NULL CHECK (length(label) BETWEEN 1 AND 80),
  role text NOT NULL CHECK (role IN ('family','pharmacist')), active boolean NOT NULL DEFAULT true,
  pharmacy_id uuid REFERENCES pharmacies, verification_ref text,
  CHECK ((role='family' AND pharmacy_id IS NULL AND verification_ref IS NULL) OR
         (role='pharmacist' AND pharmacy_id IS NOT NULL AND verification_ref IS NOT NULL AND length(trim(verification_ref)) BETWEEN 1 AND 160))
);
CREATE TABLE invitations (
  account_id uuid PRIMARY KEY REFERENCES accounts, digest text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '15 minutes'
);
CREATE TABLE credentials (
  id text PRIMARY KEY, account_id uuid NOT NULL UNIQUE REFERENCES accounts,
  public_key bytea NOT NULL, counter bigint NOT NULL CHECK (counter >= 0)
);
-- Family-only password account; phone is operator-assigned, not proof of phone ownership.
CREATE TABLE family_passwords (
  account_id uuid PRIMARY KEY REFERENCES accounts,
  phone text NOT NULL UNIQUE CHECK(phone ~ '^09[0-9]{9}$'),
  salt bytea, verifier bytea,
  CHECK ((salt IS NULL AND verifier IS NULL) OR
    (salt IS NOT NULL AND verifier IS NOT NULL AND octet_length(salt)=16 AND octet_length(verifier)=32))
);
CREATE TABLE challenges (
  digest text PRIMARY KEY, purpose text NOT NULL CHECK (purpose IN ('register','login')),
  challenge text NOT NULL, account_id uuid REFERENCES accounts, invitation_digest text,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '3 minutes'
);
CREATE INDEX ON challenges(expires_at);
CREATE TABLE sessions (
  digest text PRIMARY KEY, account_id uuid NOT NULL REFERENCES accounts,
  context uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(), last_seen timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '8 hours'
);
CREATE INDEX ON sessions(account_id);
CREATE INDEX ON sessions(expires_at);

-- Only operator-provisioned accounts and active, verified pharmacist assignments can authenticate.
CREATE VIEW eligible_accounts AS
  SELECT a.id,a.label,a.role,a.pharmacy_id FROM accounts a LEFT JOIN pharmacies p ON p.id=a.pharmacy_id
  WHERE a.active AND (a.role='family' OR (p.active AND a.verification_ref IS NOT NULL));

CREATE FUNCTION actor() RETURNS TABLE(id uuid, label text, role text, pharmacy_id uuid, context uuid, valid_until timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT a.id,a.label,a.role,a.pharmacy_id,s.context,least(s.expires_at,s.last_seen+interval '30 minutes')
  FROM mano_care.sessions s JOIN mano_care.eligible_accounts a ON a.id=s.account_id
  WHERE s.digest=current_setting('mano_care.session_digest',true)
    AND s.expires_at>statement_timestamp() AND s.last_seen>statement_timestamp()-interval '30 minutes'
$$;
CREATE FUNCTION touch_session() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  UPDATE mano_care.sessions SET last_seen=statement_timestamp()
  WHERE digest=current_setting('mano_care.session_digest',true) AND EXISTS(SELECT 1 FROM mano_care.actor())
$$;
CREATE FUNCTION logout() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  DELETE FROM mano_care.sessions WHERE digest=current_setting('mano_care.session_digest',true)
$$;
-- Family can revoke all its sessions, including the current one.
CREATE FUNCTION logout_family_devices() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  DELETE FROM mano_care.sessions WHERE account_id IN (SELECT id FROM mano_care.actor() WHERE role='family')
$$;
CREATE FUNCTION prune_expired() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  DELETE FROM mano_care.challenges WHERE expires_at <= now();
  DELETE FROM mano_care.sessions WHERE expires_at <= now() OR last_seen <= now()-interval '30 minutes';
  DELETE FROM mano_care.invitations WHERE expires_at <= now();
END $$;

CREATE TABLE children (
  id uuid PRIMARY KEY, family_id uuid NOT NULL REFERENCES accounts,
  alias text NOT NULL CHECK(length(trim(alias)) BETWEEN 1 AND 80),
  age_months smallint NOT NULL CHECK(age_months BETWEEN 0 AND 215), created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(id,family_id)
);
CREATE TABLE cases (
  id uuid PRIMARY KEY, child_id uuid NOT NULL, family_id uuid NOT NULL REFERENCES accounts,
  pharmacy_id uuid NOT NULL REFERENCES pharmacies, question text NOT NULL CHECK(length(trim(question)) BETWEEN 1 AND 600),
  consent_version text NOT NULL CHECK(consent_version='care-v1'), consent_at timestamptz NOT NULL DEFAULT now(), withdrawn_at timestamptz,
  FOREIGN KEY(child_id,family_id) REFERENCES children(id,family_id)
);
CREATE INDEX ON cases(family_id,consent_at DESC);
CREATE INDEX ON cases(pharmacy_id,consent_at DESC);
CREATE TABLE cards (
  case_id uuid PRIMARY KEY REFERENCES cases, author_id uuid NOT NULL REFERENCES accounts,
  medicine text NOT NULL CHECK(length(trim(medicine)) BETWEEN 1 AND 120),
  strength text NOT NULL CHECK(length(trim(strength)) BETWEEN 1 AND 100),
  instructions text NOT NULL CHECK(length(trim(instructions)) BETWEEN 1 AND 1500),
  follow_up text NOT NULL CHECK(length(trim(follow_up)) BETWEEN 1 AND 120),
  review jsonb NOT NULL CHECK ((jsonb_typeof(review)='object' AND review->>'version'='review-v1'
    AND review->>'mode' IN ('liquid','other') AND jsonb_typeof(review->'source')='string'
    AND length(trim(review->>'source')) BETWEEN 3 AND 300
    AND review @> '{"patientReviewed":true,"productReviewed":true,"regimenReviewed":true,"riskReviewed":true}'::jsonb
    AND ((review->>'mode'='liquid' AND jsonb_typeof(review->'liquid')='object')
      OR (review->>'mode'='other' AND review->'liquid'='null'::jsonb))) IS TRUE),
  attested boolean NOT NULL CHECK(attested), issued_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE messages (
  id uuid PRIMARY KEY, case_id uuid NOT NULL REFERENCES cards(case_id), author_id uuid NOT NULL REFERENCES accounts,
  author_role text NOT NULL CHECK(author_role IN ('family','pharmacist')),
  body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 1000), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON messages(case_id,created_at);
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY case_read ON cases FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role='family') OR
  (withdrawn_at IS NULL AND pharmacy_id IN (SELECT pharmacy_id FROM actor() WHERE role='pharmacist'))
);
CREATE POLICY case_create ON cases FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family') AND withdrawn_at IS NULL
  AND pharmacy_id IN (SELECT id FROM pharmacies WHERE active)
);
CREATE POLICY family_withdraw ON cases FOR UPDATE USING (family_id IN (SELECT id FROM actor() WHERE role='family'))
  WITH CHECK (withdrawn_at IS NOT NULL AND family_id IN (SELECT id FROM actor() WHERE role='family'));
CREATE POLICY child_read ON children FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role='family') OR
  EXISTS(SELECT 1 FROM cases c WHERE c.child_id=children.id AND c.withdrawn_at IS NULL)
);
CREATE POLICY child_create ON children FOR INSERT WITH CHECK (family_id IN (SELECT id FROM actor() WHERE role='family'));
CREATE POLICY card_read ON cards FOR SELECT USING (EXISTS(SELECT 1 FROM cases c WHERE c.id=cards.case_id));
CREATE POLICY card_issue ON cards FOR INSERT WITH CHECK (
  author_id IN (SELECT id FROM actor() WHERE role='pharmacist') AND
  EXISTS(SELECT 1 FROM cases c WHERE c.id=cards.case_id AND c.withdrawn_at IS NULL AND c.pharmacy_id IN (SELECT pharmacy_id FROM actor()))
);
CREATE POLICY message_read ON messages FOR SELECT USING (EXISTS(SELECT 1 FROM cases c WHERE c.id=messages.case_id));
CREATE POLICY message_write ON messages FOR INSERT WITH CHECK (
  EXISTS(SELECT 1 FROM actor() a WHERE a.id=messages.author_id AND a.role=messages.author_role)
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=messages.case_id AND c.withdrawn_at IS NULL)
);

REVOKE ALL ON ALL TABLES IN SCHEMA mano_care FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA mano_care FROM PUBLIC;
GRANT USAGE ON SCHEMA mano_care TO mano_care_app;
GRANT SELECT ON eligible_accounts, pharmacies, credentials, invitations, challenges TO mano_care_app;
GRANT INSERT, DELETE ON challenges TO mano_care_app;
GRANT DELETE ON invitations TO mano_care_app;
GRANT INSERT ON credentials TO mano_care_app;
GRANT UPDATE(counter) ON credentials TO mano_care_app;
GRANT INSERT(digest,account_id) ON sessions TO mano_care_app;
GRANT SELECT ON family_passwords TO mano_care_app;
GRANT UPDATE(salt,verifier) ON family_passwords TO mano_care_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA mano_care TO mano_care_app;
GRANT SELECT ON children,cases,cards,messages TO mano_care_app;
GRANT INSERT(id,family_id,alias,age_months) ON children TO mano_care_app;
GRANT INSERT(id,child_id,family_id,pharmacy_id,question,consent_version) ON cases TO mano_care_app;
GRANT UPDATE(withdrawn_at) ON cases TO mano_care_app;
GRANT INSERT(case_id,author_id,medicine,strength,instructions,follow_up,attested,review) ON cards TO mano_care_app;
GRANT INSERT(id,case_id,author_id,author_role,body) ON messages TO mano_care_app;
-- Immutable safety recall: never erase the original clinical instruction.
CREATE TABLE card_recalls (
  case_id uuid PRIMARY KEY REFERENCES cards(case_id),
  author_id uuid NOT NULL REFERENCES accounts,
  reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 600),
  recalled_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE card_recalls ENABLE ROW LEVEL SECURITY;
CREATE POLICY recall_read ON card_recalls FOR SELECT USING (
  EXISTS(SELECT 1 FROM cases c WHERE c.id=card_recalls.case_id)
);
CREATE POLICY recall_issue ON card_recalls FOR INSERT WITH CHECK (
  author_id IN (SELECT id FROM actor() WHERE role='pharmacist')
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=card_recalls.case_id AND c.withdrawn_at IS NULL
    AND c.pharmacy_id IN (SELECT pharmacy_id FROM actor()))
);
REVOKE ALL ON card_recalls FROM PUBLIC;
GRANT SELECT ON card_recalls TO mano_care_app;
GRANT INSERT(case_id,author_id,reason) ON card_recalls TO mano_care_app;
-- Acknowledgment means receipt of a warning, not treatment adherence.
CREATE TABLE recall_receipts (
  case_id uuid PRIMARY KEY REFERENCES card_recalls(case_id),
  family_id uuid NOT NULL REFERENCES accounts,
  acknowledged_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE recall_receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY receipt_read ON recall_receipts FOR SELECT USING (
  EXISTS(SELECT 1 FROM cases c WHERE c.id=recall_receipts.case_id)
);
CREATE POLICY receipt_create ON recall_receipts FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family')
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=recall_receipts.case_id AND c.family_id=recall_receipts.family_id)
);
REVOKE ALL ON recall_receipts FROM PUBLIC;
GRANT SELECT ON recall_receipts TO mano_care_app;
GRANT INSERT(case_id,family_id) ON recall_receipts TO mano_care_app;
-- Each recalled card can have at most one successor case, with fresh family consent.
-- Historical instructions remain immutable; a successor is separately issued.
CREATE TABLE case_replacements (
  previous_case_id uuid PRIMARY KEY REFERENCES card_recalls(case_id),
  next_case_id uuid NOT NULL UNIQUE REFERENCES cases(id),
  CHECK (previous_case_id <> next_case_id)
);
ALTER TABLE case_replacements ENABLE ROW LEVEL SECURITY;
CREATE POLICY replacement_read ON case_replacements FOR SELECT USING (
  EXISTS(SELECT 1 FROM cases c WHERE c.id=case_replacements.previous_case_id)
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=case_replacements.next_case_id)
);
CREATE POLICY replacement_create ON case_replacements FOR INSERT WITH CHECK (
  EXISTS(SELECT 1 FROM cases p JOIN cases n
    ON n.family_id=p.family_id AND n.child_id=p.child_id AND n.pharmacy_id=p.pharmacy_id
    WHERE p.id=case_replacements.previous_case_id AND n.id=case_replacements.next_case_id
      AND n.withdrawn_at IS NULL AND n.consent_version='care-v1'
      AND n.family_id IN (SELECT id FROM actor() WHERE role='family'))
);
REVOKE ALL ON case_replacements FROM PUBLIC;
GRANT SELECT ON case_replacements TO mano_care_app;
GRANT INSERT(previous_case_id,next_case_id) ON case_replacements TO mano_care_app;
-- Append-only family reports: server receipt time, not verified administration time.
-- A per-case predecessor chain prevents stale concurrent writes, including two first reports.
CREATE TABLE administration_reports (
  id uuid PRIMARY KEY, case_id uuid NOT NULL REFERENCES cards(case_id),
  family_id uuid NOT NULL REFERENCES accounts,
  event_seq bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  previous_id uuid, kind text NOT NULL CHECK(kind IN ('reported','correction')),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(case_id,id), UNIQUE NULLS NOT DISTINCT(case_id,previous_id),
  FOREIGN KEY(case_id,previous_id) REFERENCES administration_reports(case_id,id),
  CHECK(previous_id IS NULL OR previous_id<>id),
  CHECK(kind<>'correction' OR previous_id IS NOT NULL)
);
CREATE INDEX ON administration_reports(case_id,event_seq DESC);
ALTER TABLE administration_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY administration_read ON administration_reports FOR SELECT USING (
  EXISTS(SELECT 1 FROM cases c WHERE c.id=administration_reports.case_id)
);
CREATE POLICY administration_create ON administration_reports FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family')
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=administration_reports.case_id
    AND c.family_id=administration_reports.family_id AND c.withdrawn_at IS NULL)
  AND NOT EXISTS(SELECT 1 FROM card_recalls r WHERE r.case_id=administration_reports.case_id)
);
REVOKE ALL ON administration_reports FROM PUBLIC;
GRANT SELECT ON administration_reports TO mano_care_app;
GRANT INSERT(id,case_id,family_id,previous_id,kind) ON administration_reports TO mano_care_app;
COMMIT;
),
  salt bytea, verifier bytea,
  CHECK ((salt IS NULL AND verifier IS NULL) OR
    (salt IS NOT NULL AND verifier IS NOT NULL AND octet_length(salt)=16 AND octet_length(verifier)=32))
);
CREATE TABLE challenges (
  digest text PRIMARY KEY, purpose text NOT NULL CHECK (purpose IN ('register','login')),
  challenge text NOT NULL, account_id uuid REFERENCES accounts, invitation_digest text,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '3 minutes'
);
CREATE INDEX ON challenges(expires_at);
CREATE TABLE sessions (
  digest text PRIMARY KEY, account_id uuid NOT NULL REFERENCES accounts,
  context uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(), last_seen timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '8 hours'
);
CREATE INDEX ON sessions(account_id);
CREATE INDEX ON sessions(expires_at);

-- Only operator-provisioned accounts and active, verified pharmacist assignments can authenticate.
CREATE VIEW eligible_accounts AS
  SELECT a.id,a.label,a.role,a.pharmacy_id FROM accounts a LEFT JOIN pharmacies p ON p.id=a.pharmacy_id
  WHERE a.active AND (a.role='family' OR (p.active AND a.verification_ref IS NOT NULL));

CREATE FUNCTION actor() RETURNS TABLE(id uuid, label text, role text, pharmacy_id uuid, context uuid, valid_until timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT a.id,a.label,a.role,a.pharmacy_id,s.context,least(s.expires_at,s.last_seen+interval '30 minutes')
  FROM mano_care.sessions s JOIN mano_care.eligible_accounts a ON a.id=s.account_id
  WHERE s.digest=current_setting('mano_care.session_digest',true)
    AND s.expires_at>statement_timestamp() AND s.last_seen>statement_timestamp()-interval '30 minutes'
$$;
CREATE FUNCTION touch_session() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  UPDATE mano_care.sessions SET last_seen=statement_timestamp()
  WHERE digest=current_setting('mano_care.session_digest',true) AND EXISTS(SELECT 1 FROM mano_care.actor())
$$;
CREATE FUNCTION logout() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
  DELETE FROM mano_care.sessions WHERE digest=current_setting('mano_care.session_digest',true)
$$;
CREATE FUNCTION prune_expired() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  DELETE FROM mano_care.challenges WHERE expires_at <= now();
  DELETE FROM mano_care.sessions WHERE expires_at <= now() OR last_seen <= now()-interval '30 minutes';
  DELETE FROM mano_care.invitations WHERE expires_at <= now();
END $$;

CREATE TABLE children (
  id uuid PRIMARY KEY, family_id uuid NOT NULL REFERENCES accounts,
  alias text NOT NULL CHECK(length(trim(alias)) BETWEEN 1 AND 80),
  age_months smallint NOT NULL CHECK(age_months BETWEEN 0 AND 215), created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(id,family_id)
);
CREATE TABLE cases (
  id uuid PRIMARY KEY, child_id uuid NOT NULL, family_id uuid NOT NULL REFERENCES accounts,
  pharmacy_id uuid NOT NULL REFERENCES pharmacies, question text NOT NULL CHECK(length(trim(question)) BETWEEN 1 AND 600),
  consent_version text NOT NULL CHECK(consent_version='care-v1'), consent_at timestamptz NOT NULL DEFAULT now(), withdrawn_at timestamptz,
  FOREIGN KEY(child_id,family_id) REFERENCES children(id,family_id)
);
CREATE INDEX ON cases(family_id,consent_at DESC);
CREATE INDEX ON cases(pharmacy_id,consent_at DESC);
CREATE TABLE cards (
  case_id uuid PRIMARY KEY REFERENCES cases, author_id uuid NOT NULL REFERENCES accounts,
  medicine text NOT NULL CHECK(length(trim(medicine)) BETWEEN 1 AND 120),
  strength text NOT NULL CHECK(length(trim(strength)) BETWEEN 1 AND 100),
  instructions text NOT NULL CHECK(length(trim(instructions)) BETWEEN 1 AND 1500),
  follow_up text NOT NULL CHECK(length(trim(follow_up)) BETWEEN 1 AND 120),
  review jsonb NOT NULL CHECK ((jsonb_typeof(review)='object' AND review->>'version'='review-v1'
    AND review->>'mode' IN ('liquid','other') AND jsonb_typeof(review->'source')='string'
    AND length(trim(review->>'source')) BETWEEN 3 AND 300
    AND review @> '{"patientReviewed":true,"productReviewed":true,"regimenReviewed":true,"riskReviewed":true}'::jsonb
    AND ((review->>'mode'='liquid' AND jsonb_typeof(review->'liquid')='object')
      OR (review->>'mode'='other' AND review->'liquid'='null'::jsonb))) IS TRUE),
  attested boolean NOT NULL CHECK(attested), issued_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE messages (
  id uuid PRIMARY KEY, case_id uuid NOT NULL REFERENCES cards(case_id), author_id uuid NOT NULL REFERENCES accounts,
  author_role text NOT NULL CHECK(author_role IN ('family','pharmacist')),
  body text NOT NULL CHECK(length(trim(body)) BETWEEN 1 AND 1000), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON messages(case_id,created_at);
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY case_read ON cases FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role='family') OR
  (withdrawn_at IS NULL AND pharmacy_id IN (SELECT pharmacy_id FROM actor() WHERE role='pharmacist'))
);
CREATE POLICY case_create ON cases FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family') AND withdrawn_at IS NULL
  AND pharmacy_id IN (SELECT id FROM pharmacies WHERE active)
);
CREATE POLICY family_withdraw ON cases FOR UPDATE USING (family_id IN (SELECT id FROM actor() WHERE role='family'))
  WITH CHECK (withdrawn_at IS NOT NULL AND family_id IN (SELECT id FROM actor() WHERE role='family'));
CREATE POLICY child_read ON children FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role='family') OR
  EXISTS(SELECT 1 FROM cases c WHERE c.child_id=children.id AND c.withdrawn_at IS NULL)
);
CREATE POLICY child_create ON children FOR INSERT WITH CHECK (family_id IN (SELECT id FROM actor() WHERE role='family'));
CREATE POLICY card_read ON cards FOR SELECT USING (EXISTS(SELECT 1 FROM cases c WHERE c.id=cards.case_id));
CREATE POLICY card_issue ON cards FOR INSERT WITH CHECK (
  author_id IN (SELECT id FROM actor() WHERE role='pharmacist') AND
  EXISTS(SELECT 1 FROM cases c WHERE c.id=cards.case_id AND c.withdrawn_at IS NULL AND c.pharmacy_id IN (SELECT pharmacy_id FROM actor()))
);
CREATE POLICY message_read ON messages FOR SELECT USING (EXISTS(SELECT 1 FROM cases c WHERE c.id=messages.case_id));
CREATE POLICY message_write ON messages FOR INSERT WITH CHECK (
  EXISTS(SELECT 1 FROM actor() a WHERE a.id=messages.author_id AND a.role=messages.author_role)
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=messages.case_id AND c.withdrawn_at IS NULL)
);

REVOKE ALL ON ALL TABLES IN SCHEMA mano_care FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA mano_care FROM PUBLIC;
GRANT USAGE ON SCHEMA mano_care TO mano_care_app;
GRANT SELECT ON eligible_accounts, pharmacies, credentials, invitations, challenges TO mano_care_app;
GRANT INSERT, DELETE ON challenges TO mano_care_app;
GRANT DELETE ON invitations TO mano_care_app;
GRANT INSERT ON credentials TO mano_care_app;
GRANT UPDATE(counter) ON credentials TO mano_care_app;
GRANT INSERT(digest,account_id) ON sessions TO mano_care_app;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA mano_care TO mano_care_app;
GRANT SELECT ON children,cases,cards,messages TO mano_care_app;
GRANT INSERT(id,family_id,alias,age_months) ON children TO mano_care_app;
GRANT INSERT(id,child_id,family_id,pharmacy_id,question,consent_version) ON cases TO mano_care_app;
GRANT UPDATE(withdrawn_at) ON cases TO mano_care_app;
GRANT INSERT(case_id,author_id,medicine,strength,instructions,follow_up,attested,review) ON cards TO mano_care_app;
GRANT INSERT(id,case_id,author_id,author_role,body) ON messages TO mano_care_app;
-- Immutable safety recall: never erase the original clinical instruction.
CREATE TABLE card_recalls (
  case_id uuid PRIMARY KEY REFERENCES cards(case_id),
  author_id uuid NOT NULL REFERENCES accounts,
  reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 600),
  recalled_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE card_recalls ENABLE ROW LEVEL SECURITY;
CREATE POLICY recall_read ON card_recalls FOR SELECT USING (
  EXISTS(SELECT 1 FROM cases c WHERE c.id=card_recalls.case_id)
);
CREATE POLICY recall_issue ON card_recalls FOR INSERT WITH CHECK (
  author_id IN (SELECT id FROM actor() WHERE role='pharmacist')
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=card_recalls.case_id AND c.withdrawn_at IS NULL
    AND c.pharmacy_id IN (SELECT pharmacy_id FROM actor()))
);
REVOKE ALL ON card_recalls FROM PUBLIC;
GRANT SELECT ON card_recalls TO mano_care_app;
GRANT INSERT(case_id,author_id,reason) ON card_recalls TO mano_care_app;
-- Acknowledgment means receipt of a warning, not treatment adherence.
CREATE TABLE recall_receipts (
  case_id uuid PRIMARY KEY REFERENCES card_recalls(case_id),
  family_id uuid NOT NULL REFERENCES accounts,
  acknowledged_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE recall_receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY receipt_read ON recall_receipts FOR SELECT USING (
  EXISTS(SELECT 1 FROM cases c WHERE c.id=recall_receipts.case_id)
);
CREATE POLICY receipt_create ON recall_receipts FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family')
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=recall_receipts.case_id AND c.family_id=recall_receipts.family_id)
);
REVOKE ALL ON recall_receipts FROM PUBLIC;
GRANT SELECT ON recall_receipts TO mano_care_app;
GRANT INSERT(case_id,family_id) ON recall_receipts TO mano_care_app;
-- Each recalled card can have at most one successor case, with fresh family consent.
-- Historical instructions remain immutable; a successor is separately issued.
CREATE TABLE case_replacements (
  previous_case_id uuid PRIMARY KEY REFERENCES card_recalls(case_id),
  next_case_id uuid NOT NULL UNIQUE REFERENCES cases(id),
  CHECK (previous_case_id <> next_case_id)
);
ALTER TABLE case_replacements ENABLE ROW LEVEL SECURITY;
CREATE POLICY replacement_read ON case_replacements FOR SELECT USING (
  EXISTS(SELECT 1 FROM cases c WHERE c.id=case_replacements.previous_case_id)
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=case_replacements.next_case_id)
);
CREATE POLICY replacement_create ON case_replacements FOR INSERT WITH CHECK (
  EXISTS(SELECT 1 FROM cases p JOIN cases n
    ON n.family_id=p.family_id AND n.child_id=p.child_id AND n.pharmacy_id=p.pharmacy_id
    WHERE p.id=case_replacements.previous_case_id AND n.id=case_replacements.next_case_id
      AND n.withdrawn_at IS NULL AND n.consent_version='care-v1'
      AND n.family_id IN (SELECT id FROM actor() WHERE role='family'))
);
REVOKE ALL ON case_replacements FROM PUBLIC;
GRANT SELECT ON case_replacements TO mano_care_app;
GRANT INSERT(previous_case_id,next_case_id) ON case_replacements TO mano_care_app;
-- Append-only family reports: server receipt time, not verified administration time.
-- A per-case predecessor chain prevents stale concurrent writes, including two first reports.
CREATE TABLE administration_reports (
  id uuid PRIMARY KEY, case_id uuid NOT NULL REFERENCES cards(case_id),
  family_id uuid NOT NULL REFERENCES accounts,
  event_seq bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  previous_id uuid, kind text NOT NULL CHECK(kind IN ('reported','correction')),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE(case_id,id), UNIQUE NULLS NOT DISTINCT(case_id,previous_id),
  FOREIGN KEY(case_id,previous_id) REFERENCES administration_reports(case_id,id),
  CHECK(previous_id IS NULL OR previous_id<>id),
  CHECK(kind<>'correction' OR previous_id IS NOT NULL)
);
CREATE INDEX ON administration_reports(case_id,event_seq DESC);
ALTER TABLE administration_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY administration_read ON administration_reports FOR SELECT USING (
  EXISTS(SELECT 1 FROM cases c WHERE c.id=administration_reports.case_id)
);
CREATE POLICY administration_create ON administration_reports FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family')
  AND EXISTS(SELECT 1 FROM cases c WHERE c.id=administration_reports.case_id
    AND c.family_id=administration_reports.family_id AND c.withdrawn_at IS NULL)
  AND NOT EXISTS(SELECT 1 FROM card_recalls r WHERE r.case_id=administration_reports.case_id)
);
REVOKE ALL ON administration_reports FROM PUBLIC;
GRANT SELECT ON administration_reports TO mano_care_app;
GRANT INSERT(id,case_id,family_id,previous_id,kind) ON administration_reports TO mano_care_app;
COMMIT;
