import { readFileSync } from 'node:fs';
import { checkServerIdentity } from 'node:tls';
import pg from 'pg';
import { digest } from '../policy.mjs';

export class CareError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
export function requireValue(condition, status = 400, code = 'INVALID_INPUT') {
  if (!condition) throw new CareError(status, code);
}
export function connectDatabase(connectionString, caFile, operator = false) {
  const url = new URL(connectionString);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.search || url.hash || !url.password ||
      url.pathname !== '/mano_care' || (operator ? url.username === 'mano_care_app' : url.username !== 'mano_care_app')) {
    throw new Error('Invalid care database or role');
  }
  const pool = new pg.Pool({
    connectionString, ssl: { rejectUnauthorized: true, ...(caFile && { ca: readFileSync(caFile, 'utf8') }),
      checkServerIdentity: (_name, certificate) => checkServerIdentity(url.hostname, certificate) },
    max: 6, connectionTimeoutMillis: 4000, idleTimeoutMillis: 15000,
    statement_timeout: 5000, idle_in_transaction_session_timeout: 10000, application_name: 'mano-care',
  });
  pool.on('error', () => console.error('Care database connection unavailable'));
  return pool;
}
export async function verifyDatabase(pool) {
  const { rows: [r] } = await pool.query(`
    SELECT current_database()='mano_care' AND current_user='mano_care_app' AND ssl
      AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls OR rolreplication)
      AND NOT EXISTS (SELECT 1 FROM pg_auth_members WHERE member=r.oid)
      AND NOT has_database_privilege(current_user,current_database(),'CREATE')
      AND NOT has_schema_privilege(current_user,'mano_care','CREATE')
      AND NOT has_table_privilege(current_user,'mano_care.accounts','UPDATE')
      AND NOT has_table_privilege(current_user,'mano_care.sessions','SELECT')
      AND NOT has_table_privilege(current_user,'mano_care.family_passwords','INSERT')
      AND NOT has_table_privilege(current_user,'mano_care.family_passwords','DELETE')
      AND NOT has_column_privilege(current_user,'mano_care.family_passwords','phone','UPDATE')
      AND NOT has_column_privilege(current_user,'mano_care.family_passwords','account_id','UPDATE')
      AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='cards' AND column_name='review' AND data_type='jsonb' AND is_nullable='NO')
      AND NOT has_table_privilege(current_user,'mano_care.administration_reports','UPDATE')
      AND NOT has_table_privilege(current_user,'mano_care.administration_reports','DELETE')
      AND (SELECT count(*)=8 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
           WHERE n.nspname='mano_care' AND c.relname IN ('children','cases','cards','messages','card_recalls','recall_receipts','case_replacements','administration_reports')
             AND c.relrowsecurity AND c.relowner<>r.oid) AS ok
    FROM pg_roles r CROSS JOIN pg_stat_ssl t WHERE r.rolname=current_user AND t.pid=pg_backend_pid()`);
  if (!r?.ok) throw new Error('Care database TLS, schema or runtime grants are unsuitable');
}

export async function transaction(pool, fn) {
  const client = await pool.connect();
  let discard = false;
  try {
    await client.query('BEGIN');
    const value = await fn(client);
    await client.query('COMMIT');
    return value;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { discard = true; }
    throw error;
  } finally { client.release(discard); }
}
export function setSession(client, token) {
  return client.query("SELECT set_config('mano_care.session_digest',$1,true)", [digest(token)]);
}
