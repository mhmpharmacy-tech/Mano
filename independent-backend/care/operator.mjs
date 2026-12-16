import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { digest } from '../policy.mjs';
import { connectDatabase, transaction, verifyDatabase, verifyOperatorDatabase } from './database.mjs';
import { fields, idField, textField } from './records.mjs';
import { issueReviewEmailAccount } from './email-invitations.mjs';
import { issueFamilyPasswordAccount, provisionEmailOnlyFamily } from './family-operator.mjs';
import { emailAddress,familyKey,emailLookup } from './family-crypto.mjs';

// This module is only imported by the operator CLI and tests, never by the HTTP service.
export async function operate(pool, kind, data) {
  return transaction(pool, async client => {
    if (kind === 'pharmacy') {
      fields(data,['name']);
      const { rows: [result] } = await client.query('INSERT INTO mano_care.pharmacies(name) VALUES ($1) RETURNING id',[textField(data.name,100)]);
      return result;
    }
    if (['family','pharmacist'].includes(kind)) {
      const staff = kind === 'pharmacist';
      fields(data, staff ? ['label','pharmacyId','verificationRef'] : ['label']);
      if(staff){
        const pharmacyId=idField(data.pharmacyId);
        await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,2))',[pharmacyId]);
        if(!(await client.query('SELECT id FROM mano_care.pharmacies WHERE id=$1 AND active FOR SHARE',[pharmacyId])).rowCount)throw Error('Active pharmacy required');
      }
      const { rows: [account] } = await client.query(`INSERT INTO mano_care.accounts(label,role,pharmacy_id,verification_ref)
        VALUES ($1,$2,$3,$4) RETURNING id`,[textField(data.label,80),kind,staff ? idField(data.pharmacyId) : null,
        staff ? textField(data.verificationRef,160) : null]);
      return issueInvite(client, account.id);
    }
    if (!['disable','recover'].includes(kind)) throw new Error('Invalid operator command');
    const id = idField(data.accountId);
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
    const { rows: [account] } = await client.query('SELECT role,active FROM mano_care.accounts WHERE id=$1 FOR UPDATE',[id]);
    if (!account) throw new Error('Account unavailable');
    const recheck = kind === 'recover' && account.role === 'pharmacist';
    fields(data, recheck ? ['accountId','verificationRef','identityRechecked'] : kind === 'recover' ? ['accountId','identityRechecked'] : ['accountId']);
    if (kind === 'recover' && (!account.active || data.identityRechecked !== true)) throw new Error('Active account and identity recheck required');
    if (recheck) await client.query('UPDATE mano_care.accounts SET verification_ref=$1 WHERE id=$2',[textField(data.verificationRef,160),id]);
    await client.query('DELETE FROM mano_care.invitations WHERE account_id=$1',[id]);
    await client.query('DELETE FROM mano_care.credentials WHERE account_id=$1',[id]);
    await client.query('DELETE FROM mano_care.sessions WHERE account_id=$1',[id]);
    await client.query('DELETE FROM mano_care.challenges WHERE account_id=$1',[id]);
    // Keep legacy installations compatible before the additive password migration.
    const {rows:[passwordSchema]}=await client.query("SELECT to_regclass('mano_care.family_passwords') AS present");
    if(passwordSchema.present) {
      await client.query('DELETE FROM mano_care.family_login_challenges WHERE account_id=$1',[id]);
      const {rows:[mode]}=await client.query("SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='family_email_bindings' AND column_name='email_only_review') AS present");
      if(mode.present)await client.query('UPDATE mano_care.family_email_bindings SET email_only_review=false WHERE account_id=$1',[id]);
      await client.query('DELETE FROM mano_care.family_passwords WHERE account_id=$1',[id]);
      await client.query('UPDATE mano_care.family_auth_limits SET attempts=0,window_at=now(),last_sent=NULL WHERE account_id=$1',[id]);
    }
    const {rows:[staffSchema]}=await client.query("SELECT to_regclass('mano_care.staff_passwords') AS present");
    if(staffSchema.present){
      await client.query('DELETE FROM mano_care.staff_login_challenges WHERE account_id=$1',[id]);
      await client.query('DELETE FROM mano_care.staff_setup_tokens WHERE account_id=$1',[id]);
      if(kind==='recover'){
        await client.query('DELETE FROM mano_care.staff_passwords WHERE account_id=$1',[id]);
        await client.query('UPDATE mano_care.staff_auth_limits SET attempts=0,window_at=now(),last_sent=NULL WHERE account_id=$1',[id]);
      }
    }
    if (kind === 'recover') return issueInvite(client,id);
    await client.query('UPDATE mano_care.accounts SET active=false WHERE id=$1',[id]);
    return { disabled: true };
  });
}

