-- DISPOSABLE pilot only. Not part of the production schema or upgrade path.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app'
 OR current_setting('mano_clinical_review.disposable',true) IS DISTINCT FROM 'yes' THEN
  RAISE EXCEPTION 'Disposable review pilot owner required';
 END IF;
END $$;
CREATE SCHEMA mano_clinical_review;
REVOKE ALL ON SCHEMA mano_clinical_review FROM PUBLIC;
CREATE TABLE mano_clinical_review.snapshots (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 pharmacy_id uuid NOT NULL REFERENCES mano_care.pharmacies,
 author_id uuid NOT NULL REFERENCES mano_care.accounts,
 evidence_text text NOT NULL CHECK(octet_length(evidence_text) BETWEEN 1 AND 100000),
 sha256 text NOT NULL CHECK(sha256 ~ '^[0-9a-f]{64}
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE mano_clinical_review.reviews (
 snapshot_id uuid NOT NULL REFERENCES mano_clinical_review.snapshots,
 reviewer_id uuid NOT NULL REFERENCES mano_care.accounts,
 decision text NOT NULL CHECK(decision IN ('accept_for_further_review','reject')),
 rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 1 AND 1000),
 reviewed_at timestamptz NOT NULL,
 review_due timestamptz NOT NULL CHECK(review_due>reviewed_at),
 PRIMARY KEY(snapshot_id,reviewer_id)
);
-- Runtime has no direct table grants. Only scoped SECURITY DEFINER functions.
CREATE FUNCTION mano_clinical_review.store_snapshot(raw text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who record; doc jsonb; out_id uuid; s jsonb;
BEGIN
 SELECT * INTO who FROM mano_care.actor() WHERE role='pharmacist';
 IF NOT FOUND THEN RAISE EXCEPTION 'review access denied' USING ERRCODE='42501'; END IF;
 IF raw IS NULL OR octet_length(raw)>100000 THEN RAISE EXCEPTION 'invalid evidence' USING ERRCODE='22023'; END IF;
 doc:=raw::jsonb;
 IF jsonb_typeof(doc) IS DISTINCT FROM 'object' OR doc->'schemaVersion' IS DISTINCT FROM '1'::jsonb
 OR (SELECT count(*) FROM jsonb_object_keys(doc))<>6
 OR NOT (doc ?& ARRAY['schemaVersion','revision','product','identity','label','sections'])
 OR EXISTS(SELECT 1 FROM unnest(ARRAY['revision','product','identity','label']) k WHERE jsonb_typeof(doc->k) IS DISTINCT FROM 'string' OR length(trim(doc->>k)) NOT BETWEEN 1 AND 1000)
 OR jsonb_typeof(doc->'sections') IS DISTINCT FROM 'object'
 THEN RAISE EXCEPTION 'invalid evidence' USING ERRCODE='22023'; END IF;
 IF (SELECT count(*) FROM jsonb_object_keys(doc->'sections'))<>8 OR NOT ((doc->'sections') ?& ARRAY['administration','food','missed','interactions','adverse','urgent','storage','followup'])
 THEN RAISE EXCEPTION 'invalid sections' USING ERRCODE='22023'; END IF;
 FOR s IN SELECT value FROM jsonb_each(doc->'sections') LOOP
  IF jsonb_typeof(s) IS DISTINCT FROM 'object' OR NOT (s ?& ARRAY['status','note','source'])
  OR jsonb_typeof(s->'status') IS DISTINCT FROM 'string' OR jsonb_typeof(s->'note') IS DISTINCT FROM 'string' OR jsonb_typeof(s->'source') IS DISTINCT FROM 'string'
  THEN RAISE EXCEPTION 'invalid section' USING ERRCODE='22023'; END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(s))<>3 OR s->>'status' NOT IN ('unknown','documented','not_applicable')
  OR (s->>'status'='unknown' AND (s->>'note'<>'' OR s->>'source'<>''))
  OR (s->>'status'<>'unknown' AND (length(trim(s->>'note')) NOT BETWEEN 1 AND 1000 OR length(trim(s->>'source')) NOT BETWEEN 1 AND 1000))
  THEN RAISE EXCEPTION 'invalid section' USING ERRCODE='22023'; END IF;
 END LOOP;
 INSERT INTO mano_clinical_review.snapshots(pharmacy_id,author_id,evidence_text,sha256) VALUES(who.pharmacy_id,who.id,raw,encode(sha256(convert_to(raw,'UTF8')),'hex')) RETURNING id INTO out_id;
 RETURN out_id;
END $$;
CREATE FUNCTION mano_clinical_review.record_review(target uuid, expected_hash text, verdict text, reason text, due timestamptz) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who record; snap record; ts timestamptz:=clock_timestamp();
BEGIN
 SELECT * INTO who FROM mano_care.actor() WHERE role='pharmacist';
 IF NOT FOUND THEN RAISE EXCEPTION 'review access denied' USING ERRCODE='42501'; END IF;
 SELECT * INTO snap FROM mano_clinical_review.snapshots WHERE id=target AND pharmacy_id=who.pharmacy_id;
 IF NOT FOUND OR snap.author_id=who.id THEN RAISE EXCEPTION 'review access denied' USING ERRCODE='42501'; END IF;
 IF expected_hash IS DISTINCT FROM snap.sha256 OR verdict IS NULL OR verdict NOT IN ('accept_for_further_review','reject') OR reason IS NULL OR length(trim(reason)) NOT BETWEEN 1 AND 1000 OR due IS NULL OR NOT isfinite(due) OR due<=ts
 THEN RAISE EXCEPTION 'invalid review' USING ERRCODE='22023'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_each(snap.evidence_text::jsonb->'sections') j WHERE j.value->>'status'='unknown')
 THEN RAISE EXCEPTION 'incomplete evidence' USING ERRCODE='22023'; END IF;
 INSERT INTO mano_clinical_review.reviews(snapshot_id,reviewer_id,decision,rationale,reviewed_at,review_due)
 VALUES(target,who.id,verdict,trim(reason),ts,due);
