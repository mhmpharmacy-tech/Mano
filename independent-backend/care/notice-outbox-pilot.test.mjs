import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { encryptEmail } from './family-crypto.mjs';

// Called only at the end of the disposable care pilot; all test rows roll back.
export async function testNoticeOutbox(admin,pool) {
  if(process.env.MANO_CARE_TEST_DISPOSABLE!=='true')throw Error('Disposable database required');
  const {rows:[exists]}=await admin.query("SELECT to_regclass('mano_care.family_email_bindings') IS NOT NULL AS installed");
  if(!exists.installed)await admin.query(readFileSync(new URL('family-password.sql',import.meta.url),'utf8'));
  // Fresh disposable database only: shared signup limiter, independent of email/peer.
  await admin.query(readFileSync(new URL('family-self-signup.sql',import.meta.url),'utf8'));
  const {rows:[budgetGrant]}=await pool.query("SELECT has_table_privilege(current_user,'mano_care.family_signup_budget','SELECT,INSERT,UPDATE,DELETE') AS direct_access");
  assert.equal(budgetGrant.direct_access,false);
  const spend=async purpose=>(await pool.query('SELECT mano_care.consume_family_signup_budget($1) AS allowed',[purpose])).rows[0].allowed;
  const starts=await Promise.all(Array.from({length:40},()=>spend('begin')));
  const finishes=await Promise.all(Array.from({length:28},()=>spend('finish')));
  assert.equal(starts.filter(Boolean).length,30);
  assert.equal(finishes.filter(Boolean).length,20);
  assert.equal(await spend('invalid'),false);
  assert.equal(await spend('begin'),false);
  assert.equal(await spend('finish'),false);
  await admin.query("UPDATE mano_care.family_signup_budget SET window_start=statement_timestamp()-interval '61 seconds'");
  assert.equal(await spend('begin'),true);
  assert.equal(await spend('finish'),true);
  const {createFamilySignup}=await import('./family-self-signup.mjs');
  let budgetCalls=0,mailCalls=0;
  const limited=createFamilySignup({query:async(sql)=>{
    assert.match(sql,/consume_family_signup_budget/);budgetCalls++;
    return {rows:[{allowed:false}]};
  }},Buffer.alloc(32,7),async()=>{mailCalls++;});
  await assert.rejects(limited.begin('synthetic@example.invalid'),e=>e.status===429&&e.code==='RATE_LIMIT');
  await assert.rejects(limited.finish('A'.repeat(43),'12345678','Synthetic only passphrase'),e=>e.status===429&&e.code==='RATE_LIMIT');
  assert.equal(budgetCalls,2);assert.equal(mailCalls,0);
  console.log('PASS: shared signup budget, concurrent caps, reset, invalid purpose, least privilege and early rejection.');
  // No real inbox. Block SMTP and prove that the response is independent of it.
  const {digest}=await import('../policy.mjs');
  const signupKey=Buffer.alloc(32,9);
  let releaseMail,deliveries=0;
  const delivery=new Promise(resolve=>{releaseMail=resolve;});
  const signup=createFamilySignup(pool,signupKey,async()=>{deliveries++;await delivery;});
  const recipient=randomUUID()+'@example.invalid';
  const first=await signup.begin(recipient);
  const duplicate=await signup.begin(recipient);
  assert.notEqual(first.flow,duplicate.flow);
  assert.equal(first.expiresIn,duplicate.expiresIn);
  const attemptsFor=async flow=>(await admin.query('SELECT attempts FROM mano_care.family_signup_challenges WHERE flow_digest=$1',[digest(flow)])).rows[0]?.attempts;
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(deliveries,1);
  assert.equal(await attemptsFor(first.flow),5);
  assert.equal(await attemptsFor(duplicate.flow),undefined);
  releaseMail();
  for(let n=0;n<100 && await attemptsFor(first.flow)!==0;n++)await new Promise(resolve=>setTimeout(resolve,20));
  assert.equal(await attemptsFor(first.flow),0);
  const failed=createFamilySignup(pool,signupKey,async()=>{throw Error('Synthetic mail failure');});
  const blocked=await failed.begin(randomUUID()+'@example.invalid');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(await attemptsFor(blocked.flow),5);
  console.log('PASS: signup returns before SMTP, suppresses duplicate sends and locks failed deliveries.');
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
  const linkedCaseId=randomUUID();
  const fake=({claimed=job,acquired=true,settle=true}={})=>{
    const calls=[];let released=false;
    const pool={connect:async()=>({query:async(sql,args)=>{
      calls.push({sql,args});
      if(sql.includes('pg_try_advisory_lock'))return {rows:[{acquired}]};
      if(sql.includes('notice_recover_uncertain'))return {rows:[]};
      if(sql.includes('notice_claim'))return {rows:claimed?[claimed]:[]};
      if(sql.includes('notice_card_target'))return {rows:[{id:linkedCaseId}]};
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
  const direct=fake();
  assert.equal(await dispatchOneNotice(direct.pool,async(email,kind,target)=>{
    assert.equal(email,address);assert.equal(kind,'card');assert.equal(target,linkedCaseId);return {acceptedByProvider:true};
  },key,true),'accepted');
  assert.deepEqual(direct.calls.find(c=>c.sql.includes('notice_card_target')).args,[id]);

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
  assert.deepEqual(await send(address,'reminder'),{acceptedByProvider:true});
  assert.match(captured.subject,/یادآور بررسی برنامه مراقبت/);
  assert.match(captured.text,/دستور مصرف یا زمان مصرف دارو نیست/);
  assert.match(captured.html,/دستور مصرف یا زمان مصرف دارو نیست/);
  assert.doesNotMatch(captured.html,/https?:\/\/|synthetic@example/);
  assert.deepEqual(await send(address,'card',linkedCaseId),{acceptedByProvider:true});
  assert.ok(captured.text.includes('https://manokid.com/#/care-cards?login=family&case='+linkedCaseId));
  assert.ok(captured.html.includes('&amp;case='+linkedCaseId));
  assert.doesNotMatch(captured.html,/synthetic@example/);
  await assert.rejects(send(address,'recall',linkedCaseId),/Invalid card notice target/);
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
    // The actual reviewed multi-card payload from the preceding synthetic
    // HTTP pilot must also create exactly one generic card notice, not one
    // per medicine, without exposing its contents in the email.
    const {rows:[multi]}=await client.query("SELECT k.author_id,k.medicine,k.strength,k.instructions,k.follow_up,k.review,c.pharmacy_id FROM mano_care.cards k JOIN mano_care.cases c ON c.id=k.case_id WHERE k.review->'multiMedicine'->>'version'='multi-medicine-v1' LIMIT 1");
    assert.ok(multi,'Synthetic multi-card issuance fixture required');
    const multiCase=randomUUID();
    await client.query("INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version) VALUES($1,$2,$3,$4,'Synthetic multi notice question','care-v1')",[multiCase,child,family,multi.pharmacy_id]);
    const issueMulti=()=>client.query("INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,review,attested) VALUES($1,$2,$3,$4,$5,$6,$7,true) ON CONFLICT(case_id) DO NOTHING",[multiCase,multi.author_id,multi.medicine,multi.strength,multi.instructions,multi.follow_up,multi.review]);
    await issueMulti();await issueMulti();
    assert.deepEqual(await states(multiCase),[{kind:'card',state:'pending'}]);
    const {buildCareNotice}=await import('./care-notice-template.mjs');
    assert.ok(!JSON.stringify(buildCareNotice('card')).includes(multi.review.multiMedicine.combinedNote));
    assert.ok(!JSON.stringify(buildCareNotice('card')).includes(multi.instructions));
    // Linked reply must use the existing generic, consent-scoped notice.
    // The receipt itself must not generate a notification.
    const linkedCase=randomUUID(),reportId=randomUUID(),replyId=randomUUID();
    await makeCase(linkedCase);await issue(linkedCase);
    await client.query("INSERT INTO mano_care.followup_records(id,child_id,family_id,case_id,symptom_trend,adherence,action_level,note_text) VALUES($1,$2,$3,$4,'unchanged','as_directed','pharmacist_review','Synthetic private report body')",[reportId,child,family,linkedCase]);
    await client.query('INSERT INTO mano_care.followup_review_receipts(followup_id,reviewer_id) VALUES($1,$2)',[reportId,fixture.author_id]);
    assert.deepEqual(await states(linkedCase),[{kind:'card',state:'pending'}]);
    const linkedText='Synthetic confidential linked reply';
    const insertLinked=()=>client.query("INSERT INTO mano_care.messages(id,case_id,author_id,author_role,body,followup_id) VALUES($1,$2,$3,'pharmacist',$4,$5) ON CONFLICT DO NOTHING",[replyId,linkedCase,fixture.author_id,linkedText,reportId]);
    assert.equal((await insertLinked()).rowCount,1);
    assert.equal((await insertLinked()).rowCount,0);
    assert.deepEqual(await states(linkedCase),[{kind:'card',state:'pending'},{kind:'message',state:'pending'}]);
    const {rows:[linkedNotice]}=await client.query("SELECT event_id FROM mano_care.notice_outbox WHERE case_id=$1 AND kind='message'",[linkedCase]);
    assert.equal(linkedNotice.event_id,replyId);
    assert.ok(!JSON.stringify(buildCareNotice('message')).includes(linkedText));
    assert.ok(!JSON.stringify(buildCareNotice('message')).includes(reportId));
    await client.query('UPDATE mano_care.cases SET withdrawn_at=now() WHERE id=$1',[linkedCase]);
    assert.deepEqual(await states(linkedCase),[{kind:'card',state:'cancelled'},{kind:'message',state:'cancelled'}]);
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
  await admin.query('CREATE ROLE mano_care_notice_worker LOGIN NOINHERIT');
  await admin.query(readFileSync(new URL('notice-worker.sql',import.meta.url),'utf8'));
  await admin.query(readFileSync(new URL('notice-card-link.sql',import.meta.url),'utf8'));
  const {rows:[linkGrants]}=await admin.query("SELECT has_function_privilege('mano_care_app','mano_care.notice_card_target(uuid)','EXECUTE') AS app, has_function_privilege('mano_care_notice_worker','mano_care.notice_card_target(uuid)','EXECUTE') AS worker");
  assert.deepEqual(linkGrants,{app:false,worker:true});

  await admin.query(readFileSync(new URL('notice-email-reminders.sql',import.meta.url),'utf8'));
  const db=await admin.connect();
  try{
    await db.query('BEGIN');
    const {rows:[fixture]}=await db.query('SELECT k.author_id,c.pharmacy_id,k.review FROM mano_care.cards k JOIN mano_care.cases c ON c.id=k.case_id JOIN mano_care.pharmacies p ON p.id=c.pharmacy_id AND p.active LIMIT 1');
    assert.ok(fixture);
    const family=randomUUID(),child=randomUUID(),caseId=randomUUID(),lookup='e'.repeat(64);
    await db.query("INSERT INTO mano_care.accounts(id,label,role) VALUES($1,'Synthetic email reminder family','family')",[family]);
    await db.query("INSERT INTO mano_care.children(id,family_id,alias,age_months) VALUES($1,$2,'Synthetic child',12)",[child,family]);
    await db.query("INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version) VALUES($1,$2,$3,$4,'Synthetic reminder','care-v1')",[caseId,child,family,fixture.pharmacy_id]);
    const {rows:[clock]}=await db.query("SELECT to_char(statement_timestamp() AT TIME ZONE 'Asia/Tehran','YYYY-MM-DD') AS day,to_char(statement_timestamp() AT TIME ZONE 'Asia/Tehran','HH24:MI') AS hour,date_trunc('minute',statement_timestamp()) AS due");
    const review={...fixture.review};delete review.multiMedicine;review.reminder={version:'daily-check-v1',zone:'Asia/Tehran',startDate:clock.day,endDate:clock.day,times:[clock.hour]};
    await db.query("INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,review,attested,issued_at) VALUES($1,$2,'Synthetic medicine','Synthetic strength','Synthetic instructions','Synthetic follow-up',$3,true,$4::timestamptz-interval '1 minute')",[caseId,fixture.author_id,review,clock.due]);
    await db.query('INSERT INTO mano_care.family_email_bindings(account_id,email_lookup,email_cipher) VALUES($1,$2,$3)',[family,lookup,encryptEmail('synthetic-reminder@example.invalid',family,Buffer.alloc(32,5))]);
    await db.query("INSERT INTO mano_care.notice_verified_binding(account_id,binding_lookup,verified_at) VALUES($1,$2,$3::timestamptz-interval '1 minute')",[family,lookup,clock.due]);
    const {rows:[consent]}=await db.query("INSERT INTO mano_care.notice_email_consent(account_id,binding_lookup,granted_at) VALUES($1,$2,$3::timestamptz-interval '1 minute') RETURNING revision",[family,lookup,clock.due]);
    const count=async()=>(await db.query("SELECT count(*)::int AS n FROM mano_care.notice_outbox WHERE case_id=$1 AND kind='reminder'",[caseId])).rows[0].n;
    await db.query('SELECT mano_care.enqueue_due_email_reminders()');assert.equal(await count(),0);
    await db.query("INSERT INTO mano_care.notice_reminder_consent(account_id,consent_revision,granted_at) VALUES($1,$2,$3::timestamptz-interval '1 minute')",[family,consent.revision,clock.due]);
    assert.equal((await db.query('SELECT count(*)::int AS n FROM mano_care.sessions WHERE account_id=$1',[family])).rows[0].n,0);
    await db.query('SELECT mano_care.enqueue_due_email_reminders()');assert.equal(await count(),1);
    await db.query('SELECT mano_care.enqueue_due_email_reminders()');assert.equal(await count(),1);
    // Worker has no direct access to consent, slots or clinical data.
    assert.equal((await db.query("SELECT has_table_privilege('mano_care_notice_worker','mano_care.notice_reminder_consent','SELECT,INSERT,UPDATE,DELETE') AS allowed")).rows[0].allowed,false);
    await db.query('SET LOCAL ROLE mano_care_notice_worker');
    const {rows:[job]}=await db.query('SELECT * FROM mano_care.notice_claim()');
    assert.equal(job.kind,'reminder');assert.equal(job.family_id,family);
    assert.deepEqual(Object.keys(job).sort(),['email_cipher','email_lookup','family_id','id','kind']);
    await db.query("SELECT mano_care.notice_settle($1,'accepted')",[job.id]);
    assert.equal((await db.query('SELECT * FROM mano_care.notice_claim()')).rowCount,0);
    await db.query('RESET ROLE');
    await db.query("UPDATE mano_care.notice_email_consent SET revoked_at=clock_timestamp() WHERE account_id=$1",[family]);
    assert.equal((await db.query('SELECT count(*)::int AS n FROM mano_care.notice_reminder_consent WHERE account_id=$1',[family])).rows[0].n,0);
    await db.query('ROLLBACK');
  }finally{await db.query('ROLLBACK').catch(()=>{});db.release(true);}
  console.log('PASS: separately consented generic email reminder, independent of any active session, no replay or worker table access.');
}
