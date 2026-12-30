#!/bin/sh
set -eu
phase=preflight
fail(){ printf 'MANO synthetic bootstrap refused at %s\n' "$phase" >&2; exit 1; }
# Log only fixed phase names; never print credentials or environment.
trap 'rc=$?; if [ "$rc" -ne 0 ]; then printf "MANO synthetic bootstrap exited at %s (status %s)\\n" "$phase" "$rc" >&2; fi' EXIT
[ "${MANO_DB_SYNTHETIC_CANDIDATE:-}" = true ] || fail
[ "$#" -eq 1 ] && [ "$1" = postgres ] || fail
[ "$(id -u)" = 0 ] || fail
root=/run/mano-db-secrets
phase=mount-check
awk '$5=="/var/lib/postgresql"{ok=1} END{exit !ok}' /proc/self/mountinfo || fail
awk '$5=="/run/mano-db-secrets"{ok=1} END{exit !ok}' /proc/self/mountinfo || fail
# Explicitly restricted disposable endpoint sources, not durable production identities.
phase=acl-check
/usr/local/bin/mano-db-entrypoint --render-hba >/dev/null || fail
phase=key-store-check
umask 077
# No secrets are generated until both distinct provider mounts are present.
# Existing incomplete or foreign-key store fails closed.
if [ -e "$root/.mano-synthetic-only" ]; then
  [ -s "$root/server.key" ] && [ -s "$root/server.crt" ] && [ -s "$root/ca.crt" ] && [ -s "$root/bootstrap-password" ] || fail
else
  [ ! -e "$root/server.key" ] && [ ! -e "$root/server.crt" ] && [ ! -e "$root/ca.crt" ] && [ ! -e "$root/bootstrap-password" ] || fail
  phase=generate-disposable-certificate
  command -v openssl >/dev/null || fail
  t=$(mktemp -d /tmp/mano-synthetic-ca.XXXXXXXX)
  trap 'rc=$?; rm -rf -- "$t"; if [ "$rc" -ne 0 ]; then printf "MANO synthetic bootstrap exited at %s (status %s)\\n" "$phase" "$rc" >&2; fi' EXIT
  trap 'exit 1' HUP INT TERM
  openssl req -x509 -newkey rsa:3072 -nodes -days 14 -subj '/CN=MANO disposable CA' -keyout "$t/ca.key" -out "$t/ca.crt" >/dev/null 2>&1
  openssl req -new -newkey rsa:2048 -nodes -subj '/CN=mano-care-pg-test' -keyout "$t/server.key" -out "$t/server.csr" >/dev/null 2>&1
  printf '%s\n' 'subjectAltName=DNS:mano-care-pg-test' 'extendedKeyUsage=serverAuth' > "$t/ext.cnf"
  openssl x509 -req -in "$t/server.csr" -CA "$t/ca.crt" -CAkey "$t/ca.key" -CAcreateserial -days 7 -extfile "$t/ext.cnf" -out "$t/server.crt" >/dev/null 2>&1
  openssl rand -hex 32 > "$t/bootstrap-password"
  # Preserve only disposable leaf credentials/public CA, never the CA signing key.
  phase=install-disposable-keys
  install -m 0600 -o postgres -g postgres "$t/server.key" "$root/server.key"
  install -m 0600 -o postgres -g postgres "$t/bootstrap-password" "$root/bootstrap-password"
  install -m 0644 -o postgres -g postgres "$t/server.crt" "$root/server.crt"
  install -m 0644 -o postgres -g postgres "$t/ca.crt" "$root/ca.crt"
  printf '%s\n' 'SYNTHETIC REVIEW ONLY - not production key material' > "$root/.mano-synthetic-only"
  rm -rf -- "$t"
  trap - HUP INT TERM
  trap 'rc=$?; if [ "$rc" -ne 0 ]; then printf "MANO synthetic bootstrap exited at %s (status %s)\\n" "$phase" "$rc" >&2; fi' EXIT
fi
phase=key-permission-check
chown postgres:postgres "$root"
chmod 0700 "$root"
[ "$(stat -c '%U:%a' "$root/server.key")" = postgres:600 ] || fail
[ "$(stat -c '%U:%a' "$root/bootstrap-password")" = postgres:600 ] || fail
phase=cert-check
openssl verify -CAfile "$root/ca.crt" -verify_hostname mano-care-pg-test "$root/server.crt" >/dev/null || fail
openssl x509 -in "$root/server.crt" -checkend 3600 -noout >/dev/null || fail
printf '%s\n' 'MANO SYNTHETIC: separate mounted key store prepared and certificate verified; no real records enabled.'
# Empty mounted volumes may be root-owned; the upstream entrypoint drops to postgres.
# Prepare only these exact directory nodes, never recursively change a sibling cluster.
phase=data-directory-check
data_mount=/var/lib/postgresql
major_dir=$data_mount/18
data_dir=$major_dir/docker
[ "${PGDATA:-}" = "$data_dir" ] || fail
[ -d "$data_mount" ] && [ ! -L "$data_mount" ] || fail
case "$(stat -c '%U' "$data_mount")" in root|postgres) ;; *) fail ;; esac
chown postgres:postgres "$data_mount"
chmod 0700 "$data_mount"
for dir in "$major_dir" "$data_dir"; do
  [ ! -L "$dir" ] || fail
  if [ ! -e "$dir" ]; then
    install -d -m 0700 -o postgres -g postgres "$dir"
  else
    [ -d "$dir" ] || fail
    if [ "$(stat -c '%U' "$dir")" = root ]; then
      [ -z "$(find "$dir" -mindepth 1 -maxdepth 1 -print -quit)" ] || fail
      chown postgres:postgres "$dir"
      chmod 0700 "$dir"
    fi
    [ "$(stat -c '%U:%a' "$dir")" = postgres:700 ] || fail
  fi
done
gosu postgres test -w "$data_dir" || fail
gosu postgres test -x "$major_dir" || fail
printf '%s\n' 'MANO synthetic bootstrap: dedicated data directory prepared without recursive ownership changes.'
phase=postgres-start
printf "MANO synthetic bootstrap: starting PostgreSQL\n"
exec /usr/local/bin/mano-db-entrypoint postgres
