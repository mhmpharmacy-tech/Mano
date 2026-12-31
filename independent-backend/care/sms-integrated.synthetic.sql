-- All SMS layers on ONE disposable schema. Synthetic identities/ciphers only.
-- No production connection, actual credentials, provider call or delivery.
INSERT INTO mano_care.pharmacies(id,name) VALUES('10000000-0000-4000-8000-000000000001','demo integrated pharmacy');
INSERT INTO mano_care.accounts(id,label,role,pharmacy_id,verification_ref)
VALUES('20000000-0000-4000-8000-000000000001','demo integrated pharmacist','pharmacist','10000000-0000-4000-8000-000000000001','synthetic');
INSERT INTO mano_care.sessions(digest,account_id) VALUES(repeat('3',64),'20000000-0000-4000-8000-000000000001');
SET ROLE mano_care_app;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='mano_care'
 AND c.relname IN ('family_sms_challenges','family_phone_bindings','family_phone_flows','family_dual_signup_flows','family_dual_signup_email_budget','guest_handoffs','guest_sms_bindings','guest_view_sessions','guest_invite_jobs','guest_family_history','family_sms_notice_consent','sms_notice_jobs')
 AND (has_table_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') OR has_any_column_privilege(current_user,c.oid,'SELECT,INSERT,UPDATE,REFERENCES'))) THEN RAISE EXCEPTION 'Care app has direct SMS table access'; END IF;
 IF has_schema_privilege(current_user,'mano_guest_delivery','USAGE') OR has_schema_privilege(current_user,'mano_sms_delivery','USAGE') THEN RAISE EXCEPTION 'Care app can access worker schemas'; END IF;
 IF NOT mano_care.begin_family_dual_signup(repeat('A',43),repeat('a',64),repeat('b',64),repeat('c',64),'30000000-0000-4000-8000-000000000001',repeat('d',64),repeat('x',48),repeat('e',64),repeat('y',48),'family-dual-signup-v1') THEN RAISE EXCEPTION 'Dual signup challenge missing'; END IF;
 IF NOT mano_care.settle_family_dual_signup(repeat('A',43),true) THEN RAISE EXCEPTION 'Dual acceptance missing'; END IF;
 IF mano_care.finish_family_dual_signup(repeat('A',43),repeat('a',64),repeat('b',64),repeat('c',64),repeat('f',64),repeat('1',32),repeat('2',64)) IS NOT NULL THEN RAISE EXCEPTION 'One proof alone enrolled'; END IF;
 IF mano_care.finish_family_dual_signup(repeat('A',43),repeat('a',64),repeat('b',64),repeat('c',64),repeat('e',64),repeat('1',32),repeat('2',64)) IS DISTINCT FROM '30000000-0000-4000-8000-000000000001'::uuid THEN RAISE EXCEPTION 'Dual signup not persistent'; END IF;
 IF NOT mano_care.family_phone_begin(repeat('L',43),'login',repeat('a',64),repeat('b',64),repeat('c',64),repeat('2',64),NULL,NULL) THEN RAISE EXCEPTION 'Mobile login does not recognize new dual account'; END IF;
 IF NOT mano_care.settle_family_sms_challenge(repeat('L',43),true) THEN RAISE EXCEPTION 'Mobile login provider not accepted'; END IF;
 IF NOT mano_care.family_phone_finish(repeat('L',43),'login',repeat('a',64),repeat('b',64),repeat('c',64),NULL,NULL,repeat('9',64),NULL,NULL,NULL) THEN RAISE EXCEPTION 'Mobile proof did not create family session'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('9',64),true);
 IF NOT EXISTS(SELECT 1 FROM mano_care.actor() WHERE id='30000000-0000-4000-8000-000000000001' AND role='family') THEN RAISE EXCEPTION 'Wrong family session'; END IF;
 IF (mano_care.family_sms_notice_preference()->>'enabled')::boolean THEN RAISE EXCEPTION 'Enrollment silently consented notices'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('3',64),true);
 IF NOT mano_care.issue_guest_handoff_retry(repeat('6',64),repeat('a',64),repeat('x',48),repeat('z',48),'guest-sms-v1',repeat('f',64)) THEN RAISE EXCEPTION 'Guest issue failed'; END IF;
 IF mano_care.queue_guest_invite(repeat('6',64),'40000000-0000-4000-8000-000000000001') IS DISTINCT FROM 'pending' THEN RAISE EXCEPTION 'First invite not queued'; END IF;
END $$;
RESET ROLE;
SET ROLE mano_care_sms_notice_worker;
DO $$ DECLARE j record; BEGIN
 IF has_schema_privilege(current_user,'mano_care','USAGE') OR NOT has_schema_privilege(current_user,'mano_guest_delivery','USAGE') OR NOT has_schema_privilege(current_user,'mano_sms_delivery','USAGE') THEN RAISE EXCEPTION 'Worker role grants wrong'; END IF;
 SELECT * INTO j FROM mano_guest_delivery.claim();
 IF NOT FOUND OR j.locator_digest<>repeat('6',64) OR j.recipient_digest<>repeat('a',64) OR j.pharmacy_id<>'10000000-0000-4000-8000-000000000001'::uuid THEN RAISE EXCEPTION 'First invite envelope missing/wrong'; END IF;
 IF NOT mano_guest_delivery.settle(j.locator_digest,'accepted') OR mano_guest_delivery.settle(j.locator_digest,'accepted') THEN RAISE EXCEPTION 'First invite replay possible'; END IF;
 PERFORM pg_advisory_unlock_all();
 IF EXISTS(SELECT 1 FROM mano_guest_delivery.claim()) THEN RAISE EXCEPTION 'First invite repeated'; END IF;
