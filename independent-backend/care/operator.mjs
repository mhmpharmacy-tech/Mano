import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { digest } from '../policy.mjs';
import { connectDatabase, transaction, verifyDatabase } from './database.mjs';
import { fields, idField, textField } from './records.mjs';
import { normalizeFamilyPhone } from './family-password.mjs';

// This module is only imported by the operator CLI and tests, never by the HTTP service.
export async function operate(pool, kind, data) {
  return transaction(pool, async client => {
    if (kind === 'pharmacy') {
      fields(data,['name']);
      const { rows: [result] } = await client.query('INSERT INTO mano_care.pharmacies(name) VALUES ($1) RETURNING id',[textField(data.name,100)]);
      return result;
    }
    if (kind==='family-password') {
      fields(data,['label','phone']);
      const phone=normalizeFamilyPhone(data.phone);
      if(!phone)throw new Error('Invalid family phone');
      const {rows:[account]}=await client.query("INSERT INTO mano_care.accounts(label,role) VALUES ($1,'family') RETURNING id",[textField(data.label,80)]);
      await client.query('INSERT INTO mano_care.family_passwords(account_id,phone) VALUES ($1,$2)',[account.id,phone]);
      return issueInvite(client,account.id);
    }
    if (['family','pharmacist'].includes(kind)) {
      const staff = kind === 'pharmacist';
      fields(data, staff ? ['label','pharmacyId','verificationRef'] : ['label']);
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
    await client.query('UPDATE mano_care.family_passwords SET salt=NULL,verifier=NULL WHERE account_id=$1',[id]);
    await client.query('DELETE FROM mano_care.sessions WHERE account_id=$1',[id]);
    await client.query('DELETE FROM mano_care.challenges WHERE account_id=$1',[id]);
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
  const check = kind === 'check-tls';
  const pool = connectDatabase(check ? process.env.MANO_CARE_DATABASE_URL : process.env.MANO_CARE_OPERATOR_URL,
    process.env.MANO_CARE_DB_CA_FILE, !check);
  try {
    if (check) { await verifyDatabase(pool); console.log('TLS and runtime role verified'); return; }
    if (!['pharmacy','family','family-password','pharmacist','recover','disable','family-sms'].includes(kind)) throw new Error('Invalid command');
    const chunks = [];
    let bytes = 0;
    for await (const chunk of process.stdin) { bytes += chunk.length; if (bytes > 4096) throw new Error('Input too large'); chunks.push(chunk); }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (kind !== 'family-sms') { console.log(JSON.stringify(await operate(pool,kind,data))); return; }
    fields(data,['label','phone']);
    const issued = await operate(pool,'family-password',{label:data.label,phone:data.phone});
    try { await sendFamilyInvite(data.phone,issued.invitation,process.env); }
    catch { await operate(pool,'disable',{accountId:issued.accountId}); throw new Error('SMS acceptance not confirmed'); }
    console.log(JSON.stringify({accountId:issued.accountId,acceptedByProvider:true}));
  } finally { await pool.end(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { console.error('Care operator action failed. Check configuration, authorization and input.'); process.exitCode=1; });
}
