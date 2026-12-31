import { readFileSync } from 'node:fs';

/** Optional explicit mutual TLS, with independent web and operator credentials. */
export function readDatabaseClientIdentity({ operator, env, plaintext, caFile }) {
  const certFile = operator ? env.MANO_CARE_OPERATOR_DB_CLIENT_CERT_FILE : env.MANO_CARE_DB_CLIENT_CERT_FILE;
  const keyFile = operator ? env.MANO_CARE_OPERATOR_DB_CLIENT_KEY_FILE : env.MANO_CARE_DB_CLIENT_KEY_FILE;
  if (Boolean(certFile) !== Boolean(keyFile) || ((certFile || keyFile) && (plaintext || !caFile))) {
    throw new Error('Care database client identity requires a certificate, key and verified server CA');
  }
  return certFile ? { cert: readFileSync(certFile, 'utf8'), key: readFileSync(keyFile, 'utf8') } : {};
}