END $$;
RESET ROLE;
SET ROLE mano_care_app;
DO $$ BEGIN
 IF NOT mano_care.issue_family_sms_challenge(repeat('G',43),'guest-preview',repeat('a',64),repeat('b',64),repeat('c',64)) THEN RAISE EXCEPTION 'Guest OTP challenge failed'; END IF;
 IF NOT mano_care.bind_guest_sms_challenge(repeat('6',64),repeat('G',43)) OR NOT mano_care.settle_family_sms_challenge(repeat('G',43),true) THEN RAISE EXCEPTION 'Guest proof not bound/accepted'; END IF;
 IF NOT mano_care.redeem_guest_sms(repeat('6',64),repeat('G',43),repeat('a',64),repeat('b',64),repeat('c',64),repeat('8',64)) THEN RAISE EXCEPTION 'Guest view not verified'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('9',64),true);
 IF mano_care.adopt_guest_history(repeat('6',64),repeat('7',64),'guest-history-v1') THEN RAISE EXCEPTION 'Unverified guest view adopted'; END IF;
 IF NOT mano_care.adopt_guest_history(repeat('6',64),repeat('8',64),'guest-history-v1') THEN RAISE EXCEPTION 'Same verified phone cannot save guest history'; END IF;
 IF NOT EXISTS(SELECT 1 FROM mano_care.list_my_guest_history(NULL,NULL) WHERE locator_digest=repeat('6',64) AND status='saved' AND card_cipher=repeat('z',48)) THEN RAISE EXCEPTION 'Historical directions missing'; END IF;
 PERFORM mano_care.set_family_sms_notice_preference(true);
 IF NOT (mano_care.family_sms_notice_preference()->>'enabled')::boolean THEN RAISE EXCEPTION 'Independent SMS notice consent missing'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('3',64),true);
 IF NOT mano_care.revoke_my_guest_handoff(repeat('6',64)) THEN RAISE EXCEPTION 'Original issuer cannot revoke saved guest'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('9',64),true);
 IF NOT EXISTS(SELECT 1 FROM mano_care.list_my_guest_history(NULL,NULL) WHERE locator_digest=repeat('6',64) AND status='withdrawn' AND card_cipher IS NULL) THEN RAISE EXCEPTION 'Revoked saved directions visible'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM mano_care.children) OR EXISTS(SELECT 1 FROM mano_care.cases) OR EXISTS(SELECT 1 FROM mano_care.cards) THEN RAISE EXCEPTION 'Guest adoption created active clinical data'; END IF;
END $$;
-- Independently issued ordinary card/reply activates only consented generic notices.
INSERT INTO mano_care.children(id,family_id,alias,age_months) VALUES('30000000-0000-4000-8000-000000000011','30000000-0000-4000-8000-000000000001','demo child',12);
INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version)
VALUES('30000000-0000-4000-8000-000000000021','30000000-0000-4000-8000-000000000011','30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','synthetic question','care-v1');
INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,review,attested)
VALUES('30000000-0000-4000-8000-000000000021','20000000-0000-4000-8000-000000000001','synthetic','test','synthetic','synthetic',
 '{"version":"review-v1","mode":"other","source":"synthetic","patientReviewed":true,"productReviewed":true,"regimenReviewed":true,"riskReviewed":true,"liquid":null}'::jsonb,true);
INSERT INTO mano_care.messages(id,case_id,author_id,author_role,body) VALUES
('30000000-0000-4000-8000-000000000031','30000000-0000-4000-8000-000000000021','20000000-0000-4000-8000-000000000001','pharmacist','synthetic reply');
SET ROLE mano_care_sms_notice_worker;
DO $$ DECLARE j record; first_kind text; BEGIN
 SELECT * INTO j FROM mano_sms_delivery.claim();
 IF NOT FOUND OR j.family_id<>'30000000-0000-4000-8000-000000000001'::uuid OR j.recipient_digest<>repeat('a',64) OR j.phone_cipher<>repeat('y',48) THEN RAISE EXCEPTION 'Wrong notice destination'; END IF;
 first_kind:=j.kind;
 IF NOT mano_sms_delivery.settle(j.id,'accepted') THEN RAISE EXCEPTION 'Notice acceptance missing'; END IF;
 PERFORM pg_advisory_unlock_all();
 SELECT * INTO j FROM mano_sms_delivery.claim();
 IF NOT FOUND OR j.kind=first_kind THEN RAISE EXCEPTION 'Card/reply not independently queued'; END IF;
 PERFORM pg_advisory_unlock_all();PERFORM mano_sms_delivery.recover_uncertain();
 IF EXISTS(SELECT 1 FROM mano_sms_delivery.claim()) THEN RAISE EXCEPTION 'Uncertain notice replayed'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF (SELECT count(*) FROM mano_care.sms_notice_jobs WHERE state='accepted')<>1 OR (SELECT count(*) FROM mano_care.sms_notice_jobs WHERE state='uncertain')<>1 OR
 (SELECT count(*) FROM mano_care.accounts WHERE role='family')<>1 OR (SELECT count(*) FROM mano_care.guest_invite_jobs WHERE state='accepted')<>1 THEN RAISE EXCEPTION 'Incorrect aggregate integrated state'; END IF;
END $$;
