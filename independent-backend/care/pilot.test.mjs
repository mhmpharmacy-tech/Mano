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
  const f=await account(family.invitation,true),s=await account(staff.invitation,false);
  const profile=f.getByTestId('private-care-profile');
  const desk=s.getByTestId('private-care-desk');
  const request=f.getByTestId('private-care-desk');
  const cards=f.getByTestId('private-care-cards');
  await profile.locator('[name=alias]').fill('کودک نمونه');await profile.locator('[name=ageMonths]').fill('12');
  await profile.getByRole('button',{name:'ثبت کودک در حساب'}).click();await profile.getByText(/کودک نمونه ·/).waitFor();
  await profile.getByRole('button',{name:'درخواست از داروخانه'}).click();
  await request.locator('[name=pharmacyId]').selectOption(pharmacy.id);await request.locator('[name=question]').fill('پرسش آزمایشی');await request.locator('[name=consent]').check();
  await request.getByRole('button',{name:'ارسال درخواست مراقبت'}).click();await request.getByText('پرسش آزمایشی',{exact:true}).waitFor();
  const refresh=async p=>p.getByRole('button',{name:'به‌روزرسانی پرونده‌ها'}).click();
  await refresh(desk);
  for(const name of ['medicine','strength','instructions','followUp'])await desk.locator('[name='+name+']').fill('نمونه '+name);
  await desk.locator('[name=attested]').check();await desk.getByRole('button',{name:'صدور کارت مراقبت'}).click();
  await desk.locator('[name=text]').waitFor();
  await f.goto(site.origin+'/?autostart=1#/');
  await f.getByRole('button',{name:'ادامهٔ مراقبت داروخانه',exact:true}).click();
  await cards.getByText('نمونه instructions',{exact:true}).waitFor();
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
  await cards.getByText('نمونه instructions',{exact:true}).waitFor({state:'hidden'});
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
  f.once('dialog',d=>d.accept());await cards.getByRole('button',{name:'لغو دسترسی داروخانه'}).click();await cards.getByText('دسترسی داروخانه لغو شده است.').waitFor();
  await refresh(desk);await desk.getByText('پرسش آزمایشی',{exact:true}).waitFor({state:'hidden'});
  await cards.getByRole('button',{name:'خروج از حساب مستقل'}).click();await cards.getByText('ورود با کلید عبور',{exact:true}).waitFor();
  console.log('PASS: independent passkeys, family profile, pharmacist issuance, bidirectional follow-up, session reload, safety recall, withdrawal and logout');
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await pool.end();await admin.end();}
