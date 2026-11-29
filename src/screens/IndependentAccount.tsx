import React, { useEffect, useRef, useState } from 'react';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { useMano } from '../state/ManoStore.tsx';
import type { CareSurface } from '../components/PrivateCarePanel.tsx';
import { PrivateLiquidConsistency } from '../components/PrivateLiquidConsistency.tsx';
import { PrivateCardReview } from '../components/PrivateCardReview.tsx';
import { PrivateFamilyCareCard } from '../components/PrivateFamilyCareCard.tsx';
import { PrivateAdministrationReports } from '../components/PrivateAdministrationReports.tsx';
import type { AdministrationReport } from '../components/PrivateAdministrationReports.tsx';

type Account = { role: 'family' | 'pharmacist'; label: string; context: string };
type Child = { id: string; alias: string; ageMonths: number };
type Card = { medicine: string; strength: string; instructions: string; followUp: string; issuedAt: string };
type Row = {
  id: string; alias: string; ageMonths: number; pharmacy: string; question: string; withdrawn: boolean;
  isReplacement: boolean; replacementRequested: boolean;
  administrationReports: AdministrationReport[];
  card: Card | null; recall: { reason: string; recalledAt: string; acknowledgedAt: string | null } | null; messages: { id: string; role: Account['role']; text: string; at: string }[];
};
type Workspace = { children: Child[]; pharmacies: { id: string; name: string }[]; cases: Row[] };
const titles = { profile: 'حساب مستقل مراقبت داروخانه', desk: 'درخواست و پیگیری با داروساز', cards: 'کارت‌ها و پیگیری‌های داروخانه' };
const button = 'min-h-11 rounded-xl border border-current px-3 text-sm font-bold';
const section = 'space-y-3 rounded-2xl border border-[#DCE7E1] bg-white p-4 dark:border-[#23344D] dark:bg-[#111C2E]';
const inputStyle = 'block w-full rounded-lg border bg-transparent p-2';
const labels = { alias: 'لقب کودک', ageMonths: 'سن هنگام ثبت (ماه)', question: 'پرسش غیرفوری', medicine: 'نام دارو', strength: 'غلظت یا قدرت', instructions: 'دستور مصرف', followUp: 'برنامه پیگیری', text: 'متن پیام', reason: 'علت ابطال و اقدام بعدی' };
const cardFields = ['medicine', 'strength', 'instructions', 'followUp'] as const;
const dateFormat = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'short', timeStyle: 'short' });

function Field({ name, max }: { name: keyof typeof labels; max: number }) {
  const multiline = name === 'instructions' || name === 'question' || name === 'text' || name === 'reason';
  return <label className="block text-sm">{labels[name]}
    {multiline ? <textarea name={name} required maxLength={max} className={inputStyle} /> :
      <input name={name} required maxLength={max} type={name === 'ageMonths' ? 'number' : 'text'}
        min={name === 'ageMonths' ? 0 : undefined} max={name === 'ageMonths' ? 215 : undefined} className={inputStyle} />}
  </label>;
}

