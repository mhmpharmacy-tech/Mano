import { useEffect, useState } from 'react';

type Props = {
  api: <T>(path: string, body?: object) => Promise<T>;
  run: (work: () => Promise<void>) => Promise<void>;
  onLogin: () => Promise<void>;
  onNotice: (message: string) => void;
  disabled: boolean;
};
export function StaffEmailLogin({api,run,onLogin,onNotice,disabled}:Props) {
  const [enabled,setEnabled]=useState<boolean|null>(null);
  const [mode,setMode]=useState<'login'|'enroll'|'code'>('login');
  const [deadline,setDeadline]=useState(0);
  const [remaining,setRemaining]=useState(0);
  useEffect(()=>{
    let active=true;
    void api<{enabled:boolean}>('auth/staff/options').then(r=>{if(active)setEnabled(r.enabled===true);}).catch(()=>{if(active)setEnabled(false);});
    return ()=>{active=false;};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  useEffect(()=>{
    if(mode!=='code')return;
    const tick=()=>setRemaining(Math.max(0,Math.ceil((deadline-Date.now())/1000)));
    tick();const timer=window.setInterval(tick,1000);return ()=>window.clearInterval(timer);
  },[mode,deadline]);
  if(enabled===null)return <p role="status" className="text-xs">در حال بررسی ورود داروساز…</p>;
  if(!enabled)return <p className="text-xs">ورود ایمیلی داروساز هنوز فعال نشده است.</p>;
  return <section aria-label="ورود ایمیلی داروساز" data-testid="staff-email-login" className="space-y-3">
    <h4 className="font-bold text-sm">ورود داروساز با ایمیل و رمز شخصی</h4>
    <p className="text-xs">دسترسی حرفه‌ای منوط به تأیید مدیر و رضایت خانواده است.</p>
    <form key={mode} className="space-y-3" onSubmit={event=>{
      event.preventDefault();
      const form=event.currentTarget, values=new FormData(form);
      const password=String(values.get('password')??'');
      if(mode==='enroll'&&password.normalize('NFC')!==String(values.get('confirm')??'').normalize('NFC')){
        onNotice('تکرار رمز صحیح نیست.');return;
      }
      void run(async()=>{
        try {
          if(mode==='enroll'){
            await api('auth/staff/enroll',{setup:String(values.get('setup')??'').trim(),password});
            setMode('login');onNotice('رمز ثبت شد؛ اکنون وارد شوید.');
          }else if(mode==='login'){
            const result=await api<{expiresIn:number}>('auth/staff/begin',{email:String(values.get('email')??''),password});
            setDeadline(Date.now()+result.expiresIn*1000);setRemaining(result.expiresIn);setMode('code');
          }else{
            const code=String(values.get('code')??'').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-0x06f0)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-0x0660));
            await api('auth/staff/finish',{code});await onLogin();
          }
        }finally{form.reset();}
      });
    }}>
      {mode==='login'&&<label className="block text-sm">ایمیل داروساز<input name="email" type="email" autoComplete="username" dir="ltr" maxLength={254} required disabled={disabled} className="mano-input mt-1"/></label>}
      {mode==='enroll'&&<label className="block text-sm">کد خصوصی فعال‌سازی مدیر<input name="setup" type="text" autoComplete="off" dir="ltr" minLength={43} maxLength={43} pattern="[A-Za-z0-9_-]{43}" required disabled={disabled} className="mano-input mt-1"/></label>}
      {mode!=='code'&&<label className="block text-sm">رمز شخصی<input name="password" type="password" autoComplete={mode==='enroll'?'new-password':'current-password'} minLength={15} maxLength={256} required disabled={disabled} className="mano-input mt-1"/></label>}
      {mode==='enroll'&&<label className="block text-sm">تکرار رمز<input name="confirm" type="password" autoComplete="new-password" minLength={15} maxLength={256} required disabled={disabled} className="mano-input mt-1"/></label>}
      {mode==='code'&&<><p role="status" className="text-xs">کد ۸ رقمی به ایمیل شما ارسال شد. اعتبار باقی‌مانده: {remaining.toLocaleString('fa-IR')} ثانیه</p><label className="block text-sm">کد ایمیلی<input name="code" type="text" autoComplete="one-time-code" inputMode="numeric" dir="ltr" pattern="[0-9۰-۹٠-٩]{8}" required minLength={8} maxLength={8} disabled={disabled||remaining===0} className="mano-input mt-1"/></label></>}
      <button className="mano-btn-primary min-h-11 rounded-xl" disabled={disabled||(mode==='code'&&remaining===0)}>{mode==='enroll'?'ثبت رمز شخصی':mode==='code'?'تأیید کد و ورود':'دریافت کد ورود'}</button>
    </form>
    <button type="button" className="mano-btn-outline min-h-11 rounded-xl" disabled={disabled||(mode==='code'&&remaining>240)} onClick={()=>{setMode(mode==='login'?'enroll':'login');onNotice('');}}>{mode==='login'?'فعال‌سازی اولیه حساب تأییدشده':mode==='code'?'درخواست کد تازه':'بازگشت به ورود'}</button>
  </section>;
}
