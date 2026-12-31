#!/bin/sh
set -eu
fail() { printf '%s\n' 'MANO PostgreSQL candidate refused startup (configuration/transport).' >&2; exit 1; }
# Restrict to a provider-confirmed small RFC1918 CIDR; no public/wildcard address.
valid_cidr() {
    printf '%s\n' "$1" | awk -F '[./]' '
    NF != 5 { exit 1 }
    { for(i=1;i<=5;i++) if ($i !~ /^[0-9]+$/ || ($i+0)>255 || (length($i)>1 && substr($i,1,1)=="0")) exit 1;
      if ($5<24 || $5>32) exit 1;
      if (!($1==10 || ($1==172 && $2>=16 && $2<=31) || ($1==192 && $2==168))) exit 1;
      block=2^(32-$5); if ($4 % block != 0) exit 1;
    }
    END { if (NR != 1) exit 1 }'
}
render_hba() {
    case "${MANO_DB_REQUIRE_CLIENT_CERT:-false}" in
        true) clientauth=" clientcert=verify-full" ;;
        false) clientauth="" ;;
        *) fail ;;
    esac
    valid_cidr "${MANO_DB_APP_CIDR:-}" || fail
    valid_cidr "${MANO_DB_OWNER_CIDR:-}" || fail
    # Optional dedicated notice worker, absent by default. It never uses the
    # web/owner identity; the independently verified worker migration grants privileges.
    if [ -n "${MANO_DB_NOTICE_WORKER_CIDR:-}" ]; then valid_cidr "$MANO_DB_NOTICE_WORKER_CIDR" || fail; fi
    printf '%s\n' 'local all postgres peer' 'local all all reject' \
        'hostnossl all all all reject' \
        "hostssl mano_care mano_care_app $MANO_DB_APP_CIDR scram-sha-256$clientauth" \
        "hostssl mano_care mano_care_owner $MANO_DB_OWNER_CIDR scram-sha-256$clientauth"
    if [ -n "${MANO_DB_NOTICE_WORKER_CIDR:-}" ]; then
        printf '%s\n' "hostssl mano_care mano_care_notice_worker $MANO_DB_NOTICE_WORKER_CIDR scram-sha-256$clientauth"
    fi
    printf '%s\n' 'host all all all reject'
}
if [ "${1:-}" = '--render-hba' ]; then [ "$#" -eq 1 ] || fail; render_hba; exit; fi
[ "$#" -eq 1 ] && [ "$1" = postgres ] || fail
[ "${MANO_DB_SYNTHETIC_CANDIDATE:-}" = true ] || fail
[ "${PGDATA:-}" = /var/lib/postgresql/18/docker ] || fail
[ "${POSTGRES_USER:-postgres}" = postgres ] || fail
[ "${POSTGRES_DB:-postgres}" = postgres ] || fail
[ -z "${POSTGRES_PASSWORD:-}" ] && [ -z "${POSTGRES_HOST_AUTH_METHOD:-}" ] || fail
[ "${POSTGRES_PASSWORD_FILE:-}" = /run/mano-db-secrets/bootstrap-password ] || fail
[ -s "$POSTGRES_PASSWORD_FILE" ] && [ -s /run/mano-db-secrets/server.crt ] && [ -s /run/mano-db-secrets/server.key ] || fail
# Require explicit mounts; never silently initialize on ephemeral container storage.
awk '$5=="/var/lib/postgresql"{ok=1} END{exit !ok}' /proc/self/mountinfo || fail
awk '$5=="/run/mano-db-secrets"{ok=1} END{exit !ok}' /proc/self/mountinfo || fail
umask 077
hba=$(mktemp /tmp/mano-db-hba.XXXXXX)
render_hba > "$hba"
chmod 0444 "$hba"
# A fresh provider volume can be owned by root and traversable but not
# writable by postgres. Prepare only missing directories on this mount.
# Never recursively change a provider disk or adopt an existing cluster.
for dir in /var/lib/postgresql/18 "$PGDATA"; do
    [ ! -L "$dir" ] || fail
    if [ ! -e "$dir" ]; then
        if [ "$(id -u)" = 0 ]; then
            mkdir -m 0700 "$dir" && chown postgres:postgres "$dir" || fail
        else
            mkdir -m 0700 "$dir" || fail
        fi
    fi
    [ -d "$dir" ] || fail
done
if [ "$(id -u)" = 0 ]; then
    gosu postgres sh -ec 'test -x "$PGDATA" && test -w "$PGDATA" && test -O "$PGDATA"' || fail
else
    [ "$(id -u)" = "$(id -u postgres)" ] && [ -x "$PGDATA" ] && [ -w "$PGDATA" ] && [ -O "$PGDATA" ] || fail
fi
# PostgreSQL itself checks key permissions and certificate validity on startup.
# No owner role or runtime login is created by this image.
# Distinct client CA; absence must prevent the authenticated candidate from starting.
set --
if [ "${MANO_DB_REQUIRE_CLIENT_CERT:-false}" = true ]; then
    [ -s /run/mano-db-secrets/client-ca.crt ] || fail
    set -- -c ssl_ca_file=/run/mano-db-secrets/client-ca.crt
    if [ -e /run/mano-db-secrets/client-ca.crl ]; then
        [ -s /run/mano-db-secrets/client-ca.crl ] || fail
        set -- "$@" -c ssl_crl_file=/run/mano-db-secrets/client-ca.crl
    fi
fi
exec docker-entrypoint.sh postgres "$@" -c "hba_file=$hba" \
  -c ssl=on -c ssl_min_protocol_version=TLSv1.2 \
  -c ssl_cert_file=/run/mano-db-secrets/server.crt \
  -c ssl_key_file=/run/mano-db-secrets/server.key \
  -c password_encryption=scram-sha-256 -c listen_addresses='*' \
  -c port=5432 -c max_connections=35 -c shared_buffers=64MB \
  -c log_statement=none
