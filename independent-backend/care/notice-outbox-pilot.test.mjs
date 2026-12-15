import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { encryptEmail } from './family-crypto.mjs';

// Called only at the end of the disposable care pilot; all test rows roll back.
export async function testNoticeOutbox(admin,pool) {
  if(process.env.MANO_CARE_TEST_DISPOSABLE!=='true')throw Error('Disposable database required');
  const {rows:[exists]}=await admin.query("SELECT to_regclass('mano_care.family_email_bindings') IS NOT NULL AS installed");
  if(!exists.installed)await admin.query(readFileSync(new URL('family-password.sql',import.meta.url),'utf8'));
  await admin.query(readFileSync(new URL('notice-outbox.sql',import.meta.url),'utf8'));
  const {rows:[grants]}=await pool.query(`SELECT has_table_privilege(current_user,'mano_care.notice_outbox','SELECT,INSERT,UPDATE,DELETE') AS queue_access,
    has_table_privilege(current_user,'mano_care.notice_email_consent','SELECT,INSERT,UPDATE,DELETE') AS consent_access,
    has_table_privilege(current_user,'mano_care.notice_verified_binding','SELECT,INSERT,UPDATE,DELETE') AS proof_access,
    has_function_privilege(current_user,'mano_care.enqueue_notice()','EXECUTE') AS trigger_access`);
  assert.deepEqual(grants,{queue_access:false,consent_access:false,proof_access:false,trigger_access:false});

  // Verify worker state handling with fake transport and a dedicated connection double.
  const {dispatchOneNotice}=await import('./notice-worker.mjs');
  const {emailLookup}=await import('./family-crypto.mjs');
  const key=Buffer.alloc(32,7),accountId=randomUUID(),id=randomUUID(),address='synthetic@example.invalid';
  const job={id,family_id:accountId,kind:'card',email_cipher:encryptEmail(address,accountId,key),email_lookup:emailLookup(address,key)};
  const fake=({claimed=job,acquired=true,settle=true}={})=>{
    const calls=[];let released=false;
    const pool={connect:async()=>({query:async(sql,args)=>{
      calls.push({sql,args});
      if(sql.includes('pg_try_advisory_lock'))return {rows:[{acquired}]};
      if(sql.includes('notice_recover_uncertain'))return {rows:[]};
      if(sql.includes('notice_claim'))return {rows:claimed?[claimed]:[]};
      if(sql.includes('notice_settle'))return {rows:[{ok:settle}]};
      throw Error('Unexpected worker query');
    },release:destroy=>{assert.equal(destroy,true);released=true;}})};
    return {pool,calls,released:()=>released};
  };
  let sends=0;
  const accepted=fake();
  assert.equal(await dispatchOneNotice(accepted.pool,async(email,kind)=>{
    sends++;assert.equal(email,address);assert.equal(kind,'card');return {acceptedByProvider:true};
  },key),'accepted');
  assert.deepEqual(accepted.calls.at(-1).args,[id,'accepted']);assert.ok(accepted.released());
  const uncertain=fake();
  assert.equal(await dispatchOneNotice(uncertain.pool,async()=>{sends++;throw Error('Ambiguous SMTP result');},key),'uncertain');
  assert.deepEqual(uncertain.calls.at(-1).args,[id,'uncertain']);
  const invalid=fake({claimed:{...job,email_lookup:'0'.repeat(64)}});
  assert.equal(await dispatchOneNotice(invalid.pool,async()=>{sends++;},key),'uncertain');
  const busy=fake({acquired:false});
  assert.equal(await dispatchOneNotice(busy.pool,async()=>{sends++;},key),'busy');assert.equal(busy.calls.length,1);
  const idle=fake({claimed:null});
  assert.equal(await dispatchOneNotice(idle.pool,async()=>{sends++;},key),'idle');
  assert.equal(sends,2);

  // Test actual MIME construction using the built local mascot, never a live SMTP server.
  const {createCareNoticeMailer}=await import('./care-notice-mailer.mjs');
  const env={MANO_CARE_NOTICE_EMAIL_ENABLED:'true',MANO_CARE_NOTICE_MAIL_FROM:'notices@manokid.ir',MANO_CARE_NOTICE_SMTP_USER:'synthetic',MANO_CARE_NOTICE_SMTP_PASSWORD:'synthetic-test-secret'};
  let captured;
  const send=createCareNoticeMailer(env,()=>({sendMail:async message=>{captured=message;return {accepted:[address],rejected:[]};}}));
  assert.deepEqual(await send(address,'recall'),{acceptedByProvider:true});
  assert.equal(captured.to,address);
  assert.match(captured.html,/lang="fa" dir="rtl"/);
  assert.match(captured.html,/cid:mano-care-brand@manokid/);
  assert.equal(captured.attachments.length,1);
  assert.equal(captured.attachments[0].contentType,'image/png');
  assert.equal(captured.attachments[0].cid,'mano-care-brand@manokid');
  assert.doesNotMatch(captured.html,/https?:\/\//);
  assert.doesNotMatch(captured.html,/synthetic@example/);
  const reject=createCareNoticeMailer(env,()=>({sendMail:async()=>({accepted:[],rejected:[address]})}));
  await assert.rejects(reject(address,'card'),/acceptance not confirmed/);

  const client=await admin.connect();
  try {
    await client.query('BEGIN');
    const {rows:[fixture]}=await client.query('SELECT k.author_id,c.pharmacy_id,k.review FROM mano_care.cards k JOIN mano_care.cases c ON c.id=k.case_id LIMIT 1');
    assert.ok(fixture);
    const family=randomUUID(),child=randomUUID(),case1=randomUUID(),case2=randomUUID(),case3=randomUUID();
    await client.query("INSERT INTO mano_care.accounts(id,label,role) VALUES($1,'Synthetic notice family','family')",[family]);
    await client.query("INSERT INTO mano_care.children(id,family_id,alias,age_months) VALUES($1,$2,'Synthetic child',12)",[child,family]);
    const lookup='a'.repeat(64);
    await client.query('INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher) VALUES($1,$2,$3)',[family,lookup,encryptEmail('synthetic@example.invalid',family,Buffer.alloc(32,5))]);
    const makeCase=async id=>client.query("INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version) VALUES($1,$2,$3,$4,'Synthetic question','care-v1')",[id,child,family,fixture.pharmacy_id]);
    const issue=async id=>client.query("INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,review,attested) VALUES($1,$2,'Synthetic medicine','Synthetic strength','Synthetic instruction','Synthetic follow-up',$3,true) ON CONFLICT(case_id) DO NOTHING",[id,fixture.author_id,fixture.review]);
    const states=async id=>(await client.query('SELECT kind,state FROM mano_care.notice_outbox WHERE case_id=$1 ORDER BY kind',[id])).rows;
    await makeCase(case1);await issue(case1);assert.deepEqual(await states(case1),[]);
    await client.query('INSERT INTO mano_care.notice_email_consent(account_id,binding_lookup) VALUES($1,$2)',[family,lookup]);
    // Consent alone does not prove possession of the address.
    const unverified=randomUUID();await makeCase(unverified);await issue(unverified);
    assert.deepEqual(await states(unverified),[]);
    await client.query('INSERT INTO mano_care.notice_verified_binding(account_id,binding_lookup) VALUES($1,$2)',[family,lookup]);
    await makeCase(case2);await issue(case2);await issue(case2);
    assert.deepEqual(await states(case2),[{kind:'card',state:'pending'}]);
    await client.query("INSERT INTO mano_care.messages(id,case_id,author_id,author_role,body) VALUES($1,$2,$3,'family','Synthetic family message')",[randomUUID(),case2,family]);
    assert.equal((await states(case2)).length,1);
    await client.query("INSERT INTO mano_care.messages(id,case_id,author_id,author_role,body) VALUES($1,$2,$3,'pharmacist','Synthetic staff message')",[randomUUID(),case2,fixture.author_id]);
    await client.query("INSERT INTO mano_care.card_recalls(case_id,author_id,reason) VALUES($1,$2,'Synthetic recall')",[case2,fixture.author_id]);
    assert.deepEqual(await states(case2),[{kind:'card',state:'cancelled'},{kind:'message',state:'cancelled'},{kind:'recall',state:'pending'}]);
    await makeCase(case3);await issue(case3);
    await client.query('UPDATE mano_care.cases SET withdrawn_at=now() WHERE id=$1',[case3]);
    assert.deepEqual(await states(case3),[{kind:'card',state:'cancelled'}]);
    await client.query('UPDATE mano_care.notice_email_consent SET revoked_at=now() WHERE account_id=$1',[family]);
    assert.equal((await states(case2)).find(x=>x.kind==='recall').state,'cancelled');
    const oldBinding=(await client.query('SELECT email_cipher FROM mano_care.family_email_bindings WHERE account_id=$1',[family])).rows[0];
    // An outstanding challenge must be invalidated if the verified address changes.
    await client.query("INSERT INTO mano_care.family_passwords(account_id,salt,hash) VALUES($1,$2,$3)",[family,'a'.repeat(32),'b'.repeat(64)]);
    await client.query("INSERT INTO mano_care.family_login_challenges(digest,account_id,code_digest) VALUES($1,$2,$3)",['c'.repeat(64),family,'d'.repeat(64)]);
    await client.query('UPDATE mano_care.family_email_bindings SET email_lookup=$2,email_cipher=$3 WHERE account_id=$1',
      [family,'b'.repeat(64),encryptEmail('changed@example.invalid',family,Buffer.alloc(32,5))]);
    assert.equal((await client.query('SELECT 1 FROM mano_care.family_login_challenges WHERE account_id=$1',[family])).rowCount,0);
    assert.equal((await client.query('SELECT 1 FROM mano_care.notice_verified_binding WHERE account_id=$1',[family])).rowCount,0);
    assert.equal((await client.query('SELECT 1 FROM mano_care.notice_email_consent WHERE account_id=$1',[family])).rowCount,0);
    await client.query('UPDATE mano_care.family_email_bindings SET email_lookup=$2,email_cipher=$3 WHERE account_id=$1',[family,lookup,oldBinding.email_cipher]);
    const returned=randomUUID();await makeCase(returned);await issue(returned);
    assert.deepEqual(await states(returned),[]);
    await client.query('INSERT INTO mano_care.notice_verified_binding(account_id,binding_lookup) VALUES($1,$2)',[family,lookup]);
    await client.query('INSERT INTO mano_care.notice_email_consent(account_id,binding_lookup) VALUES($1,$2)',[family,lookup]);
    const disabled=randomUUID();await makeCase(disabled);await issue(disabled);
    assert.deepEqual(await states(disabled),[{kind:'card',state:'pending'}]);
    await client.query('UPDATE mano_care.accounts SET active=false WHERE id=$1',[family]);
    assert.deepEqual(await states(disabled),[{kind:'card',state:'cancelled'}]);
    assert.equal((await client.query('SELECT 1 FROM mano_care.notice_verified_binding WHERE account_id=$1',[family])).rowCount,0);
    await client.query('UPDATE mano_care.accounts SET active=true WHERE id=$1',[family]);
    const reactivated=randomUUID();await makeCase(reactivated);await issue(reactivated);
    assert.deepEqual(await states(reactivated),[]);
    await client.query('ROLLBACK');
    assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.notice_outbox WHERE family_id=$1',[family])).rows[0].n,0);
  }finally{await client.query('ROLLBACK').catch(()=>{});client.release();}
}
