import http from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {connectDatabase,verifyOperatorDatabase} from './database.mjs';
import {familyKey} from './family-crypto.mjs';
import {provisionEmailOnlyFamily} from './family-operator.mjs';
import {listOwnerFamilies,disableOwnerFamily} from './owner-accounts.mjs';
import {listOwnerStaff,listOwnerPharmacies,createPendingOwnerStaff,setOwnerStaffAccess,setupOwnerStaffEmail} from './owner-staff.mjs';

// Never mount this handler in the public app. Requires owner-controlled, trusted workstation.
// The capability is kept in a URL fragment and JS memory, not browser storage or request URLs.
const html=(nonce)=>`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مدیریت حساب مانوکید</title><style nonce="${nonce}">*{box-sizing:border-box}body{font-family:Tahoma,Arial,sans-serif;background:#f6f7f3;color:#203b34;margin:0;padding:24px}main{max-width:520px;margin:6vh auto;background:white;padding:28px;border:1px solid #d6e0d9;border-radius:20px}label{display:block;margin:16px 0}input[type=email]{display:block;width:100%;margin-top:8px;padding:12px;border:1px solid #aebfb7;border-radius:10px;font-size:16px}button{width:100%;background:#28644f;color:white;padding:14px;border:0;border-radius:12px;font-size:16px}button:disabled{opacity:.5}p{line-height:1.9}#status{min-height:40px}</style><main><h1>مدیریت حساب خانواده</h1><p>پنل مستقل مدیر، فقط برای داده ساختگی. حساب موجود دارای رمز یا کلید عبور تغییر نمی‌کند.</p><form id="form"><label>ایمیل خانواده<input id="email" type="email" required maxlength="254" dir="ltr" autocomplete="off"></label><label><input id="checked" type="checkbox" required> هویت و مالکیت ایمیل را بررسی کرده‌ام.</label><button id="submit" disabled>ایجاد یا فعال‌سازی حساب</button></form><p id="status" role="status" aria-live="polite"></p><p>پس از فعال‌سازی، خانواده از صفحه ورود مانوکید کد ایمیلی درخواست می‌کند. این پنل کد ورود یا رمز را نمایش نمی‌دهد.</p><section aria-label="حساب‌های خانواده"><h2>حساب‌های موجود</h2><p>غیرفعال‌سازی، ورود و نشست‌ها را متوقف می‌کند؛ پرونده حذف نمی‌شود. فعال‌سازی مجدد به بررسی مستقل هویت نیاز دارد.</p><button id="refresh" type="button">نمایش حساب‌ها</button><ul id="accounts"></ul><button id="next" type="button" hidden>صفحه بعد</button></section><section aria-label="مدیریت داروسازان"><h2>مدیریت داروسازان</h2><p>حساب جدید تا تأیید هویت حرفه‌ای قفل است. تأیید دسترسی به معنی ثبت روش ورود یا رضایت خانواده نیست.</p><form id="staffForm"><label>نام داروساز<input id="staffLabel" required maxlength="80"></label><label>داروخانه<select id="staffPharmacy" required></select></label><button type="button" id="pharmacyLoad">دریافت داروخانه‌ها</button><button type="submit" id="staffCreate">ثبت حساب قفل‌شده</button></form><button type="button" id="staffLoad">نمایش داروسازان</button><ul id="staffList"></ul><button type="button" id="staffNext" hidden>صفحه بعد</button></section></main><script nonce="${nonce}">const token=location.hash.slice(1);history.replaceState(null,'',location.pathname);const form=document.getElementById('form'),submit=document.getElementById('submit'),status=document.getElementById('status');submit.disabled=!/^[a-f0-9]{64}$/.test(token);if(submit.disabled)status.textContent='پیوند ورود مدیر معتبر نیست؛ پنل را از نشانی آغاز اجرا باز کنید.';form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;status.textContent='در حال ثبت…';try{const r=await fetch('/family',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({email:document.getElementById('email').value,identityRechecked:document.getElementById('checked').checked})});const j=await r.json();if(!r.ok||!j.ok)throw Error();status.textContent=j.status==='already_enabled'?'این حساب قبلاً فعال شده است.':'حساب آماده است؛ خانواده می‌تواند کد ورود درخواست کند.';form.reset();}catch{status.textContent='ثبت نشد. حساب یا پیکربندی را در محیط مدیر بررسی کنید.';}finally{submit.disabled=false;}});const refresh=document.getElementById('refresh'),next=document.getElementById('next'),list=document.getElementById('accounts');let cursor=null;async function request(path,data){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(data)});const j=await r.json();if(!r.ok||!j.ok)throw Error();return j;}async function load(after){refresh.disabled=next.disabled=true;try{const result=await request('/accounts',{after});list.replaceChildren();for(const account of result.accounts){const li=document.createElement('li'),label=document.createElement('p');label.textContent=account.email+' — '+(account.active?'فعال':'غیرفعال');li.append(label);if(account.active){const button=document.createElement('button');button.type='button';button.textContent='غیرفعال‌سازی حساب';button.addEventListener('click',async()=>{if(!confirm('ورود '+account.email+' متوقف و نشست‌های آن باطل شود؟ پرونده حذف نمی‌شود.'))return;button.disabled=true;try{await request('/disable',{accountId:account.accountId,confirmed:true});await load(null);status.textContent='حساب غیرفعال و نشست‌ها باطل شد؛ پرونده محفوظ است.';}catch{status.textContent='نتیجه تأیید نشد؛ وضعیت حساب را تازه‌سازی کنید.';button.disabled=false;}});li.append(button);}list.append(li);}cursor=result.next;next.hidden=!cursor;}catch{status.textContent='فهرست دریافت نشد؛ اتصال و مجوز مدیر را بررسی کنید.';}finally{refresh.disabled=next.disabled=false;}}refresh.disabled=submit.disabled;next.disabled=submit.disabled;refresh.addEventListener('click',()=>load(null));next.addEventListener('click',()=>load(cursor));const byId=id=>document.getElementById(id);const staffList=byId('staffList'),staffNext=byId('staffNext'),staffForm=byId('staffForm');let staffCursor=null;async function staffLoad(after){try{const result=await request('/staff/list',{after});staffList.replaceChildren();for(const account of result.accounts){const li=document.createElement('li'),p=document.createElement('p');p.textContent=account.label+' — '+account.pharmacy+' — '+(account.active?'فعال':account.pending?'در انتظار تأیید':'تعلیق')+(account.hasKey?' — دارای کلید':' — بدون کلید');li.append(p);const b=document.createElement('button');b.type='button';b.textContent=account.active?'تعلیق دسترسی':'تأیید دسترسی';b.disabled=!account.active&&!account.pharmacyActive;b.onclick=async()=>{const action=account.active?'suspend':'approve';let verificationRef=null;if(action==='approve'){verificationRef=prompt('مرجع بررسی واقعی هویت و صلاحیت حرفه‌ای؛ بدون اطلاعات بیمار');if(!verificationRef)return;}if(!confirm('تغییر دسترسی '+account.label+' را تأیید می‌کنید؟'))return;b.disabled=true;try{await request('/staff/access',{accountId:account.accountId,action,confirmed:true,verificationRef});await staffLoad(null);status.textContent='وضعیت دسترسی ثبت شد.';}catch{status.textContent='تغییر دسترسی تأیید نشد.';b.disabled=false;}};li.append(b);if(account.active&&!account.hasKey){const setup=document.createElement('button');setup.type='button';setup.textContent='آماده‌سازی ورود ایمیلی';setup.onclick=async()=>{const email=prompt('ایمیل شخصی داروساز پس از بررسی مالکیت');if(!email||!confirm('هویت و مالکیت ایمیل بررسی شده است؟'))return;setup.disabled=true;try{const result=await request('/staff/setup',{accountId:account.accountId,email,confirmed:true});const output=document.createElement('input');output.readOnly=true;output.dir='ltr';output.value=result.code;output.setAttribute('aria-label','کد خصوصی فعال‌سازی، اعتبار ۱۵ دقیقه');li.append(output);output.select();status.textContent='کد را فقط به داروساز تأییدشده تحویل دهید. رمز را خود داروساز انتخاب می‌کند.';}catch{status.textContent='آماده‌سازی ورود ایمیلی انجام نشد.';}finally{setup.disabled=false;}};li.append(setup);}staffList.append(li);}staffCursor=result.next;staffNext.hidden=!staffCursor;}catch{status.textContent='فهرست داروسازان دریافت نشد.';}}byId('staffLoad').onclick=()=>staffLoad(null);staffNext.onclick=()=>staffLoad(staffCursor);byId('pharmacyLoad').onclick=async()=>{try{const select=byId('staffPharmacy');select.replaceChildren();let after=null;for(let n=0;n<20;n++){const r=await request('/staff/pharmacies',{after});for(const pharmacy of r.pharmacies){const option=document.createElement('option');option.value=pharmacy.id;option.textContent=pharmacy.name;select.append(option);}after=r.next;if(!after)break;}if(after)status.textContent='فهرست داروخانه‌ها محدود به هزار مورد اول است.';}catch{status.textContent='فهرست داروخانه‌ها دریافت نشد.';}};staffForm.onsubmit=async e=>{e.preventDefault();if(!confirm('حساب داروساز به‌صورت قفل‌شده ثبت شود؟'))return;try{await request('/staff/create',{label:byId('staffLabel').value,pharmacyId:byId('staffPharmacy').value,confirmed:true});await staffLoad(null);status.textContent='حساب قفل‌شده ثبت شد.';}catch{status.textContent='حساب ثبت نشد.';}};for(const id of ['staffLoad','staffNext','staffCreate','pharmacyLoad'])byId(id).disabled=submit.disabled;</script></html>`;
function json(res,code,body){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));}
export function createOwnerPanel({provision,list,disable,staff,token=randomBytes(32).toString('hex')}) {
  if(typeof provision!=='function'||!/^[a-f0-9]{64}$/.test(token))throw Error('Invalid panel configuration');
  let busy=false;
  const secret=Buffer.from('Bearer '+token);
  const server=http.createServer(async(req,res)=>{
    const nonce=randomBytes(16).toString('base64');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    const address=server.address();
    const host=address&&typeof address==='object'?'127.0.0.1:'+address.port:'';
    if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==host)return json(res,403,{ok:false});
    if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html(nonce));}
    if(req.method!=='POST'||!['/family','/accounts','/disable','/staff/list','/staff/pharmacies','/staff/create','/staff/access','/staff/setup'].includes(req.url))return json(res,404,{ok:false});
    const provided=Buffer.from(req.headers.authorization??'');
    if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json'||provided.length!==secret.length||!timingSafeEqual(secret,provided))
      return json(res,403,{ok:false});
    if(busy)return json(res,429,{ok:false});
    busy=true;
    try{
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>2048){return json(res,413,{ok:false});}chunks.push(chunk);}
      const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if(req.url.startsWith('/staff/')){
        const actions={'/staff/list':staff?.list,'/staff/pharmacies':staff?.pharmacies,'/staff/create':staff?.create,'/staff/access':staff?.access,'/staff/setup':staff?.setup};
        const action=actions[req.url];
        if(typeof action!=='function')return json(res,503,{ok:false});
        return json(res,200,{ok:true,...await action(data)});
      }
      if(req.url==='/accounts'){
        if(typeof list!=='function')return json(res,503,{ok:false});
        const result=await list(data);return json(res,200,{ok:true,...result});
      }
      if(req.url==='/disable'){
        if(typeof disable!=='function')return json(res,503,{ok:false});
        const result=await disable(data);return json(res,200,{ok:true,status:result.status});
      }
      const result=await provision(data);
      return json(res,200,{ok:true,status:result.status});
    }catch{return json(res,400,{ok:false});}
    finally{busy=false;}
  });
  server.requestTimeout=10000;
  server.headersTimeout=5000;
  server.maxHeadersCount=32;
  return {server,token};
}
export async function openOwnerDatabase(env=process.env){
  // Same explicit operator transport policy as the existing operator CLI.
  // Runtime flags never authorize an operator plaintext connection.
  const ca=env.MANO_CARE_OPERATOR_DB_CA_FILE ??
    (env.MANO_CARE_OPERATOR_TRANSPORT==='liara-private'?undefined:env.MANO_CARE_DB_CA_FILE);
  const pool=connectDatabase(env.MANO_CARE_OPERATOR_URL,ca,true,env);
  try{return {pool,...await verifyOperatorDatabase(pool)};}
  catch(error){await pool.end();throw error;}
}
async function main(){
  const env=process.env;
  if(env.MANO_CARE_OWNER_PANEL_ENABLED!=='true'||env.MANO_CARE_FAMILY_PASSWORD_ENABLED!=='true'||env.MANO_CARE_FAMILY_EMAIL_ONLY_REVIEW_ENABLED!=='true')throw Error('Owner panel disabled');
  familyKey(env);
  const {pool,databaseTls}=await openOwnerDatabase(env);
  try{
    if(!databaseTls)console.error('Operator database transport is explicitly authorized private plaintext; traffic is not encrypted.');
    await pool.query('SELECT e.email_only_review,c.auth_method FROM mano_care.family_email_bindings e LEFT JOIN mano_care.family_login_challenges c USING(account_id) LIMIT 0');
    const {server,token}=createOwnerPanel({provision:data=>provisionEmailOnlyFamily(pool,data,env),
      list:data=>listOwnerFamilies(pool,data,env),disable:data=>disableOwnerFamily(pool,data),staff:{list:data=>listOwnerStaff(pool,data),pharmacies:data=>listOwnerPharmacies(pool,data),create:data=>createPendingOwnerStaff(pool,data),access:data=>setOwnerStaffAccess(pool,data),setup:databaseTls&&env.MANO_CARE_STAFF_EMAIL_ENABLED==='true'?data=>setupOwnerStaffEmail(pool,data,env):undefined}});
    server.listen(0,'127.0.0.1');await once(server,'listening');
    console.log('Open only on this trusted workstation: http://127.0.0.1:'+server.address().port+'/#'+token);
    console.log('Do not share this local link. Close the process when finished.');
    const stop=()=>server.close();
    process.once('SIGINT',stop);process.once('SIGTERM',stop);
    await once(server,'close');
  }finally{await pool.end();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  main().catch(()=>{console.error('Owner panel unavailable. Check owner authorization, explicit transport settings and migration.');process.exitCode=1;});
