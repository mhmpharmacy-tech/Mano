-- Disposable fixture only, no phone number, clinical content or provider call.
INSERT INTO mano_care.pharmacies(id,name) VALUES ('10000000-0000-4000-8000-000000000001','demo pharmacy');
INSERT INTO mano_care.accounts(id,label,role,pharmacy_id,verification_ref) VALUES
 ('20000000-0000-4000-8000-000000000001','demo staff one','pharmacist','10000000-0000-4000-8000-000000000001','synthetic'),
 ('20000000-0000-4000-8000-000000000002','demo staff two','pharmacist','10000000-0000-4000-8000-000000000001','synthetic');
INSERT INTO mano_care.accounts(id,label,role) VALUES ('20000000-0000-4000-8000-000000000003','demo family','family');
INSERT INTO mano_care.sessions(digest,account_id) VALUES
 (repeat('1',64),'20000000-0000-4000-8000-000000000001'),
 (repeat('2',64),'20000000-0000-4000-8000-000000000002'),
 (repeat('3',64),'20000000-0000-4000-8000-000000000003');
SET ROLE mano_care_app;
DO $$ BEGIN
 IF has_table_privilege(current_user,'mano_care.guest_invite_jobs','SELECT,INSERT,UPDATE,DELETE') OR has_schema_privilege(current_user,'mano_guest_delivery','USAGE') THEN RAISE EXCEPTION 'Care app grant too broad'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF NOT mano_care.issue_guest_handoff_retry(repeat('a',64),repeat('c',64),repeat('x',48),repeat('y',48),'guest-sms-v1',repeat('f',64)) THEN RAISE EXCEPTION 'Missing handoff'; END IF;
 IF mano_care.queue_guest_invite(repeat('a',64),'30000000-0000-4000-8000-000000000001') IS DISTINCT FROM 'pending' THEN RAISE EXCEPTION 'Missing queue'; END IF;
 IF mano_care.queue_guest_invite(repeat('a',64),'30000000-0000-4000-8000-000000000001') IS DISTINCT FROM 'pending' THEN RAISE EXCEPTION 'Exact retry failed'; END IF;
 IF NOT mano_care.issue_guest_handoff_retry(repeat('b',64),repeat('c',64),repeat('x',48),repeat('y',48),'guest-sms-v1',repeat('f',64)) THEN RAISE EXCEPTION 'Missing second handoff'; END IF;
 IF mano_care.queue_guest_invite(repeat('b',64),'30000000-0000-4000-8000-000000000002') IS NOT NULL THEN RAISE EXCEPTION 'Recipient rate bypass'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('2',64),true);
 IF mano_care.queue_guest_invite(repeat('a',64),'30000000-0000-4000-8000-000000000001') IS NOT NULL THEN RAISE EXCEPTION 'Other staff queued'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('3',64),true);
 IF mano_care.queue_guest_invite(repeat('a',64),'30000000-0000-4000-8000-000000000001') IS NOT NULL THEN RAISE EXCEPTION 'Family queued'; END IF;
END $$;
RESET ROLE;
SET ROLE mano_care_sms_notice_worker;
DO $$ DECLARE j record; BEGIN
 IF has_schema_privilege(current_user,'mano_care','USAGE') OR NOT has_schema_privilege(current_user,'mano_guest_delivery','USAGE') THEN RAISE EXCEPTION 'Wrong worker schema scope'; END IF;
 SELECT * INTO j FROM mano_guest_delivery.claim();
 IF NOT FOUND OR j.locator_digest<>repeat('a',64) OR j.request_id<>'30000000-0000-4000-8000-000000000001'::uuid OR j.phone_cipher<>repeat('x',48) THEN RAISE EXCEPTION 'Wrong guest envelope'; END IF;
 -- Mimic a connection loss after a committed claim and before settlement.
 PERFORM pg_advisory_unlock_all(); PERFORM mano_guest_delivery.recover_uncertain();
 IF EXISTS(SELECT 1 FROM mano_guest_delivery.claim()) OR mano_guest_delivery.settle(repeat('a',64),'accepted') THEN RAISE EXCEPTION 'Uncertain delivery replayed'; END IF;
END $$;
RESET ROLE;
SET ROLE mano_care_app;
DO $$ BEGIN
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF mano_care.queue_guest_invite(repeat('a',64),'30000000-0000-4000-8000-000000000001') IS DISTINCT FROM 'uncertain' THEN RAISE EXCEPTION 'Uncertain retry creates duplicate'; END IF;
 IF NOT mano_care.issue_guest_handoff_retry(repeat('d',64),repeat('e',64),repeat('x',48),repeat('y',48),'guest-sms-v1',repeat('f',64)) THEN RAISE EXCEPTION 'Missing third handoff'; END IF;
 IF mano_care.queue_guest_invite(repeat('d',64),'30000000-0000-4000-8000-000000000003') IS DISTINCT FROM 'pending' THEN RAISE EXCEPTION 'Missing second queue'; END IF;
 IF NOT mano_care.revoke_my_guest_handoff(repeat('d',64)) THEN RAISE EXCEPTION 'Missing revocation'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF (SELECT count(*) FROM mano_care.guest_invite_jobs)<>2 OR
 (SELECT state FROM mano_care.guest_invite_jobs WHERE locator_digest=repeat('a',64))<>'uncertain' OR
 (SELECT state FROM mano_care.guest_invite_jobs WHERE locator_digest=repeat('d',64))<>'cancelled' OR
 EXISTS(SELECT FROM mano_care.guest_invite_jobs WHERE request_id IS NOT NULL) THEN RAISE EXCEPTION 'Wrong final queue state'; END IF;
END $$;
SET ROLE mano_care_sms_notice_worker;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM mano_guest_delivery.claim()) THEN RAISE EXCEPTION 'Revoked invite delivered'; END IF; END $$;
RESET ROLE;
