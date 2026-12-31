import React,{useEffect,useRef,useState} from 'react';
type Options={enabled:boolean;recoveryEnabled:boolean;noticePreferenceAvailable?:boolean;dualSignupEnabled?:boolean};
const button='mano-btn-secondary min-h-11 rounded-xl';
const input='mt-1 block w-full min-w-0 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 py-2 text-sm';
const section='no-print space-y-3 rounded-xl border border-[var(--mano-border)] p-3';
const unavailable='درخواست تأیید نشد. اگر کد دریافت نکردید یا منقضی شده، بعداً دوباره تلاش کنید.';
async function request<T>(step:string,body?:object,context=''):Promise<T>{
 const response=await fetch('/api/care/auth/phone/'+step,{method:body?'POST':'GET',credentials:'same-origin',redirect:'error',cache:'no-store',
  headers:{'x-mano-care':'1','x-mano-context':context,...(body?{'content-type':'application/json'}:{})},
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error(unavailable);
 return response.json();
}
function useOptions(){
 const [options,setOptions]=useState<Options|null>(null);
 useEffect(()=>{let mounted=true;request<Options>('options').then(r=>{if(mounted)setOptions(r);}).catch(()=>{});return()=>{mounted=false;};},[]);
 return options;
}
const field=(f:FormData,name:string)=>String(f.get(name)??'');
const codeField=(f:FormData,name:string)=>field(f,name).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660));
const phoneInput=<input required type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={32} dir="ltr" className={input}/>;
const passwordInput=(name='password')=><input required name={name} type="password" autoComplete={name==='newPassword'?'new-password':'current-password'} minLength={15} maxLength={128} className={input}/>;
const otpInput=(name='code')=><input required name={name} inputMode="numeric" autoComplete={name==='code'?'one-time-code':'off'} minLength={8} maxLength={8} dir="ltr" className={input}/>;