END $$;
CREATE FUNCTION mano_clinical_review.read_snapshot(target uuid)
RETURNS TABLE(snapshot_id uuid,author_id uuid,evidence_text text,sha256 text,created_at timestamptz,reviews jsonb,publication_allowed boolean,care_card_transfer_allowed boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT s.id,s.author_id,s.evidence_text,s.sha256,s.created_at,
 coalesce((SELECT jsonb_agg(jsonb_build_object('reviewerId',r.reviewer_id,'decision',r.decision,'rationale',r.rationale,'reviewedAt',r.reviewed_at,'reviewDue',r.review_due) ORDER BY r.reviewed_at,r.reviewer_id)
 FROM mano_clinical_review.reviews r WHERE r.snapshot_id=s.id),'[]'::jsonb),false,false
 FROM mano_clinical_review.snapshots s JOIN mano_care.actor() a ON a.role='pharmacist' AND a.pharmacy_id=s.pharmacy_id
 WHERE s.id=target
$$;
REVOKE ALL ON ALL TABLES IN SCHEMA mano_clinical_review FROM PUBLIC,mano_care_app;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA mano_clinical_review FROM PUBLIC,mano_care_app;
GRANT USAGE ON SCHEMA mano_clinical_review TO mano_care_app;
GRANT EXECUTE ON FUNCTION mano_clinical_review.store_snapshot(text),mano_clinical_review.record_review(uuid,text,text,text,timestamptz),mano_clinical_review.read_snapshot(uuid) TO mano_care_app;
COMMIT;
),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE mano_clinical_review.reviews (
 snapshot_id uuid NOT NULL REFERENCES mano_clinical_review.snapshots,
 reviewer_id uuid NOT NULL REFERENCES mano_care.accounts,
 decision text NOT NULL CHECK(decision IN ('accept_for_further_review','reject')),
 rationale text NOT NULL CHECK(length(trim(rationale)) BETWEEN 1 AND 1000),
 reviewed_at timestamptz NOT NULL,
 review_due timestamptz NOT NULL CHECK(review_due>reviewed_at),
 PRIMARY KEY(snapshot_id,reviewer_id)
);
-- Runtime has no direct table grants. Only scoped SECURITY DEFINER functions.
CREATE FUNCTION mano_clinical_review.store_snapshot(raw text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who record; doc jsonb; out_id uuid; s jsonb;
BEGIN
 SELECT * INTO who FROM mano_care.actor() WHERE role='pharmacist';
 IF NOT FOUND THEN RAISE EXCEPTION 'review access denied' USING ERRCODE='42501'; END IF;
 IF raw IS NULL OR octet_length(raw)>100000 THEN RAISE EXCEPTION 'invalid evidence' USING ERRCODE='22023'; END IF;
 doc:=raw::jsonb;
 IF jsonb_typeof(doc) IS DISTINCT FROM 'object' OR doc->'schemaVersion' IS DISTINCT FROM '1'::jsonb
 OR (SELECT count(*) FROM jsonb_object_keys(doc))<>6
 OR NOT (doc ?& ARRAY['schemaVersion','revision','product','identity','label','sections'])
 OR EXISTS(SELECT 1 FROM unnest(ARRAY['revision','product','identity','label']) k WHERE jsonb_typeof(doc->k) IS DISTINCT FROM 'string' OR length(trim(doc->>k)) NOT BETWEEN 1 AND 1000)
 OR jsonb_typeof(doc->'sections') IS DISTINCT FROM 'object'
 THEN RAISE EXCEPTION 'invalid evidence' USING ERRCODE='22023'; END IF;
 IF (SELECT count(*) FROM jsonb_object_keys(doc->'sections'))<>8 OR NOT ((doc->'sections') ?& ARRAY['administration','food','missed','interactions','adverse','urgent','storage','followup'])
 THEN RAISE EXCEPTION 'invalid sections' USING ERRCODE='22023'; END IF;
 FOR s IN SELECT value FROM jsonb_each(doc->'sections') LOOP
  IF jsonb_typeof(s) IS DISTINCT FROM 'object' OR NOT (s ?& ARRAY['status','note','source'])
  OR jsonb_typeof(s->'status') IS DISTINCT FROM 'string' OR jsonb_typeof(s->'note') IS DISTINCT FROM 'string' OR jsonb_typeof(s->'source') IS DISTINCT FROM 'string'
  THEN RAISE EXCEPTION 'invalid section' USING ERRCODE='22023'; END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(s))<>3 OR s->>'status' NOT IN ('unknown','documented','not_applicable')
  OR (s->>'status'='unknown' AND (s->>'note'<>'' OR s->>'source'<>''))
  OR (s->>'status'<>'unknown' AND (length(trim(s->>'note')) NOT BETWEEN 1 AND 1000 OR length(trim(s->>'source')) NOT BETWEEN 1 AND 1000))
  THEN RAISE EXCEPTION 'invalid section' USING ERRCODE='22023'; END IF;
 END LOOP;
 INSERT INTO mano_clinical_review.snapshots(pharmacy_id,author_id,evidence_text) VALUES(who.pharmacy_id,who.id,raw) RETURNING id INTO out_id;
 RETURN out_id;
