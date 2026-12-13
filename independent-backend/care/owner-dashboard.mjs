import {transaction} from './database.mjs';
import {fields,textField} from './records.mjs';

// Owner-only metadata, no medical records or credentials.
export async function ownerOverview(pool,data){
 fields(data,[]);
 const {rows:[r]}=await pool.query(`SELECT
 (SELECT count(*)::int FROM mano_care.accounts WHERE role='family' AND label ~ '^demo-[a-z0-9-]{1,40}$' AND active) AS families,
 (SELECT count(*)::int FROM mano_care.accounts WHERE role='pharmacist' AND NOT active AND verification_ref='OWNER-APPROVAL-PENDING') AS pending,
 (SELECT count(*)::int FROM mano_care.eligible_accounts WHERE role='pharmacist') AS staff,
 (SELECT count(*)::int FROM mano_care.accounts WHERE role='pharmacist' AND NOT active AND verification_ref<>'OWNER-APPROVAL-PENDING') AS suspended,
 (SELECT count(*)::int FROM mano_care.pharmacies WHERE active) AS pharmacies,
 to_regclass('mano_care.owner_audit') IS NOT NULL AS audit,
 to_regclass('mano_care.staff_email_bindings') IS NOT NULL AS "staffEmailSchema"`);
 return r;
}
export async function ownerAudit(pool,data){
 fields(data,['before']);
 const before=data.before;
 if(before!==null&&(typeof before!=='string'||!/^\d{1,19}$/.test(before)))throw Error('Invalid cursor');
 const {rows}=await pool.query(`SELECT id::text, event_at,subject_id,kind FROM mano_care.owner_audit
 WHERE ($1::bigint IS NULL OR id<$1::bigint) ORDER BY id DESC LIMIT 51`,[before]);
 return {events:rows.slice(0,50),next:rows.length>50?rows[49].id:null};
}
export async function ownerCreatePharmacy(pool,data){
 fields(data,['name','confirmed']);
 if(data.confirmed!==true)throw Error('Explicit confirmation required');
 const name=textField(data.name,100);
 return transaction(pool,async c=>{
  await c.query('SELECT pg_advisory_xact_lock(hashtextextended(lower($1),3))',[name]);
  if((await c.query('SELECT id FROM mano_care.pharmacies WHERE lower(name)=lower($1)',[name])).rowCount)throw Error('Existing pharmacy requires review');
  const {rows:[r]}=await c.query('INSERT INTO mano_care.pharmacies(name) VALUES($1) RETURNING id',[name]);
  return {status:'created',pharmacyId:r.id};
 });
}
