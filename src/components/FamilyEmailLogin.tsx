import { useEffect, useRef, useState } from 'react';

type Props = {
  api: <T>(path: string, body?: object) => Promise<T>;
  run: (work: () => Promise<void>) => Promise<void>;
  onLogin: () => Promise<void>;
  onNotice: (message: string) => void;
  disabled: boolean;
};
const button = 'mano-btn-primary min-h-11 rounded-xl px-4 text-sm';
export function FamilyEmailLogin({ api, run, onLogin, onNotice, disabled }: Props) {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [emailOnly,setEmailOnly]=useState(false);
  const [usePassword,setUsePassword]=useState(false);
  const [selfSignup,setSelfSignup]=useState(false);
  const [mode, setMode] = useState<'login' | 'enroll' | 'code' | 'signup' | 'signup-code'>('login');
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const codeInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let active = true;
    void api<{ enabled: boolean; emailOnly?:boolean; selfSignup?:boolean }>('auth/family/options').then(value => { if (active) {setEnabled(value.enabled === true);setSelfSignup(value.selfSignup===true);setEmailOnly(value.emailOnly===true);setUsePassword(value.emailOnly!==true);} }).catch(() => { if (active) setEnabled(false); });
    return () => { active = false; };
    // Inspect availability once; credentials are never persisted in browser storage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (mode !== 'code' && mode !== 'signup-code') return;
    codeInput.current?.focus();
    const tick = () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [mode, deadline]);
  if (enabled === null) return <p role="status" className="text-xs">در حال بررسی ورود ایمیلی…</p>;
  if (!enabled) return <p className="text-xs text-[var(--mano-muted)]">ورود با ایمیل هنوز فعال نشده است.</p>;
  return <section aria-label="ورود خانواده با ایمیل" className="space-y-3" data-testid="family-email-login">
    <h4 className="text-sm font-bold">{mode === 'enroll' ? 'فعال‌سازی و انتخاب رمز خانواده' : 'ورود خانواده با ایمیل'}</h4>
    {mode === 'signup' || mode === 'signup-code' ? <>
      <h5 className="text-sm font-bold">ساخت حساب خانواده با تأیید ایمیل</h5>
      {mode === 'signup-code' && <p role="status" className="text-sm">اگر این ایمیل برای ساخت حساب قابل استفاده باشد، کد تأیید به آن ارسال می‌شود. اعتبار کد: {remaining.toLocaleString('fa-IR')} ثانیه.</p>}
      <form key={mode} className="space-y-3" onSubmit={event => {
        event.preventDefault();
        const form=event.currentTarget, values=new FormData(form);
        void run(async()=>{
          try {
            if(mode==='signup'){
              const result=await api<{expiresIn:number}>('auth/family/signup-begin',{email:String(values.get('email')??'')});
              setDeadline(Date.now()+result.expiresIn*1000);setRemaining(result.expiresIn);setMode('signup-code');
            }else{
              const password=String(values.get('password')??'');
              if(password.normalize('NFC')!==String(values.get('confirm')??'').normalize('NFC')){onNotice('تکرار رمز یکسان نیست.');return;}
              const code=String(values.get('code')??'').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-0x06f0)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-0x0660));
              await api('auth/family/signup-finish',{code,password});
              setUsePassword(true);setMode('login');onNotice('حساب ساخته شد. با ایمیل و رمز وارد شوید.');
            }
          } finally {form.reset();}
        });
      }}>
        {mode==='signup' ? <label className="block text-sm">ایمیل خانواده<input name="email" type="email" dir="ltr" autoComplete="email" maxLength={254} required disabled={disabled} className="mano-input mt-1" /></label> : <>
          <label className="block text-sm">کد تأیید ایمیل<input ref={codeInput} name="code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9۰-۹٠-٩]{8}" required maxLength={8} disabled={disabled||remaining===0} className="mano-input mt-1" /></label>
          <label className="block text-sm">رمز جدید خانواده<input name="password" type="password" autoComplete="new-password" minLength={15} maxLength={256} required disabled={disabled||remaining===0} className="mano-input mt-1" /></label>
          <label className="block text-sm">تکرار رمز<input name="confirm" type="password" autoComplete="new-password" minLength={15} maxLength={256} required disabled={disabled||remaining===0} className="mano-input mt-1" /></label>
        </>}
        <button className={button} disabled={disabled||mode==='signup-code'&&remaining===0}>{mode==='signup'?'دریافت کد تأیید':'تأیید ایمیل و ساخت حساب'}</button>
      </form>
      {mode==='signup-code' && <button type="button" className="mano-btn-outline min-h-11 rounded-xl px-3 text-sm" disabled={disabled||remaining>540} onClick={()=>setMode('signup')}>ارسال دوباره / تغییر ایمیل</button>}
      <button type="button" className="mano-btn-outline min-h-11 rounded-xl px-3 text-sm" disabled={disabled} onClick={()=>setMode('login')}>بازگشت به ورود</button>
    </> : mode === 'code' ? <>
      <p role="status" className="text-sm">کد ۸ رقمی به ایمیل حساب ارسال شد؛ پوشهٔ هرزنامه را هم بررسی کنید.</p>
      <p className="text-xs">زمان باقی‌مانده: {Math.floor(remaining / 60).toLocaleString('fa-IR')}:{String(remaining % 60).padStart(2, '0')}</p>
      <form onSubmit={event => {
        event.preventDefault();
        const form = event.currentTarget;
        const code = String(new FormData(form).get('code') ?? '').replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660));
        void run(async () => {
          try { await api('auth/family/finish', { code }); await onLogin(); }
          finally { form.reset(); }
        });
      }} className="space-y-3">
        <label className="block text-sm">کد ورود<input ref={codeInput} name="code" type="text" dir="ltr" inputMode="numeric" autoComplete="one-time-code" required minLength={8} maxLength={8} pattern="[0-9۰-۹٠-٩]{8}" disabled={disabled || remaining === 0} className="mano-input mt-1" /></label>
        <button className={button} disabled={disabled || remaining === 0}>تأیید کد و ورود</button>
      </form>
      {remaining === 0 && <p role="status" className="text-sm">کد منقضی شد؛ کد تازه دریافت کنید.</p>}
      <button type="button" className="mano-btn-outline min-h-11 rounded-xl px-3 text-sm" disabled={disabled || remaining > 540} onClick={() => { setMode('login'); onNotice('برای ارسال دوباره، ایمیل را وارد کنید. کد جدید جای کد قبلی را می‌گیرد.'); }}>دریافت کد تازه / تغییر ایمیل</button>
    </> : <>
      <p className="text-xs leading-6">{emailOnly && !usePassword ? 'یک حساب برای همه فرزندان. ایمیل حساب تأییدشده را وارد کنید؛ نیازی به انتخاب رمز نیست.' : 'یک حساب برای همه فرزندان. کد ورود به ایمیل حساب فرستاده می‌شود.'}</p>
      <form key={mode} className="space-y-3" onSubmit={event => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        const password = String(values.get('password') ?? '');
        if (mode === 'enroll' && password.normalize('NFC') !== String(values.get('confirm') ?? '').normalize('NFC')) { onNotice('تکرار رمز با رمز انتخابی یکسان نیست.'); return; }
        void run(async () => {
          try {
            if (mode === 'enroll') {
              await api('auth/family/enroll', { invitation: String(values.get('invitation') ?? '').trim(), password });
              setMode('login'); setUsePassword(true); onNotice('رمز خانواده ثبت شد. اکنون با ایمیل و رمز وارد شوید.');
            } else {
              const result = await api<{ expiresIn: number }>('auth/family/begin', { email: String(values.get('email') ?? ''), ...(usePassword || !emailOnly ? {password} : {}) });
              setDeadline(Date.now() + result.expiresIn * 1000); setRemaining(result.expiresIn); setMode('code');
            }
          } finally { form.reset(); }
        });
      }}>
        {mode === 'login' ? <label className="block text-sm">ایمیل خانواده<input name="email" type="email" dir="ltr" autoComplete="username" maxLength={254} required disabled={disabled} className="mano-input mt-1" /></label> :
          <label className="block text-sm">کد فعال‌سازی ایمیلی<input name="invitation" type="text" dir="ltr" autoComplete="off" required minLength={32} maxLength={32} pattern="[a-f0-9]{32}" disabled={disabled} className="mano-input mt-1" /></label>}
        {(mode==='enroll'||usePassword||!emailOnly) && <label className="block text-sm">{mode === 'enroll' ? 'رمز جدید خانواده' : 'رمز خانواده'}<input name="password" type="password" autoComplete={mode === 'enroll' ? 'new-password' : 'current-password'} required minLength={15} maxLength={256} disabled={disabled} className="mano-input mt-1" /></label>}
        {mode === 'enroll' && <label className="block text-sm">تکرار رمز<input name="confirm" type="password" autoComplete="new-password" required minLength={15} maxLength={256} disabled={disabled} className="mano-input mt-1" /></label>}
        <button className={button} disabled={disabled}>{mode === 'enroll' ? 'ثبت رمز خانواده' : 'دریافت کد ورود'}</button>
      </form>
      {selfSignup && mode==='login' && <button type="button" disabled={disabled} className="mano-btn-outline min-h-11 rounded-xl px-3 text-sm" onClick={()=>{setMode('signup');onNotice('');}}>ساخت حساب خانواده</button>}
      {emailOnly && mode==='login' && <button type="button" disabled={disabled} className="mano-btn-outline min-h-11 rounded-xl px-3 text-sm" onClick={()=>setUsePassword(v=>!v)}>{usePassword?'بازگشت به ورود با کد ایمیلی':selfSignup?'ورود با رمز و کد ایمیلی':'فقط حساب‌های قدیمی: ورود با رمز'}</button>}
      {(!emailOnly || usePassword || mode === 'enroll') ? <>
        <button type="button" disabled={disabled} className="mano-btn-outline min-h-11 rounded-xl px-3 text-sm" onClick={() => { setMode(mode === 'login' ? 'enroll' : 'login'); onNotice(''); }}>{mode === 'login' ? 'دعوت‌نامه دارم؛ انتخاب رمز' : 'قبلاً رمز انتخاب کرده‌ام'}</button>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">رمز را فراموش کرده‌اید؟ برای بررسی هویت و دریافت دعوت‌نامه تازه با داروخانه تماس بگیرید.</p>
      </> : <p className="text-xs leading-6 text-[var(--mano-muted)]">اگر حساب شما هنوز آماده نیست، برای تأیید هویت و ایمیل با داروخانه تماس بگیرید.</p>}
    </>}
  </section>;
}
