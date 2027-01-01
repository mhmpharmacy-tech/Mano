import { useState } from 'react';
import { atlasAfterOpeningDisplayNoteFa, atlasTimingDisplayNoteFa, getCatalogReferenceProfile, isPharmacistOnlyStorage } from '../domain/catalogReferenceProfiles.ts';

export const criteria = ['مادهٔ مؤثره و مقدار', 'سازنده و لیسانس', 'سن و کاربرد', 'زمان و روش مصرف', 'تهیه و ماندگاری', 'اثر و شواهد علمی'] as const;
const unknown = 'برای این بسته تأیید نشده';
type Pair = [string, string | null | undefined];

export function productCriteria(key: string, index: number): Pair[] {
  const p = getCatalogReferenceProfile(key);
  if (!p || p.catalogScope !== 'active') return [['وضعیت', unknown]];
  const restricted = p.foreignLabelOnly || isPharmacistOnlyStorage(key);
  switch (index) {
    case 0: {
      const amounts: Pair[] = p.nutrientFacts.filter(f => f.status === 'verified_reference' && f.servingUnit && f.amountText)
        .map(f => [f.ingredientFa, (f.amountDisplayFa || f.amountText) + ' · ' + (f.servingUnitDisplayFa || f.servingUnit)]);
      return [['ماده یا ترکیب', p.genericOrActiveDisplayFa || p.genericOrActiveFa],
        ['مقدار یا غلظت ثبت‌شده', p.reportedStrengthDisplayFa || p.reportedStrengthFa], ...amounts];
    }
    case 1: return [['شرکت سازنده',p.manufacturerFa], ['صاحب پروانه',p.authorizationHolderFa],
      ['کشور لیسانس',p.brandOriginNoteFa?.match(/^تحت لیسانس (فرانسه|آلمان|ایتالیا|سوئیس|انگلستان|کانادا)(?:\s|؛|$)/)?.[1] || 'کشور لیسانس احراز نشده'],
      ...(p.brandOriginNoteFa ? [['توضیح منشأ',p.brandOriginNoteFa] as Pair] : [])];
    case 2: return [['حداقل سن و محدودیت سنی',p.ageGroupFa],['کاربرد ثبت‌شده',p.indicationSummaryFa]];
    case 3: return [['زمان مصرف',p.supplementCounseling?.timingFa || atlasTimingDisplayNoteFa(p.timingNoteFa)],['نحوهٔ مصرف',p.administrationFa],['محدودیت‌ها',p.warningsFa]];
    case 4: {
      if (restricted) return [['نگهداری و ماندگاری','برچسب همین بسته را با داروساز بررسی کنید.']];
      const rows: Pair[] = [['نگهداری',p.packageStorageFa || p.storageFa]];
      if (!p.packageStorageFa) rows.push(['پس از بازکردن یا آماده‌سازی',atlasAfterOpeningDisplayNoteFa(p.afterOpeningNoteFa)]);
      if (/آماده‌سازی|رقیق|آب جوشیده|خط نشان|بازسازی/.test(p.administrationFa)) rows.unshift(['راهنمای تهیه و استفاده',p.administrationFa]);
      else rows.unshift(['روش تهیه','دستور جداگانه‌ای در این خلاصه ثبت نشده؛ راهنمای همین بسته را بررسی کنید.']);
      return rows;
    }
    default: return [['اندازهٔ اثر','برای این کاربرد و گروه سنی هنوز ارزیابی نشده'],['قطعیت شواهد','درجه‌بندی نشده؛ به معنی بی‌اثر بودن نیست.']];
  }
}

export function CriteriaPicker({value, onChange}: {value:number;onChange:(value:number)=>void}) {
  return <label className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-bold">
    معیار بررسی
    <select className="min-h-11 min-w-0 max-w-full flex-1 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-base" value={value} onChange={e=>onChange(Number(e.target.value))}>
      {criteria.map((label,i)=><option key={label} value={i}>{label}</option>)}
    </select>
  </label>;
}

export function CriteriaValues({productKey,index}:{productKey:string;index:number}) {
  const p = getCatalogReferenceProfile(productKey);
  const warning = [p?.recallNoticeFa,p?.identityConflictFa].filter(Boolean).join(' • ');
  if (warning) return <p className="text-sm leading-7 [overflow-wrap:anywhere]">{warning}</p>;
  return <div className="min-w-0 space-y-2 text-sm leading-7 [overflow-wrap:anywhere]">
    {index === 0 && <p className="text-xs leading-6">مقدار ترکیب، دوز کودک نیست. واحد و مبنای مقدار را تطبیق دهید.</p>}
    <dl className="divide-y divide-[var(--mano-border)]">{productCriteria(productKey,index).map(([label,value],i)=>
      <div className="py-1" key={i}><dt className="text-xs font-bold text-[var(--mano-muted)]">{label}</dt><dd dir="auto">{value || unknown}</dd></div>)}</dl>
  </div>;
}

export function ProductCriteria({productKey}:{productKey:string}) {
  const [index,setIndex] = useState(0);
  const [open,setOpen] = useState(false);
  return <details className="rounded-xl border border-[var(--mano-border)] p-3" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer py-2 font-bold">بررسی سریع محصول</summary>
    {open && <><CriteriaPicker value={index} onChange={setIndex}/><CriteriaValues productKey={productKey} index={index}/></>}
  </details>;
}
