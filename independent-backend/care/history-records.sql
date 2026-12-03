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

CREATE TABLE IF NOT EXISTS child_lab_reviews (
  id uuid PRIMARY KEY,
  child_id uuid NOT NULL,
  family_id uuid NOT NULL REFERENCES accounts,
  panel_id text NOT NULL CHECK (panel_id IN ('cbc','urinalysis','inflammation','iron_vitd','neonatal_bilirubin_tsh')),
  urgency text NOT NULL CHECK (urgency IN ('URGENT_PHYSICIAN_OR_115','PHYSICIAN_REVIEW_RECOMMENDED','NEEDS_REFERENCE_RANGE','DISCUSS_WITH_CLINICIAN')),
  headline_fa text NOT NULL CHECK (length(trim(headline_fa)) BETWEEN 1 AND 300),
  lab_date_fa text NOT NULL DEFAULT '' CHECK (length(lab_date_fa) <= 64),
  summary_text_fa text NOT NULL CHECK (length(trim(summary_text_fa)) BETWEEN 1 AND 4000),
  red_flags jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(red_flags) = 'array'),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (child_id, family_id) REFERENCES children(id, family_id)
);
CREATE INDEX IF NOT EXISTS child_lab_reviews_child_idx ON child_lab_reviews (child_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS care_follow_ups (
  id uuid PRIMARY KEY,
  child_id uuid NOT NULL,
  family_id uuid NOT NULL REFERENCES accounts,
  case_id uuid REFERENCES cases(id),
  care_card_title_fa text NOT NULL CHECK (length(trim(care_card_title_fa)) BETWEEN 1 AND 300),
  symptom_trend text NOT NULL CHECK (symptom_trend IN ('IMPROVING','UNCHANGED','WORSENING')),
  adherence text NOT NULL CHECK (adherence IN ('TAKEN_AS_DIRECTED','REFUSAL_OR_MISSED','STOPPED_EARLY')),
  action_level text NOT NULL CHECK (action_level IN ('URGENT_ESCALATION','PHARMACIST_REVIEW','CONTINUE_HOME_MONITORING')),
  adverse_flags jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(adverse_flags) = 'array'),
  parent_note_fa text NOT NULL DEFAULT '' CHECK (length(parent_note_fa) <= 1200),
  handoff_summary_fa text NOT NULL CHECK (length(trim(handoff_summary_fa)) BETWEEN 1 AND 4000),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (child_id, family_id) REFERENCES children(id, family_id)
);
CREATE INDEX IF NOT EXISTS care_follow_ups_child_idx ON care_follow_ups (child_id, recorded_at DESC);

ALTER TABLE child_lab_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE child_lab_reviews FORCE ROW LEVEL SECURITY;
ALTER TABLE care_follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE care_follow_ups FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS lab_review_read ON child_lab_reviews;
CREATE POLICY lab_review_read ON child_lab_reviews FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role = 'family') OR
  EXISTS (
    SELECT 1 FROM cases c
    WHERE c.child_id = child_lab_reviews.child_id
      AND c.withdrawn_at IS NULL
      AND c.pharmacy_id IN (SELECT pharmacy_id FROM actor() WHERE role = 'pharmacist')
  )
);

DROP POLICY IF EXISTS lab_review_create ON child_lab_reviews;
CREATE POLICY lab_review_create ON child_lab_reviews FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role = 'family')
);

DROP POLICY IF EXISTS follow_up_read ON care_follow_ups;
CREATE POLICY follow_up_read ON care_follow_ups FOR SELECT USING (
  family_id IN (SELECT id FROM actor() WHERE role = 'family') OR
  EXISTS (
    SELECT 1 FROM cases c
    WHERE c.child_id = care_follow_ups.child_id
      AND c.withdrawn_at IS NULL
      AND c.pharmacy_id IN (SELECT pharmacy_id FROM actor() WHERE role = 'pharmacist')
  )
);

DROP POLICY IF EXISTS follow_up_create ON care_follow_ups;
CREATE POLICY follow_up_create ON care_follow_ups FOR INSERT WITH CHECK (
  family_id IN (SELECT id FROM actor() WHERE role = 'family')
);

REVOKE ALL ON child_lab_reviews, care_follow_ups FROM PUBLIC;
GRANT SELECT ON child_lab_reviews, care_follow_ups TO mano_care_app;
GRANT INSERT(id, child_id, family_id, panel_id, urgency, headline_fa, lab_date_fa, summary_text_fa, red_flags)
  ON child_lab_reviews TO mano_care_app;
GRANT INSERT(id, child_id, family_id, case_id, care_card_title_fa, symptom_trend, adherence, action_level, adverse_flags, parent_note_fa, handoff_summary_fa)
  ON care_follow_ups TO mano_care_app;

COMMIT;
