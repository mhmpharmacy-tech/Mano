-- Owner-only, additive synthetic email-only mode. Existing passwords are NOT downgraded.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
END $$;
ALTER TABLE mano_care.family_email_bindings ADD COLUMN email_only_review boolean NOT NULL DEFAULT false;
ALTER TABLE mano_care.family_login_challenges DROP CONSTRAINT family_login_challenges_account_id_fkey;
ALTER TABLE mano_care.family_login_challenges ADD CONSTRAINT family_login_challenges_account_id_fkey
 FOREIGN KEY(account_id) REFERENCES mano_care.family_email_bindings(account_id) ON DELETE CASCADE;
ALTER TABLE mano_care.family_login_challenges ADD COLUMN auth_method text NOT NULL DEFAULT 'password' CHECK(auth_method IN ('password','email_review'));
GRANT INSERT(auth_method) ON mano_care.family_login_challenges TO mano_care_app;
COMMIT;