function FamilyDualSignup(){
 const [pendingPhone,setPendingPhone]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[done,setDone]=useState(false);
 const lock=useRef(false),active=useRef(true);
 useEffect(()=>{active.current=true;const hide=()=>{if(document.visibilityState==='hidden'){setPendingPhone('');setStatus('');}};document.addEventListener('visibilitychange',hide);return()=>{active.current=false;document.removeEventListener('visibilitychange',hide);};},[]);
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();if(lock.current||done)return;lock.current=true;setBusy(true);setStatus('');
  const form=event.currentTarget,f=new FormData(form);
  try{
   if(!pendingPhone){
    if(f.get('consent')!=='on')return;
    const phone=field(f,'phone');
    await request('signup-begin',{phone,email:field(f,'email'),consent:'family-dual-signup-v1'});
    if(active.current&&document.visibilityState==='visible'){setPendingPhone(phone);form.reset();setStatus('در صورت امکان ثبت‌نام، دو کد جداگانه به موبایل و ایمیل ارسال می‌شود. اعتبار ۵ دقیقه.');}
   }else{
    await request('signup-finish',{phone:pendingPhone,code:codeField(f,'code'),emailCode:codeField(f,'emailCode'),password:field(f,'newPassword')});
    if(active.current&&document.visibilityState==='visible'){setDone(true);setPendingPhone('');form.reset();setStatus('حساب خانواده با هر دو کانال تأیید شد. اکنون از بخش ورود با رمز و کد پیامک یا ایمیل وارد شوید.');}
   }
  }catch{if(active.current)setStatus(unavailable);}
  finally{lock.current=false;if(active.current)setBusy(false);}
 }
 return <details className={section} data-testid="family-dual-signup"><summary className="min-h-11 cursor-pointer font-extrabold">ساخت حساب خانواده با موبایل و ایمیل</summary>
  <p className="text-xs leading-6">برای ساخت حساب، هر دو شماره و ایمیل شخصی را تأیید کنید. ایمیل مستقل برای بازیابی امن رمز لازم است. هیچ‌یک به‌تنهایی حساب ایجاد نمی‌کند.</p>
  {!done&&<form key={String(Boolean(pendingPhone))} className="space-y-2" onSubmit={submit}><fieldset disabled={busy} className="space-y-2">
   {!pendingPhone?<><label className="block text-sm font-bold">شماره موبایل شخصی{phoneInput}</label><label className="block text-sm font-bold">ایمیل مستقل بازیابی<input required type="email" name="email" autoComplete="email" maxLength={254} dir="ltr" className={input}/></label>
   <label className="flex items-start gap-2 text-sm"><input required type="checkbox" name="consent"/>هر دو نشانی متعلق به من است و با دریافت دو کد تأیید برای ساخت این حساب موافقم.</label></>:<>
   <label className="block text-sm font-bold">کد پیامکی{otpInput()}</label><label className="block text-sm font-bold">کد ایمیلی مستقل{otpInput('emailCode')}</label><label className="block text-sm font-bold">رمز جدید (حداقل ۱۵ نویسه){passwordInput('newPassword')}</label></>}
   <button type="submit" className={button}>{pendingPhone?'تأیید هر دو کد و ساخت حساب':'دریافت دو کد'}</button>
   {pendingPhone&&<button type="button" className={button} onClick={()=>{setPendingPhone('');setStatus('');}}>بازگشت</button>}</fieldset></form>}
  {status&&<p role="status" className="text-sm">{status}</p>}
 </details>;
}
export function FamilyPhoneLogin({disabled,onLogin}:{disabled:boolean;onLogin:()=>Promise<void>}){
 const options=useOptions(),[kind,setKind]=useState<'login'|'recovery'>('login'),[pendingPhone,setPendingPhone]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const lock=useRef(false),active=useRef(true);
 useEffect(()=>{active.current=true;const hide=()=>{if(document.visibilityState==='hidden'){setPendingPhone('');setStatus('');}};document.addEventListener('visibilitychange',hide);return()=>{active.current=false;document.removeEventListener('visibilitychange',hide);};},[]);
 if(!options?.enabled||disabled)return null;
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();if(lock.current||disabled)return;lock.current=true;setBusy(true);setStatus('');
  const form=event.currentTarget,f=new FormData(form);
  try{
   if(!pendingPhone){
    const phone=field(f,'phone');
    await request(kind+'-begin',kind==='login'?{phone,password:field(f,'password')}:{phone,email:field(f,'email')});
    if(active.current&&document.visibilityState==='visible'){setPendingPhone(phone);form.reset();setStatus(kind==='recovery'?'در صورت تطبیق اطلاعات، دو کد جداگانه به موبایل و ایمیل ثبت‌شده می‌رسند.':'در صورت تطبیق شماره و رمز، کد پیامکی ارسال می‌شود. اعتبار ۵ دقیقه.');}
   }else{
    await request(kind+'-finish',kind==='login'?{phone:pendingPhone,code:codeField(f,'code')}:{phone:pendingPhone,code:codeField(f,'code'),emailCode:codeField(f,'emailCode'),newPassword:field(f,'newPassword')});
    if(active.current&&document.visibilityState==='visible'){form.reset();setPendingPhone('');if(kind==='login')await onLogin();else{setKind('login');setStatus('رمز جدید ثبت شد و نشست‌های پیشین لغو شدند؛ دوباره وارد شوید.');}}
   }
  }catch{if(active.current)setStatus(unavailable);}
  finally{lock.current=false;if(active.current)setBusy(false);}
 }
 return <>{options.dualSignupEnabled&&<FamilyDualSignup/>}<details className={section} data-testid="family-phone-login"><summary className="min-h-11 cursor-pointer font-extrabold">ورود با شمارهٔ موبایل</summary>
  <p className="text-xs leading-6">برای حساب دارای ایمیل و شمارهٔ تأییدشده. {options.dualSignupEnabled?'حساب تازه را با دو کد در بخش ساخت حساب بالا بسازید.':'حساب تازه را ابتدا با ایمیل بسازید، سپس شماره را در پروفایل ثبت کنید.'}</p>
  {!pendingPhone&&options.recoveryEnabled&&<div role="group" aria-label="روش ورود با موبایل" className="flex flex-wrap gap-2"><button type="button" className={button} aria-pressed={kind==='login'} disabled={busy} onClick={()=>{setKind('login');setStatus('');}}>ورود</button><button type="button" className={button} aria-pressed={kind==='recovery'} disabled={busy} onClick={()=>{setKind('recovery');setStatus('');}}>بازیابی رمز با دو کد</button></div>}
  <form key={kind+String(Boolean(pendingPhone))} className="space-y-2" onSubmit={submit}><fieldset disabled={busy} className="space-y-2">
  {!pendingPhone?<><label className="block text-sm font-bold">شماره موبایل ثبت‌شده{phoneInput}</label>{kind==='login'?<label className="block text-sm font-bold">رمز حساب{passwordInput()}</label>:<label className="block text-sm font-bold">ایمیل ثبت‌شده<input required type="email" name="email" autoComplete="email" maxLength={254} dir="ltr" className={input}/></label>}</>
   :<><label className="block text-sm font-bold">کد پیامکی{otpInput()}</label>{kind==='recovery'&&<><label className="block text-sm font-bold">کد مستقل ایمیلی{otpInput('emailCode')}</label><label className="block text-sm font-bold">رمز جدید (حداقل ۱۵ نویسه){passwordInput('newPassword')}</label></>}</>}
  <button className={button} type="submit">{pendingPhone?kind==='recovery'?'ثبت رمز جدید':'تأیید ورود':'درخواست کد'}</button>
  {pendingPhone&&<button type="button" className={button} onClick={()=>{setPendingPhone('');setStatus('');}}>بازگشت</button>}</fieldset></form>
  {status&&<p role="status" className="text-sm">{status}</p>}
 </details></>;
}
export function FamilyPhoneBinding({context}:{context:string}){
 const options=useOptions(),[bound,setBound]=useState<boolean|null>(null),[pendingPhone,setPendingPhone]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const lock=useRef(false),active=useRef(true);
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 useEffect(()=>{let mounted=true;if(options?.enabled)request<{bound:boolean}>('binding',{},context).then(r=>{if(mounted)setBound(r.bound);}).catch(()=>{});return()=>{mounted=false;};},[options,context]);
 if(!options?.enabled||bound===null)return null;
 async function submit(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setStatus('');
  const form=event.currentTarget,f=new FormData(form);
  try{
   if(bound){
    if(f.get('confirmed')!=='on')return;
    await request('revoke',{password:field(f,'password')},context);
    if(active.current){setBound(false);setStatus('اتصال شماره لغو شد؛ ورود ایمیلی همچنان برقرار است.');}
   }else if(!pendingPhone){
    if(f.get('consent')!=='on')return;
    const phone=field(f,'phone');
    await request('bind-begin',{phone,password:field(f,'password'),consent:'family-phone-v1'},context);
    if(active.current&&document.visibilityState==='visible'){setPendingPhone(phone);setStatus('در صورت تأیید اطلاعات، کد پیامکی ارسال می‌شود. اعتبار ۵ دقیقه.');}
   }else{
    await request('bind-finish',{phone:pendingPhone,code:codeField(f,'code')},context);
    if(active.current){setBound(true);setPendingPhone('');setStatus('شماره تأیید و به همین حساب متصل شد.');}
   }
   form.reset();
  }catch{if(active.current)setStatus(unavailable);}
  finally{lock.current=false;if(active.current)setBusy(false);}
 }
 return <details className={section} data-testid="family-phone-binding"><summary className="min-h-11 cursor-pointer font-extrabold">شماره موبایل حساب</summary>
 <p className="text-sm">{bound?'شمارهٔ تأییدشده به این حساب متصل است.':'با ثبت داوطلبانه و تأیید شماره، ورود با رمز و کد پیامکی ممکن می‌شود.'}</p>
 <p className="text-xs leading-6">ثبت شماره فقط برای ورود و بازیابی است؛ رضایت دریافت اعلان جداگانه است.</p>
 <form key={String(bound)+String(Boolean(pendingPhone))} onSubmit={submit} className="space-y-2"><fieldset disabled={busy} className="space-y-2">
 {bound?<><label className="block text-sm font-bold">رمز حساب{passwordInput()}</label><label className="flex items-start gap-2 text-sm"><input required type="checkbox" name="confirmed"/>اتصال شماره لغو شود و سایر نشست‌های حساب بسته شوند.</label></>:pendingPhone?<label className="block text-sm font-bold">کد پیامکی{otpInput()}</label>:<>
 <label className="block text-sm font-bold">شماره موبایل شخصی{phoneInput}</label><label className="block text-sm font-bold">رمز حساب{passwordInput()}</label>
 <label className="flex items-start gap-2 text-sm"><input required type="checkbox" name="consent"/>موافقم شماره برای تأیید ورود و بازیابی این حساب ثبت شود.</label></>}
 <button type="submit" className={button}>{bound?'لغو اتصال شماره':pendingPhone?'تأیید شماره':'درخواست کد تأیید'}</button>{pendingPhone&&<button type="button" className={button} onClick={()=>{setPendingPhone('');setStatus('');}}>انصراف</button>}</fieldset></form>
 {status&&<p role="status" className="text-sm">{status}</p>}
 {bound&&options.noticePreferenceAvailable&&<FamilySmsNoticeConsent context={context}/>}
 </details>;
}

