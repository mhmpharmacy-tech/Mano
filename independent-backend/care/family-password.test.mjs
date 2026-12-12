// Disposable PostgreSQL only. No real emails, provider credentials or patient data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { X509Certificate,createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { once } from 'node:events';
import pg from 'pg';
import { createFamilyAuth } from './family-auth.mjs';
import { issueFamilyPasswordAccount } from './family-operator.mjs';
import { operate } from './operator.mjs';
import { careApp } from './host.mjs';
import { digest } from '../policy.mjs';

const env=process.env;
if(env.MANO_CARE_TEST_DISPOSABLE!=='true')throw Error('Disposable database required');
for(const value of [env.MANO_CARE_OPERATOR_URL,env.MANO_CARE_DATABASE_URL]){
  const url=new URL(value);
  if(!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/mano_care')throw Error('Local disposable database required');
}
const ssl=env.MANO_CARE_DB_CA_FILE?{rejectUnauthorized:true,ca:readFileSync(env.MANO_CARE_DB_CA_FILE,'utf8')}:false;
const admin=new pg.Pool({connectionString:env.MANO_CARE_OPERATOR_URL,ssl});
const pool=new pg.Pool({connectionString:env.MANO_CARE_DATABASE_URL,ssl});
const authEnv={MANO_CARE_FAMILY_PASSWORD_ENABLED:'true',MANO_CARE_FAMILY_AUTH_KEY:'ab'.repeat(32)};
const password='Synthetic family test passphrase 2026';
const messages=[];
let failure=false;
const mail=async(email,code,invitation)=>{if(failure)throw Error('Synthetic provider failure');messages.push({email,code,invitation});};
const disable=id=>operate(admin,'disable',{accountId:id});
let server,browser,tlsServer;
try{
  await admin.query(readFileSync(new URL('family-password.sql',import.meta.url),'utf8'));
  const installationSql=readFileSync(new URL('installation-audit.sql',import.meta.url),'utf8');
  const installation=(await admin.query(installationSql)).rows;
  assert.equal(installation.length,19);assert.ok(installation.every(row=>row.passed));
  const auditClient=await admin.connect();
  try{
    await auditClient.query('BEGIN');
    await auditClient.query('CREATE TABLE mano_care.unexpected_auth_table(id integer)');
    assert.equal((await auditClient.query(installationSql)).rows.find(row=>row.check_name==='03_exact_tables').passed,false);
    await auditClient.query('ROLLBACK');
    await auditClient.query('BEGIN');
    await auditClient.query('ALTER TABLE mano_care.family_passwords RENAME TO missing_password_migration');
    assert.equal((await auditClient.query(installationSql)).rows.find(row=>row.check_name==='03_exact_tables').passed,false);
    await auditClient.query('ROLLBACK');
  }finally{await auditClient.query('ROLLBACK');auditClient.release();}
  assert.equal(await createFamilyAuth(pool,{}),null);
  await assert.rejects(createFamilyAuth(admin,authEnv,mail)); // Owner may not serve as runtime.
  const auth=await createFamilyAuth(pool,authEnv,mail);
  const issued=await issueFamilyPasswordAccount(admin,{label:'demo-password-family',email:'family@example.com'},authEnv,disable,mail);
  const invitation=messages.pop().code;
  const {rows:[stored]}=await admin.query('SELECT * FROM mano_care.family_email_bindings WHERE account_id=$1',[issued.accountId]);
  assert.ok(!JSON.stringify(stored).includes('family@example.com'));
  await assert.rejects(pool.query("UPDATE mano_care.family_email_bindings SET email_lookup=$1",['00'.repeat(32)]));
  await assert.rejects(pool.query("UPDATE mano_care.accounts SET role='pharmacist' WHERE id=$1",[issued.accountId]));
  await auth.enroll(invitation,password);
  await assert.rejects(auth.enroll(invitation,password),{code:'AUTH_FAILED'});
  await assert.rejects(auth.begin('family@example.com','Wrong synthetic password value'),{code:'AUTH_FAILED'});
  await assert.rejects(auth.begin('absent@example.com',password),{code:'AUTH_FAILED'});
  const wrong=await auth.begin('family@example.com',password),firstCode=messages.pop().code;
  assert.ok(!JSON.stringify(wrong).includes(firstCode));
  await assert.rejects(auth.begin('family@example.com',password),{code:'RATE_LIMIT'});
  const wrongCode=firstCode==='00000000'?'11111111':'00000000';
  for(let i=0;i<5;i++)await assert.rejects(auth.finish(wrong.flow,wrongCode,''),{code:'AUTH_FAILED'});
  await assert.rejects(auth.finish(wrong.flow,firstCode,''),{code:'AUTH_FAILED'});
  const reset=()=>admin.query('UPDATE mano_care.family_auth_limits SET attempts=0,last_sent=NULL,window_at=now() WHERE account_id=$1',[issued.accountId]);
  await reset();
  const expired=await auth.begin('family@example.com',password),expiredCode=messages.pop().code;
  await admin.query("UPDATE mano_care.family_login_challenges SET expires_at=now()-interval '1 minute'");
  await assert.rejects(auth.finish(expired.flow,expiredCode,''),{code:'AUTH_FAILED'});
  await reset();failure=true;
  await assert.rejects(auth.begin('family@example.com',password),{code:'EMAIL_UNAVAILABLE'});
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.family_login_challenges')).rows[0].n,0);
  failure=false;await reset();
  const good=await auth.begin('family@example.com',password),goodCode=messages.pop().code;
  const concurrent=await Promise.allSettled([auth.finish(good.flow,goodCode,''),auth.finish(good.flow,goodCode,'')]);
  assert.equal(concurrent.filter(r=>r.status==='fulfilled').length,1);
  const session=concurrent.find(r=>r.status==='fulfilled').value;
  await reset();
  const rotated=await auth.begin('family@example.com',password),rotatedCode=messages.pop().code;
  const newSession=await auth.finish(rotated.flow,rotatedCode,session);
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.sessions WHERE digest=$1',[digest(session)])).rows[0].n,0);
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.sessions WHERE digest=$1',[digest(newSession)])).rows[0].n,1);
  await admin.query('UPDATE mano_care.family_auth_limits SET attempts=10,window_at=now() WHERE account_id=$1',[issued.accountId]);
  await assert.rejects(auth.begin('family@example.com',password),{code:'RATE_LIMIT'});
  await reset();
  const beforeRecovery=await auth.begin('family@example.com',password),oldCode=messages.pop().code;
  await operate(admin,'recover',{accountId:issued.accountId,identityRechecked:true});
  await assert.rejects(auth.finish(beforeRecovery.flow,oldCode,''),{code:'AUTH_FAILED'});
  await assert.rejects(auth.begin('family@example.com',password),{code:'AUTH_FAILED'});
  // Invitation delivery failure leaves a disabled account; no viable credential survives.
  failure=true;
  await assert.rejects(issueFamilyPasswordAccount(admin,{label:'demo-failed-mail',email:'failed@example.com'},authEnv,disable,mail));
  assert.equal((await admin.query("SELECT active FROM mano_care.accounts WHERE label='demo-failed-mail'")).rows[0].active,false);
  failure=false;
  const pharmacy=await operate(admin,'pharmacy',{name:'Synthetic password role test'});
  const staff=await operate(admin,'pharmacist',{label:'demo-staff',pharmacyId:pharmacy.id,verificationRef:'SYNTHETIC-TEST'});
  await assert.rejects(auth.enroll(staff.invitation,password),{code:'AUTH_FAILED'});
  const family=await issueFamilyPasswordAccount(admin,{label:'demo-http-family',email:'http@example.com'},authEnv,disable,mail);
  const familyInvite=messages.pop().code;
  await auth.enroll(familyInvite,password);
  server=http.createServer(careApp(pool,new URL('https://manokid.com'),new URL('../../dist',import.meta.url).pathname,auth));
  server.listen(0,'127.0.0.1');await once(server,'listening');
  async function request(path,body,cookie='',origin='https://manokid.com'){
    return new Promise((resolve,reject)=>{
      const req=http.request({hostname:'127.0.0.1',port:server.address().port,path:'/api/care/'+path,method:body?'POST':'GET',
        headers:{host:'manokid.com',origin,'x-mano-care':'1','content-type':'application/json',cookie}},res=>{
        let text='';res.on('data',chunk=>text+=chunk);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:JSON.parse(text)}));
      });req.on('error',reject);req.end(body?JSON.stringify(body):undefined);
    });
  }
  assert.equal((await request('auth/family/options')).body.enabled,true);
  assert.equal((await request('auth/family/begin',{email:'http@example.com',password},'','https://evil.invalid')).status,403);
  assert.equal((await request('auth/family/begin',{email:'http@example.com',password,role:'pharmacist'})).status,400);
  const begun=await request('auth/family/begin',{email:'http@example.com',password});
  assert.equal(begun.status,200);assert.deepEqual(begun.body,{expiresIn:600});
  const flowCookie=begun.headers['set-cookie'][0];
  for(const flag of ['__Host-mano-family-flow=','Secure','HttpOnly','SameSite=Strict','Path=/'])assert.ok(flowCookie.includes(flag));
  const code=messages.pop().code;
  assert.equal((await request('auth/family/finish',{code})).status,401);
  const complete=await request('auth/family/finish',{code},flowCookie.split(';')[0]);
  assert.equal(complete.status,200);
  const sessionCookie=complete.headers['set-cookie'].find(c=>c.startsWith('__Host-mano-care='));
  assert.ok(sessionCookie.includes('HttpOnly'));
  assert.equal((await request('session',undefined,sessionCookie.split(';')[0])).body.role,'family');
  await disable(family.accountId);
  assert.equal((await request('session',undefined,sessionCookie.split(';')[0])).status,401);
  if(env.MANO_CARE_TLS_CERT_FILE && env.MANO_CARE_TLS_KEY_FILE){
    const demo=await issueFamilyPasswordAccount(admin,{label:'demo-browser-family',email:'browser@example.com'},authEnv,disable,mail);
    const invitation=messages.pop().code;
    const cert=readFileSync(env.MANO_CARE_TLS_CERT_FILE),key=readFileSync(env.MANO_CARE_TLS_KEY_FILE);
    tlsServer=https.createServer({cert,key});
    tlsServer.listen(0,'127.0.0.1');await once(tlsServer,'listening');
    const site=new URL('https://localhost:'+tlsServer.address().port);
    tlsServer.on('request',careApp(pool,site,new URL('../../dist',import.meta.url).pathname,auth));
    const pin=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
    browser=await chromium.launch({executablePath:env.MANO_CHROMIUM,args:['--ignore-certificate-errors-spki-list='+pin]});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(site.origin+'/?autostart=1#/my-child');
    const form=page.getByTestId('family-email-login');
    await form.waitFor();
    await form.getByRole('button',{name:'دعوت‌نامه دارم؛ انتخاب رمز',exact:true}).click();
    await form.getByLabel('کد فعال‌سازی ایمیلی',{exact:true}).fill(invitation);
    await form.getByLabel('رمز جدید خانواده',{exact:true}).fill(password);
    await form.getByLabel('تکرار رمز',{exact:true}).fill(password);
    await form.getByRole('button',{name:'ثبت رمز خانواده',exact:true}).click();
    await form.getByLabel('ایمیل خانواده',{exact:true}).waitFor();
    await form.getByLabel('ایمیل خانواده',{exact:true}).fill('browser@example.com');
    await form.getByLabel('رمز خانواده',{exact:true}).fill(password);
    await form.getByRole('button',{name:'دریافت کد ورود',exact:true}).click();
    await form.getByLabel('کد ورود',{exact:true}).waitFor();
    const emailCode=messages.pop().code;
    await form.getByLabel('کد ورود',{exact:true}).fill(emailCode);
    await form.getByRole('button',{name:'تأیید کد و ورود',exact:true}).click();
    await page.getByTestId('private-child-create-form').waitFor();
    const cookies=await page.context().cookies();
    assert.ok(cookies.some(c=>c.name==='__Host-mano-care'&&c.httpOnly&&c.secure&&c.sameSite==='Strict'));
    assert.ok(!cookies.some(c=>c.name==='__Host-mano-family-flow'));
    const storage=await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage}));
    assert.ok(!storage.includes(password)&&!storage.includes(emailCode)&&!storage.includes('browser@example.com'));
    assert.equal(await page.locator('[data-testid=family-email-login]').count(),0);
    await disable(demo.accountId);
    console.log('PASS: mobile Chromium family invitation -> password selection -> email code -> existing family workspace, without Passkey; credentials absent from browser storage.');
  }else if(env.GITHUB_ACTIONS==='true')throw Error('Browser TLS fixture required in CI');
  console.log('PASS: family enrollment, hashing/encryption, persistent throttles, expiry, five-attempt lock, one-use concurrency, session rotation, recovery/disable, role isolation and same-origin secure-cookie HTTP boundaries. No email sent.');
}finally{
  if(browser)await browser.close();
  if(tlsServer)await new Promise(resolve=>tlsServer.close(resolve));
  if(server)await new Promise(resolve=>server.close(resolve));
  await Promise.all([admin.end(),pool.end()]);
}
