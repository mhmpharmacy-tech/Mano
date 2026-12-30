import React,{useEffect,useRef,useState} from 'react';
type GuestCard={medicine:string;strength:string;instructions:string;followUp:string;issuerLabel:string;issuedAt:string;patientSnapshot:{ageMonths:number;weightGrams:number;ageDate:string;weightDate:string}};
const service='/api/care/auth/guest/';
const generic='لینک یا کد در دسترس نیست. از داروساز بخواهید وضعیت کارت را بررسی کند.';
async function guestApi<T>(step:string,body?:Record<string,string>):Promise<T>{
 const res=await fetch(service+step,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000),headers:{'X-Mano-Care':'1',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!res.ok)throw Error('GUEST_UNAVAILABLE');
 return res.json() as Promise<T>;
}
const ascii=(s:string)=>s.replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-0x6f0)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660));
export function GuestPreviewScreen({locator}:{locator:string|null}){
 const [enabled,setEnabled]=useState<boolean|null>(null),[card,setCard]=useState<GuestCard|null>(null),[code,setCode]=useState(''),[asked,setAsked]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[resendSeconds,setResendSeconds]=useState(0);
 const active=useRef(true),revision=useRef(0),working=useRef(false),hadCard=useRef(false);
 useEffect(()=>{
  active.current=true;
  if(!locator){setEnabled(false);return ()=>{active.current=false;revision.current++;};}
  void guestApi<{enabled:boolean}>('options').then(result=>{if(active.current)setEnabled(result.enabled===true);}).catch(()=>{if(active.current)setEnabled(false);});
  return ()=>{active.current=false;revision.current++;};
 },[locator]);
 async function refreshCard(current:number,quiet=false){
  if(!locator)return;
  try{
   const result=await guestApi<{card:GuestCard}>('view',{locator});
   if(active.current&&revision.current===current&&document.visibilityState==='visible'){setCard(result.card);hadCard.current=true;setNotice('');setAsked(false);}
  }catch{
   if(active.current&&revision.current===current){setCard(null);if(!quiet||hadCard.current)setNotice(generic);hadCard.current=false;}
  }
 }
 useEffect(()=>{
  if(!enabled||!locator)return;
  const refresh=()=>{if(!working.current&&document.visibilityState==='visible')void refreshCard(++revision.current,true);};
  refresh();
  const onVisibility=()=>{if(document.visibilityState!=='visible'){revision.current++;setCard(null);}else refresh();};
  document.addEventListener('visibilitychange',onVisibility);
  // Recheck the live card, never preserve stale instructions on network failure/revocation.
  const interval=window.setInterval(()=>{if(hadCard.current&&!working.current&&document.visibilityState==='visible')void refreshCard(++revision.current,true);},20000);
  return ()=>{window.clearInterval(interval);document.removeEventListener('visibilitychange',onVisibility);revision.current++;};
 },[enabled,locator]);
 useEffect(()=>{if(resendSeconds<=0)return;const timer=window.setTimeout(()=>setResendSeconds(v=>Math.max(0,v-1)),1000);return ()=>window.clearTimeout(timer);},[resendSeconds]);
 async function perform(task:()=>Promise<void>){
  if(working.current)return;
  working.current=true;setBusy(true);setNotice('');revision.current++;
  try{await task();}catch{if(active.current){setCard(null);setNotice(generic);}}
  finally{working.current=false;if(active.current)setBusy(false);}
 }
 function begin(){
  if(!locator||resendSeconds>0)return;
  void perform(async()=>{await guestApi('begin',{locator});if(active.current){setAsked(true);setResendSeconds(60);hadCard.current=false;setCard(null);setCode('');setNotice('اگر لینک معتبر باشد، کد به شماره ثبت‌شده در داروخانه ارسال می‌شود.');}});
 }
 function verify(event:React.FormEvent){
  event.preventDefault();
  if(!locator||!/^\d{8}$/.test(ascii(code)))return;
  void perform(async()=>{await guestApi('finish',{locator,code:ascii(code)});if(active.current){setCode('');await refreshCard(revision.current);}});
 }
 function leave(continueAccount:boolean){
  void perform(async()=>{setCard(null);await guestApi('leave',{});if(active.current)window.location.hash=continueAccount?'#/family-login':'#/home';});
 }
 return <main dir="rtl" lang="fa" className="min-h-screen bg-[var(--mano-surface)] px-4 py-8 text-[var(--mano-ink)]">
  <article className="mx-auto max-w-lg space-y-4 rounded-3xl border border-[var(--mano-border)] p-5 sm:p-7">
   <header className="space-y-2"><p className="text-sm font-extrabold text-[var(--mano-primary)]">MANO Kid · مانوکید</p><h1 className="text-2xl font-extrabold">دستور مصرف داروساز</h1><p className="text-sm leading-7 text-[var(--mano-muted)]">برای مشاهدهٔ نخستین کارت، ساخت حساب الزامی نیست.</p></header>
   <p role="note" className="rounded-xl border border-[var(--mano-danger)] p-3 text-sm leading-7">اگر کودک دچار علائم شدید یا وضعیت فوری است، منتظر پیامک یا بارگذاری کارت نمانید؛ از پزشک یا اورژانس کمک بگیرید.</p>
   {enabled===null&&<p role="status">در حال بررسی لینک…</p>}
   {enabled===false&&<p role="status">مشاهدهٔ مهمان فعلاً در دسترس نیست. دستور مصرف را مستقیماً از داروساز دریافت کنید.</p>}
   {enabled&&card===null&&<section aria-label="تأیید شماره" className="space-y-3">
    <p className="text-sm leading-7">کد فقط به شماره‌ای که خانواده در داروخانه تأیید کرده ارسال می‌شود.</p>
    <button type="button" disabled={busy||resendSeconds>0} onClick={begin} className="mano-btn-primary min-h-12 w-full">{resendSeconds>0?'درخواست دوباره پس از '+resendSeconds.toLocaleString('fa-IR')+' ثانیه':asked?'درخواست دوباره کد':'ارسال کد مشاهده'}</button>
    {asked&&<form onSubmit={verify} className="space-y-2"><label className="block text-sm font-bold">کد ۸ رقمی پیامک<input className="mano-input mt-2 w-full" dir="ltr" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={8} required value={code} onChange={event=>setCode(ascii(event.target.value).replace(/[^0-9]/g,''))}/></label>
    <button type="submit" className="mano-btn-primary min-h-12 w-full" disabled={busy||code.length!==8}>مشاهده دستور</button></form>}
   </section>}
   {card&&<section data-testid="guest-private-card" className="space-y-3" aria-label="کارت تأییدشده">
    <div className="rounded-2xl bg-[var(--mano-primary-soft)] p-4"><p className="text-xs font-bold">کارت ثبت‌شده توسط داروساز</p><h2 className="text-xl font-extrabold">{card.medicine}</h2><p>{card.strength}</p></div>
    <p className="text-sm">داروساز: {card.issuerLabel}</p>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">سن ثبت‌شده: {card.patientSnapshot.ageMonths.toLocaleString('fa-IR')} ماه؛ وزن ثبت‌شده: {(card.patientSnapshot.weightGrams/1000).toLocaleString('fa-IR')} کیلوگرم. تاریخ وزن: {card.patientSnapshot.weightDate}. برای تغییر سن، وزن یا وضعیت بیماری با داروساز تماس بگیرید.</p>
    <h3 className="font-bold">دستور مصرف تأییدشده</h3><p className="whitespace-pre-wrap break-words rounded-xl border p-4 text-base leading-8">{card.instructions}</p>
    <h3 className="font-bold">پیگیری</h3><p className="whitespace-pre-wrap text-sm leading-7">{card.followUp}</p>
    <p className="text-sm leading-7">اگر می‌خواهید پیگیری و ثبت پرونده را ادامه دهید، می‌توانید حساب خانواده بسازید. انتقال خودکار این کارت به حساب هنوز فعال نیست.</p>
    <button type="button" className="mano-btn-primary min-h-12 w-full" disabled={busy} onClick={()=>leave(true)}>ساخت حساب یا ورود (اختیاری)</button>
    <button type="button" className="mano-btn-outline min-h-12 w-full" disabled={busy} onClick={()=>leave(false)}>پایان مشاهده</button>
   </section>}
   {notice&&<p role="status" className="text-sm leading-7">{notice}</p>}
   {!card&&<a href="#/home" className="block min-h-11 text-sm font-bold text-[var(--mano-primary)]">بازگشت به مانوکید</a>}
  </article>
 </main>;
}
