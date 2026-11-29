import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { X509Certificate,createHash } from 'node:crypto';
import https from 'node:https';
import { chromium } from 'playwright';
import { careApp } from './host.mjs';
import { connectDatabase,verifyDatabase } from './database.mjs';
import { operate,sendFamilyInvite } from './operator.mjs';
import { once } from 'node:events';

const env=process.env;
if(env.MANO_CARE_TEST_DISPOSABLE!=='true') throw Error('Disposable test database required');
const admin=connectDatabase(env.MANO_CARE_OPERATOR_URL,env.MANO_CARE_DB_CA_FILE,true);
const pool=connectDatabase(env.MANO_CARE_DATABASE_URL,env.MANO_CARE_DB_CA_FILE);
let server,browser;
try{
  await admin.query(readFileSync(new URL('schema.sql',import.meta.url),'utf8'));
  await verifyDatabase(pool);
  const pharmacy=await operate(admin,'pharmacy',{name:'داروخانه نمونه'});
  const family=await operate(admin,'family',{label:'خانواده نمونه'});
  const staff=await operate(admin,'pharmacist',{label:'داروساز نمونه',pharmacyId:pharmacy.id,verificationRef:'TEST-ONLY'});
  await sendFamilyInvite('09100000000',family.invitation,{MANO_CARE_SMS_ENABLED:'true',KAVENEGAR_API_KEY:'a'.repeat(64),MANO_CARE_SMS_TEMPLATE:'test'},async(_url,opts)=>{
    assert.equal(opts.body.get('token'),family.invitation);return Response.json({return:{status:200},entries:[{messageid:1}]});});
  const site=new URL('https://localhost:18348');
  const cert=readFileSync(env.MANO_CARE_TLS_CERT_FILE);
  server=https.createServer({cert,key:readFileSync(env.MANO_CARE_TLS_KEY_FILE)},careApp(pool,site,new URL('../../dist',import.meta.url).pathname));
  server.listen(18348,'127.0.0.1');await once(server,'listening');
  const pin=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
  browser=await chromium.launch({executablePath:env.MANO_CHROMIUM,args:['--ignore-certificate-errors-spki-list='+pin]});
  async function account(invitation,mobile){
    const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1100,height:800}});
    const cdp=await page.context().newCDPSession(page);await cdp.send('WebAuthn.enable');
    await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true}});
    await page.goto(site.origin+'/?autostart=1#/'+(mobile?'my-child':'ask-pharmacist'));
    await page.getByLabel('کد دعوت داروخانه').fill(invitation);await page.getByRole('button',{name:'ثبت کلید عبور',exact:true}).click();
    await page.getByText(/کلید ثبت شد/).waitFor();
    await page.getByRole('button',{name:'ورود با کلید عبور',exact:true}).click();await page.getByRole('button',{name:'خروج از حساب مستقل'}).waitFor();
    return page;
  }
  // Separate browser contexts represent two devices on the same family account.
  const phone='09100000001', password='TEST family phrase 2026!';
  const enrolled=await operate(admin,'family-password',{label:'خانواده مشترک آزمایشی',phone});
  const a=await browser.newPage({viewport:{width:360,height:800}});
  const b=await browser.newPage({viewport:{width:390,height:844}});
  for(const page of [a,b]) await page.goto(site.origin+'/?autostart=1#/my-child');
  await a.getByText('اولین ورود با دعوت داروخانه',{exact:true}).click();
  const registration=a.getByTestId('family-password-register');
  await registration.locator('[name=phone]').fill('۰۹۱۰۰۰۰۰۰۰۱');
  await registration.locator('[name=familyInvitation]').fill(enrolled.invitation);
  await registration.locator('[name=password]').fill(password);
  await registration.locator('[name=repeatPassword]').fill(password);
  await registration.getByRole('button',{name:'ساخت رمز خانواده'}).click();
  await a.getByText(/رمز خانواده ثبت شد/).waitFor();
  async function passwordLogin(page,secret){
    const form=page.getByTestId('family-password-login');
    await form.locator('[name=phone]').fill(phone);
    await form.locator('[name=password]').fill(secret);
    await form.getByRole('button',{name:'ورود خانواده',exact:true}).click();
  }
  await passwordLogin(a,'incorrect test password');
  await a.getByText('ورود یا دعوت‌نامه معتبر لازم است.',{exact:true}).waitFor();
  await passwordLogin(a,password);await a.getByRole('button',{name:'خروج از حساب مستقل'}).waitFor();
  const aProfile=a.getByTestId('private-care-profile');
  for(const [alias,age] of [['فرزند اول آزمایشی','12'],['فرزند دوم آزمایشی','48']]){
    await aProfile.locator('[name=alias]').fill(alias);
    await aProfile.locator('[name=ageMonths]').fill(age);
    await aProfile.getByRole('button',{name:'ثبت کودک در حساب'}).click();
    await aProfile.getByText(new RegExp(alias+' ·')).waitFor();
  }
  await passwordLogin(b,password);await b.getByRole('button',{name:'خروج از حساب مستقل'}).waitFor();
  const bProfile=b.getByTestId('private-care-profile');
  await bProfile.getByText(/فرزند اول آزمایشی ·/).waitFor();
  await bProfile.getByText(/فرزند دوم آزمایشی ·/).waitFor();
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.children WHERE family_id=$1',[enrolled.accountId])).rows[0].n,2);
  const sessionInfo=async page=>page.evaluate(async()=>fetch('/api/care/session',{headers:{'x-mano-care':'1'}}).then(async r=>({status:r.status,body:await r.json()})));
  const aa=await sessionInfo(a),bb=await sessionInfo(b);
  assert.equal(aa.status,200);assert.equal(bb.status,200);
  assert.notEqual(aa.body.context,bb.body.context);
  await aProfile.getByRole('button',{name:'خروج از حساب مستقل'}).click();
  await a.getByTestId('family-password-login').waitFor();
  assert.equal((await sessionInfo(a)).status,401);
  assert.equal((await sessionInfo(b)).status,200);
  await passwordLogin(a,password);await a.getByRole('button',{name:'خروج از حساب مستقل'}).waitFor();
  b.once('dialog',d=>d.accept());
  await bProfile.getByRole('button',{name:'خروج از همه دستگاه‌ها'}).click();
  await b.getByTestId('family-password-login').waitFor();
  assert.equal((await sessionInfo(a)).status,401);
  assert.equal((await sessionInfo(b)).status,401);
  const reset=await operate(admin,'recover',{accountId:enrolled.accountId,identityRechecked:true});
  assert.equal(reset.accountId,enrolled.accountId);
  assert.equal((await admin.query('SELECT verifier FROM mano_care.family_passwords WHERE account_id=$1',[enrolled.accountId])).rows[0].verifier,null);
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.children WHERE family_id=$1',[enrolled.accountId])).rows[0].n,2);
  await a.close();await b.close();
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
  await profile.getByRole('button',{name:'ثبت کودک در حساب'}).click();await profile.getByText(/کودک نمونه ·/).waitFor();
  await profile.getByRole('button',{name:'درخواست از داروخانه'}).click();
  await request.locator('[name=pharmacyId]').selectOption(pharmacy.id);await request.locator('[name=question]').fill('پرسش آزمایشی');await request.locator('[name=consent]').check();
  await request.getByRole('button',{name:'ارسال درخواست مراقبت'}).click();await request.getByText('پرسش آزمایشی',{exact:true}).waitFor();
  await request.getByTestId('family-case-status').getByText('درخواست ارسال شده؛ هنوز دستور جدید صادر نشده است',{exact:true}).waitFor();
  assert.equal(await request.getByTestId('private-family-care-card').count(),0);
  const refresh=async p=>p.getByRole('button',{name:'به‌روزرسانی پرونده‌ها'}).click();
  await refresh(desk);
  const issueForm=desk.getByTestId('private-care-issue-form');
  await issueForm.waitFor({state:'visible'});
  assert.equal(await issueForm.count(),1);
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
  for(const name of ['patientReviewed','productReviewed','regimenReviewed','riskReviewed','attested']) {
    assert.equal(await issueForm.locator('[name='+name+']').isChecked(),false, name+' must be cleared after editing');
  }
  await attest(issueForm);
  await issueForm.getByRole('button',{name:'صدور کارت مراقبت'}).click();
  await desk.locator('[name=text]').waitFor();
  await f.goto(site.origin+'/?autostart=1#/');
  await f.getByRole('button',{name:'ادامهٔ مراقبت داروخانه',exact:true}).click();
  const familyGuide=cards.getByTestId('private-family-care-card');
  await familyGuide.getByTestId('family-instructions').waitFor();
  assert.equal(await familyGuide.getByTestId('family-instructions').textContent(),'نمونه instructions');
  assert.equal(await familyGuide.getByTestId('family-strength').textContent(),'نمونه strength');
  assert.equal(await familyGuide.getByTestId('family-medicine').textContent(),'نمونه medicine');
  assert.equal(await familyGuide.getByTestId('family-follow-up').textContent(),'نمونه followUp');
  assert.equal(await familyGuide.getByText('Synthetic fixture reference v1',{exact:true}).count(),0);
  await familyGuide.getByRole('button',{name:'دستور برایم روشن نیست؛ سؤال دارم'}).click();
  assert.equal(await cards.locator('[name=text]').evaluate(el=>el===document.activeElement),true);
  assert.equal(await familyGuide.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await cards.getByTestId('family-refresh-status').locator('time').waitFor();
  await cards.getByTestId('family-case-status').getByText('کارت مراقبت صادر شده است',{exact:true}).waitFor();
  await f.context().setOffline(true);
  await cards.getByTestId('family-unavailable').waitFor();
  await familyGuide.waitFor({state:'hidden'});
  await f.context().setOffline(false);
  await refresh(cards);
  await familyGuide.getByTestId('family-instructions').waitFor();
  assert.equal(await familyGuide.getByTestId('family-instructions').textContent(),'نمونه instructions');
  const reports=cards.getByTestId('private-administration-reports');
  await reports.getByTestId('latest-administration').getByText('هنوز گزارشی برای این کارت ثبت نشده است.',{exact:true}).waitFor();
  await reports.getByText('ثبت گزارشی از مصرف انجام‌شده',{exact:true}).click();
  await reports.getByLabel('مصرف انجام شده و این ثبت مربوط به همین کارت است.').check();
  await reports.getByRole('button',{name:'ثبت گزارش مصرف انجام‌شده'}).click();
  await reports.getByTestId('latest-administration').getByText('خانواده مصرف را گزارش کرده است',{exact:true}).waitFor();
  const reportCase=(await admin.query('SELECT case_id FROM mano_care.cards')).rows[0].case_id;
  const initial=(await admin.query('SELECT id FROM mano_care.administration_reports WHERE case_id=$1',[reportCase])).rows[0].id;
  const reportRequest=async(page,caseId,bodies)=>page.evaluate(async({caseId,bodies})=>{
    const headers={'x-mano-care':'1'};
    const a=await fetch('/api/care/session',{headers}).then(r=>r.json());
    return Promise.all(bodies.map(body=>fetch('/api/care/cases/'+caseId+'/administration',{
      method:'POST',headers:{...headers,'x-mano-context':a.context,'content-type':'application/json'},body:JSON.stringify(body)
    }).then(r=>r.status)));
  },{caseId,bodies});
  const candidates=['c1111111-1111-4111-8111-111111111111','c2222222-2222-4222-8222-222222222222'].map(id=>({id,previousId:initial,kind:'reported',confirmed:true}));
  assert.deepEqual(await reportRequest(s,reportCase,[candidates[0]]),[403]);
  const statuses=await reportRequest(f,reportCase,candidates);
  assert.deepEqual([...statuses].sort(),[200,409]);
  const winner=candidates[statuses.indexOf(200)];
  assert.deepEqual(await reportRequest(f,reportCase,[winner]),[200]);
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.administration_reports')).rows[0].n,2);
  await refresh(cards);
  await reports.getByText('آخرین ثبت اشتباه بود',{exact:true}).click();
  await reports.getByLabel('فقط ثبت گزارش قبلی را اصلاح می‌کنم.').check();
  await reports.getByRole('button',{name:'ثبت اصلاح گزارش'}).click();
  await reports.getByTestId('latest-administration').getByText('آخرین گزارش با ثبت اصلاحی مشخص شده است',{exact:true}).waitFor();
  assert.equal((await admin.query('SELECT count(*)::int AS n FROM mano_care.administration_reports')).rows[0].n,3);
  await refresh(desk);
  await desk.getByTestId('private-administration-reports').getByTestId('latest-administration').getByText('آخرین گزارش با ثبت اصلاحی مشخص شده است',{exact:true}).waitFor();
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
  await cards.getByTestId('family-case-status').getByText('کارت قبلی لغو شده است',{exact:true}).waitFor();
  await cards.getByText('نمونه instructions',{exact:true}).waitFor({state:'hidden'});
  await familyGuide.waitFor({state:'hidden'});
  await reports.getByText('سابقه قبلی؛ ثبت جدید در این کارت فعال نیست.',{exact:true}).waitFor();
  assert.equal(await reports.getByRole('button',{name:'ثبت گزارش مصرف انجام‌شده'}).count(),0);
  assert.deepEqual(await reportRequest(f,reportCase,[{id:'c3333333-3333-4333-8333-333333333333',previousId:null,kind:'reported',confirmed:true}]),[409]);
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
  await cards.getByText('نمونه instructions',{exact:true}).waitFor({state:'hidden'});
  await oldCard.getByText('این کارت باطل شده است؛ دستور قبلی معتبر نیست.').waitFor();
  const counts=(await admin.query('SELECT (SELECT count(*)::int FROM mano_care.cards) AS cards,(SELECT count(*)::int FROM mano_care.card_recalls) AS recalls')).rows[0];
  assert.deepEqual(counts,{cards:2,recalls:1});
  const reviewRows=(await admin.query("SELECT review->>'mode' AS mode,review->>'version' AS version FROM mano_care.cards ORDER BY issued_at")).rows;
  assert.deepEqual(reviewRows,[{mode:'liquid',version:'review-v1'},{mode:'other',version:'review-v1'}]);
  f.once('dialog',d=>d.accept());await oldCard.getByRole('button',{name:'لغو دسترسی داروخانه'}).click();await oldCard.getByText('دسترسی داروخانه لغو شده است.').waitFor();
  await refresh(desk);await desk.getByText('پرسش آزمایشی',{exact:true}).waitFor({state:'hidden'});
  await cards.getByRole('button',{name:'خروج از حساب مستقل'}).click();await cards.getByText('ورود با کلید عبور',{exact:true}).waitFor();
  console.log('PASS: independent passkeys, family profile, pharmacist issuance, bidirectional follow-up, session reload, safety recall, withdrawal and logout');
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await pool.end();await admin.end();}
