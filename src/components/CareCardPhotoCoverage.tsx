import { useMemo, useState } from 'react';
import inventory from '../data/catalog-review/care-photo-coverage.json';
import catalog from '../data/clinical-rules/unified-product-review.json';
import options from '../data/catalog-review/care-card-photo-options.json';
import manufacturerReview from '../data/catalog-review/care-identity-manufacturer-review.json';
type IdentityFields=Record<string,string|null|undefined>;
type SupplementEvidence={key:string;manufacturer:string;source:string;sourceType:string;identity?:IdentityFields;reportedAmounts?:string[];amountBasis?:string};
const reviews:SupplementEvidence[]=manufacturerReview.entries;
const catalogMap=new Map(catalog.items.map(x=>[x.key,x]));
const optionMap=new Map(options.entries.map(x=>[x.key,x]));
const reviewMap=new Map(reviews.map(x=>[x.key,x]));
function getIdentity(key:string){
  const c=catalogMap.get(key),r=reviewMap.get(key),o=optionMap.get(key);
  const fields:IdentityFields={...c?.reportedIdentity,...(r?{manufacturer:r.manufacturer}:{}),...r?.identity,...o?.identity};
  return {fields,missing:Object.keys(identityLabels).filter(k=>!fields[k]?.trim()),c,r};
}

const labels:Record<string,string>={'card-reference':'قابل انتخاب پس از تطبیق بسته','visual-only':'فقط مرجع تصویری؛ نیازمند تطبیق بسته','reconstruction':'بازسازی؛ غیرقابل اتصال به کارت','missing-photo':'فاقد تصویر منتشرشده','identity-conflict':'تعارض هویت؛ متوقف','excluded':'خارج از دامنه'};
const identityLabels:Record<string,string>={active:'ماده مؤثره',form:'شکل دارویی',strength:'غلظت',pack:'حجم یا تعداد بسته',manufacturer:'سازنده'};
const normalize=(value:string)=>value.normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).toLowerCase().trim();
export function CareCardPhotoCoverage(){
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('all');
  const [limit,setLimit]=useState(24);
  const [expanded,setExpanded]=useState(false);
  const rows=useMemo(()=>inventory.rows.filter(row=>(filter==='all'||(filter==='identity-ready'&&row.state==='visual-only'&&row.missingIdentity.length===0)||row.state===filter)&&normalize(row.name+' '+row.key).includes(normalize(query))),[query,filter]);
  return <details className="space-y-2 rounded-xl border border-[var(--mano-hairline)] p-3" data-testid="care-photo-coverage" onToggle={e=>setExpanded(e.currentTarget.open)}>
    <summary className="cursor-pointer font-bold text-sm">جست‌وجوی کل کتابخانه و وضعیت تصاویر</summary>
    {expanded&&<div className="space-y-3">
      <p className="text-xs leading-6">{inventory.rows.length.toLocaleString('fa-IR')} رکورد بررسی پوشش؛ {inventory.publishedCount.toLocaleString('fa-IR')} تصویر منتشرشده. فقط گزینه‌های مجاز در انتخاب‌گر کارت قابل ثبت هستند. این بخش تأیید علمی یا تطبیق بسته واقعی نیست.</p>
      <p className="text-xs leading-6">شناسنامه دارای پنج فیلد گزارش‌شده: {inventory.identityProgress.completeReported.toLocaleString('fa-IR')} از {inventory.identityProgress.inScope.toLocaleString('fa-IR')} رکورد بدون تعارض یا حذف. گزارش کامل به معنی تأیید برچسب یا عکس نیست.</p>
      <label className="block text-xs">نام فرآورده یا شناسه<input type="search" className="mano-input" value={query} onChange={e=>{setQuery(e.target.value);setLimit(24);}} placeholder="جست‌وجوی فرآورده"/></label>
      <label className="block text-xs">وضعیت تصویر<select className="mano-input" value={filter} onChange={e=>{setFilter(e.target.value);setLimit(24);}}><option value="all">همه وضعیت‌ها</option><option value="identity-ready">شناسنامه کامل؛ در انتظار تطبیق عکس ({inventory.rows.filter(row=>row.state==='visual-only'&&row.missingIdentity.length===0).length.toLocaleString('fa-IR')})</option>{Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label} ({(inventory.counts[key as keyof typeof inventory.counts]??0).toLocaleString('fa-IR')})</option>)}</select></label>
      <p className="text-xs" role="status">{rows.length.toLocaleString('fa-IR')} نتیجه</p>
      <ul className="space-y-2">{rows.slice(0,limit).map(row=><li key={row.key} className="flex items-start gap-3 rounded-lg border p-2 text-xs">
        {'path' in row&&typeof row.path==='string'&&<img src={row.path} alt="" width={64} height={64} className="h-16 w-16 shrink-0 object-contain" loading="lazy" referrerPolicy="no-referrer"/>}
        <div className="min-w-0 space-y-1"><p className="break-words font-bold">{row.name}</p><p>{labels[row.state]}</p>{!['excluded','identity-conflict'].includes(row.state)&&<IdentityDetails productKey={row.key} visualOnly={row.state!=='card-reference'}/>} </div>
      </li>)}</ul>
      {rows.length>limit&&<button type="button" className="mano-btn-outline" onClick={()=>setLimit(n=>n+24)}>نمایش بیشتر</button>}
    </div>}
  </details>;
}

function IdentityDetails({productKey,visualOnly}:{productKey:string;visualOnly:boolean}){
  const {fields,missing,c,r}=getIdentity(productKey);
  return <details className="mt-1 text-[var(--mano-muted)]">
    <summary className="cursor-pointer">شناسنامه گزارش‌شده؛ {5-missing.length} از ۵ فیلد</summary>
    <dl>{Object.entries(identityLabels).map(([field,label])=><div key={field} className="py-0.5"><dt className="font-bold">{label}</dt><dd className="break-words">{fields[field]?.trim()||'تأیید نشده'}</dd></div>)}</dl>
    {c?.company&&!fields.manufacturer&&<p>شرکت گزارش‌شده (نقش سازنده مشخص نیست): {c.company}</p>}
    {c?.pack&&!fields.pack&&<p>بسته گزارش‌شده در فهرست بازار: {c.pack}</p>}
    {!!c?.ingredients?.length&&<p className="break-words">ترکیبات گزارش‌شده در کاتالوگ: {c.ingredients.join('؛ ')}</p>}
    {!!r?.reportedAmounts?.length&&<p className="break-words">مقادیر گزارش سازنده: {r.reportedAmounts.join('؛ ')}. {r.amountBasis}</p>}
    {r&&<p><a href={r.source} target="_blank" rel="noopener noreferrer" className="underline">منبع بررسی جدید</a> — {r.sourceType==='manufacturer_product_page'?'صفحه سازنده':'گزارش ثانویه اطلاعات دارویی'}</p>}
    {!r&&c?.sources?.[0]?.startsWith('https://')&&<a href={c.sources[0]} target="_blank" rel="noopener noreferrer" className="underline">منبع کاتالوگ</a>}
    {missing.length>0&&<p>نیازمند تکمیل: {missing.map(k=>identityLabels[k]).join('، ')}</p>}
    {visualOnly&&<p className="font-bold">هویت گزارش‌شده به تنهایی برای اتصال عکس به کارت کافی نیست.</p>}
  </details>;
}