export function IndependentAccount({ surface }: { surface: CareSurface }) {
  const { navigate } = useMano();
  const [user, setUser] = useState<Account | null>(null);
  const [data, setData] = useState<Workspace | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [showFamilyPassword,setShowFamilyPassword] = useState(false);
  const active = useRef(true);
  const current = useRef('');
  const revision = useRef(0);
  const pending = useRef(false);
  const refreshSequence = useRef(0);
  const attempts = useRef(new WeakMap<HTMLFormElement, { signature: string; id: string }>());

  function clear() {
    revision.current++;
    current.current = '';
    setUser(null);
    setData(null);
    setShowFamilyPassword(false);
  }

  async function api<T>(path: string, body?: object, context = current.current, signal?: AbortSignal): Promise<T> {
    const response = await fetch('/api/care/' + path, {
      method: body ? 'POST' : 'GET', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      headers: { 'x-mano-care': '1', 'x-mano-context': context, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined, signal: signal ?? AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (active.current && current.current === context && (response.status === 401 || error.code === 'SESSION_CHANGED')) clear();
      if (response.status === 401) throw Error('ورود یا دعوت‌نامه معتبر لازم است.');
      if (response.status === 429) throw Error('تعداد تلاش‌ها زیاد است. چند دقیقه دیگر دوباره تلاش کنید.');
      if (error.code === 'LIQUID_MISMATCH') throw Error('صدور کارت متوقف شد: مقادیر mg و mL با غلظت واردشده سازگار نیستند.');
      if (error.code === 'REPORT_CHANGED') throw Error('سابقه ثبت تغییر کرده است. ابتدا به‌روزرسانی کنید و با مراقب دیگر هماهنگ شوید؛ دوباره مصرف نکنید صرفاً به دلیل خطای ثبت.');
      if (error.code === 'CARD_UNAVAILABLE') throw Error('این کارت برای ثبت جدید در دسترس نیست. وضعیت کارت را به‌روزرسانی کنید.');
      if (error.code === 'REVIEW_INCOMPLETE') throw Error('بازبینی داروساز یا ثبت مرجع کامل نیست.');
      throw Error('درخواست تأیید نشد. وضعیت پرونده و اتصال را بررسی کنید.');
    }
    return response.json() as Promise<T>;
  }

  async function refresh() {
    const ctx = current.current;
    const version = revision.current;
    const sequence = ++refreshSequence.current;
    try {
      const rows = await api<Workspace>('workspace', undefined, ctx, AbortSignal.timeout(10000));
      if (active.current && document.visibilityState !== 'hidden' && ctx === current.current && version === revision.current && sequence === refreshSequence.current) {
        setData(rows);
        setLastCheckedAt(Date.now());
      }
    } catch (error) {
      if (active.current && ctx === current.current && version === revision.current && sequence === refreshSequence.current) {
        setData(null);
        setNotice('وضعیت به‌روز کارت‌ها تأیید نشد. برای مشاهده دستور معتبر دوباره متصل شوید.');
      }
      throw error;
    }
  }

  async function load() {
    const version = ++revision.current;
    const account = await api<Account>('session');
    if (!active.current || document.visibilityState === 'hidden' || version !== revision.current) return;
    if (current.current !== account.context) setData(null);
    current.current = account.context;
    setUser(account);
    await refresh();
  }

  useEffect(() => {
    active.current = true;
    void load().catch(() => {});
    const check = () => {
      if (document.visibilityState === 'hidden') { clear(); setNotice(''); }
      else void load().catch(() => {});
    };
    document.addEventListener('visibilitychange', check);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible' && current.current) void refresh().catch(() => {});
    }, 30000);
    const offline = () => { revision.current++; setData(null); setNotice('اتصال قطع است؛ اعتبار کارت مراقبت قابل بررسی نیست.'); };
    const online = () => { if (document.visibilityState === 'visible' && current.current) void refresh().catch(() => {}); };
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    return () => {
      active.current = false;
      current.current = '';
      revision.current++;
      document.removeEventListener('visibilitychange', check);
      window.clearInterval(interval);
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
    };
    // Requests validate account context on both the client and server.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(fn: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setNotice('');
    try { await fn(); }
    catch (error) {
      if (active.current) setNotice(error instanceof DOMException && error.name === 'NotAllowedError' ?
        'تأیید کلید عبور کامل نشد. می‌توانید دوباره تلاش کنید.' : error instanceof Error ? error.message : 'عملیات کامل نشد.');
    } finally {
      pending.current = false;
      if (active.current) setBusy(false);
    }
  }

  function familyPassword(event: React.FormEvent<HTMLFormElement>, registerPassword: boolean) {
    event.preventDefault();
    const form=event.currentTarget;
    const fields=new FormData(form);
    const password=fields.get('password');
    if(registerPassword && password!==fields.get('repeatPassword')){
      setNotice('دو رمز عبور یکسان نیستند. دوباره بررسی کنید.');
      return;
    }
    const body={phone:fields.get('phone'),password,...(registerPassword?{invitation:fields.get('familyInvitation')}:{})};
    void run(async()=>{
      await api('auth/password/'+(registerPassword?'register':'login'),body);
      form.reset();
      setShowFamilyPassword(false);
      if(registerPassword) setNotice('رمز خانواده ثبت شد. با شماره همراه و همین رمز وارد شوید.');
      else await load();
    });
  }

  async function login() {
    const optionsJSON = await api<Parameters<typeof startAuthentication>[0]['optionsJSON']>('auth/login/begin', {});
    const response = await startAuthentication({ optionsJSON });
    await api('auth/login/finish', { response });
    await load();
  }

  function register(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const invitation = new FormData(form).get('invitation');
    void run(async () => {
      const optionsJSON = await api<Parameters<typeof startRegistration>[0]['optionsJSON']>('auth/register/begin', { invitation });
      const response = await startRegistration({ optionsJSON });
      await api('auth/register/finish', { response });
      form.reset();
      if (active.current) setNotice('کلید ثبت شد. ورود با کلید عبور را انتخاب کنید.');
    });
  }

  function send(event: React.FormEvent<HTMLFormElement>, path: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const context = current.current;
    const body: Record<string, unknown> = Object.fromEntries(new FormData(form));
    if ('ageMonths' in body) body.ageMonths = Number(body.ageMonths);
    if ('attested' in body) body.attested = true;
    if ('confirmed' in body) body.confirmed = true;
    if (path.endsWith('/card')) {
      const keys=['patientReviewed','productReviewed','regimenReviewed','riskReviewed'];
      const numbers=['weightKg','labelMg','labelMl','enteredMg','enteredMl'];
      const mode=body.reviewMode;
      body.review={mode,source:body.reviewSource,...Object.fromEntries(keys.map(k=>[k,body[k]==='on'])),
        liquid:mode==='liquid'?Object.fromEntries(numbers.map(k=>[k,body['review_'+k]])):null};
      for(const k of [...keys,...numbers.map(k=>'review_'+k),'reviewMode','reviewSource']) delete body[k];
    }
    if (path.endsWith('/administration') && body.previousId === '') body.previousId = null;
    if (path === 'children' || path === 'cases' || path.endsWith('/message') || path.endsWith('/replacement') || path.endsWith('/administration')) {
      const signature = JSON.stringify([context, path, body]);
      let attempt = attempts.current.get(form);
      if (attempt?.signature !== signature) {
        attempt = { signature, id: crypto.randomUUID() };
        attempts.current.set(form, attempt);
      }
      body.id = attempt.id;
    }
    void run(async () => {
      try {
        await api(path, body, context);
      } catch (error) {
        if (path.endsWith('/administration') && active.current && current.current === context) {
          // Unknown outcome (e.g. lost response) is not permission to administer or submit again.
          // Refresh canonical state before another intentional action.
          try { await refresh(); } catch { /* refresh already hid stale data */ }
          throw Error('ثبت جدید تأیید نشد. آخرین گزارش را بررسی کنید و با مراقب دیگر هماهنگ شوید. خطای ثبت به معنی نیاز به مصرف دوباره نیست.', { cause: error });
        }
        throw error;
      }
      if (!active.current || current.current !== context) return;
      form.reset();
      attempts.current.delete(form);
      setNotice('ثبت شد.');
      await refresh();
    });
  }

  const family = user?.role === 'family';
  return <section className={'no-print ' + section} aria-label={titles[surface]} data-testid={'private-care-' + surface}>
    <h2 className="font-bold">{titles[surface]}</h2>
    {notice && <p role="status">{notice}</p>}
    <fieldset disabled={busy} className="space-y-4">
      {!user ? <>
        <div dir="rtl" className="space-y-3 rounded-xl border border-[#DCE7E1] p-4 dark:border-[#23344D]">
          <h3 className="font-bold">ورود خانواده</h3>
          <p className="text-sm leading-7">یک حساب برای همه فرزندان خانواده. با شماره همراه ثبت‌شده در داروخانه و رمز خانواده وارد شوید.</p>
          <form data-testid="family-password-login" className="space-y-3" onSubmit={e=>familyPassword(e,false)}>
            <label className="block text-sm font-medium">شماره همراه خانواده<input dir="ltr" name="phone" required inputMode="tel" autoComplete="username" maxLength={24} className={inputStyle+' min-h-11'} placeholder="09xxxxxxxxx"/></label>
            <label className="block text-sm font-medium">رمز عبور خانواده<input dir="auto" name="password" type={showFamilyPassword?'text':'password'} required autoComplete="current-password" maxLength={256} className={inputStyle+' min-h-11'}/></label>
            <button type="button" aria-pressed={showFamilyPassword} className="min-h-11 px-2 text-sm underline" onClick={()=>setShowFamilyPassword(v=>!v)}>{showFamilyPassword?'پنهان کردن رمز':'نمایش رمز'}</button>
            <button className="min-h-11 w-full rounded-xl bg-[#285C49] px-3 font-bold text-white">ورود خانواده</button>
          </form>
          <details className="space-y-3">
            <summary className="cursor-pointer min-h-11 py-2 font-bold">اولین ورود با دعوت داروخانه</summary>
            <form data-testid="family-password-register" className="space-y-3" onSubmit={e=>familyPassword(e,true)}>
              <label className="block text-sm">شماره همراه ثبت‌شده<input dir="ltr" name="phone" required inputMode="tel" autoComplete="username" maxLength={24} className={inputStyle}/></label>
              <label className="block text-sm">کد دعوت خانواده<input dir="ltr" name="familyInvitation" required autoComplete="off" maxLength={32} className={inputStyle}/></label>
              <label className="block text-sm">رمز جدید خانواده (حداقل ۱۵ نویسه)<input name="password" type="password" required autoComplete="new-password" maxLength={256} className={inputStyle}/></label>
              <label className="block text-sm">تکرار رمز جدید<input name="repeatPassword" type="password" required autoComplete="new-password" maxLength={256} className={inputStyle}/></label>
              <button className={button}>ساخت رمز خانواده</button>
            </form>
          </details>
          <p className="text-sm leading-7">رمز را فراموش کرده‌اید؟ برای بررسی هویت و دریافت دعوت جدید با داروخانه تماس بگیرید.</p>
        </div>
        <details className="space-y-3 rounded-xl border border-[#DCE7E1] p-3 dark:border-[#23344D]" data-testid="passkey-access">
          <summary className="cursor-pointer min-h-11 py-2 font-bold text-sm">ورود داروساز یا حساب قبلی با کلید عبور</summary>
          <button type="button" className={button} onClick={() => void run(login)}>ورود با کلید عبور</button>
          <form className="space-y-2" onSubmit={register}>
            <label className="block text-sm">کد دعوت داروخانه<input dir="ltr" name="invitation" required autoComplete="off" className={inputStyle+' min-h-11'} /></label>
            <button className={button}>ثبت کلید عبور</button>
          </form>
        </details>
      </> : <>
        <p>{user.label} · {family ? 'خانواده' : 'داروساز تأییدشده'}</p>
        <div className="flex flex-wrap gap-2">
          <button className={button} onClick={() => void run(refresh)}>به‌روزرسانی پرونده‌ها</button>
          <button className={button} onClick={() => void run(async () => { await api('logout', {}); clear(); })}>خروج از حساب مستقل</button>
          {family && <button type="button" className={button} onClick={()=>{
            if(window.confirm('از همه دستگاه‌های خانواده خارج شوید؟ برای ورود مجدد به رمز یا کلید عبور نیاز دارید.')) void run(async()=>{await api('logout-all-family',{confirmed:true});clear();});
          }}>خروج از همه دستگاه‌ها</button>}
        </div>
        {family && surface !== 'profile' && (data ? <p className="text-sm leading-6" data-testid="family-refresh-status">
          {lastCheckedAt !== null && <>آخرین دریافت اطلاعات: <time dateTime={new Date(lastCheckedAt).toISOString()}>{dateFormat.format(new Date(lastCheckedAt))}</time>. </>}
          این زمان، تأیید دوباره دستور درمان نیست. برای تغییرات جدید از دکمه به‌روزرسانی استفاده کنید.
        </p> : <div role="status" className="rounded-xl border p-3 text-sm leading-7" data-testid="family-unavailable">
          <p className="font-bold">اطلاعات کارت اکنون در دسترس نیست.</p>
          <p>اتصال را بررسی و دوباره به‌روزرسانی کنید. اگر دستور فعلی روشن نیست، با داروساز یا پزشک تماس بگیرید. در وضعیت فوری منتظر پیام نمانید.</p>
        </div>)}
        {surface === 'desk' && !family && data && <PrivateLiquidConsistency key={user.context}
          check={body=>api<{status:'consistent'|'mismatch'|'invalid';invalidFields?:string[]}>('liquid-consistency',body,user.context)}/>}
        {surface === 'profile' && family && data && <>
          {data.children.length > 0 && <ul>{data.children.map(c => <li key={c.id}>{c.alias} · {c.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت</li>)}</ul>}
          <form className={section} onSubmit={e => send(e, 'children')}>
            <Field name="alias" max={80} /><Field name="ageMonths" max={3} />
            <button className={button}>ثبت کودک در حساب</button>
          </form>
        </>}
        {surface !== 'desk' && <button className={button} onClick={() => navigate({ name: 'ask-pharmacist' })}>{family ? 'درخواست از داروخانه' : 'ورود به میز داروساز'}</button>}
        {surface !== 'cards' && <button className={button} onClick={() => navigate({ name: 'care-cards' })}>مشاهده کارت‌ها و پیگیری</button>}
        {surface === 'desk' && family && data && (data.children.length === 0 ?
          <button className={button} onClick={() => navigate({ name: 'my-child' })}>ثبت کودک برای درخواست مراقبت</button> :
          data.pharmacies.length === 0 ? <p>در حال حاضر داروخانه‌ای برای پذیرش درخواست در دسترس نیست.</p> :
          <form className={section} onSubmit={e => send(e, 'cases')}>
            <label>کودک <select required name="childId">{data.children.map(c => <option key={c.id} value={c.id}>{c.alias}</option>)}</select></label>
            <label>داروخانه <select required name="pharmacyId" defaultValue=""><option value="">انتخاب داروخانه</option>{data.pharmacies.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <Field name="question" max={600} />
            <label><input required type="checkbox" name="consent" value="care-v1" /> با ارسال لقب، سن و پرسش به داروخانهٔ انتخابی موافقم.</label>
            <button className={button}>ارسال درخواست مراقبت</button>
          </form>
        )}
        {surface !== 'profile' && data && <>
          <h3>{family ? 'درخواست‌های خانواده' : 'صندوق داروخانه'}</h3>
          {data.cases.length === 0 && <p>هنوز درخواستی ثبت نشده است.</p>}
          {data.cases.map(c => <article className={section} key={c.id}>
            <h4>{c.alias} · {c.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت · {c.pharmacy}</h4><p>{c.question}</p>
            {family && <p data-testid="family-case-status" className="text-sm font-bold">
              {c.recall ? 'کارت قبلی لغو شده است' : c.withdrawn ? 'اشتراک‌گذاری با داروخانه پایان یافته' :
                c.card ? 'کارت مراقبت صادر شده است' : 'درخواست ارسال شده؛ هنوز دستور جدید صادر نشده است'}
            </p>}
            {c.isReplacement && <p className="font-bold">درخواست کارت اصلاحی · بررسی مستقل داروساز</p>}
            {c.recall ? <div role="alert" className="rounded-xl border border-red-600 p-3">
              <p className="font-bold">این کارت باطل شده است؛ دستور قبلی معتبر نیست.</p>
              <p>{c.recall.reason}</p>
              <time dateTime={c.recall.recalledAt}>{dateFormat.format(new Date(c.recall.recalledAt))}</time>
              <p>برای دستور جایگزین با داروساز یا پزشک تماس بگیرید. تغییر خودسرانه درمان توصیه نمی‌شود.</p>
              {c.recall.acknowledgedAt ? <p>دریافت هشدار توسط خانواده ثبت شده است. <time dateTime={c.recall.acknowledgedAt}>{dateFormat.format(new Date(c.recall.acknowledgedAt))}</time></p> :
                family ? <form onSubmit={e => send(e, 'cases/' + c.id + '/ack-recall')}>
                  <label><input type="checkbox" name="confirmed" required /> هشدار ابطال را خواندم؛ این تأیید به معنی تغییر یا قطع درمان نیست.</label>
                  <button className={button}>تأیید دریافت هشدار</button>
                </form> : <p className="font-bold">دریافت هشدار هنوز تأیید نشده؛ پیگیری مستقیم لازم است.</p>}

              {c.replacementRequested ? <p>درخواست کارت اصلاحی ثبت شده است؛ کارت قبلی همچنان باطل است.</p> : family && <details>
                <summary className="cursor-pointer font-bold">درخواست کارت اصلاحی</summary>
                <form className="space-y-2" onSubmit={e => send(e, 'cases/' + c.id + '/replacement')}>
                  <Field name="question" max={600} />
                  <label><input required type="checkbox" name="consent" value="care-v1" /> با ارسال مجدد لقب، سن و پرسش به همین داروخانه موافقم.</label>
                  <p>این درخواست جایگزین تماس مستقیم در وضعیت فوری نیست و دستور مصرف جدید ایجاد نمی‌کند.</p>
                  <button className={button}>ارسال درخواست کارت اصلاحی</button>
                </form>
              </details>}
            </div> : c.card ? family ? <PrivateFamilyCareCard card={c.card} pharmacy={c.pharmacy} sharingEnded={c.withdrawn}
              onQuestion={c.withdrawn?undefined:()=>document.getElementById('care-message-'+c.id)?.focus()} /> : <>
              <p>کارت تأییدشدهٔ داروساز · <time dateTime={c.card.issuedAt}>{dateFormat.format(new Date(c.card.issuedAt))}</time></p>
              <dl>{cardFields.map(k => <div key={k}><dt>{labels[k]}</dt><dd>{c.card![k]}</dd></div>)}</dl>
            </> : !family && surface === 'desk' && !c.withdrawn ?
              <form className="space-y-2" data-testid="private-care-issue-form" onChange={e=>{
                const target=e.target;
                if(!(target instanceof HTMLInputElement && target.type==='checkbox')) for(const name of ['attested','patientReviewed','productReviewed','regimenReviewed','riskReviewed']) {
                  const item=e.currentTarget.elements.namedItem(name);
                  if(item instanceof HTMLInputElement) item.checked=false;
                }
              }} onSubmit={e => send(e, 'cases/' + c.id + '/card')}>
                <p className="text-sm leading-7">دستور خانواده را با واژه‌های ساده بنویسید: نام و غلظت دقیق روی بسته، مقدار هر نوبت با واحد روشن، زمان و روش مصرف و اقدام بعدی. اصطلاح تخصصی یا مخفف نامفهوم را توضیح دهید. مانو متن دستور را بازنویسی نمی‌کند.</p>
                <Field name="medicine" max={120} /><Field name="strength" max={100} />
                <Field name="instructions" max={1500} /><Field name="followUp" max={120} />
                <PrivateCardReview />
                <label><input required type="checkbox" name="attested" /> پرونده و دستور این کارت را شخصاً بررسی و تأیید کردم.</label>
                <button className={button}>صدور کارت مراقبت</button>
              </form> : !c.withdrawn && <p>{family?'در انتظار بررسی داروساز. زمان پاسخ مشخص نیست؛ در صورت نیاز فوری تماس مستقیم بگیرید.':'در انتظار بررسی داروساز'}</p>}
            {!family && surface === 'desk' && c.card && !c.withdrawn && <details>
              <summary className="cursor-pointer font-bold">ابطال ایمنی کارت</summary>
              <form className="space-y-2" onSubmit={e => send(e, 'cases/' + c.id + '/recall')}>
                <Field name="reason" max={600} />
                <label><input required type="checkbox" name="confirmed" /> ابطال دائمی کارت را تأیید می‌کنم.</label>
                <button className={button}>ابطال کارت مراقبت</button>
              </form>
            </details>}
            {(c.card || c.recall) && <PrivateAdministrationReports
              key={c.id+':'+(c.administrationReports[0]?.id??'empty')+':'+String(c.withdrawn)+':'+String(!!c.recall)}
              reports={c.administrationReports} historical={!c.card || c.withdrawn}
              onSubmit={family && c.card && !c.withdrawn ? e=>send(e,'cases/'+c.id+'/administration'):undefined}/>}
            {c.recall && c.messages.length > 0 && <p>پیام‌های زیر سابقه گفتگو هستند، نه دستور مصرف معتبر.</p>}
            {c.messages.map(m => <div key={m.id}><p>{m.role === 'family' ? 'خانواده' : 'داروساز'} · {m.text}</p><time className="text-xs" dateTime={m.at}>{dateFormat.format(new Date(m.at))}</time></div>)}
            {(c.card || c.recall) && !c.withdrawn && <form onSubmit={e => send(e, 'cases/' + c.id + '/message')}>
              <label className="block text-sm">{family?'سؤال یا تغییر وضعیت کودک':'متن پیام'}<textarea id={'care-message-'+c.id} name="text" required maxLength={1000} className={inputStyle}/></label><button className={button}>ارسال پیام پیگیری</button>
              {family && <p className="text-xs">ارسال پیام به معنای پاسخ فوری نیست.</p>}
            </form>}
            {c.withdrawn ? <p>دسترسی داروخانه لغو شده است.</p> : family && <button className={button} onClick={() => {
              if (window.confirm('دسترسی این داروخانه به درخواست لغو شود؟')) void run(async () => {
                await api('cases/' + c.id + '/withdraw', { confirmed: true });
                await refresh();
              });
            }}>لغو دسترسی داروخانه</button>}
          </article>)}
        </>}
      </>}
    </fieldset>
  </section>;
}
