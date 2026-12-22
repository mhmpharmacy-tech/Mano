import {randomBytes} from 'node:crypto';
import {digest} from '../policy.mjs';
import {emailAddress,emailLookup,encryptEmail,decryptEmail} from './family-crypto.mjs';
import {staffKey} from './staff-auth.mjs';
import {transaction} from './database.mjs';
import {fields,idField,textField} from './records.mjs';

// Owner process only; never imported by the public Care host.
// An inactive account is excluded from eligible_accounts and actor(), even if it has an old credential.
const pendingRef='OWNER-APPROVAL-PENDING';

export async function listOwnerStaff(pool,data) {
  fields(data,['after']);
  const after=data.after===null?null:idField(data.after);
  const {rows}=await pool.query(`SELECT a.id,a.label,a.active,p.name AS pharmacy,p.active AS pharmacy_active,
    a.verification_ref=$2 AS pending,
    EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id) AS has_key
    FROM mano_care.accounts a JOIN mano_care.pharmacies p ON p.id=a.pharmacy_id
    WHERE a.role='pharmacist' AND ($1::uuid IS NULL OR a.id>$1::uuid)
    ORDER BY a.id LIMIT 51`,[after,pendingRef]);
  const page=rows.slice(0,50);
  // The email migration is optional. Report its absence explicitly and never
  // expose credential material; only return enrollment presence for this page.
  const {rows:[schema]}=await pool.query("SELECT to_regclass('mano_care.staff_passwords') IS NOT NULL AS present");
  const enrolled=schema.present&&page.length
    ? (await pool.query('SELECT account_id FROM mano_care.staff_passwords WHERE account_id=ANY($1::uuid[])',[page.map(r=>r.id)])).rows
    : [];
  const passwordAccounts=new Set(enrolled.map(r=>r.account_id));
  return {emailSchemaAvailable:schema.present,accounts:page.map(r=>({accountId:r.id,label:r.label,pharmacy:r.pharmacy,
    active:r.active,pharmacyActive:r.pharmacy_active,pending:r.pending,hasKey:r.has_key,hasPassword:passwordAccounts.has(r.id)})),
    next:rows.length>50?page.at(-1).id:null};
}

export async function listOwnerPharmacies(pool,data) {
  // Default is active-only for assigning new staff; the owner inventory
  // explicitly opts into inactive records, without changing their access.
  const includeInactive=data!==null&&typeof data==='object'&&Object.hasOwn(data,'includeInactive');
  fields(data,includeInactive?['after','includeInactive']:['after']);
  if(includeInactive&&data.includeInactive!==true)throw Error('Explicit inventory mode required');
  const after=data.after===null?null:idField(data.after);
  const {rows}=await pool.query(`SELECT id,name,active FROM mano_care.pharmacies
    WHERE ($2::boolean OR active) AND ($1::uuid IS NULL OR id>$1::uuid) ORDER BY id LIMIT 51`,[after,includeInactive]);
  const page=rows.slice(0,50);
  return {pharmacies:includeInactive?page:page.map(({id,name})=>({id,name})),next:rows.length>50?rows[49].id:null};
}

export async function createPendingOwnerStaff(pool,data) {
  fields(data,['label','pharmacyId','confirmed']);
  if(data.confirmed!==true)throw Error('Explicit confirmation required');
  const label=textField(data.label,80), pharmacyId=idField(data.pharmacyId);
  return transaction(pool,async client=>{
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,2))',[pharmacyId]);
    const {rows:[pharmacy]}=await client.query('SELECT id FROM mano_care.pharmacies WHERE id=$1 AND active FOR SHARE',[pharmacyId]);
    if(!pharmacy)throw Error('Active pharmacy required');
    const {rows:[existing]}=await client.query("SELECT id FROM mano_care.accounts WHERE pharmacy_id=$1 AND role='pharmacist' AND lower(label)=lower($2) LIMIT 1",[pharmacyId,label]);
    if(existing)throw Error('Existing account requires separate review');
    const {rows:[account]}=await client.query("INSERT INTO mano_care.accounts(label,role,pharmacy_id,verification_ref,active) VALUES($1,'pharmacist',$2,$3,false) RETURNING id",[label,pharmacyId,pendingRef]);
    return {accountId:account.id,status:'pending'};
  });
}

