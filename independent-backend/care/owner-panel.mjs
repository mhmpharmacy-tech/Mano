import http from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import {connectDatabase,verifyOperatorDatabase} from './database.mjs';
import {familyKey} from './family-crypto.mjs';
import {provisionEmailOnlyFamily} from './family-operator.mjs';
import {listOwnerFamilies,disableOwnerFamily} from './owner-accounts.mjs';
import {ownerOverview,ownerAudit,ownerCreatePharmacy,ownerPharmacyAccess} from './owner-dashboard.mjs';
import {listOwnerStaff,listOwnerPharmacies,createPendingOwnerStaff,setOwnerStaffAccess,setupOwnerStaffEmail} from './owner-staff.mjs';

// Never mount this handler in the public app. Requires owner-controlled, trusted workstation.
// The capability is kept in a URL fragment and JS memory, not browser storage or request URLs.
const html=(nonce,remote=false)=>`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مدیریت حساب مانوکید</title><style nonce="${nonce}">*{box-sizing:border-box}body{font-family:Tahoma,Arial,sans-serif;background:#f6f7f3;color:#203b34;margin:0;padding:24px}main{max-width:520px;margin:6vh auto;background:white;padding:28px;border:1px solid #d6e0d9;border-radius:20px}label{display:block;margin:16px 0}input[type=email]{display:block;width:100%;margin-top:8px;padding:12px;border:1px solid #aebfb7;border-radius:10px;font-size:16px}button{width:100%;background:#28644f;color:white;padding:14px;border:0;border-radius:12px;font-size:16px}button:disabled{opacity:.5}p{line-height:1.9}#status{min-height:40px;position:sticky;top:0;z-index:1;background:#edf5ef;padding:10px 14px;border-radius:10px}main{max-width:1080px;margin:0 auto;background:transparent;border:0;padding:0}header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 0}header h1{margin:4px 0;font-size:clamp(23px,4vw,32px)}header p,header small{margin:0;color:#527269}nav{display:flex;gap:8px;overflow:auto;padding:8px 0}nav a{white-space:nowrap;color:#28644f;text-decoration:none;background:#e4eee7;padding:10px 14px;border-radius:10px}section{background:#fff;border:1px solid #d6e0d9;border-radius:18px;padding:20px;margin:14px 0;scroll-margin-top:12px}h2{font-size:18px;margin:0 0 12px}input:not([type=checkbox]),select{display:block;width:100%;padding:12px;border:1px solid #aebfb7;border-radius:10px;font-size:16px;margin:8px 0}button{cursor:pointer;margin:4px 0;min-height:44px}button.secondary{background:#e4eee7;color:#20523f}header button{width:auto;flex-shrink:0}ul{list-style:none;padding:0}li{padding:12px;border:1px solid #d6e0d9;border-radius:12px;margin:8px 0;overflow-wrap:anywhere}li p{margin:0 0 8px}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:10px}.metric{padding:14px;background:#f3f7f3;border-radius:12px;display:flex;flex-direction:column;gap:8px}.metric strong{font-size:25px}button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #38886b;outline-offset:2px}[hidden]{display:none!important}@media(max-width:520px){body{padding:12px}section{padding:14px}header{align-items:flex-start}header button{max-width:120px}}</style><main><header><div><small>MANO KID / OWNER</small><h1>مدیریت مانوکید</h1><p>حساب‌ها، مجوزهای حرفه‌ای و عملیات داروخانه</p></div><button id="lock" type="button" class="secondary">خروج و قفل پنل</button></header><nav aria-label="بخش‌های مدیریت"><a href="#overview">نمای کلی</a><a href="#families">خانواده‌ها</a><a href="#staff">داروسازان</a><a href="#pharmacies">داروخانه‌ها</a><a href="#audit">گزارش تغییرات</a></nav><section id="overview"><h2>نمای کلی</h2><div id="metrics" class="metrics" aria-live="polite"></div><button id="overviewLoad" type="button" class="secondary">به‌روزرسانی وضعیت</button><p id="health"></p></section><section id="families"><h2>مدیریت حساب خانواده</h2><p>پنل مستقل مدیر، فقط برای داده ساختگی. حساب موجود دارای رمز یا کلید عبور تغییر نمی‌کند.</p><form id="form"><label>ایمیل خانواده<input id="email" type="email" required maxlength="254" dir="ltr" autocomplete="off"></label><label><input id="checked" type="checkbox" required> هویت و مالکیت ایمیل را بررسی کرده‌ام.</label><button id="submit" disabled>ایجاد یا فعال‌سازی حساب</button></form><p id="status" role="status" aria-live="polite"></p><p>پس از فعال‌سازی، خانواده از صفحه ورود مانوکید کد ایمیلی درخواست می‌کند. این پنل کد ورود یا رمز را نمایش نمی‌دهد.</p></section><section aria-label="حساب‌های خانواده"><h2>حساب‌های موجود</h2><p>غیرفعال‌سازی، ورود و نشست‌ها را متوقف می‌کند؛ پرونده حذف نمی‌شود. فعال‌سازی مجدد به بررسی مستقل هویت نیاز دارد.</p><button id="refresh" type="button">نمایش حساب‌ها</button><label>جست‌وجو در صفحه فعلی<input id="familySearch" type="search" autocomplete="off" placeholder="ایمیل خانواده"></label><ul id="accounts"></ul><button id="next" type="button" hidden>صفحه بعد</button></section><section id="staff" aria-label="مدیریت داروسازان"><h2>مدیریت داروسازان</h2><p>حساب جدید تا تأیید هویت حرفه‌ای قفل است. تأیید دسترسی به معنی ثبت روش ورود یا رضایت خانواده نیست.</p><form id="staffForm"><label>نام داروساز<input id="staffLabel" required maxlength="80"></label><label>داروخانه<select id="staffPharmacy" required></select></label><button type="button" id="pharmacyLoad">دریافت داروخانه‌ها</button><button type="submit" id="staffCreate">ثبت حساب قفل‌شده</button></form><button type="button" id="staffLoad">نمایش داروسازان</button><label>جست‌وجو در صفحه فعلی<input id="staffSearch" type="search" autocomplete="off" placeholder="نام یا داروخانه"></label><ul id="staffList"></ul><button type="button" id="staffNext" hidden>صفحه بعد</button></section><section id="pharmacies"><h2>مدیریت داروخانه‌ها</h2><form id="pharmacyForm"><label>نام داروخانه<input id="pharmacyName" maxlength="100" required></label><button id="pharmacyCreate" type="submit">ثبت داروخانه</button></form><button id="pharmacyListLoad" type="button" class="secondary">نمایش همه داروخانه‌ها</button><ul id="pharmacyList"></ul><button id="pharmacyNext" type="button" hidden>صفحه بعد</button></section><section id="audit"><h2>گزارش تغییر دسترسی‌ها</h2><p>فقط رویداد مدیریتی، بدون اطلاعات پزشکی یا رمز.</p><button id="auditLoad" type="button" class="secondary">نمایش گزارش</button><ul id="auditList"></ul><button id="auditNext" type="button" hidden>صفحه بعد</button></section></main><script nonce="${nonce}">const remote=${remote?'true':'false'};let token=remote?'':location.hash.slice(1);history.replaceState(null,'',location.pathname);const form=document.getElementById('form'),submit=document.getElementById('submit'),status=document.getElementById('status');submit.disabled=!remote&&!/^[a-f0-9]{64}$/.test(token);if(submit.disabled)status.textContent='پیوند ورود مدیر معتبر نیست؛ پنل را از نشانی آغاز اجرا باز کنید.';form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;status.textContent='در حال ثبت…';try{const r=await fetch('/family',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({email:document.getElementById('email').value,identityRechecked:document.getElementById('checked').checked})});const j=await r.json();if(!r.ok||!j.ok)throw Error();status.textContent=j.status==='already_enabled'?'این حساب قبلاً فعال شده است.':'حساب آماده است؛ خانواده می‌تواند کد ورود درخواست کند.';form.reset();}catch{status.textContent='ثبت نشد. حساب یا پیکربندی را در محیط مدیر بررسی کنید.';}finally{submit.disabled=false;}});const refresh=document.getElementById('refresh'),next=document.getElementById('next'),list=document.getElementById('accounts');let cursor=null;async function request(path,data){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify(data)});const j=await r.json();if(!r.ok||!j.ok)throw Error();return j;}async function load(after){refresh.disabled=next.disabled=true;try{const result=await request('/accounts',{after});list.replaceChildren();for(const account of result.accounts){const li=document.createElement('li'),label=document.createElement('p');label.textContent=account.email+' — '+(account.active?'فعال':'غیرفعال');li.append(label);if(account.active){const button=document.createElement('button');button.type='button';button.textContent='غیرفعال‌سازی حساب';button.addEventListener('click',async()=>{if(!confirm('ورود '+account.email+' متوقف و نشست‌های آن باطل شود؟ پرونده حذف نمی‌شود.'))return;button.disabled=true;try{await request('/disable',{accountId:account.accountId,confirmed:true});await load(null);status.textContent='حساب غیرفعال و نشست‌ها باطل شد؛ پرونده محفوظ است.';}catch{status.textContent='نتیجه تأیید نشد؛ وضعیت حساب را تازه‌سازی کنید.';button.disabled=false;}});li.append(button);}list.append(li);}cursor=result.next;next.hidden=!cursor;}catch{status.textContent='فهرست دریافت نشد؛ اتصال و مجوز مدیر را بررسی کنید.';}finally{refresh.disabled=next.disabled=false;}}refresh.disabled=submit.disabled;next.disabled=submit.disabled;refresh.addEventListener('click',()=>load(null));next.addEventListener('click',()=>load(cursor));const byId=id=>document.getElementById(id);const staffList=byId('staffList'),staffNext=byId('staffNext'),staffForm=byId('staffForm');let staffCursor=null;async function staffLoad(after){try{const result=await request('/staff/list',{after});staffList.replaceChildren();for(const account of result.accounts){const li=document.createElement('li'),p=document.createElement('p');p.textContent=account.label+' — '+account.pharmacy+' — '+(account.active?(account.pharmacyActive?'حساب فعال':'حساب فعال؛ داروخانه غیرفعال'):account.pending?'در انتظار تأیید':'تعلیق')+(account.hasKey?' — دارای کلید عبور':account.hasPassword?' — رمز ورود ایمیلی ثبت شده':result.emailSchemaAvailable?' — بدون روش ورود ثبت‌شده':' — وضعیت ورود ایمیلی در دسترس نیست');li.append(p);const b=document.createElement('button');b.type='button';b.textContent=account.active?'تعلیق دسترسی':'تأیید دسترسی';b.disabled=!account.active&&!account.pharmacyActive;b.onclick=async()=>{const action=account.active?'suspend':'approve';let verificationRef=null;if(action==='approve'){verificationRef=prompt('مرجع بررسی واقعی هویت و صلاحیت حرفه‌ای؛ بدون اطلاعات بیمار');if(!verificationRef)return;}if(!confirm('تغییر دسترسی '+account.label+' را تأیید می‌کنید؟'))return;b.disabled=true;try{await request('/staff/access',{accountId:account.accountId,action,confirmed:true,verificationRef});await staffLoad(null);status.textContent='وضعیت دسترسی ثبت شد.';}catch{status.textContent='تغییر دسترسی تأیید نشد.';b.disabled=false;}};li.append(b);if(account.active&&account.pharmacyActive&&!account.hasKey&&!account.hasPassword&&result.emailSchemaAvailable){const setup=document.createElement('button');setup.type='button';setup.textContent='آماده‌سازی ورود ایمیلی';setup.onclick=async()=>{const email=prompt('ایمیل شخصی داروساز پس از بررسی مالکیت');if(!email||!confirm('هویت و مالکیت ایمیل بررسی شده است؟'))return;setup.disabled=true;try{const result=await request('/staff/setup',{accountId:account.accountId,email,confirmed:true});const output=document.createElement('input');output.readOnly=true;output.dir='ltr';output.value=result.code;output.setAttribute('aria-label','کد خصوصی فعال‌سازی، اعتبار ۱۵ دقیقه');li.append(output);output.select();status.textContent='کد را فقط به داروساز تأییدشده تحویل دهید. رمز را خود داروساز انتخاب می‌کند.';}catch{status.textContent='آماده‌سازی ورود ایمیلی انجام نشد.';}finally{setup.disabled=false;}};li.append(setup);}staffList.append(li);}staffCursor=result.next;staffNext.hidden=!staffCursor;}catch{status.textContent='فهرست داروسازان دریافت نشد.';}}byId('staffLoad').onclick=()=>staffLoad(null);staffNext.onclick=()=>staffLoad(staffCursor);byId('pharmacyLoad').onclick=async()=>{try{const select=byId('staffPharmacy');select.replaceChildren();let after=null;for(let n=0;n<20;n++){const r=await request('/staff/pharmacies',{after});for(const pharmacy of r.pharmacies){const option=document.createElement('option');option.value=pharmacy.id;option.textContent=pharmacy.name;select.append(option);}after=r.next;if(!after)break;}if(after)status.textContent='فهرست داروخانه‌ها محدود به هزار مورد اول است.';}catch{status.textContent='فهرست داروخانه‌ها دریافت نشد.';}};staffForm.onsubmit=async e=>{e.preventDefault();if(!confirm('حساب داروساز به‌صورت قفل‌شده ثبت شود؟'))return;try{await request('/staff/create',{label:byId('staffLabel').value,pharmacyId:byId('staffPharmacy').value,confirmed:true});await staffLoad(null);status.textContent='حساب قفل‌شده ثبت شد.';}catch{status.textContent='حساب ثبت نشد.';}};for(const id of ['staffLoad','staffNext','staffCreate','pharmacyLoad','overviewLoad','pharmacyCreate','pharmacyListLoad','pharmacyNext','auditLoad','auditNext'])byId(id).disabled=submit.disabled;
const fmt=n=>Number(n).toLocaleString('fa-IR');
async function overview(){try{const r=await request('/overview',{}),m=byId('metrics');m.replaceChildren();for(const [label,key] of [['خانواده فعال (آزمایشی)','families'],['در انتظار تأیید','pending'],['داروساز مجاز','staff'],['تعلیق داروساز','suspended'],['داروخانه فعال','pharmacies']]){const cell=document.createElement('div'),v=document.createElement('strong'),p=document.createElement('span');cell.className='metric';v.textContent=fmt(r[key]);p.textContent=label;cell.append(v,p);m.append(cell);}byId('health').textContent='ساختار ورود ایمیلی داروساز: '+(r.staffEmailSchema?'موجود':'نیازمند مهاجرت')+' | گزارش تغییرات: '+(r.audit?'فعال':'نیازمند مهاجرت');}catch{byId('health').textContent='وضعیت دریافت نشد؛ اتصال را بررسی کنید.';}}
byId('overviewLoad').onclick=overview;
const filter=(input,list)=>{const apply=()=>{const q=input.value.trim().toLowerCase();for(const li of list.children)li.hidden=!li.textContent.toLowerCase().includes(q);};input.oninput=apply;new MutationObserver(apply).observe(list,{childList:true});};
filter(byId('familySearch'),list);filter(byId('staffSearch'),staffList);
let pCursor=null;async function pharmacyList(after){try{const r=await request('/staff/pharmacies',{after,includeInactive:true}),out=byId('pharmacyList');out.replaceChildren();for(const p of r.pharmacies){const li=document.createElement('li');li.textContent=p.name+' — '+(p.active?'فعال':'غیرفعال');const b=document.createElement('button');b.type='button';b.textContent=p.active?'تعلیق داروخانه':'بازگشایی داروخانه';b.onclick=async()=>{const action=p.active?'suspend':'reopen';if(!confirm(action==='suspend'?'داروخانه و حساب داروسازان وابسته تعلیق و نشست‌ها باطل شوند؟ سوابق مراقبت حذف نمی‌شوند.':'مجوز فعالیت داروخانه بررسی شده است؟ داروسازان خودکار فعال نمی‌شوند.'))return;b.disabled=true;try{await request('/pharmacy/access',{pharmacyId:p.id,action,confirmed:true});byId('staffPharmacy').replaceChildren();await pharmacyList(null);await staffLoad(null);await overview();status.textContent=action==='suspend'?'داروخانه و دسترسی کارکنان تعلیق شد.':'داروخانه بازگشایی شد؛ بررسی مستقل داروسازان لازم است.';}catch{status.textContent='تغییر وضعیت تأیید نشد؛ فهرست را تازه‌سازی کنید.';b.disabled=false;}};li.append(b);out.append(li);}pCursor=r.next;byId('pharmacyNext').hidden=!pCursor;}catch{status.textContent='دریافت فهرست داروخانه‌ها ناموفق بود.';}}
byId('pharmacyListLoad').onclick=()=>pharmacyList(null);byId('pharmacyNext').onclick=()=>pharmacyList(pCursor);
byId('pharmacyForm').onsubmit=async e=>{e.preventDefault();if(!confirm('نام داروخانه و مجوز ثبت آن بررسی شده است؟'))return;const b=byId('pharmacyCreate');b.disabled=true;try{await request('/pharmacy/create',{name:byId('pharmacyName').value,confirmed:true});e.target.reset();await pharmacyList(null);await overview();status.textContent='داروخانه ثبت شد.';}catch{status.textContent='ثبت داروخانه تأیید نشد؛ از ثبت تکراری خودداری کنید.';}finally{b.disabled=false;}};
let auditCursor=null;const events={family_created:'ایجاد حساب خانواده',family_enabled:'فعال‌سازی خانواده',family_disabled:'تعلیق خانواده',staff_created:'ثبت داروساز',staff_approved:'تأیید داروساز',staff_suspended:'تعلیق داروساز',staff_verification_changed:'تغییر بررسی صلاحیت',pharmacy_created:'ثبت داروخانه',pharmacy_enabled:'فعال‌سازی داروخانه',pharmacy_disabled:'تعلیق داروخانه'};
async function audit(before){try{const r=await request('/audit',{before}),out=byId('auditList');out.replaceChildren();for(const v of r.events){const li=document.createElement('li');li.textContent=(events[v.kind]||v.kind)+' — '+new Date(v.event_at).toLocaleString('fa-IR')+' — '+v.subject_id;out.append(li);}auditCursor=r.next;byId('auditNext').hidden=!auditCursor;}catch{status.textContent='گزارش آماده نیست یا اتصال برقرار نشد.';}}
byId('auditLoad').onclick=()=>audit(null);byId('auditNext').onclick=()=>audit(auditCursor);
byId('lock').onclick=async()=>{try{const r=remote?await fetch('/owner/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}):await fetch('/lock',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:'{}'});if(!r.ok&&r.status!==401)throw Error();}catch{status.textContent='خروج سمت سرور تأیید نشد؛ مرورگر را ببندید.';return;}token='';location.replace('/');};
</script></html>`;
function json(res,code,body){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body));}
export function createOwnerPanel({provision,list,disable,staff,dashboard,remote=false,token=randomBytes(32).toString('hex')}) {
  if(typeof provision!=='function'||!/^[a-f0-9]{64}$/.test(token))throw Error('Invalid panel configuration');
  let busy=false,locked=false;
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
    if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html(nonce,remote));}
    if(req.method!=='POST'||!['/family','/accounts','/disable','/staff/list','/staff/pharmacies','/staff/create','/staff/access','/staff/setup','/overview','/audit','/pharmacy/create','/pharmacy/access','/lock'].includes(req.url))return json(res,404,{ok:false});
    const provided=Buffer.from(req.headers.authorization??'');
    if(locked||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json'||provided.length!==secret.length||!timingSafeEqual(secret,provided))
      return json(res,403,{ok:false});
    if(busy)return json(res,429,{ok:false});
    busy=true;
    try{
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>2048){return json(res,413,{ok:false});}chunks.push(chunk);}
      const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if(req.url==='/lock'){if(remote||!data||Object.keys(data).length!==0)return json(res,400,{ok:false});locked=true;return json(res,200,{ok:true});}
      if(['/overview','/audit','/pharmacy/create','/pharmacy/access'].includes(req.url)){
        const actions={'/overview':dashboard?.overview,'/audit':dashboard?.audit,'/pharmacy/create':dashboard?.createPharmacy,'/pharmacy/access':dashboard?.pharmacyAccess};
        const action=actions[req.url];
        if(typeof action!=='function')return json(res,503,{ok:false});
        return json(res,200,{ok:true,...await action(data)});
      }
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
export function ownerServices(pool,env,databaseTls){
 return {
  dashboard:{overview:data=>ownerOverview(pool,data),audit:data=>ownerAudit(pool,data),createPharmacy:data=>ownerCreatePharmacy(pool,data),pharmacyAccess:data=>ownerPharmacyAccess(pool,data)},
  provision:data=>provisionEmailOnlyFamily(pool,data,env),list:data=>listOwnerFamilies(pool,data,env),disable:data=>disableOwnerFamily(pool,data),
  staff:{list:data=>listOwnerStaff(pool,data),pharmacies:data=>listOwnerPharmacies(pool,data),create:data=>createPendingOwnerStaff(pool,data),access:data=>setOwnerStaffAccess(pool,data),setup:databaseTls&&env.MANO_CARE_STAFF_EMAIL_ENABLED==='true'?data=>setupOwnerStaffEmail(pool,data,env):undefined}
 };
}
async function main(){
  const env=process.env;
  if(env.MANO_CARE_OWNER_PANEL_ENABLED!=='true'||env.MANO_CARE_FAMILY_PASSWORD_ENABLED!=='true'||env.MANO_CARE_FAMILY_EMAIL_ONLY_REVIEW_ENABLED!=='true')throw Error('Owner panel disabled');
  familyKey(env);
  const {pool,databaseTls}=await openOwnerDatabase(env);
  try{
    if(!databaseTls)console.error('Operator database transport is explicitly authorized private plaintext; traffic is not encrypted.');
    await pool.query('SELECT e.email_only_review,c.auth_method FROM mano_care.family_email_bindings e LEFT JOIN mano_care.family_login_challenges c USING(account_id) LIMIT 0');
    const {server,token}=createOwnerPanel(ownerServices(pool,env,databaseTls));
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
