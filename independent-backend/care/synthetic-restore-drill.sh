#!/usr/bin/env bash
# Destructive operations below are strictly confined to a NEW network-isolated
# synthetic Docker container. Never run against production or reuse a target.
set -euo pipefail
umask 077
: "${GITHUB_ACTIONS:?CI only}"
: "${RUNNER_TEMP:?CI only}"
: "${PG_CONTAINER:?Source disposable CI service required}"
test "$GITHUB_ACTIONS" = true
test "${MANO_CARE_TEST_DISPOSABLE:-}" = true
test "$(docker inspect --format '{{.Config.Image}}' "$PG_CONTAINER")" = postgres:18
work="$(mktemp -d "$RUNNER_TEMP/mano-restore.XXXXXX")"
target=""
cleanup() {
  if [ -n "$target" ]; then docker rm -f -v "$target" >/dev/null || true; fi
  rm -rf "$work"
}
trap cleanup EXIT
# No source modifications; connection over the container-local socket.
source_sql() { docker exec -u postgres "$PG_CONTAINER" psql -X -v ON_ERROR_STOP=1 -d mano_care -At "$@"; }
source_sql -c "SELECT CASE WHEN count(*)>0 THEN 'seeded' ELSE 'empty' END FROM mano_care.child_tracking_records" | grep -Fxq seeded
source_sql -c "SELECT CASE WHEN count(*)>0 THEN 'seeded' ELSE 'empty' END FROM mano_care.child_profile_revisions" | grep -Fxq seeded
# Preserve row contents and relationships in addition to counts. Only synthetic
# data are read; neither row contents nor hashes are published or uploaded.
tables=(children cases cards messages card_recalls recall_receipts case_replacements lab_records followup_records child_profile_revisions child_tracking_records)
digest_sql() {
  for table in "${tables[@]}"; do
    printf "SELECT '%s', count(*), md5(coalesce(string_agg(to_jsonb(t)::text, E'\\\\n' ORDER BY to_jsonb(t)::text COLLATE \"C\"),'')) FROM mano_care.%s t;\n" "$table" "$table"
  done
}
digest_sql > "$work/digests.sql"
# Pass scripts via stdin, not shell interpolation of row contents.
docker exec -i -u postgres "$PG_CONTAINER" psql -X -v ON_ERROR_STOP=1 -d mano_care -At < "$work/digests.sql" > "$work/source.digest"
docker exec -u postgres "$PG_CONTAINER" pg_dump -Fc --dbname=mano_care > "$work/backup.dump"
test -s "$work/backup.dump"
# Same local image as source; no published ports, no network, no host mounts.
target="$(docker run -d --network none -e POSTGRES_PASSWORD=synthetic-restore-only postgres:18)"
test -n "$target"
test "$target" != "$(docker inspect --format '{{.Id}}' "$PG_CONTAINER")"
test "$(docker inspect --format '{{.HostConfig.NetworkMode}}' "$target")" = none
for i in $(seq 1 45); do
  if docker exec "$target" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done