async function issueInvite(client, id) {
  const invite = randomBytes(16).toString('hex');
  const { rows: [row] } = await client.query('INSERT INTO mano_care.invitations(account_id,digest) VALUES ($1,$2) RETURNING expires_at',[id,digest(invite)]);
  return { accountId: id, invitation: invite, expiresAt: row.expires_at };
}

// Family enrollment handoff only. Authentication and staff proofing never use SMS.
export async function sendFamilyInvite(phone, invitation, env, send = fetch) {
  if (env.MANO_CARE_SMS_ENABLED !== 'true' || !/^[A-Fa-f0-9]{32,128}$/.test(env.KAVENEGAR_API_KEY ?? '') ||
      !/^[a-zA-Z0-9_-]{1,80}$/.test(env.MANO_CARE_SMS_TEMPLATE ?? '') ||
      typeof phone !== 'string' || !/^09[0-9]{9}$/.test(phone) || !/^[a-f0-9]{32}$/.test(invitation)) throw new Error('Invalid SMS configuration');
  const url = 'https://api.kavenegar.com/v1/' + env.KAVENEGAR_API_KEY + '/verify/lookup.json';
  const response = await send(url,{ method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),
    body:new URLSearchParams({receptor:phone,token:invitation,template:env.MANO_CARE_SMS_TEMPLATE,type:'sms'}) });
  if (!response.ok) throw new Error('SMS provider did not confirm acceptance');
  const result = await response.json();
  if (result?.return?.status !== 200 || !result.entries?.[0]?.messageid) throw new Error('SMS provider did not confirm acceptance');
}

