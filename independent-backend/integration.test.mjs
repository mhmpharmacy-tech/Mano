import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {createStageServer} from './server.mjs';
import {digest,databaseOptions} from './policy.mjs';
import {demoAuth} from './demo-auth.mjs';
const token=()=>randomBytes(32).toString('base64url');
test('real PostgreSQL: protected stage, parent isolation, pharmacist consent and revocation',async t=>{
  const adminUrl=new URL(process.env.MANO_TEST_ADMIN_URL||'invalid:');
  if(!['127.0.0.1','localhost'].includes(adminUrl.hostname)||adminUrl.pathname!=='/mano_stage') throw new Error('Use an empty local CI database only');
  const admin=new pg.Pool({connectionString:adminUrl.href});
  t.after(()=>admin.end());
  await admin.query("CREATE ROLE mano_stage_app LOGIN PASSWORD 'ci-synthetic-only-password'");
  await admin.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
  await admin.query(await readFile(new URL('./care-loop.sql',import.meta.url),'utf8'));
  const env={MANO_INDEPENDENT_STAGE_ENABLED:'true',MANO_STAGE_ACCESS_TOKEN:token(),
    MANO_STAGE_DATABASE_URL:'postgresql://mano_stage_app:ci-synthetic-only-password@'+adminUrl.host+'/mano_stage',
    MANO_STAGE_DB_TLS:'private-test'};
  const pool=new pg.Pool(databaseOptions(env));t.after(()=>pool.end());
  async function account(role,expired=false){
    const id=randomUUID(),secret=token();
    await admin.query('INSERT INTO mano_stage.accounts(id,role) VALUES($1,$2)',[id,role]);
    await admin.query('INSERT INTO mano_stage.sessions(token_hash,account_id,expires_at) VALUES($1,$2,$3)',
      [digest(secret),id,new Date(Date.now()+(expired?-60000:600000))]);
    return {id,secret};
  }
  const a=await account('parent'),b=await account('parent'),p=await account('pharmacist'),q=await account('pharmacist'),expired=await account('parent',true);
  const f=randomUUID(),other=randomUUID();
  for(const id of [f,other]) await admin.query('INSERT INTO mano_stage.pharmacies(id) VALUES($1)',[id]);
  await admin.query('INSERT INTO mano_stage.memberships(account_id,pharmacy_id,active) VALUES($1,$2,true),($3,$4,true)',[p.id,f,q.id,other]);
  const server=createStageServer(pool,env);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  async function call(method,path,who,body,gate=true){
    const r=await fetch(base+path,{method,headers:{...(gate?{'x-mano-stage-token':env.MANO_STAGE_ACCESS_TOKEN}:{}),
      ...(who?{authorization:'Bearer '+who.secret}:{}),...(body?{'content-type':'application/json'}:{})},
      ...(body?{body:JSON.stringify(body)}:{})});
    assert.equal(r.headers.get('cache-control'),'no-store');
    return {status:r.status,data:await r.json()};
  }
  assert.equal((await call('GET','/v1/profiles',a,undefined,false)).status,404);
  env.MANO_INDEPENDENT_STAGE_ENABLED='false';
  assert.equal((await call('GET','/v1/profiles',a)).status,404);
  env.MANO_INDEPENDENT_STAGE_ENABLED='true';
  assert.equal((await call('GET','/v1/profiles')).status,401);
  assert.equal((await call('GET','/v1/profiles',expired)).status,401);
  assert.equal((await call('POST','/v1/profiles',a,{alias:'demo-a',ageMonths:12,ownerId:b.id})).status,400);
  assert.equal((await call('POST','/v1/profiles',p,{alias:'demo-a',ageMonths:12})).status,403);
  const created=await call('POST','/v1/profiles',a,{alias:'demo-a',ageMonths:12});
  assert.equal(created.status,201);const id=created.data.id;
  const list=async who=>(await call('GET','/v1/profiles',who)).data.profiles.map(x=>x.id);
  assert.deepEqual(await list(a),[id]);assert.deepEqual(await list(b),[]);assert.deepEqual(await list(p),[]);
  assert.deepEqual((await pool.query('SELECT id FROM mano_stage.profiles')).rows,[]);
  await assert.rejects(pool.query('SELECT token_hash FROM mano_stage.sessions'),{code:'42501'});
  const scoped=await pool.connect();
  try {
    await scoped.query('BEGIN');
    await scoped.query("SELECT set_config('mano_stage.session_digest',$1,true)",[digest(b.secret)]);
    assert.deepEqual((await scoped.query('SELECT id FROM mano_stage.profiles')).rows,[]);
    await scoped.query('ROLLBACK');
  } finally {scoped.release();}
  await admin.query('INSERT INTO mano_stage.demo_identity(handle,account_id) VALUES($1,$2)',['demo-auth',b.id]);
  const deliveries=[];
  const auth=demoAuth(pool,{...env,MANO_STAGE_DEMO_AUTH_ENABLED:'true',MANO_STAGE_OTP_KEY:token()},async msg=>{deliveries.push(msg);});
  assert.equal(demoAuth(pool,env,()=>{}),null);
  await auth.issue('demo-missing');assert.equal(deliveries.length,0);
  const challenge=await auth.issue('demo-auth');assert.equal(deliveries.length,1);
  assert.deepEqual(Object.keys(challenge),['challengeId']);
  await auth.issue('demo-auth');assert.equal(deliveries.length,1);
  const code=deliveries[0].code,wrong=code==='000000'?'000001':'000000';
  assert.equal(await auth.verify(challenge.challengeId,wrong),null);
  const newSession=await auth.verify(challenge.challengeId,code);assert.ok(newSession.token);
  assert.equal(await auth.verify(challenge.challengeId,code),null);
  const signed={secret:newSession.token};
  assert.equal((await call('GET','/v1/profiles',signed)).status,200);
  assert.equal((await call('POST','/v1/session/logout',signed)).status,200);
  assert.equal((await call('GET','/v1/profiles',signed)).status,401);
  await admin.query("UPDATE mano_stage.demo_challenge SET issued_at=now()-interval '2 minutes' WHERE handle='demo-auth'");
  const second=await auth.issue('demo-auth');
  const wrong2=deliveries[1].code==='000000'?'000001':'000000';
  for(let i=0;i<5;i++)assert.equal(await auth.verify(second.challengeId,wrong2),null);
  assert.equal(await auth.verify(second.challengeId,deliveries[1].code),null);
  const path='/v1/profiles/'+id+'/shares',consent={pharmacyId:f,consent:'synthetic-v1'};
  assert.equal((await call('POST',path,b,consent)).status,404);
  assert.equal((await call('POST',path,p,consent)).status,403);
  assert.equal((await call('POST',path,a,consent)).status,200);
  assert.deepEqual(await list(p),[id]);assert.deepEqual(await list(q),[]);
  // Care loop remains separately disabled unless explicitly enabled.
  const care='/v1/profiles/'+id+'/care-cards';
  const draft={pharmacyId:f,template:'demo-care-v1'};
  assert.equal((await call('GET',care,a)).status,404);
  env.MANO_STAGE_CARE_ENABLED='true';
  assert.equal((await call('GET',care,b)).status,404);
  assert.equal((await call('POST',care,a,draft)).status,403);
  assert.equal((await call('POST',care,q,draft)).status,404);
  assert.equal((await call('POST',care,p,{...draft,note:'not allowed'})).status,400);
  const card=await call('POST',care,p,draft);
  assert.equal(card.status,201);
  const cid=card.data.id, state=care+'/'+cid+'/state';
  assert.equal((await call('GET',care,a)).data.cards[0].state,'issued');
  assert.equal((await call('POST',state,a,{state:'closed'})).status,404);
  assert.equal((await call('POST',state,p,{state:'acknowledged'})).status,404);
  assert.equal((await call('POST',state,b,{state:'acknowledged'})).status,404);
  assert.equal((await call('POST',state,a,{state:'acknowledged'})).status,200);
  assert.equal((await call('POST',state,a,{state:'acknowledged'})).status,404);
  assert.equal((await call('POST',state,a,{state:'followup_requested'})).status,200);
  // Even if the other pharmacy has consent to this child, it cannot access this card.
  await admin.query("INSERT INTO mano_stage.shares(profile_id,pharmacy_id,consent_version) VALUES($1,$2,'synthetic-v1')",[id,other]);
  assert.deepEqual((await call('GET',care,q)).data.cards,[]);
  assert.equal((await call('POST',state,q,{state:'closed'})).status,404);
  await admin.query('UPDATE mano_stage.shares SET revoked_at=now() WHERE profile_id=$1 AND pharmacy_id=$2',[id,other]);
  assert.equal((await call('POST',state,p,{state:'closed'})).status,200);
  assert.equal((await call('GET',care,a)).data.cards[0].state,'closed');
  assert.deepEqual((await admin.query('SELECT state FROM mano_stage.care_events WHERE card_id=$1 ORDER BY id',[cid])).rows.map(r=>r.state),['issued','acknowledged','followup_requested','closed']);
  await assert.rejects(pool.query('SELECT * FROM mano_stage.care_cards'),{code:'42501'});
  await assert.rejects(pool.query('SELECT * FROM mano_stage.care_events'),{code:'42501'});
  await admin.query('UPDATE mano_stage.memberships SET active=false WHERE account_id=$1',[p.id]);
  assert.deepEqual(await list(p),[]);
  await admin.query('UPDATE mano_stage.memberships SET active=true WHERE account_id=$1',[p.id]);
  assert.equal((await call('DELETE',path+'/'+f,b)).status,404);
  assert.equal((await call('DELETE',path+'/'+f,a)).status,200);
  assert.deepEqual(await list(p),[]);
  assert.equal((await call('GET',care,p)).status,404);
  assert.equal((await call('POST',care,p,draft)).status,404);
  assert.equal((await call('GET',care,a)).data.cards[0].state,'closed');
  await admin.query('UPDATE mano_stage.sessions SET revoked_at=now() WHERE account_id=$1',[a.id]);
  assert.equal((await call('GET','/v1/profiles',a)).status,401);
  await assert.rejects(pool.query('UPDATE mano_stage.accounts SET role=\'pharmacist\' WHERE id=$1',[b.id]),{code:'42501'});
  await assert.rejects(pool.query('DELETE FROM mano_stage.profiles WHERE id=$1',[id]),{code:'42501'});
  await assert.rejects(pool.query('SELECT * FROM mano_stage.audit_events'),{code:'42501'});
  const events=(await admin.query('SELECT actor_id,action FROM mano_stage.audit_events')).rows;
  assert.equal(events.filter(e=>e.action==='profile.create').length,1);
  assert.equal(events.filter(e=>e.action==='share.grant').length,1);
  assert.equal(events.filter(e=>e.action==='share.revoke').length,1);
  assert.ok(events.some(e=>e.actor_id===b.id&&e.action==='session.logout'));
  // Mandatory in the dedicated cross-platform CI, never on a real patient database.
  if(process.env.MANO_CROSS_PLATFORM_REQUIRED==='true'){
    const {IndependentStageClient}=await import('../src/online/independentStageClient.ts');
    const transport=async req=>{
      assert.ok(req.path.startsWith('/internal/mano/v1/'));
      const response=await fetch(base+req.path.replace(/^\/internal\/mano/,''),{
        method:req.method,redirect:'error',signal:req.signal,
        headers:{'x-mano-stage-token':env.MANO_STAGE_ACCESS_TOKEN,authorization:'Bearer '+req.bearer,
          ...(req.body?{'content-type':'application/json'}:{})},
        ...(req.body?{body:JSON.stringify(req.body)}:{})});
      return {status:response.status,data:await response.json()};
    };
    const parent=await account('parent'),otherParent=await account('parent'),staff=await account('pharmacist');
    await admin.query('INSERT INTO mano_stage.memberships(account_id,pharmacy_id,active) VALUES($1,$2,true)',[staff.id,f]);
    const ap=new IndependentStageClient(true,transport),bp=new IndependentStageClient(true,transport),sp=new IndependentStageClient(true,transport);
    ap.setSession(parent.secret);bp.setSession(otherParent.secret);sp.setSession(staff.secret);
    const profile=await ap.create('demo-web-contract',24);
    assert.ok((await ap.list()).some(row=>row.id===profile));
    assert.ok(!(await bp.list()).some(row=>row.id===profile));
    await ap.grant(profile,f,true);
    const cardId=await sp.issueCare(profile,f,true);
    await assert.rejects(bp.listCare(profile));
    await ap.transitionCare(profile,cardId,'acknowledged');
    await ap.transitionCare(profile,cardId,'followup_requested');
    await sp.transitionCare(profile,cardId,'closed');
    assert.ok((await ap.listCare(profile)).some(row=>row.id===cardId&&row.state==='closed'));
    await ap.revoke(profile,f);await assert.rejects(sp.listCare(profile));
    await ap.logout();await bp.logout();await sp.logout();
    const ka=await account('parent'),kb=await account('parent'),kp=await account('pharmacist');
    await admin.query('INSERT INTO mano_stage.memberships(account_id,pharmacy_id,active) VALUES($1,$2,true)',[kp.id,f]);
    const {spawn}=await import('node:child_process');
    const child=spawn('gradle',['-p','../android-integration-test','test','--no-daemon','--rerun-tasks'],{
      stdio:'inherit',env:{...process.env,MANO_KOTLIN_HTTP_REQUIRED:'true',MANO_KOTLIN_HTTP_BASE:base,
        MANO_KOTLIN_HTTP_GATE:env.MANO_STAGE_ACCESS_TOKEN,MANO_KOTLIN_HTTP_PARENT:ka.secret,
        MANO_KOTLIN_HTTP_OTHER:kb.secret,MANO_KOTLIN_HTTP_PHARMACIST:kp.secret,MANO_KOTLIN_HTTP_PHARMACY:f}
    });
    const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});
    assert.equal(code,0,'Kotlin unit and HTTP lifecycle tests');
    const revoked=await admin.query('SELECT count(*)::int AS n FROM mano_stage.sessions WHERE account_id=ANY($1::uuid[]) AND revoked_at IS NOT NULL',[[ka.id,kb.id,kp.id]]);
    assert.equal(revoked.rows[0].n,3);
  }
});