docker exec "$target" pg_isready -h 127.0.0.1 -U postgres >/dev/null
target_sql() { docker exec -i -u postgres "$target" psql -X -v ON_ERROR_STOP=1 -d mano_care -At "$@"; }
docker exec -u postgres "$target" psql -X -v ON_ERROR_STOP=1 -d postgres -c "CREATE ROLE mano_care_app NOLOGIN" >/dev/null
docker exec -u postgres "$target" createdb mano_care
docker exec -i -u postgres "$target" pg_restore --exit-on-error --single-transaction -d mano_care < "$work/backup.dump"
target_sql < "$work/digests.sql" > "$work/restored.digest"
cmp -s "$work/source.digest" "$work/restored.digest"
test "$(wc -l < "$work/restored.digest")" -eq "${#tables[@]}"
target_sql < care/installation-audit.sql > "$work/install.audit"
test "$(wc -l < "$work/install.audit")" -eq 19
if grep -vE '^[^|]+\|t$' "$work/install.audit"; then exit 1; fi
target_sql < care/restore-quarantine-audit.sql > "$work/before.audit"
grep -Fxq '03_runtime_login_disabled|t' "$work/before.audit"
grep -Fxq '04_no_runtime_connections|t' "$work/before.audit"
grep -Fxq '09_no_active_restored_accounts|f' "$work/before.audit"
# ONLY the disposable target: historic authorizations must not be reopened.
target_sql >/dev/null <<'SQL'
BEGIN;
DELETE FROM mano_care.challenges;
DELETE FROM mano_care.invitations;
DELETE FROM mano_care.sessions;
DELETE FROM mano_care.credentials;
DO $$ BEGIN
 IF to_regclass('mano_care.notice_outbox') IS NOT NULL THEN
  UPDATE mano_care.notice_outbox SET state=CASE WHEN state='sending' THEN 'uncertain' ELSE 'cancelled' END WHERE state IN ('sending','pending');
  DELETE FROM mano_care.notice_email_consent;
  DELETE FROM mano_care.notice_verified_binding;
 END IF;
 IF to_regclass('mano_care.family_passwords') IS NOT NULL THEN
  DELETE FROM mano_care.family_login_challenges;
  DELETE FROM mano_care.family_passwords;
  DELETE FROM mano_care.family_auth_limits;
  DELETE FROM mano_care.family_email_bindings;
 END IF;
 IF to_regclass('mano_care.staff_email_bindings') IS NOT NULL THEN
  DELETE FROM mano_care.staff_login_challenges;
  DELETE FROM mano_care.staff_setup_tokens;
  DELETE FROM mano_care.staff_passwords;
  DELETE FROM mano_care.staff_auth_limits;
  DELETE FROM mano_care.staff_email_bindings;
 END IF;
END $$;
UPDATE mano_care.accounts SET active=false;
UPDATE mano_care.pharmacies SET active=false;
COMMIT;
SQL
target_sql < care/restore-quarantine-audit.sql > "$work/after.audit"
test "$(wc -l < "$work/after.audit")" -eq 10
if grep -vE '^[^|]+\|t$' "$work/after.audit"; then exit 1; fi
if [ "$(target_sql -c "SELECT to_regclass('mano_care.family_passwords') IS NOT NULL")" = t ]; then
  target_sql < care/family-restore-quarantine-audit.sql > "$work/family.audit"
  test "$(wc -l < "$work/family.audit")" -eq 4
  if grep -vE '^[^|]+\|t$' "$work/family.audit"; then exit 1; fi
fi
if [ "$(target_sql -c "SELECT to_regclass('mano_care.staff_email_bindings') IS NOT NULL")" = t ]; then
  target_sql < care/staff-restore-quarantine-audit.sql > "$work/staff.audit"
  test "$(wc -l < "$work/staff.audit")" -eq 5
  if grep -vE '^[^|]+\|t$' "$work/staff.audit"; then exit 1; fi
fi
if [ "$(target_sql -c "SELECT to_regclass('mano_care.notice_outbox') IS NOT NULL")" = t ]; then
  target_sql -c "SELECT NOT EXISTS(SELECT 1 FROM mano_care.notice_email_consent)
    AND NOT EXISTS(SELECT 1 FROM mano_care.notice_verified_binding)
    AND NOT EXISTS(SELECT 1 FROM mano_care.notice_outbox WHERE state IN ('pending','sending'))" | grep -Fxq t
fi
if [ "$(target_sql -c "SELECT to_regclass('mano_care.notice_push_devices') IS NOT NULL")" = t ]; then
  target_sql -c "SELECT NOT EXISTS(SELECT 1 FROM mano_care.notice_push_devices)" | grep -Fxq t
fi
target_sql < "$work/digests.sql" > "$work/quarantined.digest"
cmp -s "$work/source.digest" "$work/quarantined.digest"
echo 'PASS: disposable dump/restore preserved all 11 clinical tables; 19 installation and 10 quarantine checks passed; historic authorizations disabled; no clinical rows or archive uploaded.'
