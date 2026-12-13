import { useMemo, useState } from 'react';
import inventory from '../data/catalog-review/care-photo-coverage.json';
const labels:Record<string,string>={'card-reference':'قابل انتخاب پس از تطبیق بسته','visual-only':'فقط مرجع تصویری؛ هویت کامل نشده','reconstruction':'بازسازی؛ غیرقابل اتصال به کارت','missing-photo':'فاقد تصویر منتشرشده','identity-conflict':'تعارض هویت؛ متوقف','excluded':'خارج از دامنه'};
const identityLabels:Record<string,string>={active:'ماده مؤثره',form:'شکل دارویی',strength:'غلظت',pack:'حجم یا تعداد بسته',manufacturer:'سازنده'};
const normalize=(value:string)=>value.normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).toLowerCase().trim();
export function CareCardPhotoCoverage(){
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('all');
  const [limit,setLimit]=useState(24);
  const [expanded,setExpanded]=useState(false);
  const rows=useMemo(()=>inventory.rows.filter(row=>(filter==='all'||row.state===filter)&&normalize(row.name+' '+row.key).includes(normalize(query))),[query,filter]);
  return <details className="space-y-2 rounded-xl border border-[var(--mano-hairline)] p-3" data-testid="care-photo-coverage" onToggle={e=>setExpanded(e.currentTarget.open)}>
    <summary className="cursor-pointer font-bold text-sm">جست‌وجوی کل کتابخانه و وضعیت تصاویر</summary>
    {expanded&&<div className="space-y-3">
      <p className="text-xs leading-6">{inventory.rows.length.toLocaleString('fa-IR')} رکورد بررسی پوشش؛ {inventory.publishedCount.toLocaleString('fa-IR')} تصویر منتشرشده. فقط گزینه‌های مجاز در انتخاب‌گر کارت قابل ثبت هستند. این بخش تأیید علمی یا تطبیق بسته واقعی نیست.</p>
      <label className="block text-xs">نام فرآورده یا شناسه<input type="search" className="mano-input" value={query} onChange={e=>{setQuery(e.target.value);setLimit(24);}} placeholder="جست‌وجوی فرآورده"/></label>
      <label className="block text-xs">وضعیت تصویر<select className="mano-input" value={filter} onChange={e=>{setFilter(e.target.value);setLimit(24);}}><option value="all">همه وضعیت‌ها</option>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label} ({(inventory.counts[key as keyof typeof inventory.counts]??0).toLocaleString('fa-IR')})</option>)}</select></label>
      <p className="text-xs" role="status">{rows.length.toLocaleString('fa-IR')} نتیجه</p>
      <ul className="space-y-2">{rows.slice(0,limit).map(row=><li key={row.key} className="flex items-start gap-3 rounded-lg border p-2 text-xs">
        {'path' in row&&typeof row.path==='string'&&<img src={row.path} alt="" width={64} height={64} className="h-16 w-16 shrink-0 object-contain" loading="lazy" referrerPolicy="no-referrer"/>}
        <div className="min-w-0 space-y-1"><p className="break-words font-bold">{row.name}</p><p>{labels[row.state]}</p>{row.state==='visual-only'&&row.missingIdentity.length>0&&<p className="text-[var(--mano-muted)]">نیازمند تکمیل: {row.missingIdentity.map(k=>identityLabels[k]??k).join('، ')}</p>}</div>
      </li>)}</ul>
      {rows.length>limit&&<button type="button" className="mano-btn-outline" onClick={()=>setLimit(n=>n+24)}>نمایش بیشتر</button>}
    </div>}
  </details>;
}
