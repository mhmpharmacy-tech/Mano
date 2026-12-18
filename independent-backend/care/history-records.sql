-- Additive migration for persistent child lab reviews and home care follow-ups.
-- Apply AFTER schema.sql as database owner on mano_care.
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'mano_care' OR current_user = 'mano_care_app' THEN
    RAISE EXCEPTION 'Apply this migration as owner in mano_care';
  END IF;
END $$;

SET LOCAL search_path = mano_care, pg_catalog;

-- Parent-entered laboratory summaries (educational organization only; never auto-diagnosed).
CREATE TABLE IF NOT EXISTS lab_records (
  id uuid PRIMARY KEY,
  child_id uuid NOT NULL,
  family_id uuid NOT NULL REFERENCES accounts,
  panel_id text NOT NULL CHECK(panel_id IN ('cbc','crp','urine','electrolytes','bilirubin','thyroid','other')),
  panel_label text NOT NULL CHECK(length(trim(panel_label)) BETWEEN 1 AND 120),
  summary_text text NOT NULL CHECK(length(trim(summary_text)) BETWEEN 1 AND 1200),
  urgency text NOT NULL CHECK(urgency IN ('routine','physician_review','urgent_115')),
  measured_date text NOT NULL CHECK(length(trim(measured_date)) BETWEEN 1 AND 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(child_id,family_id) REFERENCES children(id,family_id)
);
CREATE INDEX IF NOT EXISTS lab_records_family_id_created_at_idx ON lab_records(family_id,created_at DESC);
CREATE INDEX IF NOT EXISTS lab_records_child_id_created_at_idx ON lab_records(child_id,created_at DESC);
ALTER TABLE lab_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE lab_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS lab_read ON lab_records;
CREATE POLICY lab_read ON lab_records FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role='family')
);
DROP POLICY IF EXISTS lab_create ON lab_records;
CREATE POLICY lab_create ON lab_records FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family')
);
REVOKE ALL ON lab_records FROM PUBLIC;
GRANT SELECT ON lab_records TO mano_care_app;
GRANT INSERT(id,child_id,family_id,panel_id,panel_label,summary_text,urgency,measured_date) ON lab_records TO mano_care_app;

-- Structured home follow-ups scoped to family and active-case pharmacy.
CREATE TABLE IF NOT EXISTS followup_records (
  id uuid PRIMARY KEY,
  child_id uuid NOT NULL,
  family_id uuid NOT NULL REFERENCES accounts,
  case_id uuid REFERENCES cases(id),
  symptom_trend text NOT NULL CHECK(symptom_trend IN ('improving','unchanged','worsening')),
  adherence text NOT NULL CHECK(adherence IN ('as_directed','missed_or_partial','refused_or_vomited','not_started')),
  action_level text NOT NULL CHECK(action_level IN ('continue_home_monitoring','pharmacist_review','physician_today','emergency_115')),
  note_text text NOT NULL CHECK(length(trim(note_text)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(child_id,family_id) REFERENCES children(id,family_id)
);
-- Existing shared reports retain NULL: no historical consent is inferred.
-- created_at is the database-generated timestamp for the immutable report and its consent.
ALTER TABLE followup_records ADD COLUMN IF NOT EXISTS share_consent_version text;
ALTER TABLE followup_records DROP CONSTRAINT IF EXISTS followup_share_consent_version_valid;
ALTER TABLE followup_records ADD CONSTRAINT followup_share_consent_version_valid CHECK (
  share_consent_version IS NULL OR (case_id IS NOT NULL AND share_consent_version='followup-share-v1'
    AND symptom_trend<>'worsening' AND action_level NOT IN ('physician_today','emergency_115'))
);
CREATE INDEX IF NOT EXISTS followup_records_family_id_created_at_idx ON followup_records(family_id,created_at DESC);
CREATE INDEX IF NOT EXISTS followup_records_child_id_created_at_idx ON followup_records(child_id,created_at DESC);
ALTER TABLE followup_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE followup_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS followup_read ON followup_records;
CREATE POLICY followup_read ON followup_records FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role='family') OR
  EXISTS(SELECT 1 FROM cases c WHERE c.id=followup_records.case_id
    AND c.child_id=followup_records.child_id AND c.family_id=followup_records.family_id
    AND c.withdrawn_at IS NULL AND c.pharmacy_id IN (SELECT pharmacy_id FROM actor() WHERE role='pharmacist'))
);
DROP POLICY IF EXISTS followup_create ON followup_records;
CREATE POLICY followup_create ON followup_records FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family') AND
  ((case_id IS NULL AND share_consent_version IS NULL) OR
    (case_id IS NOT NULL AND share_consent_version IS NOT NULL AND share_consent_version='followup-share-v1'
      AND symptom_trend<>'worsening' AND action_level NOT IN ('physician_today','emergency_115')
      AND EXISTS(SELECT 1 FROM cases c WHERE c.id=followup_records.case_id
        AND c.child_id=followup_records.child_id AND c.family_id=followup_records.family_id AND c.withdrawn_at IS NULL)))
);
REVOKE ALL ON followup_records FROM PUBLIC;
GRANT SELECT ON followup_records TO mano_care_app;
GRANT INSERT(id,child_id,family_id,case_id,symptom_trend,adherence,action_level,note_text,share_consent_version) ON followup_records TO mano_care_app;

