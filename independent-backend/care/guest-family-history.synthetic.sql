-- Disposable only; synthetic account/card/cipher fixtures. No provider send.
INSERT INTO mano_care.pharmacies(id,name) VALUES ('10000000-0000-4000-8000-000000000001','demo pharmacy');
INSERT INTO mano_care.accounts(id,label,role,pharmacy_id,verification_ref) VALUES
 ('20000000-0000-4000-8000-000000000001','staff one','pharmacist','10000000-0000-4000-8000-000000000001','synthetic'),
 ('20000000-0000-4000-8000-000000000002','staff two','pharmacist','10000000-0000-4000-8000-000000000001','synthetic');
INSERT INTO mano_care.accounts(id,label,role) VALUES
 ('30000000-0000-4000-8000-000000000001','family one','family'),
 ('30000000-0000-4000-8000-000000000002','family two','family');
INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher) VALUES
 ('30000000-0000-4000-8000-000000000001',repeat('a',64),repeat('x',48)),
 ('30000000-0000-4000-8000-000000000002',repeat('b',64),repeat('x',48));
INSERT INTO mano_care.family_phone_bindings(account_id,recipient_digest,phone_cipher) VALUES
 ('30000000-0000-4000-8000-000000000001',repeat('c',64),repeat('x',48)),
 ('30000000-0000-4000-8000-000000000002',repeat('d',64),repeat('x',48));
INSERT INTO mano_care.sessions(digest,account_id) VALUES
 (repeat('1',64),'20000000-0000-4000-8000-000000000001'),
 (repeat('2',64),'20000000-0000-4000-8000-000000000002'),
 (repeat('3',64),'30000000-0000-4000-8000-000000000001'),
 (repeat('4',64),'30000000-0000-4000-8000-000000000002');
SET ROLE mano_care_app;
DO $$ BEGIN
 IF has_table_privilege(current_user,'mano_care.guest_family_history','SELECT,INSERT,UPDATE,DELETE') THEN RAISE EXCEPTION 'Care app grant too broad'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF NOT mano_care.issue_guest_handoff_retry(repeat('a',64),repeat('c',64),repeat('x',48),repeat('y',48),'guest-sms-v1',repeat('f',64)) THEN RAISE EXCEPTION 'Missing first handoff'; END IF;
 IF NOT mano_care.issue_guest_handoff_retry(repeat('b',64),repeat('c',64),repeat('x',48),repeat('z',48),'guest-sms-v1',repeat('f',64)) THEN RAISE EXCEPTION 'Missing second handoff'; END IF;
END $$;
RESET ROLE;
INSERT INTO mano_care.guest_view_sessions(digest,locator_digest,expires_at) VALUES
 (repeat('5',64),repeat('a',64),now()+interval '10 minutes'),
 (repeat('6',64),repeat('b',64),now()+interval '10 minutes');
SET ROLE mano_care_app;
DO $$ BEGIN
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF mano_care.adopt_guest_history(repeat('a',64),repeat('5',64),'guest-history-v1') THEN RAISE EXCEPTION 'Staff adopt'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('4',64),true);
 IF mano_care.adopt_guest_history(repeat('a',64),repeat('5',64),'guest-history-v1') THEN RAISE EXCEPTION 'Wrong phone adopt'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('3',64),true);
 IF mano_care.adopt_guest_history(repeat('a',64),repeat('5',64),'wrong') OR mano_care.adopt_guest_history(repeat('a',64),repeat('6',64),'guest-history-v1') THEN RAISE EXCEPTION 'Wrong consent or view accepted'; END IF;
 IF NOT mano_care.adopt_guest_history(repeat('a',64),repeat('5',64),'guest-history-v1') OR
 NOT mano_care.adopt_guest_history(repeat('a',64),repeat('5',64),'guest-history-v1') OR NOT mano_care.adopt_guest_history(repeat('b',64),repeat('6',64),'guest-history-v1')
 THEN RAISE EXCEPTION 'Correct or idempotent adoption failed'; END IF;
 IF (SELECT count(*) FROM mano_care.list_my_guest_history(NULL,NULL))<>2 THEN RAISE EXCEPTION 'Wrong history count'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('4',64),true);
 IF EXISTS(SELECT 1 FROM mano_care.list_my_guest_history(NULL,NULL)) OR mano_care.discard_my_guest_history(repeat('a',64)) THEN RAISE EXCEPTION 'Cross-family read or delete'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('2',64),true);
 IF EXISTS(SELECT 1 FROM mano_care.list_my_guest_handoffs(NULL,NULL)) OR mano_care.revoke_my_guest_handoff(repeat('b',64)) THEN RAISE EXCEPTION 'Cross-issuer read or revoke'; END IF;
END $$;
RESET ROLE;
-- Simulate later legitimate mobile reassignment; cannot move the same card.
DELETE FROM mano_care.family_phone_bindings WHERE account_id='30000000-0000-4000-8000-000000000001';
UPDATE mano_care.family_phone_bindings SET recipient_digest=repeat('c',64) WHERE account_id='30000000-0000-4000-8000-000000000002';
SET ROLE mano_care_app;
DO $$ BEGIN
 PERFORM set_config('mano_care.session_digest',repeat('4',64),true);
 IF mano_care.adopt_guest_history(repeat('a',64),repeat('5',64),'guest-history-v1') THEN RAISE EXCEPTION 'Reassigned phone moved record'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('3',64),true);
 IF (SELECT count(*) FROM mano_care.list_my_guest_history(NULL,NULL))<>2 OR NOT mano_care.discard_my_guest_history(repeat('a',64)) THEN RAISE EXCEPTION 'Original family ownership or removal'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('4',64),true);
 IF mano_care.adopt_guest_history(repeat('a',64),repeat('5',64),'guest-history-v1') THEN RAISE EXCEPTION 'Discarded card reassigned'; END IF;
END $$;
RESET ROLE;
-- Natural expiry does not remove a saved record; original issuer can still revoke.
UPDATE mano_care.guest_handoffs SET created_at=now()-interval '25 hours',expires_at=now()-interval '1 hour' WHERE locator_digest=repeat('b',64);
SELECT mano_care.purge_guest_handoffs();
SET ROLE mano_care_app;
DO $$ BEGIN
 PERFORM set_config('mano_care.session_digest',repeat('1',64),true);
 IF NOT EXISTS(SELECT 1 FROM mano_care.list_my_guest_handoffs(NULL,NULL) WHERE locator_digest=repeat('b',64) AND expires_at IS NULL) THEN RAISE EXCEPTION 'Saved record missing from original issuer directory'; END IF;
 IF NOT mano_care.revoke_my_guest_handoff(repeat('b',64)) THEN RAISE EXCEPTION 'Saved record not revocable'; END IF;
 PERFORM set_config('mano_care.session_digest',repeat('3',64),true);
 IF NOT EXISTS(SELECT 1 FROM mano_care.list_my_guest_history(NULL,NULL) WHERE locator_digest=repeat('b',64) AND status='withdrawn' AND card_cipher IS NULL) THEN RAISE EXCEPTION 'Revoked record exposed text'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM mano_care.guest_family_history WHERE card_cipher IS NOT NULL) OR EXISTS(SELECT 1 FROM mano_care.children) OR EXISTS(SELECT 1 FROM mano_care.cases) OR EXISTS(SELECT 1 FROM mano_care.cards) THEN RAISE EXCEPTION 'Historical adoption created clinical case or retained revoked content'; END IF;
END $$;