type SmsPreference={verified:boolean;enabled:boolean;deliveryAvailable:boolean};
function FamilySmsNoticeConsent({context}:{context:string}){
 const [pref,setPref]=useState<SmsPreference|null>(null),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const lock=useRef(false),active=useRef(true);
 useEffect(()=>{active.current=true;request<SmsPreference>('notice-status',{},context).then(r=>{if(active.current)setPref(r);}).catch(()=>{});return()=>{active.current=false;};},[context]);
 if(!pref)return null;
 async function change(enabled:boolean){
  if(lock.current)return;lock.current=true;setBusy(true);setStatus('');
  try{const r=await request<SmsPreference>('notice-set',{enabled},context);if(active.current){setPref(r);setStatus(r.enabled?'رضایت دریافت اعلان ثبت شد؛ پذیرش یا دریافت پیامک تضمین نیست.':'رضایت دریافت اعلان پیامکی لغو شد.');}}
  catch{if(active.current)setStatus('درخواست تأیید نشد؛ وضعیت رضایت را دوباره بررسی کنید.');}
  finally{lock.current=false;if(active.current)setBusy(false);}
 }
 return <div className="space-y-2 border-t border-[var(--mano-border)] pt-3" data-testid="family-sms-notice-consent">
 <h4 className="font-bold">اعلان پیامکی کارت و پاسخ داروساز</h4>
 <p className="text-sm leading-6">با رضایت شما فقط اعلان عمومی آماده‌شدن کارت یا پاسخ و لینک ورود ارسال می‌شود. نام کودک، دارو، دوز یا متن پاسخ در پیامک نمی‌آید. برای دستور معتبر و هشدارها وارد حساب شوید.</p>
 <p role="status" className="text-xs">{pref.enabled?'رضایت ثبت شده است.':'رضایت فعال نیست.'} {pref.deliveryAvailable?'سرویس ارسال آماده است؛ تحویل تضمین‌شده نیست.':'سرویس ارسال فعلاً در دسترس نیست.'}</p>
 <button type="button" className={button} disabled={busy||(!pref.enabled&&(!pref.deliveryAvailable||!pref.verified))} onClick={()=>void change(!pref.enabled)}>{pref.enabled?'لغو رضایت دریافت اعلان':'موافقم؛ فعال‌سازی اعلان پیامکی'}</button>
 {status&&<p role="status" className="text-sm">{status}</p>}
 </div>;
}
