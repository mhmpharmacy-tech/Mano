import { randomBytes } from 'node:crypto';
import { digest } from '../policy.mjs';
import { transaction } from './database.mjs';
import { emailAddress,familyKey,emailLookup,encryptEmail } from './family-crypto.mjs';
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
