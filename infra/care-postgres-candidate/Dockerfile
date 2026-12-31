# Synthetic review-only candidate, pinned official PostgreSQL image index.
FROM postgres:18-bookworm@sha256:d010eedf02d9fddccef1645e12d6ea4154b2b412606e130bc2149740613fcbc0
COPY entrypoint.sh /usr/local/bin/mano-db-entrypoint
RUN chmod 0555 /usr/local/bin/mano-db-entrypoint
ENTRYPOINT ["/usr/local/bin/mano-db-entrypoint"]
CMD ["postgres"]