END $$;
CREATE FUNCTION mano_clinical_review.record_review(target uuid, expected_hash text, verdict text, reason text, due timestamptz) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE who record; snap record; ts timestamptz:=clock_timestamp();
BEGIN
 SELECT * INTO who FROM mano_care.actor() WHERE role='pharmacist';
 IF NOT FOUND THEN RAISE EXCEPTION 'review access denied' USING ERRCODE='42501'; END IF;
 SELECT * INTO snap FROM mano_clinical_review.snapshots WHERE id=target AND pharmacy_id=who.pharmacy_id;
 IF NOT FOUND OR snap.author_id=who.id THEN RAISE EXCEPTION 'review access denied' USING ERRCODE='42501'; END IF;
 IF expected_hash IS DISTINCT FROM snap.sha256 OR verdict IS NULL OR verdict NOT IN ('accept_for_further_review','reject') OR reason IS NULL OR length(trim(reason)) NOT BETWEEN 1 AND 1000 OR due IS NULL OR NOT isfinite(due) OR due<=ts
 THEN RAISE EXCEPTION 'invalid review' USING ERRCODE='22023'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_each(snap.evidence_text::jsonb->'sections') j WHERE j.value->>'status'='unknown')
 THEN RAISE EXCEPTION 'incomplete evidence' USING ERRCODE='22023'; END IF;
 INSERT INTO mano_clinical_review.reviews(snapshot_id,reviewer_id,decision,rationale,reviewed_at,review_due)
 VALUES(target,who.id,verdict,trim(reason),ts,due);
END $$;
CREATE FUNCTION mano_clinical_review.read_snapshot(target uuid)
RETURNS TABLE(snapshot_id uuid,author_id uuid,evidence_text text,sha256 text,created_at timestamptz,reviews jsonb,publication_allowed boolean,care_card_transfer_allowed boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT s.id,s.author_id,s.evidence_text,s.sha256,s.created_at,
 coalesce((SELECT jsonb_agg(jsonb_build_object('reviewerId',r.reviewer_id,'decision',r.decision,'rationale',r.rationale,'reviewedAt',r.reviewed_at,'reviewDue',r.review_due) ORDER BY r.reviewed_at,r.reviewer_id)
 FROM mano_clinical_review.reviews r WHERE r.snapshot_id=s.id),'[]'::jsonb),false,false
 FROM mano_clinical_review.snapshots s JOIN mano_care.actor() a ON a.role='pharmacist' AND a.pharmacy_id=s.pharmacy_id
 WHERE s.id=target
$$;
REVOKE ALL ON ALL TABLES IN SCHEMA mano_clinical_review FROM PUBLIC,mano_care_app;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA mano_clinical_review FROM PUBLIC,mano_care_app;
GRANT USAGE ON SCHEMA mano_clinical_review TO mano_care_app;
GRANT EXECUTE ON FUNCTION mano_clinical_review.store_snapshot(text),mano_clinical_review.record_review(uuid,text,text,text,timestamptz),mano_clinical_review.read_snapshot(uuid) TO mano_care_app;
COMMIT;
