BEGIN;
INSERT INTO mano_care.pharmacies(id,name) VALUES('10000000-0000-0000-0000-000000000001','Synthetic pharmacy 1'),('10000000-0000-0000-0000-000000000002','Synthetic pharmacy 2');
INSERT INTO mano_care.accounts(id,label,role,pharmacy_id,verification_ref) VALUES
 ('20000000-0000-0000-0000-000000000001','Synthetic issuer','pharmacist','10000000-0000-0000-0000-000000000001','synthetic'),
 ('20000000-0000-0000-0000-000000000002','Synthetic colleague','pharmacist','10000000-0000-0000-0000-000000000001','synthetic'),
 ('20000000-0000-0000-0000-000000000003','Synthetic outside','pharmacist','10000000-0000-0000-0000-000000000002','synthetic');
INSERT INTO mano_care.accounts(id,label,role) VALUES('20000000-0000-0000-0000-000000000004','Synthetic family','family');
INSERT INTO mano_care.sessions(digest,account_id) VALUES(repeat('1',64),'20000000-0000-0000-0000-000000000001'),(repeat('2',64),'20000000-0000-0000-0000-000000000002'),(repeat('3',64),'20000000-0000-0000-0000-000000000003'),(repeat('4',64),'20000000-0000-0000-0000-000000000004');
INSERT INTO mano_care.guest_handoffs(locator_digest,issuer_id,pharmacy_id,recipient_digest,phone_cipher,card_cipher,consent_version)
SELECT lpad(to_hex(n),64,'0'),'20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',repeat('c',64),repeat('p',80),repeat('c',100),'guest-sms-v1' FROM generate_series(1,52) n;
SET LOCAL ROLE mano_care_app;
DO $test$
DECLARE cursor_row record; loc text:=lpad(to_hex(1),64,'0');
BEGIN
 IF EXISTS(SELECT 1 FROM mano_care.list_my_guest_handoffs(NULL,NULL)) OR mano_care.revoke_my_guest_handoff(loc) THEN RAISE EXCEPTION 'anonymous directory or cancel'; END IF;
 FOR i IN 2..4 LOOP
  PERFORM set_config('mano_care.session_digest',repeat(i::text,64),true);
  IF EXISTS(SELECT 1 FROM mano_care.list_my_guest_handoffs(NULL,NULL)) OR mano_care.revoke_my_guest_handoff(loc) THEN RAISE EXCEPTION 'foreign role directory or cancel'; END IF;
 END LOOP;
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF (SELECT count(*) FROM mano_care.list_my_guest_handoffs(NULL,NULL))<>50 THEN RAISE EXCEPTION 'bounded page failed'; END IF;
 SELECT * INTO cursor_row FROM mano_care.list_my_guest_handoffs(NULL,NULL) ORDER BY created_at DESC,locator_digest DESC OFFSET 49 LIMIT 1;
 IF (SELECT count(*) FROM mano_care.list_my_guest_handoffs(cursor_row.created_at::timestamptz,cursor_row.locator_digest))<>2 THEN RAISE EXCEPTION 'pagination skipped or repeated invite'; END IF;
 IF EXISTS(SELECT 1 FROM mano_care.list_my_guest_handoffs(NULL,loc)) OR mano_care.revoke_my_guest_handoff('invalid') THEN RAISE EXCEPTION 'invalid directory input'; END IF;
 IF NOT mano_care.revoke_my_guest_handoff(loc) THEN RAISE EXCEPTION 'issuer cancel failed'; END IF;
END $test$;
DO $verify$ BEGIN
 IF mano_care.revoke_my_guest_handoff(lpad(to_hex(1),64,'0')) OR EXISTS(SELECT 1 FROM mano_care.guest_handoff_destination(lpad(to_hex(1),64,'0'))) THEN RAISE EXCEPTION 'revoked invite remained active'; END IF;
 IF has_table_privilege(current_user,'mano_care.guest_handoffs','SELECT') THEN RAISE EXCEPTION 'direct access'; END IF;
END $verify$;
RESET ROLE;
UPDATE mano_care.accounts SET active=false WHERE id='20000000-0000-0000-0000-000000000001';
SET LOCAL ROLE mano_care_app;
DO $verify$ BEGIN IF EXISTS(SELECT 1 FROM mano_care.list_my_guest_handoffs(NULL,NULL)) THEN RAISE EXCEPTION 'suspended issuer directory'; END IF; END $verify$;
ROLLBACK;
