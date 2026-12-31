-- Disposable only. Synthetic identities, ciphertext, card text and receipts.
INSERT INTO mano_care.accounts(id,label,role) VALUES
 ('00000000-0000-4000-8000-000000000001','demo-family-one','family'),
 ('00000000-0000-4000-8000-000000000002','demo-family-two','family');
INSERT INTO mano_care.pharmacies(id,name) VALUES ('00000000-0000-4000-8000-000000000003','demo pharmacy');
INSERT INTO mano_care.accounts(id,label,role,pharmacy_id,verification_ref) VALUES
 ('00000000-0000-4000-8000-000000000004','demo-staff','pharmacist','00000000-0000-4000-8000-000000000003','synthetic');
INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher) VALUES
 ('00000000-0000-4000-8000-000000000001',repeat('a',64),repeat('x',48)),
 ('00000000-0000-4000-8000-000000000002',repeat('b',64),repeat('x',48));
INSERT INTO mano_care.family_phone_bindings(account_id,recipient_digest,phone_cipher) VALUES
 ('00000000-0000-4000-8000-000000000001',repeat('c',64),repeat('y',48)),
 ('00000000-0000-4000-8000-000000000002',repeat('d',64),repeat('z',48));
INSERT INTO mano_care.sessions(digest,account_id) VALUES
 (repeat('1',64),'00000000-0000-4000-8000-000000000001'),
 (repeat('2',64),'00000000-0000-4000-8000-000000000002'),
 (repeat('3',64),'00000000-0000-4000-8000-000000000004');
INSERT INTO mano_care.children(id,family_id,alias,age_months) VALUES
 ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','demo child one',12),
 ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000002','demo child two',12);
INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version)
SELECT ('00000000-0000-4000-8000-00000000002'||n)::uuid,
 CASE WHEN n=2 THEN '00000000-0000-4000-8000-000000000012' ELSE '00000000-0000-4000-8000-000000000011' END::uuid,
 CASE WHEN n=2 THEN '00000000-0000-4000-8000-000000000002' ELSE '00000000-0000-4000-8000-000000000001' END::uuid,
 '00000000-0000-4000-8000-000000000003','synthetic question','care-v1' FROM generate_series(1,4) n;
SET ROLE mano_care_app;
DO $$ BEGIN
 IF has_table_privilege(current_user,'mano_care.family_sms_notice_consent','SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege(current_user,'mano_care.sms_notice_jobs','SELECT,INSERT,UPDATE,DELETE') OR has_schema_privilege(current_user,'mano_sms_delivery','USAGE') THEN RAISE EXCEPTION 'Care app grants too broad'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('3',64),true);
 BEGIN PERFORM mano_care.set_family_sms_notice_preference(true);RAISE EXCEPTION 'Staff opt-in'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF (mano_care.family_sms_notice_preference()->>'enabled')::boolean THEN RAISE EXCEPTION 'Default consent enabled'; END IF;
 PERFORM mano_care.set_family_sms_notice_preference(true);
 IF NOT (mano_care.family_sms_notice_preference()->>'enabled')::boolean THEN RAISE EXCEPTION 'Consent not recorded'; END IF;
END $$;
RESET ROLE;
INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,review,attested)
SELECT ('00000000-0000-4000-8000-00000000002'||n)::uuid,'00000000-0000-4000-8000-000000000004','synthetic','test','synthetic instructions','synthetic followup',
 '{"version":"review-v1","mode":"other","source":"synthetic","patientReviewed":true,"productReviewed":true,"regimenReviewed":true,"riskReviewed":true,"liquid":null}'::jsonb,true
 FROM generate_series(1,2) n;
INSERT INTO mano_care.messages(id,case_id,author_id,author_role,body) VALUES
 ('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000001','family','synthetic family message'),
 ('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000004','pharmacist','synthetic pharmacist reply');
DO $$ BEGIN
 IF (SELECT count(*) FROM mano_care.sms_notice_jobs)<>2 OR EXISTS(SELECT 1 FROM mano_care.sms_notice_jobs WHERE family_id<>'00000000-0000-4000-8000-000000000001') THEN RAISE EXCEPTION 'Wrong event or recipient queue'; END IF;
END $$;
SET ROLE mano_care_sms_notice_worker;
DO $$ DECLARE j record; BEGIN
 IF has_schema_privilege(current_user,'mano_care','USAGE') OR NOT has_schema_privilege(current_user,'mano_sms_delivery','USAGE') THEN RAISE EXCEPTION 'Worker schema scope'; END IF;
 SELECT * INTO j FROM mano_sms_delivery.claim();
 IF NOT FOUND OR j.family_id<>'00000000-0000-4000-8000-000000000001' OR j.phone_cipher<>repeat('y',48) OR j.recipient_digest<>repeat('c',64) THEN RAISE EXCEPTION 'Wrong worker envelope'; END IF;
 IF NOT mano_sms_delivery.settle(j.id,'accepted') THEN RAISE EXCEPTION 'Settlement failed'; END IF;
 IF mano_sms_delivery.settle(j.id,'accepted') THEN RAISE EXCEPTION 'Settlement replay'; END IF;
 PERFORM pg_advisory_unlock_all();
 SELECT * INTO j FROM mano_sms_delivery.claim();
 IF NOT FOUND THEN RAISE EXCEPTION 'Second queued event missing'; END IF;
 PERFORM pg_advisory_unlock_all();
 PERFORM mano_sms_delivery.recover_uncertain();
 IF EXISTS(SELECT 1 FROM mano_sms_delivery.claim()) THEN RAISE EXCEPTION 'Uncertain event replayed'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF (SELECT count(*) FROM mano_care.sms_notice_jobs WHERE state='accepted')<>1 OR (SELECT count(*) FROM mano_care.sms_notice_jobs WHERE state='uncertain')<>1 THEN RAISE EXCEPTION 'Wrong acceptance state'; END IF;
END $$;
INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,review,attested)
VALUES('00000000-0000-4000-8000-000000000023','00000000-0000-4000-8000-000000000004','synthetic','test','synthetic','synthetic',
 '{"version":"review-v1","mode":"other","source":"synthetic","patientReviewed":true,"productReviewed":true,"regimenReviewed":true,"riskReviewed":true,"liquid":null}'::jsonb,true);
SET ROLE mano_care_app;
DO $$ BEGIN
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 PERFORM mano_care.set_family_sms_notice_preference(false);
 IF (mano_care.family_sms_notice_preference()->>'enabled')::boolean THEN RAISE EXCEPTION 'SMS consent revocation missing'; END IF;
 PERFORM mano_care.set_family_sms_notice_preference(true);
END $$;
RESET ROLE;
INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,review,attested)
VALUES('00000000-0000-4000-8000-000000000024','00000000-0000-4000-8000-000000000004','synthetic','test','synthetic','synthetic',
 '{"version":"review-v1","mode":"other","source":"synthetic","patientReviewed":true,"productReviewed":true,"regimenReviewed":true,"riskReviewed":true,"liquid":null}'::jsonb,true);
UPDATE mano_care.cases SET withdrawn_at=now() WHERE id='00000000-0000-4000-8000-000000000024';
DO $$ BEGIN
 IF (SELECT count(*) FROM mano_care.sms_notice_jobs WHERE state='cancelled')<>2 THEN RAISE EXCEPTION 'Revoked/withdrawn jobs not cancelled'; END IF;
END $$;
SET ROLE mano_care_sms_notice_worker;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM mano_sms_delivery.claim()) THEN RAISE EXCEPTION 'Cancelled job delivered'; END IF; END $$;
RESET ROLE;
