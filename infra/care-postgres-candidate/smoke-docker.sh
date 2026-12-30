#!/usr/bin/env bash
# Disposable isolated integration check; never uses a live DB or real records.
set -euo pipefail
cd "$(dirname "$0")"
sh test-config.sh
command -v docker >/dev/null
command -v openssl >/dev/null
work=$(mktemp -d)
suffix=$(openssl rand -hex 5)
net="mano-pg-ci-$suffix"
db="mano-pg-ci-$suffix"
image="mano-pg-ci:$suffix"
data_volume="mano-pg-data-$suffix"
secret_volume="mano-pg-secrets-$suffix"
restore_volume="mano-pg-restore-$suffix"
source_volume="$data_volume"
cleanup() {
  docker rm -f "$db" >/dev/null 2>&1 || true
  docker network rm "$net" >/dev/null 2>&1 || true
  docker volume rm "$source_volume" "$restore_volume" "$secret_volume" >/dev/null 2>&1 || true
  docker image rm "$image" >/dev/null 2>&1 || true
  rm -rf -- "$work"
}
trap cleanup EXIT
mkdir "$work/secrets" "$work/client" "$work/ca"
chmod 0700 "$work/secrets" "$work/ca"
docker build -t "$image" .
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=MANO disposable CA' -keyout "$work/ca/ca.key" -out "$work/client/ca.crt" >/dev/null 2>&1
openssl req -new -newkey rsa:2048 -nodes -subj '/CN=mano-db-ci' -keyout "$work/secrets/server.key" -out "$work/ca/request.csr" >/dev/null 2>&1
printf 'subjectAltName=DNS:mano-db-ci\nextendedKeyUsage=serverAuth\n' > "$work/ca/extensions"
openssl x509 -req -in "$work/ca/request.csr" -CA "$work/client/ca.crt" -CAkey "$work/ca/ca.key" -CAcreateserial -days 1 -extfile "$work/ca/extensions" -out "$work/secrets/server.crt" >/dev/null 2>&1
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=Wrong disposable CA' -keyout "$work/ca/wrong.key" -out "$work/client/wrong.crt" >/dev/null 2>&1
openssl rand -hex 32 > "$work/secrets/bootstrap-password"
chmod 0644 "$work/client/"*.crt "$work/secrets/server.crt"
chmod 0600 "$work/secrets/server.key" "$work/secrets/bootstrap-password"
docker volume create "$data_volume" >/dev/null
docker volume create "$secret_volume" >/dev/null
# Set ownership from inside Docker, avoiding host UID mapping assumptions.
docker run --rm --network none --user 0:0 --entrypoint sh -v "$data_volume:/var/lib/postgresql" "$image" -c 'mkdir -p /var/lib/postgresql/18/docker; chown -R postgres:postgres /var/lib/postgresql; chmod 0700 /var/lib/postgresql /var/lib/postgresql/18 /var/lib/postgresql/18/docker; stat -c "%u:%g %a %n" /var/lib/postgresql /var/lib/postgresql/18 /var/lib/postgresql/18/docker'
tar -C "$work/secrets" -cf - . | docker run --rm -i --network none --user 0:0 --entrypoint sh -v "$secret_volume:/run/mano-db-secrets" "$image" -c 'tar -xf - -C /run/mano-db-secrets && chown -R postgres:postgres /run/mano-db-secrets && chmod 0700 /run/mano-db-secrets && chmod 0600 /run/mano-db-secrets/server.key /run/mano-db-secrets/bootstrap-password'
# No published ports; exact client source IP fixed in an isolated CI network.
docker network create --internal --subnet=172.30.248.0/24 "$net" >/dev/null
start() {
  docker run -d --user 0:0 --name "$db" --network "$net" --ip 172.30.248.2 --network-alias mano-db-ci \
    -e MANO_DB_SYNTHETIC_CANDIDATE=true -e MANO_DB_APP_CIDR=172.30.248.10/32 -e MANO_DB_OWNER_CIDR=172.30.248.11/32 -e MANO_DB_NOTICE_WORKER_CIDR=172.30.248.13/32 \
    -e PGDATA=/var/lib/postgresql/18/docker -e POSTGRES_PASSWORD_FILE=/run/mano-db-secrets/bootstrap-password \
    --mount "type=volume,src=$data_volume,dst=/var/lib/postgresql" \
    --mount "type=volume,src=$secret_volume,dst=/run/mano-db-secrets,readonly" "$image" >/dev/null
}
wait_db() {
  for i in $(seq 1 60); do
    # Ensure server listens on TCP, not just initdb temporary unix socket.
    if docker exec "$db" pg_isready -h 127.0.0.1 -p 5432 >/dev/null 2>&1; then return; fi
    if [ "$(docker inspect -f '{{.State.Running}}' "$db")" != true ]; then echo 'Candidate database startup failed.' >&2; docker logs "$db" 2>&1 | tail -n 40 >&2; return 1; fi
    sleep 1
  done
  echo 'Candidate database readiness timed out.' >&2; docker logs "$db" 2>&1 | tail -n 40 >&2; return 1
}
start; wait_db
app_password=$(openssl rand -hex 32)
owner_password=$(openssl rand -hex 32)
worker_password=$(openssl rand -hex 32)
# All accounts and values here are disposable. Do not print their passwords.
provision_roles() {
docker exec -i -u postgres "$db" psql -X -v ON_ERROR_STOP=1 -d postgres -v app_password="$app_password" -v owner_password="$owner_password" -v worker_password="$worker_password" >/dev/null <<'SQL'
CREATE ROLE mano_care_owner LOGIN PASSWORD :'owner_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
CREATE ROLE mano_care_app LOGIN PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
CREATE ROLE mano_care_notice_worker LOGIN PASSWORD :'worker_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
CREATE DATABASE mano_care OWNER mano_care_owner;
REVOKE CONNECT ON DATABASE mano_care FROM PUBLIC;
GRANT CONNECT ON DATABASE mano_care TO mano_care_app, mano_care_notice_worker;
SQL
}
provision_roles
docker exec -i -u postgres "$db" psql -X -v ON_ERROR_STOP=1 -d mano_care >/dev/null <<'SQL'
SET ROLE mano_care_owner;
CREATE TABLE public.synthetic_connection_receipt(id integer PRIMARY KEY);
INSERT INTO public.synthetic_connection_receipt VALUES (1);
GRANT SELECT ON public.synthetic_connection_receipt TO mano_care_app;
SQL
client() {
  local mode="$1" ca="$2" host="$3" source_ip="$4" role="$5" database="$6" password="$7" query="$8"
  docker run --rm --network "$net" --ip "$source_ip" --entrypoint psql \
    -e PGPASSWORD="$password" -e PGSSLMODE="$mode" -e PGSSLROOTCERT="/cert/$ca" \
    -v "$work/client:/cert:ro" "$image" -XAt -w -v ON_ERROR_STOP=1 -h "$host" -U "$role" -d "$database" -c "$query"
}
positive() {
  [ "$(client verify-full ca.crt mano-db-ci 172.30.248.10 mano_care_app mano_care "$app_password" 'SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()')" = t ]
  [ "$(client verify-full ca.crt mano-db-ci 172.30.248.10 mano_care_app mano_care "$app_password" 'SELECT count(*) FROM public.synthetic_connection_receipt')" = 1 ]
}
reject() {
  if client "$@" >/dev/null 2>&1; then echo 'Unexpectedly accepted a forbidden connection.' >&2; exit 1; fi
}
positive
[ "$(client verify-full ca.crt mano-db-ci 172.30.248.11 mano_care_owner mano_care "$owner_password" 'SELECT current_user')" = mano_care_owner ]
reject disable ca.crt mano-db-ci 172.30.248.10 mano_care_app mano_care "$app_password" 'SELECT 1'
reject verify-full wrong.crt mano-db-ci 172.30.248.10 mano_care_app mano_care "$app_password" 'SELECT 1'
reject verify-full ca.crt 172.30.248.2 172.30.248.10 mano_care_app mano_care "$app_password" 'SELECT 1'
reject verify-full ca.crt mano-db-ci 172.30.248.12 mano_care_app mano_care "$app_password" 'SELECT 1'
reject verify-full ca.crt mano-db-ci 172.30.248.10 mano_care_owner mano_care "$owner_password" 'SELECT 1'
reject verify-full ca.crt mano-db-ci 172.30.248.10 mano_care_app postgres "$app_password" 'SELECT 1'
reject verify-full ca.crt mano-db-ci 172.30.248.10 mano_care_app mano_care wrong 'SELECT 1'
[ "$(client verify-full ca.crt mano-db-ci 172.30.248.13 mano_care_notice_worker mano_care "$worker_password" 'SELECT current_user')" = mano_care_notice_worker ]
reject verify-full ca.crt mano-db-ci 172.30.248.10 mano_care_notice_worker mano_care "$worker_password" 'SELECT 1'
reject disable ca.crt mano-db-ci 172.30.248.13 mano_care_notice_worker mano_care "$worker_password" 'SELECT 1'
reject verify-full ca.crt mano-db-ci 172.30.248.13 mano_care_notice_worker mano_care "$worker_password" 'SELECT * FROM public.synthetic_connection_receipt'
echo 'PASS: separately restricted TLS notice worker; no default table privileges.'
# Recreate, not only restart, against the same explicitly mounted data directory.
docker rm -f "$db" >/dev/null
start; wait_db; positive
echo 'PASS: disposable PostgreSQL verified TLS, CA/host/source/role denial and persistent restart.'

