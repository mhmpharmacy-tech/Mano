import React, { useState } from 'react';

type ReportedAllergy = { allergen: string; reaction: string | null };
export type ProfileRevision = {
  id: string; childId: string; profileAlias: string; birthDate: string | null;
  exactAgeMonths: number | null;
  weightGrams: number | null; weightDate: string | null;
  allergyStatus: 'unknown' | 'none_reported' | 'reported';
  allergen: string | null; reaction: string | null; allergies: ReportedAllergy[]; legacyAllergySnapshot: boolean;
  pastHistoryStatus: 'unknown' | 'none_reported' | 'reported';
  pastMedicalHistory: string | null;
  createdAt: string;
};
type Child = { id: string; alias: string; ageMonths: number };
const inputClass = 'w-full min-h-[44px] rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 py-2 text-sm';
const labelClass = 'block space-y-1 text-sm';
const chipClass = 'min-h-[44px] rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--mano-ink)] transition-colors hover:border-[var(--mano-primary)]';
const allergyLabels: Record<ProfileRevision['allergyStatus'], string> = {
  unknown: 'نامشخص / بررسی نشده',
  none_reported: 'والد موردی گزارش نکرده است',
  reported: 'حساسیت دارویی یا غذایی گزارش‌شده',
};
const pastHistoryLabels: Record<ProfileRevision['pastHistoryStatus'], string> = {
  unknown: 'نامشخص / بررسی نشده',
  none_reported: 'والد سابقه بیماری قبلی گزارش نکرده است',
  reported: 'دارای سابقه بیماری یا بستری قبلی',
};
const EXACT_AGE_CHIPS = [2, 6, 12, 18, 24, 36, 60] as const;
const DRUG_ALLERGY_CHIPS = [
  'پنی‌سیلین / آموکسی‌سیلین',
  'ایبوپروفن (NSAID)',
  'کوتریموکسازول / سولفا',
  'سفالوسپورین‌ها',
  'فاویسم (G6PD)',
] as const;
const PAST_HISTORY_CHIPS = [
  'تشنج تب‌دار قبلی',
  'آسم یا خس‌خس مکرر',
  'فاویسم (G6PD)',
  'ریفلاکس / گوارشی',
  'بیماری کلیوی یا کبدی',
  'کم‌خونی / تالاسمی',
  'تولد نارس',
] as const;

function tehranTodayIso(): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  return ['year', 'month', 'day'].map(k => parts.find(p => p.type === k)?.value ?? '').join('-');
}

function revisionDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('fa-IR', {dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'}).format(date) : 'نامشخص';
}

function RevisionEditor({ child, latest, onSubmit }: {
  child: Child; latest?: ProfileRevision; onSubmit: React.FormEventHandler<HTMLFormElement>;
}) {
  const [exactAgeMonths, setExactAgeMonths] = useState(
    latest?.exactAgeMonths == null ? '' : String(latest.exactAgeMonths),
  );
  const [weightDate, setWeightDate] = useState(latest?.weightDate ?? '');
  const [status, setStatus] = useState<ProfileRevision['allergyStatus']>(latest?.allergyStatus ?? 'unknown');
  const [allergies,setAllergies] = useState<ReportedAllergy[]>(()=>latest?.allergies?.length ? latest.allergies.map(item=>({...item})) : latest?.allergen ? [{allergen:latest.allergen,reaction:latest.reaction}] : [{allergen:'',reaction:null}]);
  const [entryKeys,setEntryKeys] = useState(()=>allergies.map((_,i)=>i));
  const [pastHistoryStatus, setPastHistoryStatus] = useState<ProfileRevision['pastHistoryStatus']>(latest?.pastHistoryStatus ?? 'unknown');
  const [pastMedicalHistory, setPastMedicalHistory] = useState(latest?.pastMedicalHistory ?? '');
  const nextKey = React.useRef(allergies.length);

  function changeEntry(index:number, key:keyof ReportedAllergy, value:string) {
    setAllergies(items=>items.map((item,i)=>i===index?{...item,[key]:value}:item));
  }

  function addDrugAllergyChip(label: string) {
    const normalized = label.normalize('NFKC').toLocaleLowerCase('fa-IR');
    setAllergies(items => {
      if (items.some(item => item.allergen.trim().normalize('NFKC').toLocaleLowerCase('fa-IR') === normalized)) {
        return items;
      }
      const emptyIndex = items.findIndex(item => !item.allergen.trim());
      if (emptyIndex >= 0) {
        return items.map((item, idx) => idx === emptyIndex ? { ...item, allergen: label } : item);
      }
      if (items.length >= 20) return items;
      const key = nextKey.current++;
      setEntryKeys(keys => [...keys, key]);
      return [...items, { allergen: label, reaction: null }];
    });
  }

  function togglePastHistoryChip(tag: string) {
    const tokens = pastMedicalHistory
      .split(/[،,\n]+/)
      .map(item => item.trim())
      .filter(Boolean);
    const exists = tokens.includes(tag);
    const next = exists ? tokens.filter(item => item !== tag) : [...tokens, tag];
    setPastMedicalHistory(next.join('، '));
  }

  return <form data-testid="private-profile-revision-form" className="space-y-4" onSubmit={onSubmit}>
    <input type="hidden" name="childId" value={child.id}/>
    <p className="text-sm font-bold">ثبت نسخه جدید برای {child.alias}</p>
    <label className={labelClass}>نام مستعار جدید (آزمایشی)
      <input name="profileAlias" className={inputClass} required maxLength={80} defaultValue={latest?.profileAlias ?? child.alias}/>
    </label>

    <div className="grid gap-3 sm:grid-cols-2">
      <label className={labelClass}>تاریخ تولد (میلادی، اختیاری)
        <input name="birthDate" type="date" className={inputClass} defaultValue={latest?.birthDate ?? ''}/>
      </label>
      <div className="space-y-1.5">
        <label className={labelClass}>سن دقیق فعلی (به ماه، اختیاری)
          <input
            name="exactAgeMonths"
            data-testid="private-profile-age-months-input"
            type="number"
            inputMode="numeric"
            min="0"
            max="215"
            step="1"
            placeholder="مثلاً ۱۸"
            className={inputClass}
            value={exactAgeMonths}
            onChange={e => setExactAgeMonths(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-1.5" aria-label="انتخاب سریع سن دقیق">
          {EXACT_AGE_CHIPS.map(months => (
            <button
              key={months}
              type="button"
              onClick={() => setExactAgeMonths(String(months))}
              className={chipClass + (exactAgeMonths === String(months) ? ' border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]' : '')}
            >
              {months.toLocaleString('fa-IR')} ماه
            </button>
          ))}
        </div>
      </div>
    </div>

    <div className="grid gap-3 sm:grid-cols-2">
      <label className={labelClass}>وزن ثبت‌شده (کیلوگرم، اختیاری)
        <input name="weightKg" type="number" inputMode="decimal" min="0.001" max="300" step="0.001" placeholder="مثلاً ۱۲٫۳۵" className={inputClass} defaultValue={latest?.weightGrams == null ? '' : String(latest.weightGrams/1000)}/>
      </label>
      <div className="space-y-1.5">
        <label className={labelClass}>تاریخ اندازه‌گیری وزن (میلادی)
          <input name="weightDate" type="date" className={inputClass} value={weightDate} onChange={e => setWeightDate(e.target.value)}/>
        </label>
        <button
          type="button"
          className={chipClass}
          onClick={() => setWeightDate(tehranTodayIso())}
        >
          ثبت تاریخ امروز
        </button>
      </div>
    </div>

    <div className="space-y-2">
      <label className={labelClass}>وضعیت حساسیت‌های دارویی و غذایی گزارش‌شده توسط والد
        <select name="allergyStatus" className={inputClass} value={status} onChange={e=>setStatus(e.target.value as ProfileRevision['allergyStatus'])}>
          {Object.entries(allergyLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {status === 'reported' && <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5" aria-label="انتخاب سریع حساسیت‌های دارویی">
          {DRUG_ALLERGY_CHIPS.map(chip => (
            <button key={chip} type="button" onClick={() => addDrugAllergyChip(chip)} className={chipClass}>
              + {chip}
            </button>
          ))}
        </div>
        {allergies.map((item,index)=><fieldset key={entryKeys[index]} className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3">
          <legend className="text-sm font-bold">حساسیت {index+1}</legend>
          <label className={labelClass}>ماده یا داروی حساسیت‌زا (نمونه آزمایشی)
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
    </div>

    <div className="space-y-2">
      <label className={labelClass}>وضعیت سابقه بیماری‌های قبلی و شرایط زمینه‌ای
        <select
          name="pastHistoryStatus"
          data-testid="private-profile-past-history-status"
          className={inputClass}
          value={pastHistoryStatus}
          onChange={e => setPastHistoryStatus(e.target.value as ProfileRevision['pastHistoryStatus'])}
        >
          {Object.entries(pastHistoryLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      {pastHistoryStatus === 'reported' && <div className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3">
        <div className="flex flex-wrap gap-1.5" aria-label="انتخاب سریع سوابق بیماری">
          {PAST_HISTORY_CHIPS.map(chip => {
            const active = pastMedicalHistory.split(/[،,\n]+/).map(s => s.trim()).includes(chip);
            return (
              <button
                key={chip}
                type="button"
                onClick={() => togglePastHistoryChip(chip)}
                className={chipClass + (active ? ' border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]' : '')}
              >
                {active ? '✓ ' : '+ '}{chip}
              </button>
            );
          })}
        </div>
        <label className={labelClass}>شرح سابقه بیماری‌های قبلی یا بستری (حداکثر ۶۰۰ نویسه)
          <textarea
            name="pastMedicalHistory"
            data-testid="private-profile-past-history-input"
            className={inputClass}
            required
            rows={3}
            maxLength={600}
            placeholder="مثلاً سابقه تشنج تب‌دار، آسم خفیف، فاویسم، بیماری کلیوی یا جراحی قبلی"
            value={pastMedicalHistory}
            onChange={e => setPastMedicalHistory(e.target.value)}
          />
        </label>
      </div>}
    </div>

    <p className="text-xs leading-6 text-[var(--mano-muted)]">این نسخه، داده خوداظهاری آزمایشی است؛ ثبت موارد حساسیت، سابقه بیماری یا گزارش نشدن آن‌ها به معنی بررسی کامل بالینی یا رد حساسیت نیست. وزن همراه تاریخ لازم است؛ داده خالی نامشخص می‌ماند. ثبت جدید، سوابق قبلی و کارت مراقبت را تغییر نمی‌دهد.</p>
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
    <h3 className="text-base font-extrabold">پرونده کامل و به‌روزرسانی مشخصات خصوصی فرزند</h3>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">فقط داده ساختگی وارد کنید. سن دقیق، وزن، حساسیت‌های دارویی و سابقه بیماری‌های قبلی مخصوص حساب خانواده است؛ اطلاعات جدید به داروخانه ارسال نمی‌شود و مبنای خودکار دوز یا تشخیص نیست.</p>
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
        {history.length===0 ? <p className="text-sm">هنوز نسخه تکمیلی ثبت نشده است.</p> : history.map(rev=><article key={rev.id} className="space-y-1 rounded-xl border border-[var(--mano-border)] p-3 text-sm">
          <p className="font-bold">{rev.profileAlias}</p>
          <p>زمان ثبت: {revisionDate(rev.createdAt)}</p>
          <p>سن دقیق گزارش‌شده: {rev.exactAgeMonths === null ? 'نامشخص' : `${rev.exactAgeMonths.toLocaleString('fa-IR')} ماه`}</p>
          <p>تولد (میلادی): {rev.birthDate ?? 'نامشخص'}</p>
          <p>وزن گزارش‌شده: {rev.weightGrams===null ? 'نامشخص' : (rev.weightGrams/1000).toLocaleString('fa-IR')+' کیلوگرم · تاریخ '+rev.weightDate}</p>
          <p>{allergyLabels[rev.allergyStatus]}{rev.legacyAllergySnapshot ? ' · نسخه قدیمی، فهرست محدود' : ''}</p>
          {rev.allergies?.length>0 && <ul className="list-disc ps-5">{rev.allergies.map((item,i)=><li key={i}>{item.allergen}{item.reaction ? ' · '+item.reaction : ''}</li>)}</ul>}
          <p>سابقه بیماری‌های قبلی: {pastHistoryLabels[rev.pastHistoryStatus ?? 'unknown']}{rev.pastMedicalHistory ? ` · ${rev.pastMedicalHistory}` : ''}</p>
        </article>)}
      </div>
    </>}
  </section>;
}