-- Family-only, append-only synthetic profile revisions. Original child and care card
-- identity/age are not overwritten and nothing is shared with the pharmacy.
CREATE TABLE IF NOT EXISTS child_profile_revisions (
  id uuid PRIMARY KEY,
  child_id uuid NOT NULL,
  family_id uuid NOT NULL REFERENCES accounts,
  profile_alias text NOT NULL CHECK(length(trim(profile_alias)) BETWEEN 1 AND 80),
  birth_date date,
  weight_grams integer CHECK(weight_grams BETWEEN 1 AND 300000),
  weight_date date,
  allergy_status text NOT NULL CHECK(allergy_status IN ('unknown','none_reported','reported')),
  allergen text,
  reaction text,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(child_id,family_id) REFERENCES children(id,family_id),
  CHECK((weight_grams IS NULL) = (weight_date IS NULL)),
  CHECK(birth_date IS NULL OR weight_date IS NULL OR weight_date >= birth_date),
  CHECK((allergy_status='reported' AND allergen IS NOT NULL AND length(trim(allergen)) BETWEEN 1 AND 120
      AND (reaction IS NULL OR length(trim(reaction)) BETWEEN 1 AND 240))
    OR (allergy_status IN ('unknown','none_reported') AND allergen IS NULL AND reaction IS NULL))
);
-- NULL distinguishes old single-allergy snapshots; new API writes an explicit list.
ALTER TABLE child_profile_revisions ADD COLUMN IF NOT EXISTS allergies jsonb;
ALTER TABLE child_profile_revisions ADD COLUMN IF NOT EXISTS exact_age_months integer;
ALTER TABLE child_profile_revisions ADD COLUMN IF NOT EXISTS past_history_status text NOT NULL DEFAULT 'unknown';
ALTER TABLE child_profile_revisions ADD COLUMN IF NOT EXISTS past_medical_history text;
CREATE OR REPLACE FUNCTION valid_profile_allergy_list(items jsonb, status text, first_allergen text, first_reaction text)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = pg_catalog AS $allergy_list$
DECLARE item jsonb;
BEGIN
  IF items IS NULL THEN RETURN true; END IF;
  IF jsonb_typeof(items) <> 'array' THEN RETURN false; END IF;
  IF status <> 'reported' THEN RETURN jsonb_array_length(items)=0; END IF;
  IF jsonb_array_length(items) NOT BETWEEN 1 AND 20 THEN RETURN false; END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(items) LOOP
    IF jsonb_typeof(item) <> 'object' THEN RETURN false; END IF;
    IF NOT (item ? 'allergen' AND item ? 'reaction') OR item - 'allergen' - 'reaction' <> '{}'::jsonb
      OR jsonb_typeof(item->'allergen') IS DISTINCT FROM 'string'
      OR length(trim(item->>'allergen')) NOT BETWEEN 1 AND 120
      OR jsonb_typeof(item->'reaction') NOT IN ('null','string')
      OR (jsonb_typeof(item->'reaction')='string' AND length(trim(item->>'reaction')) NOT BETWEEN 1 AND 240)
    THEN RETURN false; END IF;
  END LOOP;
  RETURN (items->0->>'allergen') IS NOT DISTINCT FROM first_allergen
    AND (items->0->>'reaction') IS NOT DISTINCT FROM first_reaction;
END $allergy_list$;
ALTER TABLE child_profile_revisions DROP CONSTRAINT IF EXISTS child_profile_allergies_valid;
ALTER TABLE child_profile_revisions ADD CONSTRAINT child_profile_allergies_valid
  CHECK (mano_care.valid_profile_allergy_list(allergies,allergy_status,allergen,reaction));
