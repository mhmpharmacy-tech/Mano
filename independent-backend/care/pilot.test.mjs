import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { X509Certificate,createHash,randomBytes } from 'node:crypto';
import https from 'node:https';
import http from 'node:http';
import { chromium } from 'playwright';
import { careApp } from './host.mjs';
import { connectionPreflight, checkedOrigin, probeCare } from './connection-preflight.mjs';
import { connectDatabase,verifyDatabase,verifyOperatorDatabase,transaction,setSession } from './database.mjs';
import { operate,sendFamilyInvite } from './operator.mjs';
import { once } from 'node:events';
import { workspace } from './records.mjs';
import {testClinicalGovernance} from './clinical-governance-pilot.test.mjs';
import { createLiaraReviewServer,readLiaraReviewConfig,trustedPeers } from './liara-host.mjs';

const env=process.env;
if(env.MANO_CARE_TEST_DISPOSABLE!=='true') throw Error('Disposable test database required');
const admin=connectDatabase(env.MANO_CARE_OPERATOR_URL,env.MANO_CARE_DB_CA_FILE,true);
const pool=connectDatabase(env.MANO_CARE_DATABASE_URL,env.MANO_CARE_DB_CA_FILE);
let server,browser;
try{
  const {buildBrandedCareNotice}=await import('./care-notice-template.mjs');
  for(const kind of ['card','replacement','recall','message']){
    const notice=buildBrandedCareNotice(kind);
    assert.match(notice.html,/dir="rtl"/);
    assert.match(notice.html,/cid:mano-care-brand@manokid/);
    assert.match(notice.html,/با آرزوی سلامتی و بهبودی کودک شما/);
    assert.doesNotMatch(notice.html,/https?:\/\//);
    assert.equal(notice.attachments.length,1);
    assert.equal(notice.attachments[0].cid,'mano-care-brand@manokid');
    assert.deepEqual(notice.attachments[0].content,readFileSync(new URL('../../dist/assets/images/mano-orbit-transparent.png',import.meta.url)));
    assert.equal(notice.attachments[0].contentType,'image/png');
  }
  assert.throws(()=>buildBrandedCareNotice('unknown'));
  const {createCareNoticeMailer}=await import('./care-notice-mailer.mjs');
  const noticeEnv={MANO_CARE_NOTICE_EMAIL_ENABLED:'true',MANO_CARE_NOTICE_MAIL_FROM:'care@manokid.com',
    MANO_CARE_NOTICE_SMTP_USER:'synthetic-care',MANO_CARE_NOTICE_SMTP_PASSWORD:'synthetic-test-secret'};
  let attempts=0;
  const fakeFactory=options=>{
    assert.equal(options.secure,true);
    assert.equal(options.tls.rejectUnauthorized,true);
    assert.equal(options.disableUrlAccess,true);
    assert.equal(options.logger,false);
    return {sendMail:async message=>{
      attempts++;
      assert.equal(message.from,'care@manokid.com');
      assert.equal(message.to,'family@example.invalid');
      assert.match(message.html,/cid:mano-care-brand@manokid/);
      assert.equal(message.attachments.length,1);
      return {accepted:[message.to],rejected:[]};
    }};
  };
  assert.throws(()=>createCareNoticeMailer({},fakeFactory));
  assert.throws(()=>createCareNoticeMailer({...noticeEnv,MANO_CARE_NOTICE_MAIL_FROM:'care@example.invalid'},fakeFactory));
  const sendNotice=createCareNoticeMailer(noticeEnv,fakeFactory);
  await assert.rejects(sendNotice('family@example.invalid,other@example.invalid','card'));
  await assert.rejects(sendNotice('family@example.invalid','unknown'));
  assert.equal(attempts,0);
  assert.deepEqual(await sendNotice('family@example.invalid','card'),{acceptedByProvider:true});
  assert.equal(attempts,1);
  const uncertain=createCareNoticeMailer(noticeEnv,()=>({sendMail:async()=>{throw Error('private provider details');}}));
  await assert.rejects(uncertain('family@example.invalid','card'),{message:'Care notice acceptance not confirmed'});
  const rejected=createCareNoticeMailer(noticeEnv,()=>({sendMail:async()=>({accepted:[],rejected:['family@example.invalid']})}));
  await assert.rejects(rejected('family@example.invalid','card'),{message:'Care notice acceptance not confirmed'});

  await admin.query(readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
  await assert.rejects(verifyDatabase(pool));
  await admin.query(readFileSync(new URL('history-records.sql',import.meta.url),'utf8'));
  assert.deepEqual(await verifyDatabase(pool),{databaseTls:true});
  // Only the disposable PostgreSQL fixture is used here. Production configuration
  // is never read, and operator access has a separate explicit opt-in.
  const plainEnv={MANO_CARE_DB_TRANSPORT:'liara-private',MANO_CARE_ACCEPT_UNENCRYPTED_DB:'true',MANO_CARE_TEST_DISPOSABLE:'true'};
  assert.throws(()=>connectDatabase(env.MANO_CARE_DATABASE_URL,undefined,false,{...plainEnv,MANO_CARE_ACCEPT_UNENCRYPTED_DB:'false'}));
  assert.throws(()=>connectDatabase(env.MANO_CARE_DATABASE_URL,env.MANO_CARE_DB_CA_FILE,false,plainEnv));
  assert.throws(()=>connectDatabase(env.MANO_CARE_DATABASE_URL,undefined,false,{...plainEnv,MANO_CARE_TEST_DISPOSABLE:'false'}));
  assert.throws(()=>connectDatabase(env.MANO_CARE_DATABASE_URL.replace('@localhost','@example.invalid'),undefined,false,plainEnv));
  const privatePool=connectDatabase(env.MANO_CARE_DATABASE_URL,undefined,false,plainEnv);
  try {
    assert.deepEqual(await verifyDatabase(privatePool),{databaseTls:false});
    // A plaintext runtime still cannot bypass role/schema checks.
    const {rows:[denied]}=await privatePool.query("SELECT has_any_column_privilege(current_user,'mano_care.sessions','SELECT') AS permitted");
    assert.equal(denied.permitted,false);
  } finally {await privatePool.end();}
  console.log('PASS: explicitly opted-in private runtime transport is unencrypted and retains limited role');
  // A runtime opt-in alone must not change operator transport.
  const defaultOperator=connectDatabase(env.MANO_CARE_OPERATOR_URL,env.MANO_CARE_DB_CA_FILE,true,plainEnv);
  try {assert.deepEqual(await verifyOperatorDatabase(defaultOperator),{databaseTls:true});}
  finally {await defaultOperator.end();}
  const operatorEnv={MANO_CARE_OPERATOR_TRANSPORT:'liara-private',MANO_CARE_ACCEPT_UNENCRYPTED_OPERATOR_DB:'true',MANO_CARE_TEST_DISPOSABLE:'true'};
  assert.throws(()=>connectDatabase(env.MANO_CARE_OPERATOR_URL,undefined,true,{...operatorEnv,MANO_CARE_ACCEPT_UNENCRYPTED_OPERATOR_DB:'false'}));
  assert.throws(()=>connectDatabase(env.MANO_CARE_OPERATOR_URL,env.MANO_CARE_DB_CA_FILE,true,operatorEnv));
  assert.throws(()=>connectDatabase(env.MANO_CARE_OPERATOR_URL,undefined,true,{...operatorEnv,MANO_CARE_TEST_DISPOSABLE:'false'}));
  assert.throws(()=>connectDatabase(env.MANO_CARE_OPERATOR_URL.replace('@localhost','@example.invalid'),undefined,true,operatorEnv));
  assert.throws(()=>connectDatabase(env.MANO_CARE_DATABASE_URL,undefined,true,operatorEnv));
  const privateOperator=connectDatabase(env.MANO_CARE_OPERATOR_URL,undefined,true,operatorEnv);
  try {
    assert.deepEqual(await verifyOperatorDatabase(privateOperator),{databaseTls:false});
    // Verify that the existing operator action works with the explicit transport.
    const demo=await operate(privateOperator,'family',{label:'Synthetic operator transport'});
    assert.ok(demo.accountId && demo.invitation);
    await operate(privateOperator,'disable',{accountId:demo.accountId});
  } finally {await privateOperator.end();}
  console.log('PASS: independently opted-in private operator transport and synthetic enrollment/disable; runtime-only opt-in leaves operator TLS enabled');
  // Exercise the same HTTP listener intended for a verified PaaS HTTPS edge.
  const reviewEnv={MANO_CARE_ENABLED:'true',MANO_CARE_LIARA_REVIEW:'true',MANO_CARE_EDGE_CONFIRMED:'true',
    MANO_CARE_ORIGIN:'https://manokid.com',MANO_CARE_EDGE_PROXY_IPS:'127.0.0.2',PORT:'3000'};
  const reviewConfig=readLiaraReviewConfig(reviewEnv);
  assert.equal(reviewConfig.site.origin,'https://manokid.com');
  assert.throws(()=>readLiaraReviewConfig({...reviewEnv,MANO_CARE_EDGE_CONFIRMED:'false'}));
  assert.throws(()=>readLiaraReviewConfig({...reviewEnv,MANO_CARE_OPERATOR_URL:'not-permitted'}));
  assert.throws(()=>readLiaraReviewConfig({...reviewEnv,MANO_CARE_EDGE_PROXY_IPS:'0.0.0.0'}));
  assert.throws(()=>readLiaraReviewConfig({...reviewEnv,MANO_CARE_ORIGIN:'http://manokid.com'}));
  const edgeServer=createLiaraReviewServer(pool,reviewConfig.site,new URL('../../dist',import.meta.url).pathname,trustedPeers('127.0.0.2'));
  edgeServer.listen(0,'127.0.0.1');await once(edgeServer,'listening');
  try {
    async function edgeRequest(localAddress,host,proto,path){
      return new Promise((resolve,reject)=>{
        const headers={host,'x-mano-care':'1',...(proto?{'x-forwarded-proto':proto}:{})};
        const req=http.request({hostname:'127.0.0.1',port:edgeServer.address().port,path,headers,localAddress,agent:false,timeout:5000},res=>{
          let body='';res.setEncoding('utf8');res.on('data',c=>body+=c);res.on('end',()=>resolve({status:res.statusCode,body}));res.on('error',reject);
        });req.on('error',reject);req.on('timeout',()=>req.destroy(Error('edge test timeout')));req.end();
      });
    }
    assert.equal((await edgeRequest('127.0.0.1','manokid.com','https','/api/care/ready')).status,403);
    assert.equal((await edgeRequest('127.0.0.2','manokid.com',undefined,'/api/care/ready')).status,403);
    assert.equal((await edgeRequest('127.0.0.2','manokid.com','http','/api/care/ready')).status,403);
    assert.equal((await edgeRequest('127.0.0.2','untrusted.invalid','https','/api/care/ready')).status,403);
    const accepted=await edgeRequest('127.0.0.2','manokid.com','https','/api/care/ready');
    assert.equal(accepted.status,200);assert.equal(JSON.parse(accepted.body).databaseTls,true);
    assert.equal((await edgeRequest('127.0.0.2','manokid.com','https','/api/care/session')).status,401);
  } finally {await new Promise(r=>edgeServer.close(r));}
  console.log('PASS: Liara review ingress requires exact trusted peer, HTTPS scheme and origin; anonymous session denied');
    const auditSql=readFileSync(new URL('installation-audit.sql',import.meta.url),'utf8');
  const audit=(await admin.query(auditSql)).rows;
  assert.equal(audit.length,19);
  assert.ok(audit.every(row=>row.passed===true),JSON.stringify(audit));
  // Negative test on the disposable database only; always roll back the temporary grant.
  const auditClient=await admin.connect();
  try {
    await auditClient.query('BEGIN');
    await auditClient.query('REVOKE USAGE ON SCHEMA mano_care FROM mano_care_app');
    const changed=(await auditClient.query(auditSql)).rows;
    assert.equal(changed.find(row=>row.check_name==='06_schema_usage').passed,false);
    await auditClient.query('GRANT USAGE ON SCHEMA mano_care TO mano_care_app');
    await auditClient.query('GRANT SELECT(label) ON mano_care.accounts TO mano_care_app');
    await auditClient.query('GRANT UPDATE(last_seen) ON mano_care.sessions TO mano_care_app');
    await auditClient.query('GRANT TRUNCATE ON mano_care.cards TO mano_care_app');
    const excessive=(await auditClient.query(auditSql)).rows;
    for(const name of ['17_no_direct_account_access','18_no_direct_session_mutation','19_no_clinical_truncate']) {
      assert.equal(excessive.find(row=>row.check_name===name).passed,false,name);
    }
  } finally {
    try { await auditClient.query('ROLLBACK'); } finally { auditClient.release(); }
  }
  console.log('PASS: installation audit required grants, restricted roles and RLS; missing schema grant detected');
  // Read-only restore quarantine checks: the running synthetic service is not isolated.
  const quarantineSql=readFileSync(new URL('restore-quarantine-audit.sql',import.meta.url),'utf8');
  const initialQuarantine=(await admin.query(quarantineSql)).rows;
  assert.equal(initialQuarantine.length,10);
  assert.equal(initialQuarantine.find(row=>row.check_name==='01_correct_database').passed,true);
  assert.equal(initialQuarantine.find(row=>row.check_name==='02_owner_or_superuser').passed,true);
  assert.equal(initialQuarantine.find(row=>row.check_name==='03_runtime_login_disabled').passed,false);
  assert.equal(initialQuarantine.find(row=>row.check_name==='04_no_runtime_connections').passed,false);
  for(const name of ['05_no_restored_sessions','06_no_restored_credentials','07_no_restored_invitations','08_no_restored_challenges']){
    assert.equal(initialQuarantine.find(row=>row.check_name===name).passed,true,name);
  }

  const pharmacy=await operate(admin,'pharmacy',{name:'داروخانه نمونه'});
  const family=await operate(admin,'family',{label:'خانواده نمونه'});
  const staff=await operate(admin,'pharmacist',{label:'داروساز نمونه',pharmacyId:pharmacy.id,verificationRef:'TEST-ONLY'});
  const seededQuarantine=(await admin.query(quarantineSql)).rows;
  for(const name of ['07_no_restored_invitations','09_no_active_restored_accounts','10_no_active_restored_pharmacies']){
    assert.equal(seededQuarantine.find(row=>row.check_name===name).passed,false,name);
  }
  console.log('PASS: restore quarantine audit rejects connected runtime and seeded historical authorizations');
  await sendFamilyInvite('09100000000',family.invitation,{MANO_CARE_SMS_ENABLED:'true',KAVENEGAR_API_KEY:'a'.repeat(64),MANO_CARE_SMS_TEMPLATE:'test'},async(_url,opts)=>{
    assert.equal(opts.body.get('token'),family.invitation);return Response.json({return:{status:200},entries:[{messageid:1}]});});
  const site=new URL('https://localhost:18348');
  const cert=readFileSync(env.MANO_CARE_TLS_CERT_FILE);
  server=https.createServer({cert,key:readFileSync(env.MANO_CARE_TLS_KEY_FILE)},careApp(pool,site,new URL('../../dist',import.meta.url).pathname));
  server.listen(18348,'127.0.0.1');await once(server,'listening');
  const preflightEnv={...env,MANO_CARE_ORIGIN:site.origin,MANO_CARE_PREFLIGHT_READONLY:'true',MANO_CARE_WEB_CA_FILE:env.MANO_CARE_DB_CA_FILE};
  const readiness=await connectionPreflight(preflightEnv);
  assert.equal(readiness.ok,true,JSON.stringify(readiness));
  assert.equal((await connectionPreflight({...preflightEnv,MANO_CARE_PREFLIGHT_READONLY:'false'})).ok,false);
  assert.throws(()=>checkedOrigin('https://care.manokid.ir.evil.invalid'));
  assert.throws(()=>checkedOrigin('https://care.manokid.ir/path'));
  assert.throws(()=>checkedOrigin(site.origin));
  assert.equal(checkedOrigin('https://care.manokid.ir').origin,'https://care.manokid.ir');
  await assert.rejects(probeCare(site)); // the disposable CA is not in the system trust store
  console.log('PASS: read-only database TLS, HTTPS trust and fail-closed API connection preflight');
  const pin=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
  browser=await chromium.launch({executablePath:env.MANO_CHROMIUM,args:['--ignore-certificate-errors-spki-list='+pin]});
  async function account(invitation,mobile,role=mobile?'family':'pharmacist'){
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:800}});
    const cdp=await page.context().newCDPSession(page);await cdp.send('WebAuthn.enable');
    await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
    await page.goto(site.origin+'/?autostart=1#/'+(role==='family'?'family-login':'professional-login'));
    const accountSurface=page.getByTestId(mobile?'private-care-profile':'private-care-desk');
    await accountSurface.waitFor();
    assert.equal(await page.locator('form').count(),1,'Private route must not mount legacy profile or consultation forms');
    await page.getByTestId(role==='family'?'care-entry-pharmacy':'care-entry-family').click();
    await page.waitForURL(url=>url.hash==='#/'+(role==='family'?'professional-login':'family-login'));
    await page.getByTestId(role==='family'?'care-entry-pharmacy':'care-entry-family').and(page.locator('[aria-pressed=true]')).waitFor();
    const wrongInvite=await page.evaluate(async invitation=>(await fetch('/api/care/auth/register/begin',{method:'POST',headers:{'x-mano-care':'1','content-type':'application/json'},body:JSON.stringify({invitation,role:document.querySelector('[data-testid=care-entry-family]').getAttribute('aria-pressed')==='true'?'family':'pharmacist'})})).status,invitation);
    assert.equal(wrongInvite,401,'An invitation cannot be registered in the other role');
    await page.getByTestId(role==='family'?'care-entry-family':'care-entry-pharmacy').click();
    await page.waitForURL(url=>url.hash==='#/'+(role==='family'?'family-login':'professional-login'));
    await page.getByTestId(role==='family'?'care-entry-family':'care-entry-pharmacy').and(page.locator('[aria-pressed=true]')).waitFor();
    await page.getByLabel(role==='family'?'کد دعوت داروخانه':'کد دعوت داروساز').fill(invitation);await page.getByRole('button',{name:'ثبت کلید عبور',exact:true}).click();
    await page.getByText(/کلید ثبت شد/).waitFor();
    await page.getByTestId(role==='family'?'care-entry-pharmacy':'care-entry-family').click();
    await page.waitForURL(url=>url.hash==='#/'+(role==='family'?'professional-login':'family-login'));
    await page.getByTestId(role==='family'?'care-entry-pharmacy':'care-entry-family').and(page.locator('[aria-pressed=true]')).waitFor();
    const wrongLogin=page.waitForResponse(r=>r.url().endsWith('/api/care/auth/login/finish'));
    await page.getByRole('button',{name:'ورود با کلید عبور',exact:true}).click();
    assert.equal((await wrongLogin).status(),401,'A passkey cannot sign into the other role');
    await page.getByText(/مسیر انتخاب‌شده تأیید نشد/).waitFor();
    assert.equal(await page.evaluate(async()=> (await fetch('/api/care/session',{headers:{'x-mano-care':'1'}})).status),401);
    await page.getByTestId(role==='family'?'care-entry-family':'care-entry-pharmacy').click();
    await page.waitForURL(url=>url.hash==='#/'+(role==='family'?'family-login':'professional-login'));
    await page.getByTestId(role==='family'?'care-entry-family':'care-entry-pharmacy').and(page.locator('[aria-pressed=true]')).waitFor();
    await page.getByRole('button',{name:'ورود با کلید عبور',exact:true}).click();await page.getByRole('button',{name:'خروج از حساب مستقل'}).waitFor();
    return page;
  }
  const f=await account(family.invitation,true),s=await account(staff.invitation,false);
  const deniedCheck=await f.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    return (await fetch('/api/care/liquid-consistency',{method:'POST',headers:{...headers,'x-mano-context':account.context,'content-type':'application/json'},
      body:JSON.stringify({weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'2.5'})})).status;
  });
  assert.equal(deniedCheck,403);
  const profile=f.getByTestId('private-care-profile');
  const desk=s.getByTestId('private-care-desk');
  await profile.getByText('ایجاد اولین پرونده کودک',{exact:true}).waitFor();
  await profile.getByText('هنوز پرونده‌ای در این حساب ثبت نشده است.',{exact:true}).waitFor();
  const privacy=profile.getByTestId('private-care-privacy-notice');
  await privacy.locator('summary').click();
  await privacy.getByText(/حذف دائمی داده، مدت نگهداری/).waitFor();
  await privacy.getByText(/نام واقعی، کد ملی/).waitFor();
  const lab=profile.getByTestId('child-lab-worksheet');
  await lab.locator('summary').click();
  for (const [label,value] of [['نام آزمایش','نمونه'],['نتیجه عددی','۱۲٫۵'],['حد پایین چاپ‌شده','۱۰'],['حد بالای چاپ‌شده','۱۵'],['واحد کنار نتیجه','mg/L'],['واحد محدوده مرجع','mg/dL']]) {
    await lab.getByLabel(label,{exact:true}).fill(value);
  }
  await lab.getByRole('checkbox').first().check();
  await lab.getByText(/واحدها یکسان نیستند/).waitFor();
  await lab.getByLabel('واحد محدوده مرجع').fill('mg/L');
  assert.equal(await lab.getByRole('checkbox').first().isChecked(),false);
  await lab.getByRole('checkbox').first().check();
  await lab.getByText(/در محدوده عددی چاپ‌شده/).waitFor();
  await lab.getByRole('checkbox').nth(1).check();
  await lab.getByRole('alert').waitFor();
  assert.equal(await lab.getByText(/در محدوده عددی چاپ‌شده/).count(),0);
  await lab.getByRole('button',{name:'پاک کردن کاربرگ'}).click();
  await lab.locator('summary').click();
  assert.equal(await profile.getByTestId('unified-product-review').count(),0);
  const reviewDesk=desk.getByTestId('unified-product-review');
  await reviewDesk.locator('summary').click();
  await reviewDesk.getByLabel('جست‌وجو',{exact:true}).fill('آموراکس');
  const choices=reviewDesk.getByRole('checkbox');
  assert.equal(await choices.count(),2);
  await choices.nth(0).check();
  await choices.nth(1).check();
  const comparison=reviewDesk.getByTestId('product-comparison');
  await comparison.getByText('125 mg/5 mL',{exact:true}).waitFor();
  await comparison.getByText('250 mg/5 mL',{exact:true}).waitFor();
  await reviewDesk.locator('summary').click();
  const guard=desk.getByTestId('private-liquid-consistency');
  await guard.getByText('کنترل محاسبات mg و mL',{exact:true}).click();
  for(const [name,value] of Object.entries({weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'25'})) await guard.locator('[name='+name+']').fill(value);
  await guard.getByRole('button',{name:'بررسی سازگاری عددی'}).click();
  await guard.getByText(/عدم تطابق mg و mL/).waitFor();
  await guard.locator('[name=enteredMl]').fill('۲٫۵');
  await guard.getByText(/عدم تطابق mg و mL/).waitFor({state:'hidden'});
  await guard.getByRole('button',{name:'بررسی سازگاری عددی'}).click();
  await guard.getByText(/این تأیید دوز درمانی نیست/).waitFor();
  await guard.getByText('کنترل محاسبات mg و mL',{exact:true}).click();
  const request=f.getByTestId('private-care-desk');
  const cards=f.getByTestId('private-care-cards');
  await profile.locator('[name=alias]').fill('کودک نمونه');await profile.locator('[name=ageMonths]').fill('12');
  // The server commits but the browser loses the response. Repeating the unchanged
  // form must reuse the same operation ID and must not create a duplicate child.
  let lostId, upstreamStatus;
  await f.route('**/api/care/children',async route=>{
    lostId=route.request().postDataJSON().id;
    // Forward only this synthetic browser request through the disposable CA.
    // Chromium's certificate pin does not configure Node's TLS trust.
    const request=route.request();
    assert.equal(new URL(request.url()).origin,site.origin);
    const payload=request.postDataBuffer();
    const headers=await request.allHeaders();
    delete headers['content-length'];
    upstreamStatus=await new Promise((resolve,reject)=>{
      const req=https.request(request.url(),{
        method:'POST',headers:{...headers,'content-length':payload.length},
        ca:readFileSync(env.MANO_CARE_DB_CA_FILE),rejectUnauthorized:true,timeout:10000
      },res=>{
        res.resume();
        res.on('end',()=>resolve(res.statusCode));
        res.on('error',reject);
      });
      req.on('timeout',()=>req.destroy(Error('synthetic request timeout')));
      req.on('error',reject);
      req.end(payload);
    });
    await route.abort('failed');
  },{times:1});
  await profile.getByRole('button',{name:'ثبت کودک در حساب'}).click();
  await profile.getByText(/نتیجه ثبت مشخص نیست/).waitFor();
  assert.equal(upstreamStatus,200);
  assert.ok(lostId);
  assert.equal(await profile.locator('[name=alias]').inputValue(),'کودک نمونه');
  const retryRequest=f.waitForRequest(req=>req.url().endsWith('/api/care/children')&&req.method()==='POST');
  await profile.getByRole('button',{name:'ثبت کودک در حساب'}).click();
  assert.equal((await retryRequest).postDataJSON().id,lostId);
  await profile.getByRole('region',{name:'فرزندان حساب خانواده'}).getByText('کودک نمونه · ۱۲ ماه هنگام ثبت',{exact:true}).waitFor();
  await profile.getByText('افزودن فرزند دیگر',{exact:true}).waitFor();
  await profile.getByText(/تاریخ ثبت سن:/).waitFor();
  const recordedAge = await f.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const ws=await fetch('/api/care/workspace',{headers:{...headers,'x-mano-context':account.context}}).then(r=>r.json());
    return ws.children[0].ageRecordedAt;
  });
  const storedAge = (await admin.query('SELECT created_at FROM mano_care.children WHERE id=$1',[lostId])).rows[0].created_at;
  assert.equal(new Date(recordedAge).toISOString(),new Date(storedAge).toISOString());
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.children WHERE family_id=$1',[family.accountId])).rows[0].n,1);
  console.log('PASS: committed child creation survives lost HTTP response and identical retry without duplicates');
  // An unavailable session endpoint must not masquerade as a signed-out family.
  await f.route('**/api/care/session', route=>route.fulfill({status:503,contentType:'application/json',body:'{}'}), {times:1});
  await f.reload();
  await profile.getByTestId('private-session-unavailable').waitFor();
  assert.equal(await profile.getByRole('button',{name:'ورود با کلید عبور',exact:true}).isEnabled(),false);
  assert.equal(await profile.getByTestId('private-child-create-form').count(),0);
  await profile.getByRole('button',{name:'بررسی دوباره وضعیت حساب'}).click();
  await profile.getByRole('region',{name:'فرزندان حساب خانواده'}).getByText('کودک نمونه · ۱۲ ماه هنگام ثبت',{exact:true}).waitFor();
  assert.equal(await profile.getByTestId('private-session-unavailable').count(),0);
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.children WHERE family_id=$1',[family.accountId])).rows[0].n,1);
  console.log('PASS: session outage is distinct from logout; retry restores the existing family without creating another child');
  const revisionPanel=profile.getByTestId('private-profile-revision-panel');
  await revisionPanel.getByTestId('private-profile-child-select').selectOption(lostId);
  const revisionForm=revisionPanel.getByTestId('private-profile-revision-form');
  await revisionForm.locator('[name=profileAlias]').fill('کودک تکمیلی آزمایشی');
  await revisionForm.locator('[name=birthDate]').fill('2024-01-01');
  await revisionForm.locator('[name=exactAgeMonths]').fill('18');
  await revisionForm.locator('[name=weightKg]').fill('12.345');
  await revisionForm.locator('[name=weightDate]').fill('2025-01-01');
  await revisionForm.locator('[name=allergyStatus]').selectOption('reported');
  await revisionForm.locator('[name=allergen]').fill('ماده ساختگی');
  await revisionForm.locator('[name=reaction]').fill('واکنش ساختگی');
  await revisionForm.getByRole('button',{name:'افزودن حساسیت'}).click();
  await revisionForm.locator('[name=allergen]').nth(1).fill('ماده دوم ساختگی');
  await revisionForm.locator('[name=reaction]').nth(1).fill('واکنش دوم ساختگی');
  await revisionForm.locator('[name=pastHistoryStatus]').selectOption('reported');
  await revisionForm.locator('[name=pastMedicalHistory]').fill('سابقه تشنج تب‌دار آزمایشی');
  await revisionForm.getByRole('button',{name:'ذخیره نسخه جدید مشخصات'}).click();
  await revisionPanel.getByTestId('private-profile-revision-history').getByText('کودک تکمیلی آزمایشی',{exact:true}).waitFor();
  await revisionForm.locator('[name=profileAlias]').fill('ویرایش دوم آزمایشی');
  await revisionForm.getByRole('button',{name:'ذخیره نسخه جدید مشخصات'}).click();
  await revisionPanel.getByTestId('private-profile-revision-history').getByText('ویرایش دوم آزمایشی',{exact:true}).waitFor();
  const privateProfiles=await f.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const ws=await fetch('/api/care/workspace',{headers:{...headers,'x-mano-context':account.context}}).then(r=>r.json());
    return {revisions:ws.profileRevisions, original:ws.children[0].alias};
  });
  assert.equal(privateProfiles.original,'کودک نمونه');
  assert.equal(privateProfiles.revisions.length,2);
  assert.equal(privateProfiles.revisions[0].exactAgeMonths,18);
  assert.equal(privateProfiles.revisions[0].weightGrams,12345);
  assert.equal(privateProfiles.revisions[0].pastHistoryStatus,'reported');
  assert.equal(privateProfiles.revisions[0].pastMedicalHistory,'سابقه تشنج تب‌دار آزمایشی');
  assert.equal(privateProfiles.revisions[0].childId,lostId);
  for(const revision of privateProfiles.revisions) {
    assert.deepEqual(revision.allergies,[{allergen:'ماده ساختگی',reaction:'واکنش ساختگی'},{allergen:'ماده دوم ساختگی',reaction:'واکنش دوم ساختگی'}]);
    assert.equal(revision.legacyAllergySnapshot,false);
  }
  const deniedProfile=await s.evaluate(async childId=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const context={...headers,'x-mano-context':account.context};
    const ws=await fetch('/api/care/workspace',{headers:context}).then(r=>r.json());
    const res=await fetch('/api/care/child-profile-revisions',{method:'POST',headers:{...context,'content-type':'application/json'},
      body:JSON.stringify({id:crypto.randomUUID(),childId,profileAlias:'Synthetic',birthDate:null,exactAgeMonths:null,weightGrams:null,weightDate:null,allergyStatus:'unknown',allergies:[],pastHistoryStatus:'unknown',pastMedicalHistory:null})});
    return {revisions:ws.profileRevisions,status:res.status};
  },lostId);
  assert.deepEqual(deniedProfile,{revisions:[],status:403});
  console.log('PASS: explicit child profile revisions retain original data and are inaccessible to pharmacist');
  await profile.getByRole('button',{name:'درخواست از داروخانه'}).click();
  await request.locator('[name=pharmacyId]').selectOption(pharmacy.id);await request.locator('[name=question]').fill('پرسش آزمایشی');await request.locator('[name=consent]').check();
  await request.getByRole('button',{name:'ارسال درخواست مراقبت'}).click();await request.getByText('پرسش آزمایشی',{exact:true}).waitFor();
  const caseAgeRecordedAt = await f.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const ws=await fetch('/api/care/workspace',{headers:{...headers,'x-mano-context':account.context}}).then(r=>r.json());
    return ws.cases[0].ageRecordedAt;
  });
  assert.equal(new Date(caseAgeRecordedAt).toISOString(),new Date(recordedAge).toISOString());
  // A verified pharmacist in another pharmacy must not see or modify an active case.
  const otherPharmacy=await operate(admin,'pharmacy',{name:'داروخانه دوم آزمایشی'});
  const otherStaff=await operate(admin,'pharmacist',{label:'داروساز دوم آزمایشی',pharmacyId:otherPharmacy.id,verificationRef:'TEST-ONLY'});
  const otherStaffPage=await account(otherStaff.invitation);
  const activeCaseId=(await admin.query('SELECT id FROM mano_care.cases WHERE family_id=$1',[family.accountId])).rows[0].id;
  const staffIsolation=await otherStaffPage.evaluate(async caseId=>{
    const headers={'x-mano-care':'1'};
    const session=await fetch('/api/care/session',{headers});
    const actor=await session.json();
    const context={...headers,'x-mano-context':actor.context};
    const response=await fetch('/api/care/workspace',{headers:context});
    const data=await response.json();
    const denied=await fetch('/api/care/cases/'+caseId+'/message',{method:'POST',headers:{...context,'content-type':'application/json'},
      body:JSON.stringify({id:crypto.randomUUID(),text:'Synthetic cross-pharmacy test'})});
    return {role:actor.role,session:session.status,workspace:response.status,cases:data.cases.length,children:data.children.length,denied:denied.status,cache:response.headers.get('cache-control')};
  },activeCaseId);
  assert.deepEqual(staffIsolation,{role:'pharmacist',session:200,workspace:200,cases:0,children:0,denied:404,cache:'no-store'});
  const refresh=async p=>p.getByRole('button',{name:'به‌روزرسانی پرونده‌ها'}).click();
  await refresh(desk);
  const issueForm=desk.getByTestId('private-care-issue-form');
  await issueForm.waitFor({state:'visible'});
  assert.equal(await issueForm.count(),1);
  const attest=async form=>{for(const name of ['patientReviewed','productReviewed','regimenReviewed','riskReviewed','attested']) await form.locator('[name='+name+']').check();};
  const fillCareInstructions=async(form,prefix)=>{
    for(const name of ['medicine','strength','followUp'])await form.locator('[name='+name+']').fill(prefix+' '+name);
    for(const [key,value] of Object.entries({form:'سوسپانسیون',route:'خوراکی',frequency:'روزی دو بار',food:'همراه غذا'}))await form.locator('[name=care_'+key+']').selectOption(value);
    await form.locator('[name=care_dose]').fill('۲٫۵ میلی‌لیتر');
    await form.locator('[name=care_duration]').fill('مدت آزمایشی');
    await form.locator('[name=care_extra]').fill(prefix+' instructions');
  };
  await desk.getByText('پیش‌نویس چند دارو (بدون صدور)',{exact:true}).click();
  const multi=desk.getByTestId('multi-medicine-draft');
  for(const prefix of ['Synthetic draft A','Synthetic draft B']){
    const entry=multi.locator('form').first();
    await fillCareInstructions(entry,prefix);
    await entry.locator('[name=reviewMode]').selectOption('other');
    await entry.locator('[name=reviewSource]').fill('Synthetic multi-medicine fixture');
    await attest(entry);
    await entry.getByRole('button',{name:'افزودن به پیش‌نویس'}).click();
  }
  const combined=multi.locator('form').last();
  await combined.locator('textarea').fill('Synthetic combined review');
  await combined.getByRole('checkbox').check();
  await combined.getByRole('button',{name:'بازبینی پیش‌نویس (بدون صدور)'}).click();
  await multi.getByRole('status').filter({hasText:'ساختار همه داروهای پیش‌نویس بررسی شد'}).waitFor();
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.cards')).rows[0].n,0);
  for(const [page,status] of [[f,403],[otherStaffPage,409]]){
    const response=await page.evaluate(async caseId=>{
      const headers={'x-mano-care':'1'};
      const actor=await fetch('/api/care/session',{headers}).then(r=>r.json());
      return (await fetch('/api/care/cases/'+caseId+'/multi-medicine-draft',{
        method:'POST',headers:{...headers,'x-mano-context':actor.context,'content-type':'application/json'},body:'{}'
      })).status;
    },activeCaseId);
    assert.equal(response,status);
  }
  await desk.getByText('پیش‌نویس چند دارو (بدون صدور)',{exact:true}).click();
  // Exercise actual immutable storage in a disposable rollback transaction.
  // Multi-card issuance is disabled unless the server explicitly enables it.
  const disabledIssue=await s.evaluate(async caseId=>{
    const headers={'x-mano-care':'1'};
    const actor=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const response=await fetch('/api/care/cases/'+caseId+'/multi-card',{method:'POST',
      headers:{...headers,'x-mano-context':actor.context,'content-type':'application/json'},body:'{}'});
    return response.status;
  },activeCaseId);
  assert.equal(disabledIssue,404);
  assert.equal(await multi.getByRole('button',{name:'صدور نهایی کارت چنددارویی'}).count(),0);
  const {updateCase}=await import('./records.mjs');
  const staffToken=(await s.context().cookies(site.origin)).find(c=>c.name==='__Host-mano-care')?.value;
  const familyToken=(await f.context().cookies(site.origin)).find(c=>c.name==='__Host-mano-care')?.value;
  assert.ok(staffToken&&familyToken);
  const draftItem={medicine:'Synthetic A',strength:'10 mg',instructions:'Synthetic first directions',followUp:'Synthetic first follow-up',attested:true,
    review:{mode:'other',source:'Synthetic reference',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null}};
  const draftPayload={items:[draftItem,{...draftItem,medicine:'Synthetic B',instructions:'Synthetic second directions',followUp:'Synthetic second follow-up'}],
    combinedReviewed:true,combinedNote:'Internal synthetic review'};
  const multiClient=await pool.connect();
  try{
    await multiClient.query('BEGIN');
    await setSession(multiClient,staffToken);
    const {rows:[actor]}=await multiClient.query('SELECT * FROM mano_care.actor()');
    assert.equal(actor.role,'pharmacist');
    await updateCase(multiClient,actor,activeCaseId,'multi-card',draftPayload);
    await updateCase(multiClient,actor,activeCaseId,'multi-card',draftPayload);
    await setSession(multiClient,familyToken);
    const {rows:[familyActor]}=await multiClient.query('SELECT * FROM mano_care.actor()');
    const card=(await workspace(multiClient,familyActor)).cases.find(c=>c.id===activeCaseId).card;
    assert.equal(card.items.length,2);
    assert.deepEqual(card.items.map(i=>i.medicine),['Synthetic A','Synthetic B']);
    assert.match(card.instructions,/Synthetic first directions/);
    assert.match(card.instructions,/Synthetic second directions/);
    assert.match(card.instructions,/Synthetic second follow-up/);
    assert.equal(JSON.stringify(card).includes('Internal synthetic review'),false);
    assert.equal(JSON.stringify(card).includes('Synthetic reference'),false);
    await setSession(multiClient,staffToken);
    await updateCase(multiClient,actor,activeCaseId,'recall',{confirmed:true,reason:'Synthetic multi-card recall'});
    await setSession(multiClient,familyToken);
    const recalled=(await workspace(multiClient,familyActor)).cases.find(c=>c.id===activeCaseId);
    assert.equal(recalled.card,null);assert.ok(recalled.recall);
  }finally{await multiClient.query('ROLLBACK').catch(()=>{});multiClient.release();}
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.cards')).rows[0].n,0);
  await fillCareInstructions(issueForm,'نمونه');
  await issueForm.locator('[name=reviewMode]').selectOption('liquid');
  await issueForm.locator('[name=reviewSource]').fill('Synthetic fixture reference v1');
  for(const [name,value] of Object.entries({weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'25'})) await issueForm.locator('[name=review_'+name+']').fill(value);
  await attest(issueForm);
  await issueForm.locator('[name=care_flag_shake]').check();
  for(const name of ['patientReviewed','productReviewed','regimenReviewed','riskReviewed','attested'])assert.equal(await issueForm.locator('[name='+name+']').isChecked(),false);
  await attest(issueForm);
  await issueForm.getByRole('button',{name:'صدور کارت مراقبت'}).click();
  await desk.getByText(/صدور کارت متوقف شد/).waitFor();
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.cards')).rows[0].n,0);
  await issueForm.locator('[name=review_enteredMl]').fill('۲٫۵');
  for(const name of ['patientReviewed','productReviewed','regimenReviewed','riskReviewed','attested']) {
    assert.equal(await issueForm.locator('[name='+name+']').isChecked(),false, name+' must be cleared after editing');
  }
  await attest(issueForm);
  await issueForm.getByRole('button',{name:'صدور کارت مراقبت'}).click();
  await desk.locator('[name=text]').waitFor();
  await f.goto(site.origin+'/?autostart=1#/');
  await f.getByRole('button',{name:'ادامهٔ مراقبت داروخانه (کارت مراقبت)',exact:true}).click();
  await cards.getByText(/دستور اختصاصی: نمونه instructions/).waitFor();
  const brandedCard=cards.getByTestId('branded-care-card');
  await brandedCard.getByText('راهنمای اختصاصی مصرف دارو',{exact:true}).waitFor();
  assert.equal(await brandedCard.locator('img').getAttribute('src'),'/assets/images/mano-orbit-transparent.png');
  assert.equal(await brandedCard.locator('img').getAttribute('width'),'40');
  await brandedCard.getByText('با آرزوی سلامتی و بهبودی کودک شما',{exact:true}).waitFor();

  assert.equal(await f.locator('form').count(),1,'Private cards must not show a local card builder');
  const history = cards.getByTestId('private-care-labs-followups');
  await history.getByTestId('private-lab-toggle-btn').click();
  const labForm = history.getByTestId('private-lab-form');
  await labForm.locator('[name=panelLabel]').fill('خلاصه آزمایش ساختگی');
  await labForm.locator('[name=measuredDate]').fill('۱۴۰۵/۰۹/۱۳');
  await labForm.locator('[name=urgency]').selectOption('physician_review');
  await labForm.locator('[name=summaryText]').fill('مقدار آزمایشی ثبت‌شده');
  await labForm.getByRole('button', { name: 'ذخیره خلاصه آزمایش' }).click();
  await history.getByText('مقدار آزمایشی ثبت‌شده', { exact: true }).waitFor();

  await f.goto(site.origin+'/?autostart=1#/my-child');
  await profile.locator('[name=alias]').fill('کودک دوم آزمایشی');
  await profile.locator('[name=ageMonths]').fill('48');
  await profile.getByRole('button',{name:'ثبت کودک در حساب'}).click();
  await profile.getByRole('region',{name:'فرزندان حساب خانواده'}).getByText('کودک دوم آزمایشی · ۴۸ ماه هنگام ثبت',{exact:true}).waitFor();
  const secondChildId = (await admin.query('SELECT id FROM mano_care.children WHERE family_id=$1 AND alias=$2',
    [family.accountId, 'کودک دوم آزمایشی'])).rows[0].id;
  // Seed the old single-allergy shape in the disposable database only.
  await admin.query(`INSERT INTO mano_care.child_profile_revisions(id,child_id,family_id,profile_alias,allergy_status,allergen,reaction)
    VALUES (gen_random_uuid(),$1,$2,'سابقه قدیمی کودک دوم','reported','ماده قدیمی ساختگی',NULL)`,[secondChildId,family.accountId]);
  await f.reload();
  await revisionPanel.getByTestId('private-profile-child-select').selectOption(lostId);
  await revisionForm.locator('[name=allergen]').first().fill('پیش‌نویس ذخیره‌نشده');
  await revisionPanel.getByTestId('private-profile-child-select').selectOption(secondChildId);
  await revisionPanel.getByText('سابقه قدیمی فقط یک مورد را پشتیبانی می‌کرد؛ فهرست را دوباره بررسی کنید.',{exact:true}).waitFor();
  assert.equal(await revisionForm.locator('[name=allergen]').count(),1);
  assert.equal(await revisionForm.locator('[name=allergen]').inputValue(),'ماده قدیمی ساختگی');
  await revisionPanel.getByTestId('private-profile-child-select').selectOption(lostId);
  assert.equal(await revisionForm.locator('[name=allergen]').count(),2);
  assert.equal(await revisionForm.locator('[name=allergen]').first().inputValue(),'ماده ساختگی');
  const tracking=profile.getByTestId('private-tracking-panel');
  const trackingForm=tracking.getByTestId('private-tracking-form');
  await tracking.getByTestId('private-tracking-child').selectOption(lostId);
  await trackingForm.locator('[name=eventDate]').fill('2025-01-01');
  await trackingForm.locator('[name=measurement]').fill('12.345');
  await trackingForm.getByRole('button',{name:'ثبت رویداد خصوصی'}).click();
  await tracking.getByTestId('private-tracking-history').getByText(/۱۲٫۳۴۵ کیلوگرم/).waitFor();
  await trackingForm.locator('[name=measurement]').fill('13');
  await tracking.getByTestId('private-tracking-child').selectOption(secondChildId);
  assert.equal(await trackingForm.locator('[name=measurement]').inputValue(),'');
  assert.equal(await tracking.getByTestId('private-tracking-history').getByText(/۱۲٫۳۴۵ کیلوگرم/).count(),0);
  await trackingForm.locator('[name=kind]').selectOption('vaccine');
  await trackingForm.locator('[name=eventDate]').fill('2025-02-01');
  await trackingForm.locator('[name=vaccineLabel]').fill('واکسن ساختگی نوبت یک');
  await trackingForm.getByRole('button',{name:'ثبت رویداد خصوصی'}).click();
  await tracking.getByTestId('private-tracking-history').getByText(/واکسن ساختگی نوبت یک/).waitFor();
  await tracking.getByTestId('private-tracking-child').selectOption(lostId);
  assert.equal(await tracking.getByTestId('private-tracking-history').getByText(/واکسن ساختگی نوبت یک/).count(),0);
  const deniedTracking=await s.evaluate(async childId=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const context={...headers,'x-mano-context':account.context};
    const ws=await fetch('/api/care/workspace',{headers:context}).then(r=>r.json());
    const res=await fetch('/api/care/child-tracking-records',{method:'POST',headers:{...context,'content-type':'application/json'},body:JSON.stringify({id:crypto.randomUUID(),childId,kind:'weight',eventDate:'2025-01-01',valueUnits:12000,vaccineLabel:null})});
    return {records:ws.trackingRecords,status:res.status};
  },lostId);
  assert.deepEqual(deniedTracking,{records:[],status:403});
  await profile.getByRole('button',{name:'مشاهده کارت‌ها و پیگیری'}).click();

  const rejectedSibling = await f.evaluate(async ({ caseId, childId }) => {
    const headers = { 'x-mano-care': '1' };
    const { context } = await fetch('/api/care/session', { headers }).then(response => response.json());
    return (await fetch('/api/care/followups', {
      method: 'POST', headers: { ...headers, 'x-mano-context': context, 'content-type': 'application/json' },
      body: JSON.stringify({ id: crypto.randomUUID(), caseId, childId, symptomTrend: 'unchanged',
        adherence: 'as_directed', actionLevel: 'pharmacist_review', noteText: 'پیگیری ساختگی ناسازگار' }),
    })).status;
  }, { caseId: activeCaseId, childId: secondChildId });
  assert.equal(rejectedSibling, 409);

  const followupToggle = history.getByTestId('private-followup-toggle-btn');
  const followupForm = history.getByTestId('private-followup-form');
  await followupToggle.click();
  assert.equal(await followupForm.locator('[name=childId]').inputValue(), '');
  assert.equal(await followupForm.locator('[name=caseId]').isDisabled(), true);
  await followupForm.locator('[name=childId]').selectOption(lostId);
  await followupForm.locator('[name=caseId]').selectOption(activeCaseId);
  await followupForm.getByText('پرسش پروندهٔ انتخاب‌شده: پرسش آزمایشی', {exact:true}).waitFor();
  await followupForm.locator('[name=noteText]').fill('پیش‌نویس کودک اول');
  await followupForm.locator('[name=childId]').selectOption(secondChildId);
  assert.equal(await followupForm.locator('[name=caseId] option').count(), 1);
  assert.equal(await followupForm.locator('[name=caseId]').inputValue(), '');
  assert.equal(await followupForm.locator('[name=noteText]').inputValue(), '');
  await followupToggle.click();

  for (const [caseId, note] of [[activeCaseId, 'پیگیری ساختگی مشترک'], ['', 'پیگیری ساختگی خصوصی']]) {
    await followupToggle.click();
    await followupForm.locator('[name=childId]').selectOption(lostId);
    await followupForm.locator('[name=caseId]').selectOption(caseId);
    await followupForm.locator('[name=symptomTrend]').selectOption('unchanged');
    await followupForm.locator('[name=adherence]').selectOption('as_directed');
    await followupForm.locator('[name=actionLevel]').selectOption('pharmacist_review');
    await followupForm.locator('[name=noteText]').fill(note);
    await followupForm.getByRole('button', { name: 'ثبت پیگیری منزل' }).click();
    await history.getByText(note, { exact: true }).waitFor();
  }
  async function historyFrom(page) {
    return page.evaluate(async () => {
      const headers = { 'x-mano-care': '1' };
      const { context } = await fetch('/api/care/session', { headers }).then(response => response.json());
      const { labs, followups } = await fetch('/api/care/workspace', {
        headers: { ...headers, 'x-mano-context': context },
      }).then(response => response.json());
      return { labs: labs.map(row => row.summaryText), followups: followups.map(row => row.noteText).sort() };
    });
  }
  await admin.query(readFileSync(new URL('history-records.sql', import.meta.url), 'utf8'));
  assert.deepEqual(await historyFrom(f), { labs: ['مقدار آزمایشی ثبت‌شده'], followups: ['پیگیری ساختگی خصوصی', 'پیگیری ساختگی مشترک'] });
  assert.deepEqual(await historyFrom(s), { labs: [], followups: ['پیگیری ساختگی مشترک'] });
  assert.deepEqual(await historyFrom(otherStaffPage), { labs: [], followups: [] });
  await otherStaffPage.close();
  console.log('PASS: history forms persist lab and follow-up records; migration retry preserves rows, access follows the linked pharmacy case');
  await cards.locator('[name=text]').fill('پیگیری آزمایشی');await cards.getByRole('button',{name:'ارسال پیام پیگیری'}).click();
  await cards.getByText(/خانواده · پیگیری آزمایشی/).waitFor();await refresh(desk);await desk.getByText(/خانواده · پیگیری آزمایشی/).waitFor();
  await desk.locator('[name=text]').fill('پاسخ آزمایشی');await desk.getByRole('button',{name:'ارسال پیام پیگیری'}).click();
  await desk.getByText(/داروساز · پاسخ آزمایشی/).waitFor();await f.reload();await cards.getByText(/داروساز · پاسخ آزمایشی/).waitFor();
  // Family cannot recall a card; pharmacist can, and the original directions must disappear.
  const deniedRecall=await f.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const context={...headers,'x-mano-context':account.context};
    const ws=await fetch('/api/care/workspace',{headers:context}).then(r=>r.json());
    return (await fetch('/api/care/cases/'+ws.cases[0].id+'/recall',{
      method:'POST',headers:{...context,'content-type':'application/json'},body:JSON.stringify({reason:'unauthorized',confirmed:true})
    })).status;
  });
  assert.equal(deniedRecall,403);
  await desk.getByText('ابطال ایمنی کارت',{exact:true}).click();
  await desk.locator('[name=reason]').fill('بازبینی ایمنی آزمایشی');
  await desk.locator('[name=confirmed]').check();
  await desk.getByRole('button',{name:'ابطال کارت مراقبت'}).click();
  await desk.getByText('این کارت باطل شده است؛ دستور قبلی معتبر نیست.').waitFor();
  await refresh(cards);
  await cards.getByText('بازبینی ایمنی آزمایشی',{exact:true}).waitFor();
  await cards.getByText(/دستور اختصاصی: نمونه instructions/).waitFor({state:'hidden'});
  await desk.getByRole('button',{name:'صدور کارت مراقبت'}).waitFor({state:'hidden'});
  const stored=await admin.query('SELECT (SELECT count(*)::int FROM mano_care.cards) AS cards,(SELECT count(*)::int FROM mano_care.card_recalls) AS recalls');
  assert.deepEqual(stored.rows[0],{cards:1,recalls:1});
  await desk.getByText('دریافت هشدار هنوز تأیید نشده؛ پیگیری مستقیم لازم است.').waitFor();
  const staffAck=await s.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const context={...headers,'x-mano-context':account.context};
    const ws=await fetch('/api/care/workspace',{headers:context}).then(r=>r.json());
    return (await fetch('/api/care/cases/'+ws.cases[0].id+'/ack-recall',{
      method:'POST',headers:{...context,'content-type':'application/json'},body:JSON.stringify({confirmed:true})
    })).status;
  });
  assert.equal(staffAck,403);
  await cards.locator('[name=confirmed]').check();
  await cards.getByRole('button',{name:'تأیید دریافت هشدار'}).click();
  await cards.getByText(/دریافت هشدار توسط خانواده ثبت شده است/).waitFor();
  await refresh(desk);
  await desk.getByText(/دریافت هشدار توسط خانواده ثبت شده است/).waitFor();
  const receipt=await admin.query('SELECT count(*)::int AS n FROM mano_care.recall_receipts');
  assert.equal(receipt.rows[0].n,1);
  const oldCard=cards.locator('article').filter({has:f.getByText('پرسش آزمایشی',{exact:true})});
  const previousId=(await admin.query('SELECT case_id FROM mano_care.card_recalls')).rows[0].case_id;
  const callReplacement=async(page,previous,body)=>page.evaluate(async({previous,body})=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    return (await fetch('/api/care/cases/'+previous+'/replacement',{
      method:'POST',headers:{...headers,'x-mano-context':account.context,'content-type':'application/json'},body:JSON.stringify(body)
    })).status;
  },{previous,body});
  const candidate='d1111111-1111-4111-8111-111111111111';
  assert.equal(await callReplacement(s,previousId,{id:candidate,question:'unauthorized',consent:'care-v1'}),403);
  assert.equal(await callReplacement(f,previousId,{id:candidate,question:'no consent',consent:false}),400);
  await oldCard.getByText('درخواست کارت اصلاحی',{exact:true}).click();
  await oldCard.locator('[name=question]').fill('درخواست اصلاح آزمایشی');
  await oldCard.locator('[name=consent]').check();
  await oldCard.getByRole('button',{name:'ارسال درخواست کارت اصلاحی'}).click();
  await oldCard.getByText('درخواست کارت اصلاحی ثبت شده است؛ کارت قبلی همچنان باطل است.').waitFor();
  const link=(await admin.query('SELECT previous_case_id,next_case_id FROM mano_care.case_replacements')).rows;
  assert.equal(link.length,1);assert.equal(link[0].previous_case_id,previousId);
  assert.equal(await callReplacement(f,previousId,{id:link[0].next_case_id,question:'درخواست اصلاح آزمایشی',consent:'care-v1'}),200);
  assert.equal(await callReplacement(f,previousId,{id:candidate,question:'duplicate',consent:'care-v1'}),409);
  await refresh(desk);
  const correction=desk.locator('article').filter({has:s.getByText('درخواست اصلاح آزمایشی',{exact:true})}).getByTestId('private-care-issue-form');
  await fillCareInstructions(correction,'اصلاح آزمایشی');
  await correction.locator('[name=reviewMode]').selectOption('other');
  await correction.locator('[name=reviewSource]').fill('Synthetic fixture reference v2');
  await attest(correction);
  await correction.getByRole('button',{name:'صدور کارت مراقبت'}).click();
  await desk.getByText(/دستور اختصاصی: اصلاح آزمایشی instructions/).waitFor();
  await refresh(cards);await cards.getByText(/دستور اختصاصی: اصلاح آزمایشی instructions/).waitFor();
  await cards.getByText(/دستور اختصاصی: نمونه instructions/).waitFor({state:'hidden'});
  await oldCard.getByText('این کارت باطل شده است؛ دستور قبلی معتبر نیست.').waitFor();
  const counts=(await admin.query('SELECT (SELECT count(*)::int FROM mano_care.cards) AS cards,(SELECT count(*)::int FROM mano_care.card_recalls) AS recalls')).rows[0];
  assert.deepEqual(counts,{cards:2,recalls:1});
  const reviewRows=(await admin.query("SELECT review->>'mode' AS mode,review->>'version' AS version FROM mano_care.cards ORDER BY issued_at")).rows;
  assert.deepEqual(reviewRows,[{mode:'liquid',version:'review-v1'},{mode:'other',version:'review-v1'}]);
  await followupToggle.click();
  await followupForm.locator('[name=childId]').selectOption(lostId);
  await followupForm.locator('[name=caseId]').selectOption(activeCaseId);
  await followupForm.locator('[name=noteText]').fill('پیش‌نویس آزمایشی پس از لغو دسترسی');
  f.once('dialog',d=>d.accept());await oldCard.getByRole('button',{name:'لغو دسترسی داروخانه'}).click();await oldCard.getByText('دسترسی داروخانه لغو شده است.').waitFor();
  await followupForm.getByRole('status').waitFor();
  assert.equal(await followupForm.getByRole('button', {name:'ثبت پیگیری منزل'}).isDisabled(), true);
  assert.equal(await followupForm.locator('[name=noteText]').inputValue(), 'پیش‌نویس آزمایشی پس از لغو دسترسی');
  await followupForm.locator('[name=caseId]').selectOption('');
  assert.equal(await followupForm.getByRole('button', {name:'ثبت پیگیری منزل'}).isDisabled(), false);
  await followupToggle.click();
  console.log('PASS: child switching clears drafts and revoked case selections require a new destination');
  assert.deepEqual(await historyFrom(s), { labs: [], followups: [] });
  assert.deepEqual(await historyFrom(f), { labs: ['مقدار آزمایشی ثبت‌شده'], followups: ['پیگیری ساختگی خصوصی', 'پیگیری ساختگی مشترک'] });
  await refresh(desk);await desk.getByText('پرسش آزمایشی',{exact:true}).waitFor({state:'hidden'});
  // Withdrawal of a non-recalled, issued card must not expose directions as current.
  const issued=cards.locator('article').filter({has:f.getByText('درخواست اصلاح آزمایشی',{exact:true})});
  f.once('dialog',d=>d.accept());
  await issued.getByRole('button',{name:'لغو دسترسی داروخانه'}).click();
  await issued.getByText('اعتبار دستور قبلی پس از لغو دسترسی قابل بررسی نیست.',{exact:true}).waitFor();
  await issued.getByText(/دستور اختصاصی: اصلاح آزمایشی instructions/).waitFor({state:'hidden'});
  await f.reload();
  await issued.getByText('اعتبار دستور قبلی پس از لغو دسترسی قابل بررسی نیست.',{exact:true}).waitFor();
  const withdrawn=await f.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    return fetch('/api/care/workspace',{headers:{...headers,'x-mano-context':account.context}}).then(r=>r.json());
  });
  assert.equal(withdrawn.cases.find(c=>c.question==='درخواست اصلاح آزمایشی').card,null);
  assert.equal(withdrawn.cases.find(c=>c.question==='درخواست اصلاح آزمایشی').withdrawn,true);
  await issued.getByText('سوابق ثبت‌شده حذف نشده‌اند.',{exact:true}).waitFor();
  const retained=(await admin.query('SELECT count(*)::int AS n FROM mano_care.cases WHERE family_id=$1 AND withdrawn_at IS NOT NULL',[family.accountId])).rows[0].n;
  assert.equal(retained,2,'Withdrawal preserves history; it is not an erasure endpoint');
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.cards')).rows[0].n,2);
  await refresh(desk);
  await desk.getByText('درخواست اصلاح آزمایشی',{exact:true}).waitFor({state:'hidden'});
  // A verified recovery must preserve clinical history but revoke the old login.
  await assert.rejects(operate(admin,'recover',{accountId:family.accountId,identityRechecked:false}));
  const statusBefore=await f.evaluate(async()=> (await fetch('/api/care/session',{headers:{'x-mano-care':'1'}})).status);
  assert.equal(statusBefore,200);
  // Model an additional signed-in family device with a separate session in the disposable fixture.
  const additionalToken=randomBytes(32).toString('base64url');
  await admin.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES ($1,$2)',[createHash('sha256').update(additionalToken).digest('hex'),family.accountId]);
  const additionalBefore=await transaction(pool,async client=>{
    await setSession(client,additionalToken);
    return (await client.query('SELECT id FROM mano_care.actor()')).rows[0]?.id;
  });
  assert.equal(additionalBefore,family.accountId);
  const recovered=await operate(admin,'recover',{accountId:family.accountId,identityRechecked:true});
  const additionalAfter=await transaction(pool,async client=>{
    await setSession(client,additionalToken);
    return (await client.query('SELECT id FROM mano_care.actor()')).rowCount;
  });
  assert.equal(additionalAfter,0);
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.sessions WHERE account_id=$1',[family.accountId])).rows[0].n,0);
  assert.equal(recovered.accountId,family.accountId);
  const oldStatus=await f.evaluate(async()=> (await fetch('/api/care/session',{headers:{'x-mano-care':'1'}})).status);
  assert.equal(oldStatus,401);
  await f.reload();
  await cards.getByRole('button',{name:'ورود با کلید عبور',exact:true}).waitFor();
  const oldAssertion=f.waitForResponse(r=>r.url().endsWith('/api/care/auth/login/finish'));
  await cards.getByRole('button',{name:'ورود با کلید عبور',exact:true}).click();
  assert.equal((await oldAssertion).status(),401);
  const fresh=await account(recovered.invitation,true);
  const freshProfile=fresh.getByTestId('private-care-profile');
  await freshProfile.getByRole('region',{name:'فرزندان حساب خانواده'}).getByText('کودک نمونه · ۱۲ ماه هنگام ثبت',{exact:true}).waitFor();
  await freshProfile.getByRole('region',{name:'فرزندان حساب خانواده'}).getByText('کودک دوم آزمایشی · ۴۸ ماه هنگام ثبت',{exact:true}).waitFor();
  await freshProfile.getByRole('button',{name:'درخواست از داروخانه'}).click();
  const freshDesk=fresh.getByTestId('private-care-desk');
  await freshDesk.locator('[name=childId]').waitFor();
  assert.equal(await freshDesk.locator('[name=childId]').inputValue(),'','Do not preselect a child in a multi-child family');
  assert.equal(await freshDesk.locator('[name=childId]').evaluate(el=>el.checkValidity()),false);
  assert.equal(await freshDesk.locator('[name=childId] option').count(),3);
  const freshData=await fresh.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    return fetch('/api/care/workspace',{headers:{...headers,'x-mano-context':account.context}}).then(r=>r.json());
  });
  assert.equal(freshData.children.length,2);
  assert.equal(freshData.trackingRecords.length,2);
  assert.equal(freshData.trackingRecords.find(r=>r.childId===lostId).valueUnits,12345);
  assert.equal(freshData.trackingRecords.find(r=>r.childId===secondChildId).vaccineLabel,'واکسن ساختگی نوبت یک');
  assert.equal(freshData.profileRevisions.length,3);
  const recoveredFirst = freshData.profileRevisions.filter(rev=>rev.childId===lostId);
  const recoveredSecond = freshData.profileRevisions.filter(rev=>rev.childId===secondChildId);
  assert.equal(recoveredFirst.length,2);
  assert.equal(recoveredFirst[0].profileAlias,'ویرایش دوم آزمایشی');
  assert.equal(recoveredFirst[0].exactAgeMonths,18);
  assert.equal(recoveredFirst[0].pastHistoryStatus,'reported');
  assert.equal(recoveredFirst[0].pastMedicalHistory,'سابقه تشنج تب‌دار آزمایشی');
  assert.equal(recoveredFirst[0].allergies.length,2);
  assert.equal(recoveredSecond.length,1);
  assert.equal(recoveredSecond[0].legacyAllergySnapshot,true);
  assert.equal(recoveredSecond[0].exactAgeMonths,null);
  assert.equal(recoveredSecond[0].pastHistoryStatus,'unknown');
  assert.equal(recoveredSecond[0].pastMedicalHistory,null);
  assert.deepEqual(recoveredSecond[0].allergies,[{allergen:'ماده قدیمی ساختگی',reaction:null}]);
  assert.equal(freshData.cases.length,2);
  assert.equal(freshData.cases.find(c=>c.question==='پرسش آزمایشی').recall.reason,'بازبینی ایمنی آزمایشی');
  assert.equal(freshData.cases.find(c=>c.question==='درخواست اصلاح آزمایشی').card,null);
  // A different family must see none of these records, even with a known child ID.
  const second=await operate(admin,'family',{label:'خانواده دوم آزمایشی'});
  const other=await account(second.invitation,true);
  const isolation=await other.evaluate(async({childId,pharmacyId})=>{
    const headers={'x-mano-care':'1'};
    const account=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const context={...headers,'x-mano-context':account.context};
    const ws=await fetch('/api/care/workspace',{headers:context}).then(r=>r.json());
    const denied=await fetch('/api/care/cases',{method:'POST',headers:{...context,'content-type':'application/json'},
      body:JSON.stringify({id:crypto.randomUUID(),childId,pharmacyId,question:'Synthetic isolation check',consent:'care-v1'})});
    const deniedRevision=await fetch('/api/care/child-profile-revisions',{method:'POST',headers:{...context,'content-type':'application/json'},
      body:JSON.stringify({id:crypto.randomUUID(),childId,profileAlias:'Synthetic isolation check',birthDate:null,exactAgeMonths:null,weightGrams:null,weightDate:null,allergyStatus:'unknown',allergies:[],pastHistoryStatus:'unknown',pastMedicalHistory:null})});
    const deniedTracking=await fetch('/api/care/child-tracking-records',{method:'POST',headers:{...context,'content-type':'application/json'},body:JSON.stringify({id:crypto.randomUUID(),childId,kind:'weight',eventDate:'2025-01-01',valueUnits:12000,vaccineLabel:null})});
    return {children:ws.children.length,cases:ws.cases.length,status:denied.status,revisions:ws.profileRevisions.length,revisionStatus:deniedRevision.status,tracking:ws.trackingRecords.length,trackingStatus:deniedTracking.status};
  },{childId:freshData.children[0].id,pharmacyId:pharmacy.id});
  assert.deepEqual(isolation,{children:0,cases:0,status:409,revisions:0,revisionStatus:409,tracking:0,trackingStatus:409});
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.child_profile_revisions WHERE child_id=$1',[lostId])).rows[0].n,2);
  // Exercise both absolute and inactivity expiry without waiting or touching real records.
  for(const expiry of ['idle','absolute']){
    const expiredToken=randomBytes(32).toString('base64url');
    await admin.query(`INSERT INTO mano_care.sessions(digest,account_id,last_seen,expires_at)
      VALUES ($1,$2,CASE WHEN $3='idle' THEN now()-interval '31 minutes' ELSE now() END,
      CASE WHEN $3='absolute' THEN now()-interval '1 minute' ELSE now()+interval '1 hour' END)`,
      [createHash('sha256').update(expiredToken).digest('hex'),second.accountId,expiry]);
    const denied=await transaction(pool,async client=>{
      await setSession(client,expiredToken);
      return (await client.query('SELECT id FROM mano_care.actor()')).rowCount;
    });
    assert.equal(denied,0,expiry);
  }
  // Hold the account lock, revoke the session, then verify the waiting HTTP request cannot reuse it.
  const lockClient=await admin.connect();
  const cookieToken=(await other.context().cookies(site.origin)).find(c=>c.name==='__Host-mano-care')?.value;
  assert.ok(cookieToken);
  let waiting;
  try {
    await lockClient.query('BEGIN');
    await lockClient.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[second.accountId]);
    waiting=other.evaluate(async()=> (await fetch('/api/care/session',{headers:{'x-mano-care':'1'}})).status);
    // The account lock is shared with authentication/recovery; observe a blocked care transaction.
    let blocked=false;
    for(let i=0;i<40;i++){
      const result=await admin.query("SELECT EXISTS(SELECT 1 FROM pg_stat_activity WHERE application_name='mano-care' AND wait_event_type='Lock' AND wait_event='advisory') AS blocked");
      if(result.rows[0].blocked){blocked=true;break;}
      await new Promise(resolve=>setTimeout(resolve,50));
    }
    assert.equal(blocked,true,'Request must wait for the account lock');
    await lockClient.query('DELETE FROM mano_care.sessions WHERE digest=$1',[createHash('sha256').update(cookieToken).digest('hex')]);
    await lockClient.query('COMMIT');
    assert.equal(await waiting,401);
  } finally {
    await lockClient.query('ROLLBACK').catch(()=>{});
    lockClient.release();
    if(waiting) await waiting.catch(()=>{});
  }
  // A new runtime pool must read the committed records from the same durable store.
  // This is a reconnect test, not a backup restore or server-crash simulation.
  const reconnected=connectDatabase(env.MANO_CARE_DATABASE_URL,env.MANO_CARE_DB_CA_FILE);
  try {
    await verifyDatabase(reconnected);
    const currentSession=await fresh.context().cookies(site.origin);
    const token=currentSession.find(cookie=>cookie.name==='__Host-mano-care')?.value;
    assert.ok(token);
    const saved=await transaction(reconnected,async client=>{
      await setSession(client,token);
      const {rows:[actor]}=await client.query('SELECT * FROM mano_care.actor()');
      assert.ok(actor);
      return workspace(client,actor);
    });
    assert.equal(saved.children.length,2);
    assert.equal(saved.cases.length,2);
    assert.equal(saved.cases.find(c=>c.question==='پرسش آزمایشی').recall.reason,'بازبینی ایمنی آزمایشی');
    assert.equal(saved.cases.find(c=>c.question==='درخواست اصلاح آزمایشی').card,null);
  } finally {await reconnected.end();}
  console.log('PASS: committed care records remain available after a fresh authenticated database connection');
  await fresh.getByRole('button',{name:'خروج از حساب مستقل'}).click();
  await fresh.getByRole('button',{name:'ورود با کلید عبور',exact:true}).waitFor();
  console.log('PASS: verified account recovery, old key and session rejected, preserved recall history, explicit child selection and family isolation');
  console.log('PASS: independent passkeys, family profile, pharmacist issuance, bidirectional follow-up, session reload, safety recall, withdrawal and logout');
  // Explicitly enabled HTTP issuance on a separate loopback-only synthetic host.
  const multiFamily=await operate(admin,'family',{label:'Synthetic multi-card family'});
  const multiPharmacy=await operate(admin,'pharmacy',{name:'Synthetic multi-card pharmacy'});
  const multiStaff=await operate(admin,'pharmacist',{label:'Synthetic multi-card staff',pharmacyId:multiPharmacy.id,verificationRef:'TEST-ONLY'});
  const child=(await admin.query("INSERT INTO mano_care.children(id,family_id,alias,age_months) VALUES(gen_random_uuid(),$1,'Synthetic multi-card child',12) RETURNING id",[multiFamily.accountId])).rows[0].id;
  const multiCase=(await admin.query("INSERT INTO mano_care.cases(id,child_id,family_id,pharmacy_id,question,consent_version) VALUES(gen_random_uuid(),$1,$2,$3,'Synthetic multi-card request','care-v1') RETURNING id",[child,multiFamily.accountId,multiPharmacy.id])).rows[0].id;
  const mint=async accountId=>{
    const token=randomBytes(32).toString('base64url');
    await admin.query('INSERT INTO mano_care.sessions(digest,account_id) VALUES($1,$2)',[createHash('sha256').update(token).digest('hex'),accountId]);
    return token;
  };
  const enabledStaff=await mint(multiStaff.accountId),enabledFamily=await mint(multiFamily.accountId);
  await admin.query(readFileSync(new URL('notice-push-devices.sql',import.meta.url),'utf8'));
  const pushKey=randomBytes(32);
  const {createECDH:makeVapidFixture}=await import('node:crypto');
  const vapidFixture=makeVapidFixture('prime256v1');vapidFixture.generateKeys();
  const pushPublicKey=vapidFixture.getPublicKey().toString('base64url');
  const otherPushFamily=await operate(admin,'family',{label:'Synthetic isolated push family'});
  const otherPushToken=await mint(otherPushFamily.accountId);

  const enabledSite=new URL('https://localhost');
  const enabledServer=http.createServer(careApp(pool,enabledSite,new URL('../../dist',import.meta.url).pathname,null,null,{multiCardIssuanceEnabled:true,pushRegistrationKey:pushKey,pushPublicKey}));
  enabledServer.listen(0,'127.0.0.1');await once(enabledServer,'listening');
  try{
    const call=(token,path,context,body)=>new Promise((resolve,reject)=>{
      const headers={host:enabledSite.host,origin:enabledSite.origin,'x-mano-care':'1',cookie:'__Host-mano-care='+token,...(context?{'x-mano-context':context}:{})};
      if(body!==undefined)headers['content-type']='application/json';
      const req=http.request({hostname:'127.0.0.1',port:enabledServer.address().port,path:'/api/care/'+path,method:body===undefined?'GET':'POST',headers,agent:false,timeout:5000},res=>{
        let raw='';res.setEncoding('utf8');res.on('data',v=>raw+=v);res.on('end',()=>{try{resolve({status:res.statusCode,data:JSON.parse(raw)});}catch(error){reject(error);}});
      });
      req.on('error',reject);req.on('timeout',()=>req.destroy(Error('Synthetic request timed out')));
      req.end(body===undefined?undefined:JSON.stringify(body));
    });
    const sa=(await call(enabledStaff,'session')).data,fa=(await call(enabledFamily,'session')).data;
    assert.equal(sa.role,'pharmacist');assert.equal(fa.role,'family');
    assert.equal((await call(enabledStaff,'workspace',sa.context)).data.multiCardIssuanceEnabled,true);
    assert.equal((await call(enabledFamily,'workspace',fa.context)).data.multiCardIssuanceEnabled,undefined);
    assert.equal((await call(enabledFamily,'cases/'+multiCase+'/multi-card',fa.context,draftPayload)).status,403);
    const draftCheck=await call(enabledStaff,'cases/'+multiCase+'/multi-medicine-draft',sa.context,draftPayload);
    assert.equal(draftCheck.data.issuable,true);
    for(let i=0;i<2;i++)assert.equal((await call(enabledStaff,'cases/'+multiCase+'/multi-card',sa.context,draftPayload)).status,200);
    const issued=(await call(enabledFamily,'workspace',fa.context)).data.cases.find(c=>c.id===multiCase).card;
    assert.deepEqual(issued.items.map(i=>i.medicine),['Synthetic A','Synthetic B']);
    assert.match(issued.instructions,/Synthetic second directions/);
    assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.cards WHERE case_id=$1',[multiCase])).rows[0].n,1);
    assert.equal((await call(enabledStaff,'cases/'+multiCase+'/recall',sa.context,{confirmed:true,reason:'Synthetic safety recall'})).status,200);
    assert.equal((await call(enabledFamily,'workspace',fa.context)).data.cases.find(c=>c.id===multiCase).card,null);
    const {createECDH}=await import('node:crypto');
    const {openPushSubscription}=await import('./push-subscription.mjs');
    const ec=createECDH('prime256v1');ec.generateKeys();
    const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/synthetic-pilot',keys:{p256dh:ec.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')},consent:true};
    const otherActor=(await call(otherPushToken,'session')).data;
    assert.equal((await call(enabledStaff,'push-device',sa.context,subscription)).status,403);
    assert.deepEqual((await call(enabledFamily,'workspace',fa.context)).data.pushDevice,{registered:false,registrationEnabled:true,deliveryEnabled:false,publicKey:pushPublicKey});
    assert.equal((await call(enabledStaff,'workspace',sa.context)).data.pushDevice,undefined);
    assert.deepEqual((await call(enabledFamily,'push-device',fa.context)).data,{registered:false,registrationEnabled:true,deliveryEnabled:false});
    assert.equal((await call(enabledFamily,'push-device',fa.context,{...subscription,consent:false})).status,400);
    assert.deepEqual((await call(enabledFamily,'push-device',fa.context,subscription)).data,{registered:true,deliveryEnabled:false});
    const sealed=(await admin.query('SELECT session_digest,subscription_cipher FROM mano_care.notice_push_devices')).rows[0];
    assert.equal(sealed.session_digest,createHash('sha256').update(enabledFamily).digest('hex'));
    assert.equal(openPushSubscription(sealed.subscription_cipher,sealed.session_digest,pushKey).endpoint,subscription.endpoint);
    assert.ok(!sealed.subscription_cipher.includes(subscription.endpoint));
    assert.equal((await call(otherPushToken,'push-device',otherActor.context,subscription)).status,409);
    assert.equal((await call(otherPushToken,'push-device',otherActor.context)).data.registered,false);
    assert.equal((await call(otherPushToken,'push-device',otherActor.context,{enabled:false})).status,200);
    assert.equal((await call(enabledFamily,'push-device',fa.context)).data.registered,true);
    assert.equal((await call(enabledFamily,'push-device',fa.context,{enabled:false})).status,200);
    assert.equal((await call(enabledFamily,'push-device',fa.context)).data.registered,false);
    assert.equal((await call(enabledFamily,'push-device',fa.context,subscription)).status,200);
    assert.equal((await call(enabledFamily,'logout',fa.context,{})).status,200);
    assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.notice_push_devices')).rows[0].n,0);
    assert.equal((await call(enabledFamily,'push-device',fa.context)).status,401);
    console.log('PASS: synthetic push registration, consent, encryption, cross-session isolation, revocation and logout cascade; no push delivered.');

  }finally{await new Promise(resolve=>enabledServer.close(resolve));}
  console.log('PASS: explicitly enabled multi-card HTTP issuance, family denial, idempotency, full legacy display and recall');
  await testClinicalGovernance(admin,pool);
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await pool.end();await admin.end();}
