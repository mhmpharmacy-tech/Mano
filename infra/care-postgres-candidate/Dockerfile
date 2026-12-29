# Review-only candidate. Pin a reviewed image digest before production.
FROM postgres:18-bookworm
COPY entrypoint.sh /usr/local/bin/mano-db-entrypoint
RUN chmod 0555 /usr/local/bin/mano-db-entrypoint
ENTRYPOINT ["/usr/local/bin/mano-db-entrypoint"]
CMD ["postgres"]