export async function setOwnerStaffAccess(pool,data) {
  fields(data,['accountId','action','confirmed','verificationRef']);
  const id=idField(data.accountId),action=data.action;
  if(data.confirmed!==true||!['approve','suspend'].includes(action))throw Error('Explicit confirmation required');
  const ref=action==='approve'?textField(data.verificationRef,160):null;
  if(action==='approve' && (ref.length<8||/^(SYNTHETIC|DEMO|TEST|OWNER-APPROVAL-PENDING)/i.test(ref)))throw Error('Professional identity verification reference required');
  if(action==='suspend' && data.verificationRef!==null)throw Error('Unexpected verification reference');
  return transaction(pool,async client=>{
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
    const {rows:[account]}=await client.query(`SELECT a.active,a.verification_ref,p.active AS pharmacy_active
      FROM mano_care.accounts a JOIN mano_care.pharmacies p ON p.id=a.pharmacy_id
      WHERE a.id=$1 AND a.role='pharmacist' FOR UPDATE OF a`,[id]);
    if(!account)throw Error('Pharmacist account unavailable');
    if(action==='approve'){
      if(account.active||!account.pharmacy_active||/^SYNTHETIC-TEST$/i.test(account.verification_ref))throw Error('Separate identity review required');
      // No credential, invitation, patient consent or session is created here.
      await client.query('UPDATE mano_care.accounts SET active=true,verification_ref=$2 WHERE id=$1',[id,ref]);
      return {status:'approved'};
    }
    await client.query('UPDATE mano_care.accounts SET active=false WHERE id=$1',[id]);
    for(const table of ['sessions','invitations','challenges'])
      await client.query('DELETE FROM mano_care.'+table+' WHERE account_id=$1',[id]);
    const {rows:[schema]}=await client.query("SELECT to_regclass('mano_care.staff_login_challenges') AS present");
    if(schema.present){
      await client.query('DELETE FROM mano_care.staff_login_challenges WHERE account_id=$1',[id]);
      await client.query('DELETE FROM mano_care.staff_setup_tokens WHERE account_id=$1',[id]);
    }
    return {status:account.active?'suspended':'already_suspended'};
  });
}

 // An approved pharmacist receives a one-time setup code through a verified private handoff.
 // No password is chosen by or revealed to the owner. Never downgrade an existing Passkey.
export async function setupOwnerStaffEmail(pool,data,env=process.env){
  fields(data,['accountId','email','confirmed']);
  if(data.confirmed!==true)throw Error('Explicit identity and email ownership recheck required');
  const id=idField(data.accountId),email=emailAddress(data.email),key=staffKey(env),lookup=emailLookup(email,key);
  return transaction(pool,async client=>{
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
    const {rows:[account]}=await client.query(`SELECT a.id FROM mano_care.accounts a JOIN mano_care.pharmacies p ON p.id=a.pharmacy_id
      WHERE a.id=$1 AND a.role='pharmacist' AND a.active AND p.active AND a.label !~* '^demo-'
      AND a.verification_ref !~* '^(SYNTHETIC|DEMO|TEST|OWNER-APPROVAL-PENDING)'
      AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)
      AND NOT EXISTS(SELECT 1 FROM mano_care.staff_passwords s WHERE s.account_id=a.id) FOR UPDATE OF a`,[id]);
    if(!account)throw Error('Approved uncredentialed professional account required');
    const {rows:[binding]}=await client.query('SELECT email_lookup,email_cipher FROM mano_care.staff_email_bindings WHERE account_id=$1',[id]);
    if(binding){
      if(binding.email_lookup!==lookup||decryptEmail(binding.email_cipher,id,key)!==email)throw Error('Separate identity recovery required');
    }else{
      await client.query('INSERT INTO mano_care.staff_email_bindings(account_id,email_lookup,email_cipher) VALUES($1,$2,$3)',[id,lookup,encryptEmail(email,id,key)]);
      await client.query('INSERT INTO mano_care.staff_auth_limits(account_id) VALUES($1)',[id]);
    }
    await client.query('DELETE FROM mano_care.invitations WHERE account_id=$1',[id]);
    await client.query('DELETE FROM mano_care.challenges WHERE account_id=$1',[id]);
    const code=randomBytes(32).toString('base64url');
    await client.query(`INSERT INTO mano_care.staff_setup_tokens(account_id,digest) VALUES($1,$2)
      ON CONFLICT(account_id) DO UPDATE SET digest=EXCLUDED.digest,expires_at=now()+interval '15 minutes'`,[id,digest(code)]);
    return {status:'setup_issued',code,expiresIn:900};
  });
}
