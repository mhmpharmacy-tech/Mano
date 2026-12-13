import {transaction} from './database.mjs';
import {fields,idField} from './records.mjs';
import {familyKey,decryptEmail} from './family-crypto.mjs';

// Only the separate authorized operator process imports this module. No medical data.
export async function listOwnerFamilies(pool,data,env) {
  fields(data,['after']);
  const after=data.after===null?null:idField(data.after);
  const {rows}=await pool.query(`SELECT a.id,a.active,e.email_cipher,e.email_only_review
    FROM mano_care.accounts a JOIN mano_care.family_email_bindings e ON e.account_id=a.id
    WHERE a.role='family' AND a.label ~ '^demo-[a-z0-9-]{1,40}$'
      AND ($1::uuid IS NULL OR a.id>$1::uuid) ORDER BY a.id LIMIT 51`,[after]);
  const key=familyKey(env),page=rows.slice(0,50);
  return {accounts:page.map(row=>({accountId:row.id,email:decryptEmail(row.email_cipher,row.id,key),
    active:row.active,emailOnly:row.email_only_review})),next:rows.length>50?page.at(-1).id:null};
}

export async function disableOwnerFamily(pool,data) {
  fields(data,['accountId','confirmed']);
  if(data.confirmed!==true)throw Error('Explicit confirmation required');
  const id=idField(data.accountId);
  return transaction(pool,async client=>{
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
    const {rows:[account]}=await client.query(`SELECT active FROM mano_care.accounts
      WHERE id=$1 AND role='family' AND label ~ '^demo-[a-z0-9-]{1,40}$' FOR UPDATE`,[id]);
    if(!account)throw Error('Synthetic family unavailable');
    // Keep credentials and clinical history. The inactive account fails every login.
    await client.query('UPDATE mano_care.accounts SET active=false WHERE id=$1',[id]);
    for(const table of ['sessions','invitations','challenges','family_login_challenges'])
      await client.query('DELETE FROM mano_care.'+table+' WHERE account_id=$1',[id]);
    return {status:account.active?'disabled':'already_disabled'};
  });
}