ALTER TABLE child_profile_revisions DROP CONSTRAINT IF EXISTS child_profile_exact_age_valid;
ALTER TABLE child_profile_revisions ADD CONSTRAINT child_profile_exact_age_valid
  CHECK (exact_age_months IS NULL OR exact_age_months BETWEEN 0 AND 215);
ALTER TABLE child_profile_revisions DROP CONSTRAINT IF EXISTS child_profile_past_history_valid;
ALTER TABLE child_profile_revisions ADD CONSTRAINT child_profile_past_history_valid
  CHECK (
    (past_history_status='reported' AND past_medical_history IS NOT NULL AND length(trim(past_medical_history)) BETWEEN 1 AND 600)
    OR (past_history_status IN ('unknown','none_reported') AND past_medical_history IS NULL)
  );
CREATE INDEX IF NOT EXISTS child_profile_revisions_child_latest_idx ON child_profile_revisions(family_id,child_id,created_at DESC,id DESC);
ALTER TABLE child_profile_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE child_profile_revisions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS child_profile_read ON child_profile_revisions;
CREATE POLICY child_profile_read ON child_profile_revisions FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role='family')
);
DROP POLICY IF EXISTS child_profile_create ON child_profile_revisions;
CREATE POLICY child_profile_create ON child_profile_revisions FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family')
);
REVOKE ALL ON child_profile_revisions FROM PUBLIC, mano_care_app;
GRANT SELECT ON child_profile_revisions TO mano_care_app;
GRANT INSERT(id,child_id,family_id,profile_alias,birth_date,exact_age_months,weight_grams,weight_date,allergy_status,allergen,reaction,allergies,past_history_status,past_medical_history)
  ON child_profile_revisions TO mano_care_app;

-- Parent-reported raw events, never a diagnosis or a certified vaccination record.
CREATE TABLE IF NOT EXISTS child_tracking_records (
  id uuid PRIMARY KEY,
  child_id uuid NOT NULL,
  family_id uuid NOT NULL REFERENCES accounts,
  kind text NOT NULL CHECK(kind IN ('weight','height','vaccine')),
  event_date date NOT NULL CHECK(event_date >= DATE '1900-01-01'),
  value_units integer,
  vaccine_label text,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(child_id,family_id) REFERENCES children(id,family_id),
  CHECK((kind='weight' AND value_units IS NOT NULL AND value_units BETWEEN 1 AND 300000 AND vaccine_label IS NULL)
    OR (kind='height' AND value_units IS NOT NULL AND value_units BETWEEN 1 AND 2500 AND vaccine_label IS NULL)
    OR (kind='vaccine' AND value_units IS NULL AND vaccine_label IS NOT NULL AND length(trim(vaccine_label)) BETWEEN 1 AND 120))
);
CREATE INDEX IF NOT EXISTS child_tracking_latest_idx ON child_tracking_records(family_id,child_id,created_at DESC,id DESC);
ALTER TABLE child_tracking_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE child_tracking_records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS child_tracking_read ON child_tracking_records;
CREATE POLICY child_tracking_read ON child_tracking_records FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role='family')
);
DROP POLICY IF EXISTS child_tracking_create ON child_tracking_records;
CREATE POLICY child_tracking_create ON child_tracking_records FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role='family')
);
REVOKE ALL ON child_tracking_records FROM PUBLIC, mano_care_app;
GRANT SELECT ON child_tracking_records TO mano_care_app;
GRANT INSERT(id,child_id,family_id,kind,event_date,value_units,vaccine_label) ON child_tracking_records TO mano_care_app;


