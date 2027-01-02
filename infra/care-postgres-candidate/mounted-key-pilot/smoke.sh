#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
name=mano-mounted-keys-ci
image=mano-mounted-keys-ci:synthetic
vol_data=mano-mounted-keys-ci-data
vol_keys=mano-mounted-keys-ci-keys
vol_partial=mano-mounted-keys-ci-partial
cleanup() { docker rm -f "$name" "$name-missing" "$name-partial" >/dev/null 2>&1 || true; docker volume rm "$vol_data" "$vol_keys" "$vol_partial" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker build -t "$image" .
for v in "$vol_data" "$vol_keys" "$vol_partial"; do docker volume create "$v" >/dev/null; done
args=(-e MANO_DB_APP_CIDR=172.30.10.5/32 -e MANO_DB_OWNER_CIDR=172.30.10.6/32 --network none)
start() { docker run -d --name "$name" "${args[@]}" -v "$vol_data:/var/lib/postgresql" -v "$vol_keys:/run/mano-db-secrets" "$image"; }
ready() {
  for i in $(seq 1 60); do
    if docker exec "$name" gosu postgres psql -X -At -c 'select 1' postgres 2>/dev/null | grep -qx 1; then return; fi
    if [ "$(docker inspect -f '{{.State.Running}}' "$name")" != true ]; then docker logs "$name"; return 1; fi
    sleep 1
  done
  docker logs "$name"; return 1
}
sql() { docker exec "$name" gosu postgres psql -X -v ON_ERROR_STOP=1 -At -d postgres "$@"; }
start; ready
test "$(sql -c 'show ssl')" = on
sql -c 'create table synthetic_receipt (id integer primary key); insert into synthetic_receipt values (9);'
before=$(docker exec "$name" sha256sum /run/mano-db-secrets/ca.crt | cut -d' ' -f1)
docker exec "$name" openssl verify -CAfile /run/mano-db-secrets/ca.crt -verify_hostname mano-care-pg-test /run/mano-db-secrets/server.crt
docker exec "$name" test ! -e /run/mano-db-secrets/ca.key
docker rm -f "$name"
start; ready
after=$(docker exec "$name" sha256sum /run/mano-db-secrets/ca.crt | cut -d' ' -f1)
test "$before" = "$after"
test "$(sql -c 'select count(*)=1 from synthetic_receipt where id=9')" = t
echo 'PASS: fresh startup, container replacement, stable synthetic CA, persistent receipt.'
docker stop "$name" >/dev/null
if docker run --name "$name-missing" "${args[@]}" -v "$vol_data:/var/lib/postgresql" "$image"; then exit 1; fi
docker logs "$name-missing" 2>&1 | grep -F 'refused at mount-check'
# Partial store must be rejected, never overwrite even an unusable leaf.
docker run --rm --network none -v "$vol_partial:/run/mano-db-secrets" --entrypoint sh "$image" -c 'printf synthetic-placeholder >/run/mano-db-secrets/server.key'
if docker run --name "$name-partial" "${args[@]}" -v "$vol_data:/var/lib/postgresql" -v "$vol_partial:/run/mano-db-secrets" "$image"; then exit 1; fi
docker logs "$name-partial" 2>&1 | grep -F 'refused at key-store-check'
docker run --rm --network none -v "$vol_partial:/run/mano-db-secrets" --entrypoint sh "$image" -c 'test "$(cat /run/mano-db-secrets/server.key)" = synthetic-placeholder'
echo 'PASS: missing mount and incomplete key store refused; existing key material unchanged.'
