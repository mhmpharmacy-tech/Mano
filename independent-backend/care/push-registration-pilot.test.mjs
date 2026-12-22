import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes, randomUUID, createHash, createECDH } from 'node:crypto';
import { once } from 'node:events';
import https from 'node:https';
import { careApp } from './host.mjs';
import { operate } from './operator.mjs';
import { openPushSubscription } from './push-subscription.mjs';

export async function testPushRegistration(admin,pool,defaultSite,env){
  assert.equal(env.MANO_CARE_TEST_DISPOSABLE,'true');
  await admin.query(readFileSync(new URL('notice-push-devices.sql',import.meta.url),'utf8'));
  const {rows:[privileges]}=await pool.query("SELECT has_table_privilege(current_user,'mano_care.notice_push_devices','SELECT,INSERT,UPDATE,DELETE') AS allowed");
  assert.equal(privileges.allowed,false);
  const family=await operate(admin,'family',{label:'Synthetic push family'});
  const other=await operate(admin,'family',{label:'Synthetic other push family'});
  const pharmacy=await operate(admin,'pharmacy',{name:'Synthetic push pharmacy'});
  const staff=await operate(admin,'pharmacist',{label:'Synthetic push pharmacist',pharmacyId:pharmacy.id,verificationRef:'TEST-ONLY'});
  async function session(account){
    const token=randomBytes(32).toString('base64url');
    const digest=createHash('sha256').update(token).digest('hex');
    const {rows:[row]}=await admin.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2) RETURNING context',[digest,account.accountId]);
    return {token,digest,context:row.context};
  }
  const f=await session(family),o=await session(other),s=await session(staff);
  const ec=createECDH('prime256v1');ec.generateKeys();
  const pushPublicKey=ec.getPublicKey().toString('base64url'),pushKey=randomBytes(32);
  const ca=readFileSync(env.MANO_CARE_DB_CA_FILE);
  const server=https.createServer({cert:readFileSync(env.MANO_CARE_TLS_CERT_FILE),key:readFileSync(env.MANO_CARE_TLS_KEY_FILE)});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const site=new URL('https://localhost:'+server.address().port);
  server.on('request',careApp(pool,site,new URL('../../dist',import.meta.url).pathname,null,null,null,{pushRegistrationEnabled:true,pushKey,pushPublicKey}));
  function request(origin,actor,path,body){
    return new Promise((resolve,reject)=>{
      const data=body===undefined?undefined:JSON.stringify(body);
      const req=https.request(new URL('/api/care/'+path,origin),{
        family:4,ca,agent:false,method:data===undefined?'GET':'POST',
        headers:{'x-mano-care':'1','x-mano-context':actor.context,cookie:'__Host-mano-care='+actor.token,
          ...(data===undefined?{}:{origin:origin.origin,'content-type':'application/json','content-length':Buffer.byteLength(data)})}
      },res=>{
        const chunks=[];res.on('data',c=>chunks.push(c));res.on('error',reject);
        res.on('end',()=>{try{resolve({status:res.statusCode,data:JSON.parse(Buffer.concat(chunks).toString('utf8'))});}catch(e){reject(e);}});
      });
      req.setTimeout(15000,()=>req.destroy(Error('Synthetic care request timed out')));
      req.on('error',reject);req.end(data);
    });
  }
  try{
    const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic-pilot',keys:{p256dh:pushPublicKey,auth:randomBytes(16).toString('base64url')},consent:true};
    assert.deepEqual((await request(defaultSite,f,'push-device')).data,{registered:false,registrationEnabled:false,deliveryEnabled:false});
    assert.equal((await request(defaultSite,f,'push-device',subscription)).status,404);
    assert.equal((await request(site,s,'push-device',subscription)).status,403);
    assert.equal((await request(site,f,'push-device',{...subscription,consent:false})).status,400);
    assert.deepEqual((await request(site,f,'workspace')).data.pushDevice,{registered:false,registrationEnabled:true,deliveryEnabled:false,publicKey:pushPublicKey});
    assert.deepEqual((await request(site,f,'push-device',subscription)).data,{registered:true,deliveryEnabled:false});
    const {rows:[sealed]}=await admin.query('SELECT session_digest,subscription_cipher FROM mano_care.notice_push_devices WHERE session_digest=$1',[f.digest]);
    assert.equal(openPushSubscription(sealed.subscription_cipher,f.digest,pushKey).endpoint,subscription.endpoint);
    assert.ok(!sealed.subscription_cipher.includes(subscription.endpoint));
    assert.equal((await request(site,o,'push-device',subscription)).status,409);
    assert.equal((await request(site,o,'push-device')).data.registered,false);
    await admin.query(readFileSync(new URL('notice-push-outbox.sql',import.meta.url),'utf8'));
    const {rows:[access]}=await pool.query("SELECT has_table_privilege(current_user,'mano_care.notice_push_outbox','SELECT,INSERT,UPDATE,DELETE') AS queue,has_table_privilege(current_user,'mano_care.eligible_push_notices','SELECT') AS eligible,has_function_privilege(current_user,'mano_care.enqueue_push_notice()','EXECUTE') AS trigger");
    assert.deepEqual(access,{queue:false,eligible:false,trigger:false});
    await admin.query('CREATE ROLE mano_care_push_worker LOGIN NOINHERIT');
    await admin.query(readFileSync(new URL('notice-push-worker.sql',import.meta.url),'utf8'));
    const {rows:[workerAccess]}=await admin.query("SELECT has_table_privilege('mano_care_push_worker','mano_care.notice_push_outbox','SELECT,INSERT,UPDATE,DELETE') AS queue,has_table_privilege('mano_care_push_worker','mano_care.notice_push_devices','SELECT') AS devices,has_table_privilege('mano_care_push_worker','mano_care.cards','SELECT') AS cards,has_function_privilege('mano_care_app','mano_care.push_claim()','EXECUTE') AS runtime,has_function_privilege('mano_care_push_worker','mano_care.push_claim()','EXECUTE') AS claim");
    assert.deepEqual(workerAccess,{queue:false,devices:false,cards:false,runtime:false,claim:true});
    const client=await admin.connect();
    try{
      await client.query('BEGIN');
      const {rows:[fixture]}=await client.query('SELECT review FROM mano_care.cards LIMIT 1');
      assert.ok(fixture);
      const child=randomUUID(),case1=randomUUID(),case2=randomUUID(),case3=randomUUID();
      await client.query("INSERT INTO mano_care.children(id,family_id,alias,age_months) VALUES($1,$2,'Synthetic child',12)",[child,family.accountId]);
      const makeCase=async id=>client.query("INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version) VALUES($1,$2,$3,$4,'Synthetic question','care-v1')",[id,child,family.accountId,pharmacy.id]);
      const issue=async id=>client.query("INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,review,attested) VALUES($1,$2,'Synthetic medicine','Synthetic strength','Synthetic instruction','Synthetic follow-up',$3,true) ON CONFLICT(case_id) DO NOTHING",[id,staff.accountId,fixture.review]);
      const queue=async id=>(await client.query('SELECT session_digest,kind FROM mano_care.eligible_push_notices WHERE case_id=$1 ORDER BY kind',[id])).rows;
      await makeCase(case1);await issue(case1);await issue(case1);
      assert.deepEqual(await queue(case1),[{session_digest:f.digest,kind:'card'}]);
      await client.query("INSERT INTO mano_care.messages(id,case_id,author_id,author_role,body) VALUES($1,$2,$3,'family','Synthetic family message')",[randomUUID(),case1,family.accountId]);
      assert.equal((await queue(case1)).length,1);
      await client.query("INSERT INTO mano_care.messages(id,case_id,author_id,author_role,body) VALUES($1,$2,$3,'pharmacist','Synthetic staff message')",[randomUUID(),case1,staff.accountId]);
      assert.equal((await queue(case1)).length,2);
      await client.query("INSERT INTO mano_care.card_recalls(case_id,author_id,reason) VALUES($1,$2,'Synthetic recall')",[case1,staff.accountId]);
      assert.deepEqual(await queue(case1),[{session_digest:f.digest,kind:'recall'}]);
      await makeCase(case2);await issue(case2);
      await client.query('UPDATE mano_care.cases SET withdrawn_at=now() WHERE id=$1',[case2]);
      assert.deepEqual(await queue(case2),[]);
      await makeCase(case3);await issue(case3);
      await client.query("UPDATE mano_care.sessions SET last_seen=now()-interval '31 minutes' WHERE digest=$1",[f.digest]);
      assert.deepEqual(await queue(case3),[]);
      await client.query('UPDATE mano_care.sessions SET last_seen=now() WHERE digest=$1',[f.digest]);
      await client.query("UPDATE mano_care.notice_push_outbox SET created_at=now()-interval '20 minutes',expires_at=now()-interval '10 minutes' WHERE case_id=$1",[case3]);
      assert.deepEqual(await queue(case3),[]);
      await client.query('UPDATE mano_care.notice_push_devices SET consent_at=now() WHERE session_digest=$1',[f.digest]);
      assert.equal((await client.query('SELECT count(*)::int AS n FROM mano_care.notice_push_outbox WHERE session_digest=$1',[f.digest])).rows[0].n,0);
      const case4=randomUUID();
      await makeCase(case4);await issue(case4);
      await client.query('SET LOCAL ROLE mano_care_push_worker');
      const {rows:claimed}=await client.query('SELECT * FROM mano_care.push_claim()');
      assert.equal(claimed.length,1);
      assert.deepEqual(Object.keys(claimed[0]).sort(),['endpoint_digest','session_digest','subscription_cipher','valid_until']);
      assert.equal(claimed[0].session_digest,f.digest);
      assert.equal(openPushSubscription(claimed[0].subscription_cipher,f.digest,pushKey).endpoint,subscription.endpoint);
      assert.equal((await client.query('SELECT * FROM mano_care.push_claim()')).rowCount,0);
      await client.query('RESET ROLE');
      assert.deepEqual(await queue(case4),[]);
      await client.query('ROLLBACK');
      console.log('PASS: push queue authorization, event deduplication, recall/withdrawal, expiration and renewed consent; no delivery.');
    }finally{await client.query('ROLLBACK').catch(()=>{});client.release(true);}
    await admin.query(readFileSync(new URL('notice-push-reminders.sql',import.meta.url),'utf8'));
    assert.equal((await request(site,s,'push-device',{reminders:true})).status,403);
    assert.equal((await request(site,f,'push-device')).data.reminderEnabled,false);
    assert.deepEqual((await request(site,f,'push-device',{reminders:true})).data,{reminderEnabled:true,deliveryEnabled:false});
    assert.equal((await request(site,f,'workspace')).data.pushDevice.reminderEnabled,true);
    assert.deepEqual((await request(site,f,'push-device',{reminders:false})).data,{reminderEnabled:false,deliveryEnabled:false});
    const reminderClient=await admin.connect();
    try{
      await reminderClient.query('BEGIN');
      const plan={version:'daily-check-v1',zone:'Asia/Tehran',startDate:'2026-12-16',endDate:'2026-12-17',times:['08:00','12:00']};
      const slots=async p=>(await reminderClient.query("SELECT mano_care.push_due_slots($1,'2026-12-16T04:00:00Z','2026-12-16T04:35:00Z') AS due",[p])).rows;
      assert.equal((await slots(plan))[0].due.toISOString(),'2026-12-16T04:30:00.000Z');
      for(const invalid of [{...plan,times:['08:00','08:00']},{...plan,times:['25:00']},{...plan,startDate:'2026-02-30'},{...plan,zone:'UTC'},{...plan,startDate:'2026-11-01'},{}])assert.equal((await slots(invalid)).length,0);
      const {rows:[clock]}=await reminderClient.query("SELECT to_char(statement_timestamp() AT TIME ZONE 'Asia/Tehran','YYYY-MM-DD') AS day,to_char(statement_timestamp() AT TIME ZONE 'Asia/Tehran','HH24:MI') AS hour,date_trunc('minute',statement_timestamp()) AS due");
      const {rows:[fixture]}=await reminderClient.query('SELECT review FROM mano_care.cards LIMIT 1');
      assert.ok(fixture);
      const child=randomUUID(),caseId=randomUUID();
      await reminderClient.query("INSERT INTO mano_care.children(id,family_id,alias,age_months) VALUES($1,$2,'Synthetic reminder child',12)",[child,family.accountId]);
      await reminderClient.query("INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version) VALUES($1,$2,$3,$4,'Synthetic reminder','care-v1')",[caseId,child,family.accountId,pharmacy.id]);
      const review={...fixture.review};delete review.multiMedicine;review.reminder={...plan,startDate:clock.day,endDate:clock.day,times:[clock.hour]};
      await reminderClient.query("INSERT INTO mano_care.cards(case_id,author_id,medicine,strength,instructions,follow_up,review,attested,issued_at) VALUES($1,$2,'Synthetic medicine','Synthetic strength','Synthetic instruction','Synthetic follow-up',$3,true,$4::timestamptz-interval '1 minute')",[caseId,staff.accountId,review,clock.due]);
      await reminderClient.query("UPDATE mano_care.notice_push_devices SET consent_at=$2::timestamptz-interval '2 minutes' WHERE session_digest=$1",[f.digest,clock.due]);
      const count=async()=>(await reminderClient.query("SELECT count(*)::int AS n FROM mano_care.notice_push_outbox WHERE case_id=$1 AND kind='reminder'",[caseId])).rows[0].n;
      await reminderClient.query('SELECT mano_care.enqueue_due_push_reminders()');assert.equal(await count(),0);
      await reminderClient.query("INSERT INTO mano_care.push_reminder_consent(session_digest,consent_at) VALUES($1,$2::timestamptz-interval '1 minute')",[f.digest,clock.due]);
      await reminderClient.query('SELECT mano_care.enqueue_due_push_reminders()');assert.equal(await count(),1);
      await reminderClient.query("DELETE FROM mano_care.notice_push_outbox WHERE case_id=$1 AND kind='reminder'",[caseId]);
      await reminderClient.query('SELECT mano_care.enqueue_due_push_reminders()');assert.equal(await count(),0);
      await reminderClient.query('ROLLBACK');
    }finally{await reminderClient.query('ROLLBACK').catch(()=>{});reminderClient.release();}
    console.log('PASS: separately opted-in explicit Tehran reminder windows, malformed plan rejection and no replay.');
    assert.equal((await request(site,o,'push-device',{enabled:false})).status,200);
    assert.equal((await request(site,f,'push-device')).data.registered,true);
    assert.equal((await request(site,f,'push-device',{enabled:false})).status,200);
    assert.equal((await request(site,f,'push-device')).data.registered,false);
    assert.equal((await request(site,f,'push-device',subscription)).status,200);
    assert.equal((await request(site,f,'logout',{})).status,200);
    assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.notice_push_devices WHERE session_digest=$1',[f.digest])).rows[0].n,0);
    assert.equal((await request(site,f,'push-device')).status,401);
    console.log('PASS: private push device registration, consent, encryption, cross-session isolation and logout cascade; no delivery.');
  }finally{await new Promise(resolve=>server.close(resolve));}
}
