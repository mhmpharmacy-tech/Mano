BEGIN;
INSERT INTO mano_care.pharmacies(id,name) VALUES('10000000-0000-0000-0000-000000000001','Synthetic pharmacy');
INSERT INTO mano_care.accounts(id,label,role,pharmacy_id,verification_ref) VALUES('20000000-0000-0000-0000-000000000001','Synthetic pharmacist','pharmacist','10000000-0000-0000-0000-000000000001','synthetic');
INSERT INTO mano_care.sessions(digest,account_id) VALUES(repeat('1',64),'20000000-0000-0000-0000-000000000001');
SET LOCAL ROLE mano_care_app;
DO $test$
DECLARE loc text:=repeat('a',64); r text:=repeat('b',64); fp text:=repeat('c',64);
BEGIN
 IF mano_care.issue_guest_handoff_retry(loc,r,repeat('p',80),repeat('c',100),'guest-sms-v1',fp) THEN RAISE EXCEPTION 'unauthenticated issuance'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF NOT mano_care.issue_guest_handoff_retry(loc,r,repeat('p',80),repeat('c',100),'guest-sms-v1',fp) THEN RAISE EXCEPTION 'issue failed'; END IF;
 IF NOT mano_care.issue_guest_handoff_retry(loc,r,repeat('q',80),repeat('d',100),'guest-sms-v1',fp) THEN RAISE EXCEPTION 'exact retry failed'; END IF;
 IF mano_care.issue_guest_handoff_retry(loc,r,repeat('q',80),repeat('d',100),'guest-sms-v1',repeat('d',64)) THEN RAISE EXCEPTION 'changed payload accepted'; END IF;
 IF NOT mano_care.revoke_guest_handoff(loc) THEN RAISE EXCEPTION 'revoke failed'; END IF;
 IF mano_care.issue_guest_handoff_retry(loc,r,repeat('p',80),repeat('c',100),'guest-sms-v1',fp) THEN RAISE EXCEPTION 'revoked issue retry accepted'; END IF;
END $test$;
RESET ROLE;
DO $test$ BEGIN
 IF (SELECT count(*) FROM mano_care.guest_handoffs)<>1 OR (SELECT card_cipher FROM mano_care.guest_handoffs)<>repeat('c',100) THEN RAISE EXCEPTION 'retry modified or duplicated card'; END IF;
 RAISE NOTICE 'PASS: exact guest issuance retry preserves one immutable card; altered/revoked retry refused';
END $test$;
ROLLBACK;