async function main() {
  const kind = process.argv[2];
  const env=process.env;
  const check = kind === 'check-tls' || kind === 'check-connection';
  const checkOperator = kind === 'check-operator';
  if (!check && !checkOperator && !['pharmacy','family','pharmacist','recover','disable','family-sms','family-email','pharmacist-email','family-password-email','family-password-setup','family-email-only-setup','family-email-only-enable','family-email-only-provision'].includes(kind)) throw new Error('Invalid command');
  const caFile=check ? env.MANO_CARE_DB_CA_FILE :
    (env.MANO_CARE_OPERATOR_DB_CA_FILE ?? (env.MANO_CARE_OPERATOR_TRANSPORT==='liara-private' ? undefined : env.MANO_CARE_DB_CA_FILE));
  const pool=connectDatabase(check ? env.MANO_CARE_DATABASE_URL : env.MANO_CARE_OPERATOR_URL,
    caFile,!check,env);
  try {
    if (check) {
      const result=await verifyDatabase(pool);
      if(kind==='check-tls' && !result.databaseTls) throw new Error('TLS required by check-tls');
      console.log(JSON.stringify({ok:true,...result})); return;
    }
    const result=await verifyOperatorDatabase(pool);
    if(checkOperator) {console.log(JSON.stringify({ok:true,...result}));return;}
    if(!result.databaseTls) console.error('Warning: operator database traffic is not encrypted');
    if(kind==='family-password-setup') {
      const {rows:[schema]}=await pool.query("SELECT to_regclass('mano_care.family_passwords') AS present");
      if(!schema.present)await pool.query(await readFile(new URL('family-password.sql',import.meta.url),'utf8'));
      // A partial or incompatible installation fails instead of being silently accepted.
      await pool.query('SELECT p.hash,p.salt,e.email_lookup,e.email_cipher,l.window_at,c.code_digest FROM mano_care.family_passwords p JOIN mano_care.family_email_bindings e USING(account_id) JOIN mano_care.family_auth_limits l USING(account_id) LEFT JOIN mano_care.family_login_challenges c USING(account_id) LIMIT 0');
      console.log(JSON.stringify({ok:true,migrationApplied:!schema.present}));return;
    }
    if(kind==='family-email-only-setup'){
      const {rows:[mode]}=await pool.query("SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='mano_care' AND table_name='family_login_challenges' AND column_name='auth_method') AS present");
      if(!mode.present)await pool.query(await readFile(new URL('family-email-only.sql',import.meta.url),'utf8'));
      await pool.query('SELECT e.email_only_review,c.auth_method FROM mano_care.family_email_bindings e LEFT JOIN mano_care.family_login_challenges c USING(account_id) LIMIT 0');
      console.log(JSON.stringify({ok:true,migrationApplied:!mode.present}));return;
    }
    const chunks = [];
    let bytes = 0;
    for await (const chunk of process.stdin) { bytes += chunk.length; if (bytes > 4096) throw new Error('Input too large'); chunks.push(chunk); }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(kind==='family-email-only-provision') {
      const result=await provisionEmailOnlyFamily(pool,data,env);
      console.log(JSON.stringify({ok:true,status:result.status,syntheticReviewOnly:true}));return;
    }
    if(kind==='family-email-only-enable') {
      fields(data,['email','identityRechecked']);
      if(data.identityRechecked!==true)throw Error('Operator identity check required');
      const lookup=emailLookup(emailAddress(data.email),familyKey(env));
      await transaction(pool,async client=>{
        const {rows:[binding]}=await client.query('SELECT account_id FROM mano_care.family_email_bindings WHERE email_lookup=$1',[lookup]);
        if(!binding)throw Error('No matching synthetic account');
        const id=binding.account_id;
        await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
        const {rowCount}=await client.query(`UPDATE mano_care.family_email_bindings e SET email_only_review=true
          FROM mano_care.eligible_accounts a WHERE e.account_id=a.id AND a.id=$1 AND e.email_lookup=$2 AND a.role='family' AND a.label ~ '^demo-[a-z0-9-]{1,40}$'
    AND NOT EXISTS(SELECT 1 FROM mano_care.family_passwords p WHERE p.account_id=a.id)
    AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)`,[id,lookup]);
        if(rowCount!==1)throw Error('Only prebound synthetic family without credentials');
        await client.query('DELETE FROM mano_care.invitations WHERE account_id=$1',[id]);
        await client.query('DELETE FROM mano_care.challenges WHERE account_id=$1',[id]);
        await client.query('DELETE FROM mano_care.family_login_challenges WHERE account_id=$1',[id]);
        await client.query('DELETE FROM mano_care.sessions WHERE account_id=$1',[id]);
        await client.query('UPDATE mano_care.family_auth_limits SET attempts=0,window_at=now(),last_sent=NULL WHERE account_id=$1',[id]);
      });
      console.log(JSON.stringify({ok:true,syntheticReviewOnly:true}));return;
    }
    if(kind==='family-password-email') {
      const issued=await issueFamilyPasswordAccount(pool,data,env,id=>operate(pool,'disable',{accountId:id}));
      console.log(JSON.stringify(issued));return;
    }
    if (kind === 'family-email' || kind === 'pharmacist-email') {
      const issued=await issueReviewEmailAccount({kind:kind.slice(0,-6),data,env,
        operate:(operation,input)=>operate(pool,operation,input)});
      console.log(JSON.stringify(issued));return;
    }
    if (kind !== 'family-sms') { console.log(JSON.stringify(await operate(pool,kind,data))); return; }
    fields(data,['label','phone']);
    const issued = await operate(pool,'family',{label:data.label});
    try { await sendFamilyInvite(data.phone,issued.invitation,process.env); }
    catch { await operate(pool,'disable',{accountId:issued.accountId}); throw new Error('SMS acceptance not confirmed'); }
    console.log(JSON.stringify({accountId:issued.accountId,acceptedByProvider:true}));
  } finally { await pool.end(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { console.error('Care operator action failed. Check configuration, authorization and input.'); process.exitCode=1; });
}
