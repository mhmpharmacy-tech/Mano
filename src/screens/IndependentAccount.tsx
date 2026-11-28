import React, { useEffect, useState, useRef } from 'react';
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

type Account = { role:'family'|'pharmacist'; label:string; context:string };
type Child = { id:string; alias:string; ageMonths:number };
type Row = { id:string; alias:string; ageMonths:number; pharmacy:string; question:string; withdrawn:boolean;
  card:null|{medicine:string;strength:string;instructions:string;followUp:string};
  messages:{id:string;role:string;text:string}[] };
type Workspace = { children:Child[]; pharmacies:{id:string;name:string}[]; cases:Row[] };
const button='min-h-11 rounded-xl border border-current px-3 text-sm font-bold';
const section='space-y-3 rounded-2xl border border-[#DCE7E1] p-4';
const labels={alias:'لقب کودک',ageMonths:'سن هنگام ثبت (ماه)',question:'پرسش غیرفوری',medicine:'نام دارو',strength:'غلظت یا قدرت',instructions:'دستور مصرف',followUp:'برنامه پیگیری',text:'متن پیام'};
function field(name:keyof typeof labels,max:number){
  return <label key={name} className="block text-sm">{labels[name]}<input name={name} required maxLength={max} type={name==='ageMonths'?'number':'text'} min={0} max={215} className="block w-full rounded-lg border bg-transparent p-2"/></label>;
}