-- Separate handover consent audit: never grants access to clinical data.
CREATE TABLE IF NOT EXISTS handover_consent_events (
  id uuid PRIMARY KEY,
  case_id uuid NOT NULL REFERENCES cases(id),
  actor_id uuid NOT NULL REFERENCES accounts(id),
  source text NOT NULL CHECK(source IN ('family','pharmacist')),
  decision text NOT NULL CHECK(decision IN ('granted','revoked')),
  version text NOT NULL CHECK(version='handover-v1'),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  CHECK(source='family' OR decision='granted')
);
CREATE INDEX IF NOT EXISTS handover_consent_latest_idx ON handover_consent_events(case_id,created_at DESC,id DESC);
ALTER TABLE handover_consent_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE handover_consent_events FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS handover_consent_read ON handover_consent_events;
CREATE POLICY handover_consent_read ON handover_consent_events FOR SELECT USING (
  EXISTS(SELECT 1 FROM cases c CROSS JOIN actor() a WHERE c.id=handover_consent_events.case_id AND
    ((a.role='family' AND c.family_id=a.id) OR (a.role='pharmacist' AND c.pharmacy_id=a.pharmacy_id AND c.withdrawn_at IS NULL)))
);
DROP POLICY IF EXISTS handover_consent_create ON handover_consent_events;
CREATE POLICY handover_consent_create ON handover_consent_events FOR INSERT WITH CHECK (
  EXISTS(SELECT 1 FROM cases c CROSS JOIN actor() a WHERE c.id=handover_consent_events.case_id
    AND a.id=handover_consent_events.actor_id AND a.role=handover_consent_events.source
    AND c.withdrawn_at IS NULL AND
    ((a.role='family' AND c.family_id=a.id) OR (a.role='pharmacist' AND c.pharmacy_id=a.pharmacy_id AND handover_consent_events.decision='granted'))
    AND EXISTS(SELECT 1 FROM cards k WHERE k.case_id=c.id)
    AND NOT EXISTS(SELECT 1 FROM card_recalls r WHERE r.case_id=c.id))
);
REVOKE ALL ON handover_consent_events FROM PUBLIC, mano_care_app;
GRANT SELECT ON handover_consent_events TO mano_care_app;
GRANT INSERT(id,case_id,actor_id,source,decision,version) ON handover_consent_events TO mano_care_app;

-- A receipt confirms a pharmacist explicitly acknowledged one shared report.
-- It is NOT a clinical assessment, treatment approval, or reply.
CREATE TABLE IF NOT EXISTS followup_review_receipts (
  followup_id uuid PRIMARY KEY REFERENCES followup_records(id),
  reviewer_id uuid NOT NULL REFERENCES accounts(id),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE followup_review_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE followup_review_receipts FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS followup_receipt_read ON followup_review_receipts;
CREATE POLICY followup_receipt_read ON followup_review_receipts FOR SELECT USING (
  EXISTS(SELECT 1 FROM followup_records f JOIN cases c ON c.id=f.case_id
    AND (c.child_id,c.family_id)=(f.child_id,f.family_id)
    CROSS JOIN actor() a WHERE f.id=followup_review_receipts.followup_id
    AND c.withdrawn_at IS NULL AND ((a.role='family' AND a.id=f.family_id)
      OR (a.role='pharmacist' AND a.pharmacy_id=c.pharmacy_id)))
);
DROP POLICY IF EXISTS followup_receipt_create ON followup_review_receipts;
CREATE POLICY followup_receipt_create ON followup_review_receipts FOR INSERT WITH CHECK (
  EXISTS(SELECT 1 FROM followup_records f JOIN cases c ON c.id=f.case_id
    AND (c.child_id,c.family_id)=(f.child_id,f.family_id)
    CROSS JOIN actor() a WHERE f.id=followup_review_receipts.followup_id
    AND c.withdrawn_at IS NULL AND a.role='pharmacist'
    AND a.id=followup_review_receipts.reviewer_id AND a.pharmacy_id=c.pharmacy_id)
);
REVOKE ALL ON followup_review_receipts FROM PUBLIC, mano_care_app;
GRANT SELECT ON followup_review_receipts TO mano_care_app;
GRANT INSERT(followup_id,reviewer_id) ON followup_review_receipts TO mano_care_app;

-- An optional immutable first reply uses the existing message and notice path.
ALTER TABLE messages ADD COLUMN IF NOT EXISTS followup_id uuid REFERENCES followup_records(id);
CREATE UNIQUE INDEX IF NOT EXISTS messages_first_followup_reply_idx ON messages(followup_id) WHERE followup_id IS NOT NULL;
DROP POLICY IF EXISTS message_followup_scope ON messages;
CREATE POLICY message_followup_scope ON messages AS RESTRICTIVE FOR INSERT WITH CHECK (
  followup_id IS NULL OR (author_role='pharmacist' AND EXISTS(
    SELECT 1 FROM followup_records f JOIN cases c ON c.id=f.case_id
      AND (c.child_id,c.family_id)=(f.child_id,f.family_id)
    CROSS JOIN actor() a WHERE f.id=messages.followup_id AND c.id=messages.case_id
      AND a.role='pharmacist' AND a.id=messages.author_id AND a.pharmacy_id=c.pharmacy_id
      AND c.withdrawn_at IS NULL AND NOT EXISTS(SELECT 1 FROM card_recalls r WHERE r.case_id=c.id)
      AND EXISTS(SELECT 1 FROM followup_review_receipts receipt WHERE receipt.followup_id=f.id)
  ))
);
GRANT INSERT(followup_id) ON messages TO mano_care_app;

COMMIT;
