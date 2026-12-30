#!/bin/sh
set -eu
cd "$(dirname "$0")"
sh -n entrypoint.sh
output=$(MANO_DB_APP_CIDR=10.12.0.0/24 MANO_DB_OWNER_CIDR=192.168.3.8/32 sh entrypoint.sh --render-hba)
expected='local all postgres peer
local all all reject
hostnossl all all all reject
hostssl mano_care mano_care_app 10.12.0.0/24 scram-sha-256
hostssl mano_care mano_care_owner 192.168.3.8/32 scram-sha-256
host all all all reject'
[ "$output" = "$expected" ]
worker_output=$(MANO_DB_APP_CIDR=10.12.0.0/24 MANO_DB_OWNER_CIDR=192.168.3.8/32 MANO_DB_NOTICE_WORKER_CIDR=10.12.1.9/32 sh entrypoint.sh --render-hba)
worker_expected=$(printf '%s\n' "$expected" | sed '/^host all all all reject$/i hostssl mano_care mano_care_notice_worker 10.12.1.9/32 scram-sha-256')
[ "$worker_output" = "$worker_expected" ]
if MANO_DB_APP_CIDR=10.12.0.0/24 MANO_DB_OWNER_CIDR=192.168.3.8/32 MANO_DB_NOTICE_WORKER_CIDR=0.0.0.0/0 sh entrypoint.sh --render-hba >/dev/null 2>&1; then exit 1; fi
for bad in '' '0.0.0.0/0' '1.2.3.4/32' '10.0.0.7/24' '10.0.0.0/16' '10.0.0.256/32' '10.0.0.00/32' '10.0.0.1/024' '172.32.0.1/32' '::/0' '10.0.0.1/32 reject'; do
  if MANO_DB_APP_CIDR="$bad" MANO_DB_OWNER_CIDR=10.0.0.2/32 sh entrypoint.sh --render-hba >/dev/null 2>&1; then
    printf '%s\n' 'Invalid CIDR accepted!' >&2; exit 1
  fi
done
if MANO_DB_APP_CIDR='10.0.0.1/32
10.0.0.2/32' MANO_DB_OWNER_CIDR=10.0.0.3/32 sh entrypoint.sh --render-hba >/dev/null 2>&1; then exit 1; fi
if MANO_DB_APP_CIDR=10.0.0.1/32 MANO_DB_OWNER_CIDR=0.0.0.0/0 sh entrypoint.sh --render-hba >/dev/null 2>&1; then exit 1; fi
if sh entrypoint.sh postgres >/dev/null 2>&1; then exit 1; fi
printf '%s\n' 'PASS: HBA rendering and fail-closed configuration checks (not a database test).'

mtls=$(MANO_DB_REQUIRE_CLIENT_CERT=true MANO_DB_APP_CIDR=10.12.0.0/24 MANO_DB_OWNER_CIDR=192.168.3.8/32 MANO_DB_NOTICE_WORKER_CIDR=10.12.1.9/32 sh entrypoint.sh --render-hba)
[ "$mtls" = "$(printf '%s\n' "$worker_expected" | sed 's/scram-sha-256$/scram-sha-256 clientcert=verify-full/')" ]
if MANO_DB_REQUIRE_CLIENT_CERT=maybe MANO_DB_APP_CIDR=10.12.0.0/24 MANO_DB_OWNER_CIDR=192.168.3.8/32 sh entrypoint.sh --render-hba >/dev/null 2>&1; then exit 1; fi
echo 'PASS: mutual TLS requires matching role certificates for all network identities.'