export function IndependentAccount(){
  const [user,setUser]=useState<Account|null>(null),[data,setData]=useState<Workspace|null>(null);
  const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const active=useRef(true), current=useRef(''), pending=useRef(false);
  const attempts=useRef(new WeakMap<HTMLFormElement,{signature:string;id:string}>());
  function clear(){current.current='';setUser(null);setData(null);}
  async function api<T>(path:string,body?:object,context=current.current):Promise<T>{
    const r=await fetch('/api/care/'+path,{method:body?'POST':'GET',credentials:'same-origin',redirect:'error',cache:'no-store',
      headers:{'x-mano-care':'1','x-mano-context':context,...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
    if(!r.ok){const err=await r.json().catch(()=>({}));
      if(active.current && current.current===context && (r.status===401||err.code==='SESSION_CHANGED'))clear();
      throw Error(r.status===401?'ورود یا دعوت‌نامه معتبر لازم است.':r.status===429?'پس از یک دقیقه دوباره تلاش کنید.':'درخواست تأیید نشد. وضعیت پرونده و اتصال را بررسی کنید.');}
    return r.json() as Promise<T>;
  }
  async function refresh(){
    const ctx=current.current, rows=await api<Workspace>('workspace',undefined,ctx);
    if(active.current && ctx===current.current)setData(rows);
  }
  async function load(){
    const account=await api<Account>('session');
    if(!active.current)return;
    if(current.current!==account.context)setData(null);
    current.current=account.context;setUser(account);await refresh();
  }
  useEffect(()=>{active.current=true;void load().catch(()=>{});
    const check=()=>{if(document.visibilityState==='hidden'){setData(null);}else void load().catch(()=>{if(active.current)clear();});};
    document.addEventListener('visibilitychange',check);
    return ()=>{active.current=false;current.current='';document.removeEventListener('visibilitychange',check);};
    // All requests bind to the current session through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  async function run(fn:()=>Promise<void>){if(pending.current)return;pending.current=true;setBusy(true);setNotice('');
    try{await fn();}catch(e){if(active.current)setNotice(e instanceof Error?e.message:'عملیات کامل نشد.');}
    finally{pending.current=false;if(active.current)setBusy(false);}}
  async function login(){const optionsJSON=await api<Parameters<typeof startAuthentication>[0]['optionsJSON']>('auth/login/begin',{});
    const response=await startAuthentication({optionsJSON});await api('auth/login/finish',{response});await load();}
  function send(e:React.FormEvent<HTMLFormElement>,path:string){
    e.preventDefault();const form=e.currentTarget;const body:Record<string,unknown>=Object.fromEntries(new FormData(form));
    if('ageMonths' in body)body.ageMonths=Number(body.ageMonths);
    if('attested' in body)body.attested=true;
    if(path==='children'||path==='cases'||path.endsWith('/message')){
      const signature=JSON.stringify([current.current,path,body]);let a=attempts.current.get(form);
      if(!a||a.signature!==signature){a={signature,id:crypto.randomUUID()};attempts.current.set(form,a);}body.id=a.id;
    }
    void run(async()=>{await api(path,body);form.reset();attempts.current.delete(form);setNotice('ثبت شد.');await refresh();});
  }
  return <section className={section}><h2 className="font-bold">حساب مستقل مراقبت داروخانه</h2>
    {notice && <p role="status">{notice}</p>}
    <fieldset disabled={busy} className="space-y-4">{!user ? <>
      <button type="button" className={button} onClick={()=>void run(login)}>ورود با کلید عبور</button>
      <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const invitation=new FormData(form).get('invitation');
        void run(async()=>{const optionsJSON=await api<Parameters<typeof startRegistration>[0]['optionsJSON']>('auth/register/begin',{invitation});
          const response=await startRegistration({optionsJSON});await api('auth/register/finish',{response});form.reset();setNotice('کلید ثبت شد. ورود با کلید عبور را انتخاب کنید.');});}}>
        <label>کد دعوت داروخانه<input name="invitation" required autoComplete="off" className="m-2 border bg-transparent" /></label>
        <button className={button}>ثبت کلید عبور</button></form></> : <>
      <p>{user.label} · {user.role==='family'?'خانواده':'داروساز تأییدشده'}</p>
      <button className={button} onClick={()=>void run(refresh)}>به‌روزرسانی پرونده‌ها</button>{' '}
      <button className={button} onClick={()=>void run(async()=>{await api('logout',{});clear();})}>خروج از حساب مستقل</button>
      {user.role==='family' && data && <>
        <form className={section} onSubmit={e=>send(e,'children')}>{field('alias',80)}{field('ageMonths',3)}<button className={button}>ثبت کودک در حساب</button></form>
        {data.children.length>0 && <form className={section} onSubmit={e=>send(e,'cases')}>
          <label>کودک <select required name="childId">{data.children.map(c=><option key={c.id} value={c.id}>{c.alias}</option>)}</select></label>
          <label>داروخانه <select required name="pharmacyId" defaultValue=""><option value="">انتخاب داروخانه</option>{data.pharmacies.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          {field('question',600)}<label><input required type="checkbox" name="consent" value="care-v1"/> با ارسال لقب، سن و پرسش به داروخانهٔ انتخابی موافقم.</label>
          <button className={button}>ارسال درخواست مراقبت</button></form>}</>}
      {data && <h3>۳۰ درخواست اخیر</h3>}
      {data?.cases.map(c=><article className={section} key={c.id}><h4>{c.alias} · {c.ageMonths} ماه هنگام ثبت · {c.pharmacy}</h4><p>{c.question}</p>
        {c.card ? <dl>{Object.entries(c.card).filter(([k])=>k in labels).map(([k,v])=><div key={k}><dt>{labels[k as keyof typeof labels]}</dt><dd>{v}</dd></div>)}</dl>
          : user.role==='pharmacist' && !c.withdrawn && <form className="space-y-2" onSubmit={e=>send(e,'cases/'+c.id+'/card')}>
            {field('medicine',120)}{field('strength',100)}{field('instructions',1500)}{field('followUp',120)}
            <label><input required type="checkbox" name="attested"/> پرونده و دستور این کارت را شخصاً بررسی و تأیید کردم.</label><button className={button}>صدور کارت مراقبت</button></form>}
        {c.messages.map(m=><p key={m.id}>{m.role==='family'?'خانواده':'داروساز'} · {m.text}</p>)}
        {c.card && !c.withdrawn && <form onSubmit={e=>send(e,'cases/'+c.id+'/message')}>{field('text',1000)}<button className={button}>ارسال پیام پیگیری</button></form>}
        {c.withdrawn ? <p>دسترسی داروخانه لغو شده است.</p> : user.role==='family' && <button className={button} onClick={()=>{if(window.confirm('دسترسی این داروخانه به درخواست لغو شود؟'))void run(async()=>{await api('cases/'+c.id+'/withdraw',{confirmed:true});await refresh();});}}>لغو دسترسی داروخانه</button>}
      </article>)}</>}</fieldset></section>;
}