# Exercise logical backup via verified TLS as the database owner. The dump
# contains only the synthetic row; a fresh independent volume is the restore target.
umask 077
docker run --rm --network "$net" --ip 172.30.248.11 --entrypoint pg_dump \
  -e PGPASSWORD="$owner_password" -e PGSSLMODE=verify-full -e PGSSLROOTCERT=/cert/ca.crt \
  -v "$work/client:/cert:ro" "$image" -w -Fc -h mano-db-ci -U mano_care_owner -d mano_care > "$work/synthetic.dump"
test -s "$work/synthetic.dump"
docker rm -f "$db" >/dev/null
docker volume create "$restore_volume" >/dev/null
docker run --rm --network none --user 0:0 --entrypoint sh -v "$restore_volume:/var/lib/postgresql" "$image" -c 'mkdir -p /var/lib/postgresql/18/docker; chown -R postgres:postgres /var/lib/postgresql; chmod 0700 /var/lib/postgresql /var/lib/postgresql/18 /var/lib/postgresql/18/docker'
data_volume="$restore_volume"
start; wait_db; provision_roles
# Restore via the verified TLS owner connection, not the bootstrap superuser.
docker run --rm -i --network "$net" --ip 172.30.248.11 --entrypoint pg_restore \
  -e PGPASSWORD="$owner_password" -e PGSSLMODE=verify-full -e PGSSLROOTCERT=/cert/ca.crt \
  -v "$work/client:/cert:ro" "$image" -w --exit-on-error -h mano-db-ci -U mano_care_owner -d mano_care < "$work/synthetic.dump"
positive
reject verify-full ca.crt mano-db-ci 172.30.248.10 mano_care_app mano_care "$app_password" 'DELETE FROM public.synthetic_connection_receipt'
reject disable ca.crt mano-db-ci 172.30.248.10 mano_care_app mano_care "$app_password" 'SELECT 1'
# Original untouched data volume must still contain the original record.
docker rm -f "$db" >/dev/null
data_volume="$source_volume"
start; wait_db; positive
echo 'PASS: owner TLS logical backup, isolated fresh-volume restore, restored access restrictions and intact source.'
