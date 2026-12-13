-- Owner-only additive migration. No clinical data, secret, email or verification reference is logged.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'mano_care' OR current_user='mano_care_app' THEN RAISE EXCEPTION 'Owner required'; END IF;
END $$;
CREATE TABLE mano_care.owner_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 event_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 subject_id uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('family_created','family_enabled','family_disabled','staff_created','staff_approved','staff_suspended','staff_verification_changed','pharmacy_created','pharmacy_enabled','pharmacy_disabled'))
);
REVOKE ALL ON mano_care.owner_audit FROM PUBLIC,mano_care_app;
CREATE FUNCTION mano_care.audit_owner_change() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE action text;
BEGIN
 IF TG_TABLE_NAME='pharmacies' THEN
  IF TG_OP='INSERT' THEN action:='pharmacy_created';
  ELSIF NEW.active IS DISTINCT FROM OLD.active THEN
   action:=CASE WHEN NEW.active THEN 'pharmacy_enabled' ELSE 'pharmacy_disabled' END;
  END IF;
 ELSIF NEW.role='family' THEN
  IF TG_OP='INSERT' THEN action:='family_created';
  ELSIF NEW.active IS DISTINCT FROM OLD.active THEN
   action:=CASE WHEN NEW.active THEN 'family_enabled' ELSE 'family_disabled' END;
  END IF;
 ELSIF NEW.role='pharmacist' THEN
  IF TG_OP='INSERT' THEN action:='staff_created';
  ELSIF NEW.active IS DISTINCT FROM OLD.active THEN
   action:=CASE WHEN NEW.active THEN 'staff_approved' ELSE 'staff_suspended' END;
  ELSIF NEW.verification_ref IS DISTINCT FROM OLD.verification_ref THEN action:='staff_verification_changed';
  END IF;
 END IF;
 IF action IS NOT NULL THEN
  INSERT INTO mano_care.owner_audit(subject_id,kind) VALUES(NEW.id,action);
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION mano_care.audit_owner_change() FROM PUBLIC,mano_care_app;
CREATE TRIGGER audit_owner_account AFTER INSERT OR UPDATE ON mano_care.accounts
 FOR EACH ROW EXECUTE FUNCTION mano_care.audit_owner_change();
CREATE TRIGGER audit_owner_pharmacy AFTER INSERT OR UPDATE ON mano_care.pharmacies
 FOR EACH ROW EXECUTE FUNCTION mano_care.audit_owner_change();
COMMIT;
