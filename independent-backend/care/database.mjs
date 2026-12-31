import { readFileSync } from 'node:fs';
import { checkServerIdentity } from 'node:tls';
import pg from 'pg';
import { digest } from '../policy.mjs';
import { CareError, requireValue } from './errors.mjs';
import { readDatabaseClientIdentity } from './database-client-identity.mjs';

export { CareError, requireValue };
// Default is authenticated TLS. Runtime and operator private-network exceptions
// are separate explicit settings; neither encrypts traffic or falls back automatically.
const transportByPool = new WeakMap();
export function connectDatabase(connectionString, caFile, operator = false, env = process.env) {
  const url = new URL(connectionString);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.search || url.hash || !url.password ||
      url.pathname !== '/mano_care' || (operator ? url.username === 'mano_care_app' : url.username !== 'mano_care_app')) {
    throw new Error('Invalid care database or role');
  }
  const transport = (operator ? env.MANO_CARE_OPERATOR_TRANSPORT : env.MANO_CARE_DB_TRANSPORT) ?? 'tls';
  const accepted = operator ? env.MANO_CARE_ACCEPT_UNENCRYPTED_OPERATOR_DB : env.MANO_CARE_ACCEPT_UNENCRYPTED_DB;
  if (!['tls','liara-private'].includes(transport)) throw new Error('Invalid care database transport');
  const plaintext = transport === 'liara-private';
  if (plaintext && (accepted !== 'true' || caFile ||
      (url.port && url.port !== '5432') ||
      !(url.hostname === 'mano-db' || (env.MANO_CARE_TEST_DISPOSABLE === 'true' && url.hostname === 'localhost')))) {
    throw new Error('Unencrypted care database transport not explicitly authorized for this private host');
  }
  const clientIdentity = readDatabaseClientIdentity({ operator, env, plaintext, caFile });
  const pool = new pg.Pool({
    connectionString, ssl: plaintext ? false : { rejectUnauthorized: true, ...clientIdentity, ...(caFile && { ca: readFileSync(caFile, 'utf8') }),
      checkServerIdentity: (_name, certificate) => checkServerIdentity(url.hostname, certificate) },
    max: 6, connectionTimeoutMillis: 4000, idleTimeoutMillis: 15000,
    statement_timeout: 5000, idle_in_transaction_session_timeout: 10000, application_name: 'mano-care',
  });
  transportByPool.set(pool, plaintext ? 'liara-private' : 'tls');
  pool.on('error', () => console.error('Care database connection unavailable'));
  return pool;
}
export async function verifyDatabase(pool) {
  const { rows: [r] } = await pool.query(`
    SELECT ssl AS database_tls, current_database()='mano_care' AND current_user='mano_care_app'
      AND NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls OR rolreplication)
      AND NOT EXISTS (SELECT 1 FROM pg_auth_members WHERE member=r.oid)
      AND NOT has_database_privilege(current_user,current_database(),'CREATE')
      AND NOT has_schema_privilege(current_user,'mano_care','CREATE')
      AND NOT has_any_column_privilege(current_user,'mano_care.accounts','SELECT')
      AND NOT has_any_column_privilege(current_user,'mano_care.accounts','UPDATE')
      AND NOT has_any_column_privilege(current_user,'mano_care.accounts','INSERT')
      AND NOT has_table_privilege(current_user,'mano_care.accounts','DELETE,TRUNCATE')
      AND NOT has_any_column_privilege(current_user,'mano_care.sessions','SELECT')
      AND NOT has_any_column_privilege(current_user,'mano_care.sessions','UPDATE')
      AND NOT has_table_privilege(current_user,'mano_care.sessions','DELETE,TRUNCATE')
      AND NOT has_any_column_privilege(current_user,'mano_care.cards','UPDATE')
      AND NOT EXISTS (SELECT 1 FROM (VALUES ('lab_records'),('followup_records'),('child_profile_revisions'),('child_tracking_records')) AS history(name)
        WHERE has_any_column_privilege(current_user,format('mano_care.%I',history.name),'UPDATE'))
      AND NOT EXISTS (SELECT 1 FROM (VALUES ('children'),('cases'),('cards'),('messages'),('card_recalls'),('recall_receipts'),('case_replacements'),('lab_records'),('followup_records'),('child_profile_revisions'),('child_tracking_records')) AS clinical(name)
        WHERE has_table_privilege(current_user,format('mano_care.%I',clinical.name),'DELETE,TRUNCATE'))
      AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='cards' AND column_name='review' AND data_type='jsonb' AND is_nullable='NO')
      AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='child_profile_revisions' AND column_name='allergies' AND data_type='jsonb')
      AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='child_profile_revisions' AND column_name='exact_age_months' AND data_type='integer')
      AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='child_profile_revisions' AND column_name='past_history_status' AND data_type='text')
      AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='child_profile_revisions' AND column_name='past_medical_history' AND data_type='text')
      AND has_column_privilege(current_user,'mano_care.followup_records','share_consent_version','INSERT')
      AND NOT has_column_privilege(current_user,'mano_care.followup_records','created_at','INSERT')
      AND has_column_privilege(current_user,'mano_care.child_profile_revisions','allergies','INSERT')
      AND has_column_privilege(current_user,'mano_care.child_profile_revisions','exact_age_months','INSERT')
      AND has_column_privilege(current_user,'mano_care.child_profile_revisions','past_history_status','INSERT')
      AND has_column_privilege(current_user,'mano_care.child_profile_revisions','past_medical_history','INSERT')
      AND EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='mano_care.child_profile_revisions'::regclass AND conname='child_profile_allergies_valid' AND convalidated)
      AND EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='mano_care.child_profile_revisions'::regclass AND conname='child_profile_exact_age_valid' AND convalidated)
      AND EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='mano_care.child_profile_revisions'::regclass AND conname='child_profile_past_history_valid' AND convalidated)
      AND has_table_privilege(current_user,'mano_care.child_tracking_records','SELECT')
      AND NOT EXISTS (SELECT 1 FROM unnest(ARRAY['id','child_id','family_id','kind','event_date','value_units','vaccine_label']) AS col(name) WHERE NOT has_column_privilege(current_user,'mano_care.child_tracking_records',col.name,'INSERT'))
      AND CASE WHEN to_regclass('mano_care.handover_consent_events') IS NULL THEN true ELSE (
        EXISTS(SELECT 1 FROM pg_class c WHERE c.oid=to_regclass('mano_care.handover_consent_events')
          AND c.relrowsecurity AND c.relforcerowsecurity AND c.relowner<>r.oid)
        AND has_table_privilege(current_user,'mano_care.handover_consent_events','SELECT')
        AND NOT has_any_column_privilege(current_user,'mano_care.handover_consent_events','UPDATE')
        AND NOT has_table_privilege(current_user,'mano_care.handover_consent_events','DELETE,TRUNCATE')
        AND NOT has_column_privilege(current_user,'mano_care.handover_consent_events','created_at','INSERT')
        AND NOT EXISTS(SELECT 1 FROM unnest(ARRAY['id','case_id','actor_id','source','decision','version']) AS col(name)
          WHERE NOT has_column_privilege(current_user,'mano_care.handover_consent_events',col.name,'INSERT'))
      ) END
      AND CASE WHEN to_regclass('mano_care.followup_review_receipts') IS NULL THEN true ELSE (
        EXISTS(SELECT 1 FROM pg_class c WHERE c.oid=to_regclass('mano_care.followup_review_receipts') AND c.relrowsecurity AND c.relforcerowsecurity AND c.relowner<>r.oid)
        AND has_table_privilege(current_user,'mano_care.followup_review_receipts','SELECT')
        AND NOT has_any_column_privilege(current_user,'mano_care.followup_review_receipts','UPDATE')
        AND NOT has_table_privilege(current_user,'mano_care.followup_review_receipts','DELETE,TRUNCATE')
        AND NOT has_column_privilege(current_user,'mano_care.followup_review_receipts','created_at','INSERT')
        AND has_column_privilege(current_user,'mano_care.followup_review_receipts','followup_id','INSERT')
        AND has_column_privilege(current_user,'mano_care.followup_review_receipts','reviewer_id','INSERT')
      ) END
      AND NOT has_any_column_privilege(current_user,'mano_care.messages','UPDATE')
      AND CASE WHEN EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='messages' AND column_name='followup_id') THEN (
        has_column_privilege(current_user,'mano_care.messages','followup_id','INSERT')
        AND EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='mano_care' AND tablename='messages' AND policyname='message_followup_scope' AND permissive='RESTRICTIVE' AND cmd='INSERT')
      ) ELSE true END
      AND (SELECT count(*)=11 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
           WHERE n.nspname='mano_care' AND c.relname IN ('children','cases','cards','messages','card_recalls','recall_receipts','case_replacements','lab_records','followup_records','child_profile_revisions','child_tracking_records')
             AND c.relrowsecurity AND c.relowner<>r.oid
             AND (c.relname NOT IN ('lab_records','followup_records','child_profile_revisions','child_tracking_records') OR c.relforcerowsecurity)) AS ok
    FROM pg_roles r CROSS JOIN pg_stat_ssl t WHERE r.rolname=current_user AND t.pid=pg_backend_pid()`);
  const expectedTls = transportByPool.get(pool) !== 'liara-private';
  if (!r?.ok || r.database_tls !== expectedTls) throw new Error('Care database transport, schema or runtime grants are unsuitable');
  return { databaseTls: r.database_tls };
}

// Operator verification is separate from the restricted web role verification.
export async function verifyOperatorDatabase(pool) {
  const {rows:[r]}=await pool.query(`
    SELECT t.ssl AS database_tls,
      current_database()='mano_care' AND current_user<>'mano_care_app'
      AND (r.rolsuper OR n.nspowner=r.oid) AS ok
    FROM pg_roles r CROSS JOIN pg_stat_ssl t CROSS JOIN pg_namespace n
    WHERE r.rolname=current_user AND t.pid=pg_backend_pid() AND n.nspname='mano_care'`);
  const expectedTls=transportByPool.get(pool)!=='liara-private';
  if(!r?.ok || r.database_tls!==expectedTls) throw new Error('Care operator database or transport unsuitable');
  return {databaseTls:r.database_tls};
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
