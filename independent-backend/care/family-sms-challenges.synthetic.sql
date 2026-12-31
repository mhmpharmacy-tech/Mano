-- Disposable database only. Execute as owner after applying the migration.
BEGIN;
SET LOCAL ROLE mano_care_app;
DO $test$
DECLARE id text:=repeat('A',43); id2 text:=repeat('B',43); id3 text:=repeat('C',43); id4 text:=repeat('D',43); id5 text:=repeat('E',43);
 r text:=repeat('1',64); r2 text:=repeat('2',64); r3 text:=repeat('3',64); r4 text:=repeat('4',64); r5 text:=repeat('5',64);
 f text:=repeat('a',64); c text:=repeat('b',64); bad text:=repeat('c',64); i integer;
BEGIN
 IF has_table_privilege(current_user,'mano_care.family_sms_challenges','SELECT') OR has_table_privilege(current_user,'mano_care.family_sms_budget','UPDATE') THEN RAISE EXCEPTION 'table access not denied'; END IF;
 IF has_function_privilege(current_user,'mano_care.sms_consume_issue_budget(text,timestamp with time zone,interval,integer)','EXECUTE') THEN RAISE EXCEPTION 'internal budget exposed'; END IF;
 IF mano_care.issue_family_sms_challenge(id,'owner',r,f,c) THEN RAISE EXCEPTION 'privileged purpose accepted'; END IF;
 IF NOT mano_care.issue_family_sms_challenge(id,'guest-preview',r,f,c) THEN RAISE EXCEPTION 'issue failed'; END IF;
 IF mano_care.issue_family_sms_challenge(id2,'guest-preview',r,f,c) THEN RAISE EXCEPTION 'cooldown failed'; END IF;
 IF mano_care.verify_family_sms_challenge(id,'guest-preview',r,f,c) THEN RAISE EXCEPTION 'pending verified'; END IF;
 IF NOT mano_care.settle_family_sms_challenge(id,true) THEN RAISE EXCEPTION 'settle failed'; END IF;
 IF mano_care.verify_family_sms_challenge(id,'signup',r,f,c) OR mano_care.verify_family_sms_challenge(id,'guest-preview',r2,f,c) OR mano_care.verify_family_sms_challenge(id,'guest-preview',r,bad,c) THEN RAISE EXCEPTION 'wrong binding accepted'; END IF;
 IF NOT mano_care.verify_family_sms_challenge(id,'guest-preview',r,f,c) THEN RAISE EXCEPTION 'valid proof denied'; END IF;
 IF mano_care.verify_family_sms_challenge(id,'guest-preview',r,f,c) THEN RAISE EXCEPTION 'replay accepted'; END IF;
 IF NOT mano_care.issue_family_sms_challenge(id2,'login',r2,f,c) THEN RAISE EXCEPTION 'second issue failed'; END IF;
 IF mano_care.settle_family_sms_challenge(id2,false) OR mano_care.settle_family_sms_challenge(id2,true) THEN RAISE EXCEPTION 'failed delivery unlocked'; END IF;
 IF NOT mano_care.issue_family_sms_challenge(id3,'signup',r3,f,c) OR NOT mano_care.settle_family_sms_challenge(id3,true) THEN RAISE EXCEPTION 'third issue failed'; END IF;
 FOR i IN 1..5 LOOP IF mano_care.verify_family_sms_challenge(id3,'signup',r3,f,bad) THEN RAISE EXCEPTION 'wrong proof accepted'; END IF; END LOOP;
 IF mano_care.verify_family_sms_challenge(id3,'signup',r3,f,c) THEN RAISE EXCEPTION 'attempt budget failed'; END IF;
 IF NOT mano_care.issue_family_sms_challenge(id4,'recovery',r4,f,c) OR NOT mano_care.settle_family_sms_challenge(id4,true) THEN RAISE EXCEPTION 'expiration fixture failed'; END IF;
 IF NOT mano_care.issue_family_sms_challenge(id5,'login',r5,f,c) THEN RAISE EXCEPTION 'recipient budget fixture failed'; END IF;
 FOR i IN 1..4 LOOP
 IF mano_care.issue_family_sms_challenge(repeat('F',43),'login',r5,f,c) THEN RAISE EXCEPTION 'cooldown failed'; END IF;
 END LOOP;
 IF mano_care.issue_family_sms_challenge(repeat('G',43),'signup',r5,f,c) THEN RAISE EXCEPTION 'shared recipient budget failed'; END IF;
 RAISE NOTICE 'PASS: limited grants, pending/failed locks, purpose/recipient/flow binding, single-use, cooldown, attempts';
END $test$;
RESET ROLE;
-- Database clock, not browser time, controls expiration and purge.
UPDATE mano_care.family_sms_challenges SET created_at=now()-interval '6 minutes',expires_at=now()-interval '1 minute' WHERE id IN (repeat('A',43),repeat('D',43));
SET LOCAL ROLE mano_care_app;
DO $$ BEGIN IF mano_care.verify_family_sms_challenge(repeat('D',43),'recovery',repeat('4',64),repeat('a',64),repeat('b',64)) THEN RAISE EXCEPTION 'expired proof accepted'; END IF; IF mano_care.purge_expired_family_sms()<>2 THEN RAISE EXCEPTION 'purge failed'; END IF; END $$;
ROLLBACK;
