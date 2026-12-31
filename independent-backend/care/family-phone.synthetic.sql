-- Disposable only. Never run on production. All tokens/identities are synthetic.
INSERT INTO mano_care.accounts(id,label,role) VALUES
 ('00000000-0000-4000-8000-000000000001','demo-phone-one','family'),
 ('00000000-0000-4000-8000-000000000002','demo-phone-two','family');
INSERT INTO mano_care.pharmacies(id,name) VALUES ('00000000-0000-4000-8000-000000000003','demo pharmacy');
INSERT INTO mano_care.accounts(id,label,role,pharmacy_id,verification_ref) VALUES
 ('00000000-0000-4000-8000-000000000004','demo-staff','pharmacist','00000000-0000-4000-8000-000000000003','synthetic');
INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher) VALUES
 ('00000000-0000-4000-8000-000000000001',repeat('a',64),repeat('x',48)),
 ('00000000-0000-4000-8000-000000000002',repeat('b',64),repeat('x',48));
INSERT INTO mano_care.family_passwords(account_id,salt,hash) VALUES
 ('00000000-0000-4000-8000-000000000001',repeat('a',32),repeat('c',64)),
 ('00000000-0000-4000-8000-000000000002',repeat('b',32),repeat('d',64));
INSERT INTO mano_care.family_auth_limits(account_id) VALUES
 ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
INSERT INTO mano_care.sessions(digest,account_id) VALUES
 (repeat('1',64),'00000000-0000-4000-8000-000000000001'),
 (repeat('2',64),'00000000-0000-4000-8000-000000000002'),
 (repeat('3',64),'00000000-0000-4000-8000-000000000004');
SET ROLE mano_care_app;
DO $$
DECLARE recipient text:=repeat('e',64); flow text:=repeat('f',64); code text:=repeat('0',64); email_proof text:=repeat('7',64);
BEGIN
 IF has_table_privilege(current_user,'mano_care.family_phone_bindings','SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege(current_user,'mano_care.family_phone_flows','SELECT,INSERT,UPDATE,DELETE') THEN RAISE EXCEPTION 'Direct private grants'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('3',64),true);
 IF mano_care.family_phone_begin(repeat('s',43),'bind',recipient,flow,code,repeat('c',64),NULL,NULL) THEN RAISE EXCEPTION 'staff bind'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF NOT mano_care.family_phone_begin(repeat('a',43),'bind',recipient,flow,code,repeat('c',64),NULL,NULL) THEN RAISE EXCEPTION 'bind begin'; END IF;
 IF mano_care.family_phone_finish(repeat('a',43),'bind',recipient,flow,code,NULL,repeat('x',48),NULL,NULL,NULL,NULL) THEN RAISE EXCEPTION 'unaccepted delivery'; END IF;
 IF NOT mano_care.settle_family_sms_challenge(repeat('a',43),true) THEN RAISE EXCEPTION 'settle'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('2',64),true);
 IF mano_care.family_phone_finish(repeat('a',43),'bind',recipient,flow,code,NULL,repeat('x',48),NULL,NULL,NULL,NULL) THEN RAISE EXCEPTION 'cross-account bind'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF NOT mano_care.family_phone_finish(repeat('a',43),'bind',recipient,flow,code,NULL,repeat('x',48),NULL,NULL,NULL,NULL) THEN RAISE EXCEPTION 'bind finish'; END IF;
 IF NOT mano_care.family_phone_status() THEN RAISE EXCEPTION 'binding status'; END IF;
 IF mano_care.family_phone_finish(repeat('a',43),'bind',recipient,flow,code,NULL,repeat('x',48),NULL,NULL,NULL,NULL) THEN RAISE EXCEPTION 'bind replay'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('2',64),true);
 IF mano_care.family_phone_status() OR mano_care.family_phone_begin(repeat('b',43),'bind',recipient,flow,code,repeat('d',64),NULL,NULL) THEN RAISE EXCEPTION 'duplicate phone'; END IF;
 IF mano_care.family_phone_begin(repeat('b',43),'login',recipient,flow,code,repeat('d',64),NULL,NULL) THEN RAISE EXCEPTION 'wrong password'; END IF;
 IF NOT mano_care.family_phone_begin(repeat('b',43),'login',recipient,flow,code,repeat('c',64),NULL,NULL) THEN RAISE EXCEPTION 'login begin'; END IF;
 IF NOT mano_care.settle_family_sms_challenge(repeat('b',43),true) THEN RAISE EXCEPTION 'settle'; END IF;
 IF NOT mano_care.family_phone_finish(repeat('b',43),'login',recipient,flow,code,NULL,NULL,repeat('4',64),NULL,NULL,NULL) THEN RAISE EXCEPTION 'login finish'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('4',64),true);
 IF NOT EXISTS(SELECT 1 FROM mano_care.actor() a WHERE a.id='00000000-0000-4000-8000-000000000001' AND a.role='family') THEN RAISE EXCEPTION 'wrong login account'; END IF;
 IF mano_care.family_phone_begin(repeat('z',43),'recovery',recipient,flow,code,NULL,repeat('b',64),email_proof) THEN RAISE EXCEPTION 'wrong email'; END IF;
 IF NOT mano_care.family_phone_begin(repeat('c',43),'recovery',recipient,flow,code,NULL,repeat('a',64),email_proof) THEN RAISE EXCEPTION 'recovery begin'; END IF;
 IF NOT mano_care.settle_family_sms_challenge(repeat('c',43),true) THEN RAISE EXCEPTION 'settle'; END IF;
 IF mano_care.family_phone_finish(repeat('c',43),'recovery',recipient,flow,code,repeat('8',64),NULL,NULL,NULL,repeat('9',32),repeat('9',64)) THEN RAISE EXCEPTION 'SMS alone'; END IF;
 IF NOT mano_care.family_phone_finish(repeat('c',43),'recovery',recipient,flow,code,email_proof,NULL,NULL,NULL,repeat('9',32),repeat('9',64)) THEN RAISE EXCEPTION 'dual proof recovery'; END IF;
 IF EXISTS(SELECT 1 FROM mano_care.actor()) THEN RAISE EXCEPTION 'old session retained'; END IF;
 IF mano_care.family_phone_finish(repeat('c',43),'recovery',recipient,flow,code,email_proof,NULL,NULL,NULL,repeat('9',32),repeat('9',64)) THEN RAISE EXCEPTION 'recovery replay'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('2',64),true);
 IF NOT EXISTS(SELECT 1 FROM mano_care.actor()) THEN RAISE EXCEPTION 'unrelated family signed out'; END IF;
 IF NOT EXISTS(SELECT 1 FROM mano_care.family_phone_identity(recipient) i WHERE i.hash=repeat('9',64)) THEN RAISE EXCEPTION 'password unchanged'; END IF;
END $$;
RESET ROLE;
-- Explicitly permit a synthetic new session after recovery to exercise revoke.
INSERT INTO mano_care.sessions(digest,account_id) VALUES (repeat('5',64),'00000000-0000-4000-8000-000000000001');
SET ROLE mano_care_app;
DO $$ BEGIN
 PERFORM set_config('mano_care.session_digest',repeat('5',64),true);
 IF NOT mano_care.family_phone_revoke(repeat('9',64)) THEN RAISE EXCEPTION 'revoke failed'; END IF;
 IF mano_care.family_phone_status() THEN RAISE EXCEPTION 'binding status after revoke'; END IF;
 IF EXISTS(SELECT 1 FROM mano_care.family_phone_identity(repeat('e',64))) THEN RAISE EXCEPTION 'revoked phone still resolves'; END IF;
END $$;
RESET ROLE;
