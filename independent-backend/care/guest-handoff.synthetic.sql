BEGIN;
INSERT INTO mano_care.pharmacies(id,name) VALUES('10000000-0000-0000-0000-000000000001','Synthetic pharmacy 1'),('10000000-0000-0000-0000-000000000002','Synthetic pharmacy 2');
INSERT INTO mano_care.accounts(id,label,role,pharmacy_id,verification_ref) VALUES
 ('20000000-0000-0000-0000-000000000001','Synthetic pharmacist 1','pharmacist','10000000-0000-0000-0000-000000000001','synthetic'),
 ('20000000-0000-0000-0000-000000000002','Synthetic pharmacist 2','pharmacist','10000000-0000-0000-0000-000000000002','synthetic');
INSERT INTO mano_care.accounts(id,label,role) VALUES('20000000-0000-0000-0000-000000000003','Synthetic family','family');
INSERT INTO mano_care.sessions(digest,account_id) VALUES(repeat('1',64),'20000000-0000-0000-0000-000000000001'),(repeat('2',64),'20000000-0000-0000-0000-000000000002'),(repeat('3',64),'20000000-0000-0000-0000-000000000003');
SET LOCAL ROLE mano_care_app;
DO $test$
DECLARE loc text:=repeat('a',64); loc2 text:=repeat('b',64); r text:=repeat('c',64);
 flow text:=repeat('d',64); code text:=repeat('e',64); session text:=repeat('f',64); ch text:=repeat('Z',43);
BEGIN
 IF has_table_privilege(current_user,'mano_care.guest_handoffs','SELECT') OR has_table_privilege(current_user,'mano_care.guest_view_sessions','INSERT') THEN RAISE EXCEPTION 'direct access'; END IF;
 IF mano_care.create_guest_handoff(loc,r,repeat('p',80),repeat('c',100),'guest-sms-v1') THEN RAISE EXCEPTION 'anonymous issued'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('3',64),true);
 IF mano_care.create_guest_handoff(loc,r,repeat('p',80),repeat('c',100),'guest-sms-v1') THEN RAISE EXCEPTION 'family issued'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF mano_care.create_guest_handoff(loc,r,repeat('p',80),repeat('c',100),'wrong') THEN RAISE EXCEPTION 'missing consent allowed'; END IF;
 IF NOT mano_care.create_guest_handoff(loc,r,repeat('p',80),repeat('c',100),'guest-sms-v1') OR NOT mano_care.create_guest_handoff(loc2,r,repeat('p',80),repeat('c',100),'guest-sms-v1') THEN RAISE EXCEPTION 'create failed'; END IF;
 IF EXISTS(SELECT 1 FROM mano_care.read_guest_handoff(loc,session)) THEN RAISE EXCEPTION 'anonymous view'; END IF;
 PERFORM set_config('mano_care.session_digest','',true);
 IF NOT EXISTS(SELECT 1 FROM mano_care.guest_handoff_destination(loc)) THEN RAISE EXCEPTION 'server destination unavailable'; END IF;
 IF NOT mano_care.issue_family_sms_challenge(ch,'guest-preview',r,flow,code) THEN RAISE EXCEPTION 'SMS create failed'; END IF;
 IF NOT mano_care.bind_guest_sms_challenge(loc,ch) OR mano_care.bind_guest_sms_challenge(loc2,ch) THEN RAISE EXCEPTION 'invite binding failed'; END IF;
 IF mano_care.redeem_guest_sms(loc,ch,r,flow,code,session) THEN RAISE EXCEPTION 'pending allowed'; END IF;
 IF NOT mano_care.settle_family_sms_challenge(ch,true) THEN RAISE EXCEPTION 'settle failed'; END IF;
 IF mano_care.redeem_guest_sms(loc2,ch,r,flow,code,session) THEN RAISE EXCEPTION 'wrong invitation allowed'; END IF;
 IF mano_care.redeem_guest_sms(loc,ch,r,repeat('0',64),code,session) THEN RAISE EXCEPTION 'wrong flow allowed'; END IF;
 IF NOT mano_care.redeem_guest_sms(loc,ch,r,flow,code,session) THEN RAISE EXCEPTION 'redeem failed'; END IF;
 IF mano_care.redeem_guest_sms(loc,ch,r,flow,code,repeat('0',64)) THEN RAISE EXCEPTION 'replay allowed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM mano_care.read_guest_handoff(loc,session)) OR EXISTS(SELECT 1 FROM mano_care.read_guest_handoff(loc2,session)) THEN RAISE EXCEPTION 'view scope failed'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('2',64),true);
 IF mano_care.revoke_guest_handoff(loc) THEN RAISE EXCEPTION 'cross-pharmacy revoke'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF NOT mano_care.revoke_guest_handoff(loc) THEN RAISE EXCEPTION 'revocation write failed'; END IF;
 IF EXISTS(SELECT 1 FROM mano_care.read_guest_handoff(loc,session)) THEN RAISE EXCEPTION 'revocation read failed'; END IF;
 RAISE NOTICE 'PASS: pharmacist-only issuance, consent, invite-specific OTP/session, no anonymous or cross-pharmacy access, revocation';
END $test$;
RESET ROLE;
DO $verify$ BEGIN IF (SELECT count(*) FROM mano_care.accounts)<>3 THEN RAISE EXCEPTION 'guest silently created account'; END IF; END $verify$;
UPDATE mano_care.accounts SET active=false WHERE id='20000000-0000-0000-0000-000000000001';
SET LOCAL ROLE mano_care_app;
DO $verify$ BEGIN IF EXISTS(SELECT 1 FROM mano_care.guest_handoff_destination(repeat('b',64))) THEN RAISE EXCEPTION 'suspended issuer destination'; END IF; END $verify$;
RESET ROLE;
UPDATE mano_care.guest_handoffs SET created_at=now()-interval '25 hours',expires_at=now()-interval '1 hour' WHERE locator_digest=repeat('b',64);
SET LOCAL ROLE mano_care_app;
DO $verify$ BEGIN IF mano_care.purge_guest_handoffs()<>2 THEN RAISE EXCEPTION 'guest purge failed'; END IF; END $verify$;
ROLLBACK;
