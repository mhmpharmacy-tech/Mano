import {testPushRegistration} from './push-registration-pilot.test.mjs';
import {testNoticeOutbox} from './notice-outbox-pilot.test.mjs';
import {testMultiCardIssuance} from './multi-card-pilot.test.mjs';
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
  server=https.createServer({cert,key:readFileSync(env.MANO_CARE_TLS_KEY_FILE)},careApp(pool,site,new URL('../../dist',import.meta.url).pathname,null,null,null,{followupReceiptsEnabled:true}));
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
  const atlasPage=await browser.newPage({viewport:{width:360,height:800}});
  await atlasPage.goto(site.origin+'/?autostart=1#/product-atlas');
  const atlas=atlasPage.getByTestId('product-atlas-screen');
  await atlas.waitFor();
  const atlasLayout=atlas.getByTestId('atlas-layout-controls');
  const results=atlas.getByTestId('atlas-public-results');
  assert.equal(await results.count(),0,'The landing page does not mount a mixed packshot list');
  const medicineShelf=atlas.getByTestId('atlas-quick-categories').getByRole('button',{name:/^داروها/});
  await medicineShelf.click();
  await results.waitFor();
  assert.equal(await results.getAttribute('data-layout'),'compact');
  const catalogResults=atlas.getByTestId('atlas-catalog-results');
  assert.equal(await catalogResults.evaluate(el=>el.open),false,'Visual results are prioritized over the full textual list');
  await catalogResults.locator('summary').click();
  assert.equal(await catalogResults.evaluate(el=>el.open),true,'All product records remain reachable');
  await catalogResults.locator('summary').click();
  const familyGallery=atlas.getByTestId('family-representative-gallery');
  const familyCards=familyGallery.locator('[data-representative-key]');
  const historicalFamilyRows=JSON.parse(readFileSync(new URL('../../src/data/catalog-review/family-representative-visuals.json',import.meta.url),'utf8')).entries;
  const approvedFamilyRows=JSON.parse(readFileSync(new URL('../../src/data/catalog-review/owner-visual-reference-three.json',import.meta.url),'utf8')).entries;
  const ownerScope=JSON.parse(readFileSync(new URL('../../src/data/clinical-rules/owner-catalog-scope-v71.json',import.meta.url),'utf8'));
  const excludedFamilyKeys=new Set(ownerScope.excludedKeys);
  const historicalFamilyKeys=new Set(historicalFamilyRows.map(row=>row.productKey));
  const formulaFamilyRows=JSON.parse(readFileSync(new URL('../../src/data/catalog-review/owner-formula-gallery.json',import.meta.url),'utf8')).entries;
  const directPhotoRows=JSON.parse(readFileSync(new URL('../../src/data/catalog-review/published-product-photos.json',import.meta.url),'utf8')).entries;
  const activeMedicineHashes=new Set(directPhotoRows.filter(row=>row.category==='medicine'&&!excludedFamilyKeys.has(row.productKey)).map(row=>row.sha256));
  const allMedicineReferences=[...historicalFamilyRows.map(row=>approvedFamilyRows.find(approved=>approved.productKey===row.productKey)??row),...approvedFamilyRows.filter(row=>!historicalFamilyKeys.has(row.productKey)),...formulaFamilyRows]
    .filter(row=>row.category==='medicine'&&row.displayScope!=='general_reference'&&!excludedFamilyKeys.has(row.productKey));
  const expectedFamilyKeys=allMedicineReferences
    .filter(row=>row.ownerVisualApproved===true&&!activeMedicineHashes.has(row.sha256)).map(row=>row.productKey);
  assert.ok(expectedFamilyKeys.length>12,'Approved medicine references exercise progressive rendering');
  assert.equal(new Set(expectedFamilyKeys).size,expectedFamilyKeys.length,'Representative product keys are unique');
  assert.equal(await familyCards.count(),Math.min(12,expectedFamilyKeys.length),'Initial atlas family cards are bounded');
  const moreFamily=familyGallery.getByTestId('atlas-more-family-references');
  for(let i=12;i<expectedFamilyKeys.length;i+=12){
    await moreFamily.click();
    await familyCards.nth(Math.min(i+12,expectedFamilyKeys.length)-1).waitFor();
  }
  assert.deepEqual(await familyCards.evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-representative-key'))),expectedFamilyKeys,'Every approved non-duplicate medicine representative is progressively reachable in original order');
  assert.equal(await moreFamily.count(),0);
  const firstKey=await results.locator('[data-product-key]').first().getAttribute('data-product-key');
  assert.ok(firstKey);
  await atlasLayout.getByRole('button',{name:'شبکه تصویری'}).click();
  assert.equal(await results.getAttribute('data-layout'),'grid');
  assert.equal(await results.locator('[data-product-key]').first().getAttribute('data-product-key'),firstKey);
  await atlasLayout.getByRole('button',{name:'فهرست فشرده'}).click();
  assert.equal(await results.getAttribute('data-layout'),'compact');
  assert.equal(await atlasLayout.getByRole('button',{name:'فهرست فشرده'}).getAttribute('aria-pressed'),'true');
  const search=atlas.getByLabel('جست‌وجوی محصول',{exact:true});
  await search.fill('zzzz-mano-no-match-987654321');
  await atlas.getByText('محصول فعالی با این جست‌وجو پیدا نشد.',{exact:true}).waitFor();
  assert.equal(await catalogResults.evaluate(el=>el.open),true,'Textual results open when no package matches');
  await search.fill('');
  assert.equal(await catalogResults.evaluate(el=>el.open),false,'Returning to visual discovery restores compact presentation');
  assert.equal(await familyCards.count(),Math.min(12,expectedFamilyKeys.length),'Search reset restores bounded family rendering');
  const returnQuery = 'پالمیکورت ۰٫۲۵';
  const lowStrength = 'family:pulmicort-cobel-neb-025';
  await search.fill(returnQuery);
  const selectedProduct = catalogResults.locator('[data-atlas-product-link="'+lowStrength+'"]');
  await selectedProduct.waitFor();
  await selectedProduct.press('Enter');
  await atlasPage.getByTestId('atlas-detail-identity-layout').waitFor();
  const photoStatus = atlasPage.getByTestId('atlas-detail-photo-status');
  await photoStatus.waitFor();
  assert.match(await photoStatus.textContent(),/تصویر نماینده خانواده؛ عکس دقیق این فرآورده نیست/);
  await atlasPage.getByText('Pulmicort 0.25 mg/mL · بسته مرجع خارجی',{exact:false}).waitFor();
  await atlasPage.getByText(/تطابق دقیق بسته بازار ایران و متن برچسب مستقل تأیید نشده است/).waitFor();
  assert.equal(await atlasPage.getByTestId('atlas-residual-reference').count(),0,'The selected reference remains explicitly representative');
  await atlasPage.getByRole('button',{name:'بازگشت به اطلس',exact:true}).click();
  await selectedProduct.waitFor();
  assert.equal(await search.inputValue(),returnQuery,'Returning to the Atlas restores the query for this visit');
  assert.equal(await selectedProduct.evaluate(node=>document.activeElement===node),true,'Returning restores keyboard focus');
  assert.equal(await atlasPage.evaluate(query=>[...Object.values(localStorage),...Object.values(sessionStorage)].some(value=>value.includes(query)),returnQuery),false,'The Atlas query is kept out of browser storage');
  await atlasPage.close();
  async function account(invitation,mobile,role=mobile?'family':'pharmacist'){
    const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1100,height:800}});
    const page=await context.newPage();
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
  const createChildForm=profile.getByTestId('private-child-create-form');
  const desk=s.getByTestId('private-care-desk');
  await profile.getByText('ایجاد اولین پرونده کودک',{exact:true}).waitFor();
  await profile.getByText('هنوز پرونده‌ای در این حساب ثبت نشده است.',{exact:true}).waitFor();
  const pilotWarning=createChildForm.getByTestId('private-care-pilot-warning');
  await pilotWarning.waitFor({state:'visible'});
  assert.match(await pilotWarning.innerText(),/فقط دادهٔ ساختگی وارد کنید/);
  assert.equal(await createChildForm.getAttribute('aria-describedby'),'private-care-pilot-warning');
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
  await createChildForm.locator('[name=alias]').fill('کودک نمونه');await createChildForm.locator('[name=ageMonths]').fill('12');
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
  await createChildForm.getByRole('button',{name:'ثبت کودک در حساب',exact:true}).click();
  await profile.getByText(/نتیجه ثبت مشخص نیست/).waitFor();
  assert.equal(upstreamStatus,200);
  assert.ok(lostId);
  assert.equal(await createChildForm.count(),1,'A lost response must not duplicate the session-scoped creation form');
  assert.equal(await createChildForm.locator('[name=alias]').count(),1);
  assert.equal(await createChildForm.locator('[name=alias]').inputValue(),'کودک نمونه');
  const retryRequest=f.waitForRequest(req=>req.url().endsWith('/api/care/children')&&req.method()==='POST');
  await createChildForm.getByRole('button',{name:'ثبت کودک در حساب',exact:true}).click();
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

  // A draft preview is confined to the assigned pharmacist and never issues a card.
  const previewReview={mode:'other',source:'Synthetic reference v1',patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null};
  const previewItem={medicine:'Synthetic medication A',strength:'10 mg',instructions:'Synthetic instruction',followUp:'Synthetic follow-up',attested:true,review:previewReview};
  const previewDraft={items:[previewItem,{...previewItem,medicine:'Synthetic medication B'}],combinedReviewed:true,combinedNote:'Synthetic overlap review'};
  async function draftPreview(page,body){
    return page.evaluate(async ({caseId,body})=>{
      const headers={'x-mano-care':'1'};
      const actor=await fetch('/api/care/session',{headers}).then(r=>r.json());
      const result=await fetch('/api/care/cases/'+caseId+'/multi-medicine-draft',{method:'POST',
        headers:{...headers,'x-mano-context':actor.context,'content-type':'application/json'},body:JSON.stringify(body)});
      return {status:result.status,data:await result.json()};
    },{caseId:activeCaseId,body});
  }
  assert.equal((await draftPreview(f,previewDraft)).status,403);
  assert.equal((await draftPreview(otherStaffPage,previewDraft)).status,409);
  assert.deepEqual(await draftPreview(s,previewDraft),{status:200,data:{status:'recordable-draft',count:2,issuable:false}});
  assert.equal((await draftPreview(s,{...previewDraft,combinedReviewed:false})).data.status,'incomplete');
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.cards')).rows[0].n,0);
  const refresh=async p=>p.getByRole('button',{name:'به‌روزرسانی پرونده‌ها'}).click();
  await refresh(desk);
  const issueForm=desk.getByTestId('private-care-issue-form');
  await issueForm.waitFor({state:'visible'});
  assert.equal(await issueForm.count(),1);
  const queue=desk.getByTestId('pharmacist-care-queue');
  await queue.waitFor({state:'visible'});
  assert.equal(await queue.getByTestId('pharmacist-queue-awaiting-card').isEnabled(),true);
  assert.equal(await queue.getByTestId('pharmacist-queue-recall-unacknowledged').isDisabled(),true);
  assert.equal(await queue.getByTestId('pharmacist-queue-followup-due').isDisabled(),true);
  const attest=async form=>{for(const name of ['patientReviewed','productReviewed','regimenReviewed','riskReviewed','attested']) await form.locator('[name='+name+']').check();};
  for(const name of ['medicine','strength','instructions','followUp'])await issueForm.locator('[name='+name+']').fill('نمونه '+name);
  await issueForm.locator('[name=reviewMode]').selectOption('liquid');
  await issueForm.locator('[name=reviewSource]').fill('Synthetic fixture reference v1');
  for(const [name,value] of Object.entries({weightKg:'10',labelMg:'12',labelMl:'5',enteredMg:'6',enteredMl:'25'})) await issueForm.locator('[name=review_'+name+']').fill(value);
  await attest(issueForm);
  await issueForm.getByRole('button',{name:'صدور کارت مراقبت'}).click();
  await desk.getByText(/صدور کارت متوقف شد/).waitFor();
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.cards')).rows[0].n,0);
  await issueForm.locator('[name=review_enteredMl]').fill('۲٫۵');
  await issueForm.locator('[name=care_syringeEnabled]').check();
  await issueForm.locator('[name=care_syringeCapacity]').fill('5');
  await issueForm.locator('[name=care_syringeStep]').fill('0.5');
  await issueForm.locator('[name=care_syringeConfirmed]').check();
  await issueForm.locator('[name=care_syringeStep]').fill('0.25');
  assert.equal(await issueForm.locator('[name=care_syringeConfirmed]').isChecked(),false);
  await issueForm.locator('[name=care_syringeStep]').fill('0.5');
  await issueForm.locator('[name=care_syringeConfirmed]').check();
  const originalStrength=await issueForm.locator('[name=strength]').inputValue();
  await issueForm.locator('[name=strength]').fill('synthetic changed strength');
  assert.equal(await issueForm.locator('[name=care_syringeConfirmed]').isChecked(),false);
  await issueForm.locator('[name=strength]').fill(originalStrength);
  await issueForm.locator('[name=care_syringeConfirmed]').check();
  await issueForm.locator('[name=review_enteredMg]').fill('7');
  assert.equal(await issueForm.locator('[name=care_syringeConfirmed]').isChecked(),false);
  await issueForm.locator('[name=review_enteredMg]').fill('6');
  await issueForm.locator('[name=care_syringeConfirmed]').check();
  await issueForm.locator('[name=care_snapshotEnabled]').check();
  await issueForm.locator('[name=care_ageMonths]').fill('18');
  await issueForm.locator('[name=care_ageDate]').fill('2025-01-02');
  await issueForm.locator('[name=care_weightDate]').fill('2025-01-01');
  for(const name of ['patientReviewed','productReviewed','regimenReviewed','riskReviewed','attested']) {
    assert.equal(await issueForm.locator('[name='+name+']').isChecked(),false, name+' must be cleared after editing');
  }
  const expectedInstructions='مقدار هر نوبت: ۲٫۵ میلی‌لیتر (معادل ۶ میلی‌گرم)\nنمونه instructions';
  assert.equal(await issueForm.getByTestId('private-care-instructions-preview').textContent(),expectedInstructions);
  await attest(issueForm);
  await issueForm.getByRole('button',{name:'صدور کارت مراقبت'}).click();
  await desk.locator('[name=text]').waitFor();
  // Capture the exact label DOM without invoking a system print dialog.
  await s.evaluate(()=>{
    window.open=()=>({document:document.implementation.createHTMLDocument('label'),opener:null,
      focus(){},addEventListener(){},print(){window.__testLabelRows=Array.from(this.document.querySelectorAll('p'),row=>row.textContent);}});
  });
  await desk.getByRole('button',{name:'چاپ برچسب دارو',exact:true}).click();
  const handover=desk.getByTestId('quick-family-handover');
  await handover.waitFor();
  assert.equal(await handover.getByRole('textbox').count(),0);
  assert.equal(await handover.getByRole('button',{name:'کپی لینک ورود خانواده'}).count(),0);
  await handover.getByRole('checkbox').check();
  assert.equal(await handover.getByRole('textbox').count(),0,'Local checkbox alone cannot expose handover');
  await handover.getByRole('button',{name:'ثبت رضایت اعلام‌شده خانواده',exact:true}).click();
  await handover.getByRole('textbox').waitFor();
  const genericLink=await handover.getByRole('textbox').inputValue();
  assert.equal(genericLink,site.origin+'/#/care-cards?login=family');
  assert.ok(!genericLink.includes(activeCaseId));
  assert.equal(await handover.getByTestId('family-entry-qr').count(),0,'Do not send families to another environment from the local pilot');
  await handover.getByRole('checkbox').uncheck();
  assert.equal(await handover.getByRole('textbox').count(),0);
  const labelRows=await s.evaluate(()=>window.__testLabelRows);
  assert.equal(labelRows[0],'کودک نمونه');
  assert.deepEqual(labelRows.slice(2),['نمونه medicine','نمونه strength',expectedInstructions,'داروساز نمونه']);
  await f.goto(site.origin+'/?autostart=1#/');
  const continueCare = f.getByTestId('home-continue-care');
  await continueCare.waitFor({state:'visible'});
  assert.equal(await continueCare.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('[data-testid="home-family-entry"]')) & Node.DOCUMENT_POSITION_FOLLOWING)),true,'Continue care precedes new family entry');
  assert.equal(await continueCare.getAttribute('aria-describedby'),'home-continue-care-description');
  await f.getByRole('button',{name:'ادامهٔ مراقبت داروخانه (کارت مراقبت)',exact:true}).click();
  await cards.getByText('مقدار هر نوبت: ۲٫۵ میلی‌لیتر (معادل ۶ میلی‌گرم) نمونه instructions',{exact:true}).waitFor();
  // Reuse only the email fragment. Never send a synthetic record to the public site.
  const {careCardNoticeLink}=await import('./care-notice-template.mjs');
  const cardFragment=new URL(careCardNoticeLink('card',activeCaseId)).hash;
  const openMailCard=async (session,owner)=>{
    const tab=await session.context().newPage();
    try{
      await tab.goto(site.origin+'/?autostart=1'+cardFragment);
      await tab.getByRole('button',{name:'نمایش همهٔ کارت‌های حساب',exact:true}).waitFor({timeout:12000});
      const articles=tab.locator('article[id^="consultation-"]');
      if(owner){
        assert.equal(await articles.count(),1);
        assert.equal(await articles.getAttribute('id'),'consultation-'+activeCaseId);
        await articles.getByTestId('family-care-directions').waitFor({timeout:5000});
      }else{
        await tab.getByText('این کارت برای حساب فعلی در دسترس نیست یا دیگر قابل نمایش نیست.',{exact:true}).waitFor({timeout:5000});
        assert.equal(await articles.count(),0);
        assert.equal(await tab.getByTestId('family-care-directions').count(),0);
        assert.equal((await tab.locator('body').innerText()).includes('نمونه medicine'),false);
      }
    }finally{await tab.close();}
  };
  await openMailCard(f,true);
  console.log('PASS: owner opens the issued card through the synthetic email fragment.');
  // A family email locator is not a session or authorization grant.
  const guestCardContext=await browser.newContext({viewport:{width:390,height:844}});
  try {
    const guest=await guestCardContext.newPage();
    await guest.goto(site.origin+'/?autostart=1'+cardFragment);
    await guest.locator('[data-testid="care-entry-family"][aria-pressed="true"]:not([disabled])').waitFor();
    assert.equal(await guest.evaluate(async()=> (await fetch('/api/care/session',{headers:{'x-mano-care':'1'}})).status),401);
    assert.equal(await guest.locator('article[id^="consultation-"]').count(),0);
    assert.equal(await guest.getByTestId('family-care-directions').count(),0);
  } finally {await guestCardContext.close();}
  const pharmacistCardTab=await s.context().newPage();
  try {
    // Chromium may leave the prior context's page visible. The account loader
    // deliberately refuses to publish a workspace into a hidden document.
    await pharmacistCardTab.bringToFront();
    await pharmacistCardTab.goto(site.origin+'/?autostart=1'+cardFragment);
    await pharmacistCardTab.bringToFront();
    const staffLinkState=await pharmacistCardTab.evaluate(async()=>{
      const response=await fetch('/api/care/session',{headers:{'x-mano-care':'1'},cache:'no-store'});
      const account=response.ok?await response.json():null;
      return {status:response.status,role:account?.role??null,route:location.hash.split('?')[0],visibility:document.visibilityState};
    });
    console.log('Staff family-link preflight (no IDs or tokens):',JSON.stringify(staffLinkState));
    assert.deepEqual(staffLinkState,{status:200,role:'pharmacist',route:'#/care-cards',visibility:'visible'});
    await pharmacistCardTab.getByRole('button',{name:'خروج از حساب مستقل',exact:true}).waitFor();
    assert.equal(await pharmacistCardTab.locator('article[id^="consultation-"]').count(),0);
    assert.equal(await pharmacistCardTab.getByTestId('family-care-directions').count(),0);
    console.log('PASS: confirmed pharmacist session renders no family card or pharmacy case entries through a family link.');
    await pharmacistCardTab.getByTestId('family-card-role-mismatch').waitFor();
    await pharmacistCardTab.getByRole('button',{name:'بازگشت به میز داروساز',exact:true}).waitFor();
  } finally {await pharmacistCardTab.close();}
  console.log('PASS: signed-out and pharmacist sessions cannot render a family email card.');
  const cardDirections=cards.getByTestId('family-care-directions');
  await cardDirections.waitFor();
  const issuer=cards.getByTestId('care-issuer-signature');
  await issuer.getByText('داروساز نمونه',{exact:true}).waitFor();
  const issuedIdentity=await f.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const {context}=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const ws=await fetch('/api/care/workspace',{headers:{...headers,'x-mano-context':context}}).then(r=>r.json());
    return ws.cases.find(c=>c.card)?.card;
  });
  assert.equal(issuedIdentity.issuerLabel,'داروساز نمونه');
  for(const key of ['author_id','authorId','verification_ref','verificationRef','review','email'])assert.equal(Object.hasOwn(issuedIdentity,key),false);
  assert.equal(JSON.stringify(issuedIdentity).includes('TEST-ONLY'),false);
  const consentAudit=cards.getByTestId('family-handover-consent');
  await consentAudit.getByText('رضایت ثبت شده · به گزارش داروساز',{exact:true}).waitFor();
  await consentAudit.getByRole('button',{name:'پس گرفتن رضایت دریافت لینک'}).click();
  await consentAudit.getByText('رضایت پس گرفته شده · توسط خانواده',{exact:true}).waitFor();
  await refresh(desk);
  await handover.getByText('خانواده رضایت را پس گرفته است؛ فقط خانواده می‌تواند دوباره آن را ثبت کند.').waitFor();
  assert.equal(await handover.getByRole('textbox').count(),0);
  const deniedConsent=await s.evaluate(async caseId=>{
    const headers={'x-mano-care':'1'};
    const {context}=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const response=await fetch('/api/care/cases/'+caseId+'/handover-consent',{method:'POST',
      headers:{...headers,'x-mano-context':context,'content-type':'application/json'},
      body:JSON.stringify({id:crypto.randomUUID(),decision:'granted',version:'handover-v1'})});
    return response.status;
  },activeCaseId);
  assert.equal(deniedConsent,409);
  // An identical retry of the original staff grant must never supersede a
  // later family revocation, even if the original HTTP response was lost.
  const originalGrant=(await admin.query("SELECT id FROM mano_care.handover_consent_events WHERE case_id=$1 AND source='pharmacist' AND decision='granted'",[activeCaseId])).rows[0].id;
  async function submitConsentAs(page,eventId,decision){
    return page.evaluate(async ({caseId,eventId,decision})=>{
      const headers={'x-mano-care':'1'};
      const {context}=await fetch('/api/care/session',{headers}).then(r=>r.json());
      const response=await fetch('/api/care/cases/'+caseId+'/handover-consent',{method:'POST',
        headers:{...headers,'x-mano-context':context,'content-type':'application/json'},
        body:JSON.stringify({id:eventId,decision,version:'handover-v1'})});
      return response.status;
    },{caseId:activeCaseId,eventId,decision});
  }
  assert.equal(await submitConsentAs(s,originalGrant,'granted'),200);
  assert.equal(await submitConsentAs(otherStaffPage,originalGrant,'granted'),404);
  const stillRevoked=(await admin.query('SELECT source,decision FROM mano_care.handover_consent_events WHERE case_id=$1 ORDER BY created_at,id',[activeCaseId])).rows;
  assert.deepEqual(stillRevoked,[{source:'pharmacist',decision:'granted'},{source:'family',decision:'revoked'}]);
  const foreignAudit=await otherStaffPage.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const {context}=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const ws=await fetch('/api/care/workspace',{headers:{...headers,'x-mano-context':context}}).then(r=>r.json());
    return ws.handoverConsentEvents;
  });
  assert.deepEqual(foreignAudit,[]);
  await refresh(desk);
  assert.equal(await handover.getByRole('textbox').count(),0);
  await consentAudit.getByRole('button',{name:'ثبت رضایت توسط خانواده'}).click();
  await consentAudit.getByText('رضایت ثبت شده · توسط خانواده',{exact:true}).waitFor();
  const auditRows=(await admin.query('SELECT source,decision FROM mano_care.handover_consent_events WHERE case_id=$1 ORDER BY created_at,id',[activeCaseId])).rows;
  assert.deepEqual(auditRows,[{source:'pharmacist',decision:'granted'},{source:'family',decision:'revoked'},{source:'family',decision:'granted'}]);
  assert.equal(await cardDirections.evaluate(el=>{
    const match=el.closest('article')?.querySelector('[data-testid="care-package-match"]');
    return Boolean(match && (el.compareDocumentPosition(match) & Node.DOCUMENT_POSITION_FOLLOWING));
  }),true,'Confirmed instructions precede optional package matching');
  const patientSnapshot=cards.getByTestId('care-patient-snapshot');
  await patientSnapshot.waitFor();
  const syringeGuide=cards.getByTestId('oral-syringe-guide');
  await syringeGuide.waitFor();
  assert.equal(await syringeGuide.getByRole('img').count(),1);
  const scaleTicks=await syringeGuide.locator('line[data-volume-ul]').evaluateAll(lines=>lines.map(line=>({ul:Number(line.getAttribute('data-volume-ul')),x:Number(line.getAttribute('x1')),selected:line.getAttribute('data-selected')==='true'})));
  assert.equal(scaleTicks.length,11);
  assert.deepEqual(scaleTicks[0],{ul:0,x:36,selected:false});
  assert.deepEqual(scaleTicks.at(-1),{ul:5000,x:284,selected:false});
  assert.deepEqual(scaleTicks.filter(tick=>tick.selected),[{ul:2500,x:160,selected:true}]);
  assert.ok(scaleTicks.every((tick,i)=>i===0||tick.x>scaleTicks[i-1].x));
  assert.equal(await syringeGuide.locator('svg').getAttribute('direction'),'ltr');
  assert.ok((await syringeGuide.textContent()).includes('۰٫۵ mL'));
  const unitsGuide=cards.getByTestId('oral-volume-units-guide');
  await unitsGuide.locator('summary').click();
  assert.equal(await unitsGuide.getByTestId('volume-unit-example').count(),3);
  assert.ok((await unitsGuide.textContent()).includes('۷٫۵ mL'));
  assert.ok((await unitsGuide.textContent()).includes('قاشق خانگی چای‌خوری، مرباخوری و غذاخوری حجم ثابتی ندارد'));
  assert.ok((await unitsGuide.getByTestId('product-specific-drop-note').textContent()).includes('مانو تبدیل خودکار انجام نمی‌دهد'));
  assert.ok((await patientSnapshot.textContent()).includes('2025-01-01'));
  assert.ok((await patientSnapshot.textContent()).includes('۱۰ کیلوگرم'));
  const recordedSnapshot=await f.evaluate(async()=>{
    const headers={'x-mano-care':'1'};
    const {context}=await fetch('/api/care/session',{headers}).then(r=>r.json());
    const ws=await fetch('/api/care/workspace',{headers:{...headers,'x-mano-context':context}}).then(r=>r.json());
    return ws.cases.find(c=>c.card)?.card.patientSnapshot;
  });
  assert.deepEqual(recordedSnapshot,{ageMonths:18,weightGrams:10000,weightDate:'2025-01-01',ageDate:'2025-01-02'});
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
  await createChildForm.locator('[name=alias]').fill('کودک دوم آزمایشی');
  await createChildForm.locator('[name=ageMonths]').fill('48');
  await createChildForm.getByRole('button',{name:'ثبت کودک در حساب',exact:true}).click();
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
        adherence: 'as_directed', actionLevel: 'pharmacist_review', noteText: 'پیگیری ساختگی ناسازگار', shareConsent:'followup-share-v1' }),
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

  await cards.getByTestId('family-care-workspace-summary').waitFor();
  const quickFollowup = cards.locator('[id="consultation-'+activeCaseId+'"]').getByTestId('family-card-quick-followup');
  await quickFollowup.getByRole('button',{name:'ثبت پیگیری این کارت'}).click();
  assert.equal(await followupForm.locator('[name=childId]').inputValue(),lostId);
  assert.equal(await followupForm.locator('[name=caseId]').inputValue(),activeCaseId);
  const shareBox = followupForm.locator('[name=shareConsent]');
  assert.equal(await shareBox.isChecked(),false);
  const followupSubmit = followupForm.getByRole('button',{name:'ثبت پیگیری منزل'});
  assert.equal(await followupSubmit.isDisabled(),true);
  await shareBox.check();
  await followupForm.locator('[name=noteText]').fill('ویرایش ساختگی');
  assert.equal(await shareBox.isChecked(),false);
  await followupForm.locator('[name=symptomTrend]').selectOption('worsening');
  assert.ok(await followupForm.getByTestId('private-followup-urgent').isVisible());
  assert.equal(await followupSubmit.isDisabled(),true);
  assert.equal(await shareBox.count(),0);
  await followupForm.locator('[name=caseId]').selectOption('');
  assert.equal(await followupSubmit.isDisabled(),false);
  await followupToggle.click();

  for (const [caseId, note] of [[activeCaseId, 'پیگیری ساختگی مشترک'], ['', 'پیگیری ساختگی خصوصی']]) {
    await followupToggle.click();
    await followupForm.locator('[name=childId]').selectOption(lostId);
    await followupForm.locator('[name=caseId]').selectOption(caseId);
    await followupForm.locator('[name=symptomTrend]').selectOption('unchanged');
    await followupForm.locator('[name=adherence]').selectOption('as_directed');
    await followupForm.locator('[name=actionLevel]').selectOption('pharmacist_review');
    await followupForm.locator('[name=noteText]').fill(note);
    if(caseId) await followupForm.locator('[name=shareConsent]').check();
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
  const caseHistory=cards.locator('[id="consultation-'+activeCaseId+'"]').getByTestId('case-care-history');
  await caseHistory.getByText('صدور کارت توسط داروساز',{exact:true}).waitFor();
  assert.equal(await caseHistory.getByText('ثبت گزارش پیگیری خانواده',{exact:true}).count(),1,'Only the linked follow-up belongs to the case history');
  assert.deepEqual(await historyFrom(otherStaffPage), { labs: [], followups: [] });
  await refresh(desk);
  for (const [page, workspace] of [[f,cards],[s,desk]]) {
    const linkedCase=workspace.locator('[id="consultation-'+activeCaseId+'"]');
    const linkedFollowups=linkedCase.getByTestId('case-linked-followups');
    await linkedFollowups.waitFor();
    assert.match(await linkedFollowups.textContent(),/۱ گزارش پیگیری/);
    await linkedFollowups.getByRole('button',{name:'مشاهده گزارش مرتبط'}).click();
    const sharedReport=workspace.locator('article[id^="followup-record-"]').filter({hasText:'پیگیری ساختگی مشترک'});
    await sharedReport.waitFor();
    assert.equal(await sharedReport.evaluate(el=>document.activeElement===el),true);
    await sharedReport.getByTestId('followup-open-case').click();
    assert.equal(await linkedCase.evaluate(el=>document.activeElement===el),true);
  }
  assert.equal(await cards.locator('article[id^="followup-record-"]').filter({hasText:'پیگیری ساختگی خصوصی'}).getByTestId('followup-open-case').count(),0);
  assert.equal(await desk.getByText('پیگیری ساختگی خصوصی',{exact:true}).count(),0);
  const staffReport=desk.locator('article[id^="followup-record-"]').filter({hasText:'پیگیری ساختگی مشترک'});
  const familyReport=cards.locator('article[id^="followup-record-"]').filter({hasText:'پیگیری ساختگی مشترک'});
  const receiptStatus=staffReport.getByTestId('followup-receipt-status');
  await receiptStatus.getByText('هنوز تأیید مشاهده ثبت نشده است.',{exact:true}).waitFor();
  assert.equal(await familyReport.getByRole('button',{name:'ثبت مشاهده گزارش'}).count(),0);
  s.once('dialog',dialog=>dialog.dismiss());
  await receiptStatus.getByRole('button',{name:'ثبت مشاهده گزارش'}).click();
  await receiptStatus.getByText('هنوز تأیید مشاهده ثبت نشده است.',{exact:true}).waitFor();
  s.once('dialog',dialog=>dialog.accept());
  await receiptStatus.getByRole('button',{name:'ثبت مشاهده گزارش'}).click();
  await receiptStatus.getByText(/مشاهده توسط داروساز ثبت شد/).waitFor();
  await f.reload();
  await familyReport.getByTestId('followup-receipt-status').getByText(/مشاهده توسط داروساز ثبت شد/).waitFor();
  const linkedReply=staffReport.getByTestId('followup-linked-reply');
  const replyForm=linkedReply.locator('form');
  await replyForm.locator('[name=replyText]').fill('پاسخ اختصاصی ساختگی');
  await replyForm.locator('[name=confirmed]').check();
  await replyForm.getByRole('button',{name:'ثبت پاسخ اختصاصی'}).click();
  await linkedReply.getByText('پاسخ اختصاصی ساختگی',{exact:true}).waitFor();
  assert.equal(await linkedReply.locator('form').count(),0);
  await f.reload();
  await familyReport.getByTestId('followup-linked-reply').getByText('پاسخ اختصاصی ساختگی',{exact:true}).waitFor();
  assert.equal(await familyReport.getByTestId('followup-linked-reply').locator('form').count(),0);
  assert.equal(await cards.locator('article[id^="followup-record-"]').filter({hasText:'پیگیری ساختگی خصوصی'}).getByTestId('followup-linked-reply').count(),0);
  assert.equal(await cards.locator('article[id^="followup-record-"]').filter({hasText:'پیگیری ساختگی خصوصی'}).getByTestId('followup-receipt-status').count(),0);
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
  await cards.getByText(expectedInstructions,{exact:true}).waitFor({state:'hidden'});
  const recalledEmailTab=await f.context().newPage();
  try {
    await recalledEmailTab.goto(site.origin+'/?autostart=1'+cardFragment);
    const recalledArticle=recalledEmailTab.locator('article[id="consultation-'+activeCaseId+'"]');
    await recalledArticle.getByText('این کارت باطل شده است؛ دستور قبلی معتبر نیست.',{exact:true}).waitFor();
    assert.equal(await recalledArticle.getByTestId('family-care-directions').count(),0);
    assert.equal(await recalledArticle.getByText(expectedInstructions,{exact:true}).count(),0);
  } finally {await recalledEmailTab.close();}
  console.log('PASS: an old email link shows recall warning, never prior directions.');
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
  const correction=desk.locator('article').filter({has:s.getByText('درخواست اصلاح آزمایشی',{exact:true})});
  for(const name of ['medicine','strength','instructions','followUp'])await correction.locator('[name='+name+']').fill('اصلاح آزمایشی '+name);
  await correction.locator('[name=reviewMode]').selectOption('other');
  await correction.locator('[name=reviewSource]').fill('Synthetic fixture reference v2');
  await attest(correction);
  await correction.getByRole('button',{name:'صدور کارت مراقبت'}).click();
  await correction.getByText('اصلاح آزمایشی instructions',{exact:true}).waitFor();
  await refresh(cards);await cards.getByText('اصلاح آزمایشی instructions',{exact:true}).waitFor();
  await cards.getByText(expectedInstructions,{exact:true}).waitFor({state:'hidden'});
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
  await issued.getByText('اصلاح آزمایشی instructions',{exact:true}).waitFor({state:'hidden'});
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
  await openMailCard(other,false);
  console.log('PASS: second family cannot open the same email card or see instructions.');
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
  // The restore/auth fixture must retain the base schema until its own auth
  // migrations are installed. CI also runs this entire pilot on a fresh
  // database without this flag, so all extension tests remain mandatory.
  if(env.MANO_CARE_TEST_BASE_ONLY==='true'){
    if(env.GITHUB_ACTIONS!=='true')throw Error('Base-only fixture is CI-only');
    console.log('Base fixture complete; extension tests run separately on a fresh disposable database.');
  }else{
    await testClinicalGovernance(admin,pool);
    await testMultiCardIssuance(admin,pool,site,env);
    await testNoticeOutbox(admin,pool);
    await testPushRegistration(admin,pool,site,env);
  }
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await pool.end();await admin.end();}
