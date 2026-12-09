import React, { useState } from 'react';

export type TrackingRecord = {
  id:string; childId:string; kind:'weight'|'height'|'vaccine';
  eventDate:string; valueUnits:number|null; vaccineLabel:string|null; createdAt:string;
};
type Child = {id:string;alias:string;ageMonths:number};
const inputClass='w-full min-h-[44px] rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 py-2 text-sm';
const kinds={weight:'وزن',height:'قد / طول بدن',vaccine:'واکسن گزارش‌شده'};
function Entry({child,onSubmit}:{child:Child;onSubmit:React.FormEventHandler<HTMLFormElement>}) {
  const [kind,setKind]=useState<TrackingRecord['kind']>('weight');
  return <form data-testid="private-tracking-form" className="space-y-3" onSubmit={onSubmit}>
    <input type="hidden" name="childId" value={child.id}/>
    <p className="text-sm font-bold">ثبت رویداد برای {child.alias}</p>
    <label className="block space-y-1 text-sm">نوع ثبت
      <select name="kind" className={inputClass} value={kind} onChange={e=>setKind(e.target.value as TrackingRecord['kind'])}>
        {Object.entries(kinds).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    <label className="block space-y-1 text-sm">تاریخ رویداد (میلادی)
      <input type="date" name="eventDate" required className={inputClass}/>
    </label>
    {kind==='vaccine' ? <label className="block space-y-1 text-sm">نام دقیق یک واکسن و نوبت طبق کارت (نمونه آزمایشی)
      <input name="vaccineLabel" required maxLength={120} className={inputClass}/>
    </label> : <label className="block space-y-1 text-sm">{kind==='weight'?'وزن (کیلوگرم)':'قد / طول بدن (سانتی‌متر)'}
      <input key={kind} name="measurement" type="number" min={kind==='weight'?'0.001':'0.1'} max={kind==='weight'?'300':'250'} step={kind==='weight'?'0.001':'0.1'} required className={inputClass}/>
    </label>}
    <button type="submit" className="min-h-[44px] rounded-xl bg-[var(--mano-primary)] px-4 text-sm font-bold text-[var(--mano-on-primary)]">ثبت رویداد خصوصی</button>
  </form>;
}
export function ChildTrackingPanel({children,records,onSubmit}:{children:Child[];records:TrackingRecord[];onSubmit:React.FormEventHandler<HTMLFormElement>}) {
  const [selected,setSelected]=useState('');
  const child=children.find(c=>c.id===selected);
  const history=child?records.filter(r=>r.childId===child.id):[];
  return <section className="no-print space-y-4 rounded-2xl border border-[var(--mano-border)] p-4" data-testid="private-tracking-panel">
    <h3 className="font-extrabold">سوابق خصوصی رشد و واکسن</h3>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">فقط داده کاملاً ساختگی. ثبت‌ها خوداظهاری و مستقل از ابزارهای محلی هستند؛ نه تأیید تزریق، نه تعیین موعد واکسن، نه ارزیابی رشد یا دوز. هر رویداد جدید به تاریخچه افزوده می‌شود و ثبت پیشین را حذف نمی‌کند.</p>
    <label className="block space-y-1 text-sm">انتخاب فرزند برای ثبت و مرور رویداد
      <select data-testid="private-tracking-child" className={inputClass} value={child?.id??''} onChange={e=>setSelected(e.target.value)}>
        <option value="">انتخاب کنید</option>
        {children.map(c=><option key={c.id} value={c.id}>{c.alias}</option>)}
      </select>
    </label>
    {child && <>
      <Entry key={child.id+':'+(history[0]?.id??'initial')} child={child} onSubmit={onSubmit}/>
      <div data-testid="private-tracking-history" className="space-y-2">
        <h4 className="font-bold text-sm">آخرین رویدادهای ثبت‌شده (حداکثر ۳۰ مورد)</h4>
        {history.length===0?<p className="text-sm">هنوز رویدادی ثبت نشده است؛ به معنی نبود واکسیناسیون یا اندازه‌گیری نیست.</p>:history.map(r=><article key={r.id} className="rounded-xl border border-[var(--mano-border)] p-3 text-sm">
          <p className="font-bold">{kinds[r.kind]}: {r.kind==='vaccine'?r.vaccineLabel:r.valueUnits===null?'نامشخص':r.kind==='weight'?(r.valueUnits/1000).toLocaleString('fa-IR')+' کیلوگرم':(r.valueUnits/10).toLocaleString('fa-IR')+' سانتی‌متر'}</p>
          <p>تاریخ رویداد (میلادی): {r.eventDate}</p>
        </article>)}
      </div>
    </>}
  </section>;
}
