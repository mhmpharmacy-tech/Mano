import { LabRangeWorksheet } from '../components/FamilyCareIntake.tsx';
import { UnifiedProductReviewDesk } from '../components/UnifiedProductReviewDesk.tsx';
import React, { useEffect, useRef, useState } from 'react';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { useMano } from '../state/ManoStore.tsx';
import type { CareSurface } from '../components/PrivateCarePanel.tsx';
import { PrivateLiquidConsistency } from '../components/PrivateLiquidConsistency.tsx';
import { PrivateCardReview } from '../components/PrivateCardReview.tsx';

type Account = { role: 'family' | 'pharmacist'; label: string; context: string };
type Child = { id: string; alias: string; ageMonths: number };
type Card = { medicine: string; strength: string; instructions: string; followUp: string; issuedAt: string };
type Row = {
  id: string; alias: string; ageMonths: number; pharmacy: string; question: string; withdrawn: boolean;
  isReplacement: boolean; replacementRequested: boolean;
  card: Card | null; recall: { reason: string; recalledAt: string; acknowledgedAt: string | null } | null; messages: { id: string; role: Account['role']; text: string; at: string }[];
};
type Workspace = { children: Child[]; pharmacies: { id: string; name: string }[]; cases: Row[] };
const titles = { profile: 'حساب مستقل مراقبت داروخانه', desk: 'درخواست و پیگیری با داروساز', cards: 'کارت‌ها و پیگیری‌های داروخانه' };
const button = 'min-h-11 rounded-xl border border-[#0F5C58] bg-[#E1F3F0] px-3.5 text-sm font-bold text-[#0F5C58] transition-colors hover:bg-[#BCE2DC]/60 dark:border-[#66DFD1] dark:bg-[#192F34] dark:text-[#66DFD1]';
const section = 'space-y-3 rounded-[20px] border border-[#E5E0D5] bg-white p-4 shadow-xs dark:border-[#264148] dark:bg-[#122226]';
const inputStyle = 'mt-1 block w-full rounded-xl border border-[#E5E0D5] bg-[#F1F7F5] p-2.5 text-sm text-[#122B2A] focus:border-[#0F5C58] focus:outline-none dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]';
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
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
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
  }

  async function api<T>(path: string, body?: object, context = current.current, signal?: AbortSignal): Promise<T> {
    let response: Response;
    try {
      response = await fetch('/api/care/' + path, {
      method: body ? 'POST' : 'GET', credentials: 'same-origin', redirect: 'error', cache: 'no-store',
      headers: { 'x-mano-care': '1', 'x-mano-context': context, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined, signal: signal ?? AbortSignal.timeout(15000),
      });
    } catch {
      throw Error(body && !path.startsWith('auth/') ? 'نتیجه ثبت مشخص نیست؛ ممکن است ثبت انجام شده باشد. اگر همین فرم باز است، بدون تغییر اطلاعات دوباره تلاش کنید؛ در غیر این صورت ابتدا پرونده‌ها را بررسی کنید.' : 'ارتباط با سرور برقرار نشد. اتصال را بررسی و دوباره تلاش کنید.');
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (active.current && current.current === context && (response.status === 401 || error.code === 'SESSION_CHANGED')) clear();
      if (response.status === 401) throw Error('ورود یا دعوت‌نامه معتبر لازم است.');
      if (response.status === 429) throw Error('پس از یک دقیقه دوباره تلاش کنید.');
      if (error.code === 'LIQUID_MISMATCH') throw Error('صدور کارت متوقف شد: مقادیر mg و mL با غلظت واردشده سازگار نیستند.');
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
      if (active.current && document.visibilityState !== 'hidden' && ctx === current.current && version === revision.current && sequence === refreshSequence.current) setData(rows);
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
    if (path === 'children' || path === 'cases' || (path.endsWith('/message') || path.endsWith('/replacement'))) {
      const signature = JSON.stringify([context, path, body]);
      let attempt = attempts.current.get(form);
      if (attempt?.signature !== signature) {
        attempt = { signature, id: crypto.randomUUID() };
        attempts.current.set(form, attempt);
      }
      body.id = attempt.id;
    }
    void run(async () => {
      await api(path, body, context);
      if (!active.current || current.current !== context) return;
      form.reset();
      attempts.current.delete(form);
      setNotice('ثبت شد.');
      try { await refresh(); }
      catch {
        if (active.current && current.current === context) setNotice('ثبت انجام شد، اما نمایش پرونده به‌روز نشد. پس از اتصال، پرونده‌ها را به‌روزرسانی کنید؛ دوباره ثبت نکنید.');
      }
    });
  }

  const family = user?.role === 'family';
  return <section className={'no-print ' + section} aria-label={titles[surface]} data-testid={'private-care-' + surface}>
    <h2 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">{titles[surface]}</h2>
    <p className="rounded-xl border border-[#EAD19E] bg-[#FBF1DC] px-3 py-2 text-xs font-semibold text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]" role="note">پایلوت خصوصی؛ فقط با داده‌های آزمایشی. برای درمان یا ثبت اطلاعات واقعی بیمار استفاده نشود.</p>
    {notice && <p role="status" className="rounded-xl border border-[#BCDCE9] bg-[#E1F1F7] px-3 py-2 text-xs font-bold text-[#124C66] dark:border-[#28536B] dark:bg-[#142E3D] dark:text-[#75C9EE]">{notice}</p>}
    <fieldset disabled={busy} className="space-y-4">
      {!user ? <>
        <button type="button" className={button} onClick={() => void run(login)}>ورود با کلید عبور</button>
        <form onSubmit={register}>
          <label>کد دعوت داروخانه<input name="invitation" required autoComplete="off" className="m-2 border bg-transparent" /></label>
          <button className={button}>ثبت کلید عبور</button>
        </form>
      </> : <>
        <p>{user.label} · {family ? 'خانواده' : 'داروساز تأییدشده'}</p>
        <div className="flex flex-wrap gap-2">
          <button className={button} onClick={() => void run(refresh)}>به‌روزرسانی پرونده‌ها</button>
          <button className={button} onClick={() => void run(async () => { await api('logout', {}); clear(); })}>خروج از حساب مستقل</button>
        </div>
        {surface === 'desk' && !family && data && <UnifiedProductReviewDesk />}
        {surface === 'desk' && !family && data && <PrivateLiquidConsistency key={user.context}
          check={body=>api<{status:'consistent'|'mismatch'|'invalid';invalidFields?:string[]}>('liquid-consistency',body,user.context)}/>}
        {surface === 'profile' && family && data && <>
          <LabRangeWorksheet key={user.context} />
          <details className="text-xs leading-6" data-testid="private-care-privacy-notice"><summary className="cursor-pointer font-bold">حریم خصوصی و نگهداری سوابق</summary><p>در این پایلوت فقط لقب آزمایشی و سن هنگام ثبت را وارد کنید؛ نام واقعی، کد ملی، شماره تماس، تصویر گزارش پزشکی یا سایر اطلاعات شناسایی را وارد نکنید.</p><p>لغو دسترسی داروخانه، حذف پرونده یا پیام‌ها نیست. حذف دائمی داده، مدت نگهداری و حذف از نسخه‌های پشتیبان هنوز در این سامانه فعال یا تعیین نشده‌اند. از این پایلوت برای اطلاعات واقعی استفاده نکنید.</p></details>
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
            <label>کودک <select required name="childId" defaultValue={data.children.length === 1 ? data.children[0].id : ''} key={data.children.map(c => c.id).join(',')}><option value="">انتخاب کودک</option>{data.children.map(c => <option key={c.id} value={c.id}>{c.alias} · {c.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت</option>)}</select></label>
            <label>داروخانه <select required name="pharmacyId" defaultValue=""><option value="">انتخاب داروخانه</option>{data.pharmacies.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <Field name="question" max={600} />
            <p className="text-xs leading-6">فقط پرسش و اطلاعات آزمایشی وارد کنید؛ لغو دسترسی در آینده سوابق ثبت‌شده را حذف نمی‌کند.</p>
            <label><input required type="checkbox" name="consent" value="care-v1" /> با ارسال لقب، سن و پرسش به داروخانهٔ انتخابی موافقم.</label>
            <button className={button}>ارسال درخواست مراقبت</button>
          </form>
        )}
        {surface !== 'profile' && data && <>
          <h3>{family ? 'درخواست‌های خانواده' : 'صندوق داروخانه'}</h3>
          {data.cases.length === 0 && <p>هنوز درخواستی ثبت نشده است.</p>}
          {data.cases.map(c => <article className={section} key={c.id}>
            <h4>{c.alias} · {c.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت · {c.pharmacy}</h4><p>{c.question}</p>
            {c.isReplacement && <p className="font-bold">درخواست کارت اصلاحی · بررسی مستقل داروساز</p>}
            {c.recall ? <div role="alert" className="rounded-xl border border-[#F2C9BE] bg-[#FCECE7] p-3 text-[#8E2B1E] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">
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
            </div> : c.withdrawn ? <div role="note" className="rounded-xl border border-current p-3">
              <p className="font-bold">اعتبار دستور قبلی پس از لغو دسترسی قابل بررسی نیست.</p>
              <p>برای بررسی دستور مصرف با داروساز یا پزشک تماس بگیرید. صرفاً به دلیل لغو دسترسی، درمان را خودسرانه تغییر ندهید یا قطع نکنید.</p>
            </div> : c.card ? <>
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
                <Field name="medicine" max={120} /><Field name="strength" max={100} />
                <Field name="instructions" max={1500} /><Field name="followUp" max={120} />
                <PrivateCardReview />
                <label><input required type="checkbox" name="attested" /> پرونده و دستور این کارت را شخصاً بررسی و تأیید کردم.</label>
                <button className={button}>صدور کارت مراقبت</button>
              </form> : !c.withdrawn && <p>در انتظار بررسی داروساز</p>}
            {!family && surface === 'desk' && c.card && !c.withdrawn && <details>
              <summary className="cursor-pointer font-bold">ابطال ایمنی کارت</summary>
              <form className="space-y-2" onSubmit={e => send(e, 'cases/' + c.id + '/recall')}>
                <Field name="reason" max={600} />
                <label><input required type="checkbox" name="confirmed" /> ابطال دائمی کارت را تأیید می‌کنم.</label>
                <button className={button}>ابطال کارت مراقبت</button>
              </form>
            </details>}
            {(c.recall || c.withdrawn) && c.messages.length > 0 && <p>پیام‌های زیر سابقه گفتگو هستند، نه دستور مصرف معتبر.</p>}
            {c.messages.map(m => <div key={m.id}><p>{m.role === 'family' ? 'خانواده' : 'داروساز'} · {m.text}</p><time className="text-xs" dateTime={m.at}>{dateFormat.format(new Date(m.at))}</time></div>)}
            {(c.card || c.recall) && !c.withdrawn && <form onSubmit={e => send(e, 'cases/' + c.id + '/message')}>
              <Field name="text" max={1000} /><button className={button}>ارسال پیام پیگیری</button>
            </form>}
            {c.withdrawn ? <><p>دسترسی داروخانه لغو شده است.</p><p className="text-xs">سوابق ثبت‌شده حذف نشده‌اند.</p></> : family && <button className={'no-print ' + button} onClick={() => {
              if (window.confirm('دسترسی این داروخانه به درخواست لغو شود؟ این اقدام سوابق ثبت‌شده را حذف نمی‌کند و به معنی قطع درمان نیست.')) void run(async () => {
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
