import { randomBytes } from 'node:crypto';
import { digest } from '../policy.mjs';
import { transaction } from './database.mjs';
import { emailAddress,familyKey,emailLookup,encryptEmail,decryptEmail } from './family-crypto.mjs';
import { createFamilyMailer } from './family-mail.mjs';

// Invited synthetic family only; no anonymous signup, staff role, or email re-binding.
export async function issueFamilyPasswordAccount(pool,data,env,disable,mail) {
  if(!data || Object.keys(data).sort().join(',')!=='email,label' ||
    !/^demo-[a-z0-9-]{1,40}$/.test(data.label??''))throw Error('Synthetic family required');
  const email=emailAddress(data.email),key=familyKey(env),send=mail??createFamilyMailer(env);
  const invitation=randomBytes(16).toString('hex');
  const issued=await transaction(pool,async client=>{
    const {rows:[account]}=await client.query("INSERT INTO mano_care.accounts(label,role) VALUES($1,'family') RETURNING id",[data.label]);
    await client.query('INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher) VALUES($1,$2,$3)',[account.id,emailLookup(email,key),encryptEmail(email,account.id,key)]);
    await client.query('INSERT INTO mano_care.family_auth_limits(account_id) VALUES($1)',[account.id]);
    const {rows:[invite]}=await client.query('INSERT INTO mano_care.invitations(account_id,digest) VALUES($1,$2) RETURNING expires_at',[account.id,digest(invitation)]);
    return {accountId:account.id,expiresAt:invite.expires_at};
  });
  try{await send(email,invitation,true);}
  catch{await disable(issued.accountId);throw Error('Family invitation acceptance unconfirmed; account disabled');}
  return {...issued,acceptedByProvider:true};
}

// Owner-only provisioning, never imported by the public Care host.
// A verified existing password or passkey is never downgraded.
export async function provisionEmailOnlyFamily(pool,data,env=process.env) {
  if(env.MANO_CARE_FAMILY_PASSWORD_ENABLED!=='true'||env.MANO_CARE_FAMILY_EMAIL_ONLY_REVIEW_ENABLED!=='true')
    throw Error('Email-only mode unavailable');
  if(!data||Object.keys(data).sort().join(',')!=='email,identityRechecked'||data.identityRechecked!==true)
    throw Error('Identity recheck required');
  const email=emailAddress(data.email),key=familyKey(env),lookup=emailLookup(email,key);
  return transaction(pool,async client=>{
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,1))',[lookup]);
    const {rows:[binding]}=await client.query('SELECT account_id FROM mano_care.family_email_bindings WHERE email_lookup=$1',[lookup]);
    if(binding){
      const id=binding.account_id;
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
      const {rows:[existing]}=await client.query(`SELECT e.email_only_review,e.email_cipher
        FROM mano_care.family_email_bindings e JOIN mano_care.eligible_accounts a ON a.id=e.account_id
        WHERE a.id=$1 AND e.email_lookup=$2 AND a.role='family' AND a.label ~ '^demo-[a-z0-9-]{1,40}$'
          AND NOT EXISTS(SELECT 1 FROM mano_care.family_passwords p WHERE p.account_id=a.id)
          AND NOT EXISTS(SELECT 1 FROM mano_care.credentials c WHERE c.account_id=a.id)
        FOR UPDATE OF e`,[id,lookup]);
      if(!existing||decryptEmail(existing.email_cipher,id,key)!==email)throw Error('Existing account requires separate identity recovery');
      if(existing.email_only_review)return {accountId:id,status:'already_enabled'};
      await client.query('UPDATE mano_care.family_email_bindings SET email_only_review=true WHERE account_id=$1',[id]);
      for(const table of ['invitations','challenges','family_login_challenges','sessions'])
        await client.query('DELETE FROM mano_care.'+table+' WHERE account_id=$1',[id]);
      const limits=await client.query('UPDATE mano_care.family_auth_limits SET attempts=0,window_at=now(),last_sent=NULL WHERE account_id=$1',[id]);
      if(limits.rowCount!==1)throw Error('Family limits missing');
      return {accountId:id,status:'enabled'};
    }
    const {rows:[account]}=await client.query("INSERT INTO mano_care.accounts(label,role) VALUES($1,'family') RETURNING id",['demo-'+randomBytes(12).toString('hex')]);
    await client.query('INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher,email_only_review) VALUES($1,$2,$3,true)',[account.id,lookup,encryptEmail(email,account.id,key)]);
    await client.query('INSERT INTO mano_care.family_auth_limits(account_id) VALUES($1)',[account.id]);
    return {accountId:account.id,status:'created'};
  });
}
