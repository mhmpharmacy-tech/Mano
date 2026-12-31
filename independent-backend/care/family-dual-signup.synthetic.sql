-- Disposable fixture only, no real identities or delivery.
SET ROLE mano_care_app;
DO $$ BEGIN
 IF has_table_privilege(current_user,'mano_care.family_dual_signup_flows','SELECT,INSERT,UPDATE,DELETE') OR has_table_privilege(current_user,'mano_care.family_dual_signup_email_budget','SELECT,INSERT,UPDATE,DELETE') THEN RAISE EXCEPTION 'Care app grant too broad'; END IF;
 IF NOT mano_care.begin_family_dual_signup(repeat('A',43),repeat('a',64),repeat('b',64),repeat('c',64),'30000000-0000-4000-8000-000000000001',repeat('d',64),repeat('x',48),repeat('e',64),repeat('y',48),'family-dual-signup-v1') THEN RAISE EXCEPTION 'Missing challenge'; END IF;
 IF mano_care.finish_family_dual_signup(repeat('A',43),repeat('a',64),repeat('b',64),repeat('c',64),repeat('e',64),repeat('1',32),repeat('2',64)) IS NOT NULL THEN RAISE EXCEPTION 'Unsettled challenge accepted'; END IF;
 IF NOT mano_care.settle_family_dual_signup(repeat('A',43),true) THEN RAISE EXCEPTION 'Missing combined acceptance'; END IF;
 IF mano_care.finish_family_dual_signup(repeat('A',43),repeat('a',64),repeat('b',64),repeat('c',64),repeat('f',64),repeat('1',32),repeat('2',64)) IS NOT NULL THEN RAISE EXCEPTION 'SMS alone accepted'; END IF;
 IF mano_care.finish_family_dual_signup(repeat('A',43),repeat('a',64),repeat('b',64),repeat('f',64),repeat('e',64),repeat('1',32),repeat('2',64)) IS NOT NULL THEN RAISE EXCEPTION 'Email alone accepted'; END IF;
 IF mano_care.finish_family_dual_signup(repeat('A',43),repeat('a',64),repeat('b',64),repeat('c',64),repeat('e',64),repeat('1',32),repeat('2',64)) IS DISTINCT FROM '30000000-0000-4000-8000-000000000001'::uuid THEN RAISE EXCEPTION 'Dual proof enrollment failed'; END IF;
 IF mano_care.finish_family_dual_signup(repeat('A',43),repeat('a',64),repeat('b',64),repeat('c',64),repeat('e',64),repeat('1',32),repeat('2',64)) IS NOT NULL THEN RAISE EXCEPTION 'Proof replay'; END IF;
 IF mano_care.begin_family_dual_signup(repeat('B',43),repeat('a',64),repeat('b',64),repeat('c',64),'30000000-0000-4000-8000-000000000002',repeat('f',64),repeat('x',48),repeat('e',64),repeat('y',48),'family-dual-signup-v1') THEN RAISE EXCEPTION 'Existing phone reused'; END IF;
 IF mano_care.begin_family_dual_signup(repeat('B',43),repeat('f',64),repeat('b',64),repeat('c',64),'30000000-0000-4000-8000-000000000002',repeat('d',64),repeat('x',48),repeat('e',64),repeat('y',48),'family-dual-signup-v1') THEN RAISE EXCEPTION 'Existing email reused'; END IF;
 IF NOT mano_care.begin_family_dual_signup(repeat('C',43),repeat('f',64),repeat('b',64),repeat('c',64),'30000000-0000-4000-8000-000000000003',repeat('f',64),repeat('x',48),repeat('e',64),repeat('y',48),'family-dual-signup-v1') THEN RAISE EXCEPTION 'Missing independent challenge'; END IF;
 IF mano_care.settle_family_dual_signup(repeat('C',43),false) THEN RAISE EXCEPTION 'Ambiguous provider accepted'; END IF;
 IF mano_care.finish_family_dual_signup(repeat('C',43),repeat('f',64),repeat('b',64),repeat('c',64),repeat('e',64),repeat('1',32),repeat('2',64)) IS NOT NULL THEN RAISE EXCEPTION 'Failed delivery created account'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF (SELECT count(*) FROM mano_care.accounts)<>1 OR NOT EXISTS(SELECT 1 FROM mano_care.accounts WHERE id='30000000-0000-4000-8000-000000000001' AND role='family')
 OR (SELECT count(*) FROM mano_care.family_email_bindings)<>1 OR (SELECT count(*) FROM mano_care.family_phone_bindings)<>1
 OR (SELECT count(*) FROM mano_care.family_passwords)<>1 OR EXISTS(SELECT 1 FROM mano_care.sessions) THEN RAISE EXCEPTION 'Wrong account/session state'; END IF;
 IF NOT EXISTS(SELECT 1 FROM mano_care.family_phone_bindings WHERE recipient_digest=repeat('a',64) AND phone_cipher=repeat('y',48)) OR
 NOT EXISTS(SELECT 1 FROM mano_care.family_email_bindings WHERE email_lookup=repeat('d',64) AND email_cipher=repeat('x',48)) THEN RAISE EXCEPTION 'Identity mismatch'; END IF;
END $$;
-- Existing account enrollment wins a concurrent email collision: no partial
-- second account or mobile binding may be created after both OTPs.
SET ROLE mano_care_app;
DO $$ BEGIN
 IF NOT mano_care.begin_family_dual_signup(repeat('D',43),repeat('7',64),repeat('8',64),repeat('9',64),'30000000-0000-4000-8000-000000000004',repeat('6',64),repeat('x',48),repeat('5',64),repeat('y',48),'family-dual-signup-v1') THEN RAISE EXCEPTION 'Missing concurrent challenge'; END IF;
 IF NOT mano_care.settle_family_dual_signup(repeat('D',43),true) THEN RAISE EXCEPTION 'Missing concurrent acceptance'; END IF;
END $$;
RESET ROLE;
INSERT INTO mano_care.accounts(id,label,role) VALUES('30000000-0000-4000-8000-000000000099','existing-family','family');
INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher) VALUES('30000000-0000-4000-8000-000000000099',repeat('6',64),repeat('z',48));
SET ROLE mano_care_app;
DO $$ BEGIN
 IF mano_care.finish_family_dual_signup(repeat('D',43),repeat('7',64),repeat('8',64),repeat('9',64),repeat('5',64),repeat('1',32),repeat('2',64)) IS NOT NULL THEN RAISE EXCEPTION 'Concurrent identity overwritten'; END IF;
 IF NOT EXISTS(SELECT 1 FROM mano_care.family_phone_identity(repeat('a',64)) WHERE account_id='30000000-0000-4000-8000-000000000001' AND email_lookup=repeat('d',64)) THEN RAISE EXCEPTION 'Persistent login identity not accessible'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM mano_care.accounts WHERE id='30000000-0000-4000-8000-000000000004') OR EXISTS(SELECT 1 FROM mano_care.family_phone_bindings WHERE recipient_digest=repeat('7',64)) OR EXISTS(SELECT 1 FROM mano_care.sessions) THEN RAISE EXCEPTION 'Partial account or session after race'; END IF;
END $$;
