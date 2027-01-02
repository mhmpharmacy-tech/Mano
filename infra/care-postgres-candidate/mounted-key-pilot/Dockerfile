FROM postgres:18-bookworm@sha256:d010eedf02d9fddccef1645e12d6ea4154b2b412606e130bc2149740613fcbc0
COPY entrypoint.sh /usr/local/bin/mano-db-entrypoint
COPY bootstrap-synthetic.sh /usr/local/bin/mano-bootstrap-synthetic
RUN chmod 0555 /usr/local/bin/mano-db-entrypoint /usr/local/bin/mano-bootstrap-synthetic
ENV MANO_DB_SYNTHETIC_CANDIDATE=true PGDATA=/var/lib/postgresql/18/docker POSTGRES_PASSWORD_FILE=/run/mano-db-secrets/bootstrap-password
ENTRYPOINT ["/usr/local/bin/mano-bootstrap-synthetic"]
CMD ["postgres"]
