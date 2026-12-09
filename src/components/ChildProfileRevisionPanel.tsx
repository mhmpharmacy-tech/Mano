import React, { useState } from 'react';

type ReportedAllergy = { allergen: string; reaction: string | null };
export type ProfileRevision = {
  id: string; childId: string; profileAlias: string; birthDate: string | null;
  weightGrams: number | null; weightDate: string | null;
  allergyStatus: 'unknown' | 'none_reported' | 'reported';
  allergen: string | null; reaction: string | null; allergies: ReportedAllergy[]; legacyAllergySnapshot: boolean; createdAt: string;
};
type Child = { id: string; alias: string; ageMonths: number };
const inputClass = 'w-full min-h-[44px] rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 py-2 text-sm';
const labelClass = 'block space-y-1 text-sm';
const allergyLabels = { unknown: 'نامشخص / بررسی نشده', none_reported: 'والد موردی گزارش نکرده است', reported: 'حساسیت گزارش‌شده' };
function revisionDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('fa-IR', {dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'}).format(date) : 'نامشخص';
}

function RevisionEditor({ child, latest, onSubmit }: {
  child: Child; latest?: ProfileRevision; onSubmit: React.FormEventHandler<HTMLFormElement>;
}) {
  const [status, setStatus] = useState<ProfileRevision['allergyStatus']>(latest?.allergyStatus ?? 'unknown');
  const [allergies,setAllergies] = useState<ReportedAllergy[]>(()=>latest?.allergies?.length ? latest.allergies.map(item=>({...item})) : latest?.allergen ? [{allergen:latest.allergen,reaction:latest.reaction}] : [{allergen:'',reaction:null}]);
  const [entryKeys,setEntryKeys] = useState(()=>allergies.map((_,i)=>i));
  const nextKey = React.useRef(allergies.length);
  function changeEntry(index:number, key:keyof ReportedAllergy, value:string) {
    setAllergies(items=>items.map((item,i)=>i===index?{...item,[key]:value}:item));
  }
  return <form data-testid="private-profile-revision-form" className="space-y-3" onSubmit={onSubmit}>
    <input type="hidden" name="childId" value={child.id}/>
    <p className="text-sm font-bold">ثبت نسخه جدید برای {child.alias}</p>
    <label className={labelClass}>نام مستعار جدید (آزمایشی)
      <input name="profileAlias" className={inputClass} required maxLength={80} defaultValue={latest?.profileAlias ?? child.alias}/>
    </label>
    <label className={labelClass}>تاریخ تولد (میلادی، اختیاری)
      <input name="birthDate" type="date" className={inputClass} defaultValue={latest?.birthDate ?? ''}/>
    </label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className={labelClass}>وزن ثبت‌شده (کیلوگرم، اختیاری)
        <input name="weightKg" type="number" inputMode="decimal" min="0.001" max="300" step="0.001" className={inputClass} defaultValue={latest?.weightGrams == null ? '' : String(latest.weightGrams/1000)}/>
      </label>
      <label className={labelClass}>تاریخ اندازه‌گیری وزن (میلادی)
        <input name="weightDate" type="date" className={inputClass} defaultValue={latest?.weightDate ?? ''}/>
      </label>
    </div>
    <label className={labelClass}>وضعیت حساسیت گزارش‌شده توسط والد
      <select name="allergyStatus" className={inputClass} value={status} onChange={e=>setStatus(e.target.value as ProfileRevision['allergyStatus'])}>
        {Object.entries(allergyLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    {status === 'reported' && <div className="space-y-3">
      {allergies.map((item,index)=><fieldset key={entryKeys[index]} className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3">
        <legend className="text-sm font-bold">حساسیت {index+1}</legend>
        <label className={labelClass}>ماده حساسیت‌زا (نمونه آزمایشی)
          <input name="allergen" className={inputClass} required maxLength={120} value={item.allergen} onChange={e=>changeEntry(index,'allergen',e.target.value)}/>
        </label>
        <label className={labelClass}>شرح واکنش گزارش‌شده (اختیاری)
          <input name="reaction" className={inputClass} maxLength={240} value={item.reaction ?? ''} onChange={e=>changeEntry(index,'reaction',e.target.value)}/>
        </label>
        {allergies.length>1 && <button type="button" className="min-h-[44px] text-sm underline" onClick={()=>{setAllergies(items=>items.filter((_,i)=>i!==index));setEntryKeys(keys=>keys.filter((_,i)=>i!==index));}}>حذف این مورد از نسخه جدید</button>}
      </fieldset>)}
      <button type="button" disabled={allergies.length>=20} className="min-h-[44px] text-sm underline" onClick={()=>{const key=nextKey.current++;setAllergies(items=>[...items,{allergen:'',reaction:null}]);setEntryKeys(keys=>[...keys,key]);}}>افزودن حساسیت</button>
    </div>}
    {latest?.legacyAllergySnapshot && <p className="text-xs">سابقه قدیمی فقط یک مورد را پشتیبانی می‌کرد؛ فهرست را دوباره بررسی کنید.</p>}
    <p className="text-xs leading-6 text-[var(--mano-muted)]">این نسخه، داده خوداظهاری آزمایشی است؛ ثبت موارد حساسیت یا گزارش نشدن حساسیت، به معنی بررسی کامل یا رد حساسیت نیست. وزن همراه تاریخ لازم است؛ داده خالی نامشخص می‌ماند. ثبت جدید، سوابق قبلی و کارت مراقبت را تغییر نمی‌دهد.</p>
    <button type="submit" className="min-h-[44px] rounded-xl bg-[var(--mano-primary)] px-4 py-2 text-sm font-bold text-[var(--mano-on-primary)]">ذخیره نسخه جدید مشخصات</button>
  </form>;
}

export function ChildProfileRevisionPanel({children, revisions, onSubmit}: {
  children: Child[]; revisions: ProfileRevision[]; onSubmit: React.FormEventHandler<HTMLFormElement>;
}) {
  const [selected, setSelected] = useState('');
  const child = children.find(c=>c.id===selected);
  const history = child ? revisions.filter(r=>r.childId===child.id) : [];
  const latest = history[0];
  return <section data-testid="private-profile-revision-panel" className="no-print space-y-4 rounded-2xl border border-[var(--mano-border)] p-4">
    <h3 className="text-base font-extrabold">به‌روزرسانی مشخصات خصوصی فرزند</h3>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">فقط داده ساختگی وارد کنید. این بخش مخصوص حساب خانواده است؛ اطلاعات جدید به داروخانه ارسال نمی‌شود و مبنای خودکار دوز یا تشخیص نیست.</p>
    <label className={labelClass}>انتخاب صریح فرزند برای ویرایش
      <select data-testid="private-profile-child-select" className={inputClass} value={child?.id ?? ''} onChange={e=>setSelected(e.target.value)}>
        <option value="">انتخاب کنید</option>
        {children.map(c=><option key={c.id} value={c.id}>{c.alias} · {c.ageMonths.toLocaleString('fa-IR')} ماه هنگام ثبت</option>)}
      </select>
    </label>
    {child && <>
      <RevisionEditor key={child.id+':'+(latest?.id ?? 'initial')} child={child} latest={latest} onSubmit={onSubmit}/>
      <div className="space-y-2" data-testid="private-profile-revision-history">
        <h4 className="text-sm font-bold">آخرین نسخه‌های ثبت‌شده (حداکثر ۵ نسخه)</h4>
        {history.length===0 ? <p className="text-sm">هنوز نسخه تکمیلی ثبت نشده است.</p> : history.map(rev=><article key={rev.id} className="rounded-xl border border-[var(--mano-border)] p-3 text-sm">
          <p className="font-bold">{rev.profileAlias}</p>
          <p>زمان ثبت: {revisionDate(rev.createdAt)}</p>
          <p>تولد (میلادی): {rev.birthDate ?? 'نامشخص'}</p>
          <p>وزن گزارش‌شده: {rev.weightGrams===null ? 'نامشخص' : (rev.weightGrams/1000).toLocaleString('fa-IR')+' کیلوگرم · تاریخ '+rev.weightDate}</p>
          <p>{allergyLabels[rev.allergyStatus]}{rev.legacyAllergySnapshot ? ' · نسخه قدیمی، فهرست محدود' : ''}</p>
          {rev.allergies?.length>0 && <ul className="list-disc ps-5">{rev.allergies.map((item,i)=><li key={i}>{item.allergen}{item.reaction ? ' · '+item.reaction : ''}</li>)}</ul>}
        </article>)}
      </div>
    </>}
  </section>;
}
