import {transaction} from './database.mjs';
import {fields,textField,idField} from './records.mjs';

// Owner-only metadata, no medical records or credentials.
export async function ownerOverview(pool,data){
 fields(data,[]);
 const {rows:[r]}=await pool.query(`SELECT
 (SELECT count(*)::int FROM mano_care.accounts WHERE role='family' AND label ~ '^demo-[a-z0-9-]{1,40}$' AND active) AS families,
 (SELECT count(*)::int FROM mano_care.accounts WHERE role='family' AND active AND label !~ '^demo-[a-z0-9-]{1,40} (SELECT count(*)::int FROM mano_care.accounts WHERE role='pharmacist' AND NOT active AND verification_ref='OWNER-APPROVAL-PENDING') AS pending,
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

// Owner only. Reopening a pharmacy does not reopen any staff account.
export async function ownerPharmacyAccess(pool,data){
 fields(data,['pharmacyId','action','confirmed']);
 const id=idField(data.pharmacyId),action=data.action;
 if(data.confirmed!==true||!['suspend','reopen'].includes(action))throw Error('Explicit confirmation required');
 return transaction(pool,async c=>{
  const {rows:[audit]}=await c.query("SELECT to_regclass('mano_care.owner_audit') IS NOT NULL AS present");
  if(!audit.present)throw Error('Owner audit required');
  // Same pharmacy-level lock as staff creation; then the account locks
  // used by staff approval, enrollment and session issuance.
  await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,2))',[id]);
  const {rows:[pharmacy]}=await c.query('SELECT active FROM mano_care.pharmacies WHERE id=$1',[id]);
  if(!pharmacy)throw Error('Pharmacy unavailable');
  const {rows:staff}=await c.query("SELECT id FROM mano_care.accounts WHERE pharmacy_id=$1 AND role='pharmacist' ORDER BY id",[id]);
  for(const a of staff)await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[a.id]);
  if(action==='reopen'){
   if(pharmacy.active)throw Error('Pharmacy already active');
   if((await c.query("SELECT 1 FROM mano_care.accounts WHERE pharmacy_id=$1 AND role='pharmacist' AND active LIMIT 1",[id])).rowCount)throw Error('Separate staff review required');
  }
  await c.query("UPDATE mano_care.accounts SET active=false WHERE pharmacy_id=$1 AND role='pharmacist' AND active",[id]);
  const ids=staff.map(a=>a.id);
  for(const table of ['sessions','invitations','challenges']){
   await c.query('DELETE FROM mano_care.'+table+' WHERE account_id=ANY($1::uuid[])',[ids]);
  }
  const {rows:[schema]}=await c.query("SELECT to_regclass('mano_care.staff_login_challenges') IS NOT NULL AS present");
  if(schema.present){
   for(const table of ['staff_login_challenges','staff_setup_tokens'])await c.query('DELETE FROM mano_care.'+table+' WHERE account_id=ANY($1::uuid[])',[ids]);
  }
  await c.query('UPDATE mano_care.pharmacies SET active=$2 WHERE id=$1',[id,action==='reopen']);
  return {status:action==='reopen'?'reopened':'suspended',staffCount:ids.length};
 });
}
) AS "realFamilies",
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

// Owner only. Reopening a pharmacy does not reopen any staff account.
export async function ownerPharmacyAccess(pool,data){
 fields(data,['pharmacyId','action','confirmed']);
 const id=idField(data.pharmacyId),action=data.action;
 if(data.confirmed!==true||!['suspend','reopen'].includes(action))throw Error('Explicit confirmation required');
 return transaction(pool,async c=>{
  const {rows:[audit]}=await c.query("SELECT to_regclass('mano_care.owner_audit') IS NOT NULL AS present");
  if(!audit.present)throw Error('Owner audit required');
  // Same pharmacy-level lock as staff creation; then the account locks
  // used by staff approval, enrollment and session issuance.
  await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,2))',[id]);
  const {rows:[pharmacy]}=await c.query('SELECT active FROM mano_care.pharmacies WHERE id=$1',[id]);
  if(!pharmacy)throw Error('Pharmacy unavailable');
  const {rows:staff}=await c.query("SELECT id FROM mano_care.accounts WHERE pharmacy_id=$1 AND role='pharmacist' ORDER BY id",[id]);
  for(const a of staff)await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[a.id]);
  if(action==='reopen'){
   if(pharmacy.active)throw Error('Pharmacy already active');
   if((await c.query("SELECT 1 FROM mano_care.accounts WHERE pharmacy_id=$1 AND role='pharmacist' AND active LIMIT 1",[id])).rowCount)throw Error('Separate staff review required');
  }
  await c.query("UPDATE mano_care.accounts SET active=false WHERE pharmacy_id=$1 AND role='pharmacist' AND active",[id]);
  const ids=staff.map(a=>a.id);
  for(const table of ['sessions','invitations','challenges']){
   await c.query('DELETE FROM mano_care.'+table+' WHERE account_id=ANY($1::uuid[])',[ids]);
  }
  const {rows:[schema]}=await c.query("SELECT to_regclass('mano_care.staff_login_challenges') IS NOT NULL AS present");
  if(schema.present){
   for(const table of ['staff_login_challenges','staff_setup_tokens'])await c.query('DELETE FROM mano_care.'+table+' WHERE account_id=ANY($1::uuid[])',[ids]);
  }
  await c.query('UPDATE mano_care.pharmacies SET active=$2 WHERE id=$1',[id,action==='reopen']);
  return {status:action==='reopen'?'reopened':'suspended',staffCount:ids.length};
 });
}
