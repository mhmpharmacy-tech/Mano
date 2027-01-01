import {useId,useState} from 'react';
import {ATLAS_IDENTITY_FIELDS,type AtlasIdentity} from '../domain/atlasComparison.ts';
import {findLensLabelCandidates} from '../domain/publicAtlasProduct.ts';
import {useMano} from '../state/ManoStore.tsx';

const referenceLabels={none:'بدون تصویر عمومی',different_strength:'تصویر غلظت دیگر نمایش داده نمی‌شود',conflict_reference:'مرجع دارای تعارض یا اطلاعات نامطمئن',representative:'تصویر نماینده، نه همین بسته',reconstruction:'متن برچسبِ روی تصویر قابل استناد نیست',appearance_reference:'مرجع ظاهر؛ برچسب تأیید نشده'} as const;
export function LensLabelLookup(){
 const {navigate}=useMano();
 const id=useId();
 const [name,setName]=useState('');
 const [observed,setObserved]=useState<AtlasIdentity>({});
 const [submitted,setSubmitted]=useState<{name:string;observed:AtlasIdentity}|null>(null);
 const result=submitted?findLensLabelCandidates(submitted.name,submitted.observed):null;
 return <details className="rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-4" data-testid="lens-label-lookup">
  <summary className="min-h-[44px] cursor-pointer font-bold text-[var(--mano-primary)]">MANO Lens · جست‌وجو از روی بسته واقعی</summary>
  <p className="text-xs leading-6">متن را از روی بسته وارد کنید. جست‌وجو محلی و متنی است؛ عکس، تشخیص خودکار یا تأیید اصالت انجام نمی‌شود. داده‌های کاتالوگ تأیید برچسب نیستند.</p>
  <form className="mt-3 space-y-3" onSubmit={e=>{e.preventDefault();setSubmitted({name,observed:{...observed}});}}>
   <label className="block text-sm font-bold" htmlFor={id+'-name'}>نام یا برند روی بسته</label>
   <input id={id+'-name'} className="mano-input w-full" type="search" required minLength={2} maxLength={160} value={name} onChange={e=>{setName(e.target.value);setSubmitted(null);}}/>
   <div className="grid gap-2 sm:grid-cols-2">
    {ATLAS_IDENTITY_FIELDS.map(({key,label})=><label key={key} className="block text-xs font-bold">{label} روی بسته (اختیاری)
      <input className="mano-input mt-1 w-full" maxLength={160} value={observed[key]??''} dir="auto" onChange={e=>{setObserved(prev=>({...prev,[key]:e.target.value}));setSubmitted(null);}}/>
    </label>)}
   </div>
   <div className="flex flex-wrap gap-2"><button className="mano-btn-primary min-h-[48px]">یافتن گزینه‌های کاتالوگ</button><button type="button" className="mano-btn-outline min-h-[48px]" onClick={()=>{setName('');setObserved({});setSubmitted(null);}}>پاک کردن</button></div>
  </form>
  {result&&<div className="mt-4 space-y-3" aria-live="polite">
   <p className="font-bold text-sm">{result.total.toLocaleString('fa-IR')} گزینه متنی؛ نه نتیجه قطعی شناسایی.</p>
   {result.total>20&&<p className="text-xs">فقط ۲۰ گزینه اول نمایش داده شده‌اند. نام یا برند دقیق‌تری وارد کنید.</p>}
   {!result.total&&<p className="text-sm">گزینه‌ای با این نام یافت نشد؛ نام را از روی بسته بازبینی کنید یا از داروساز بپرسید.</p>}
   {result.candidates.map(({product,rows,conflict,referenceKind})=><article key={product.key} className="rounded-xl border p-3 space-y-2">
    <h3 className="font-bold break-words">{product.name}</h3>
    {product.company&&<p className="text-xs">برند / شرکت ثبت‌شده: {product.company}</p>}
    <p className="text-xs">{referenceLabels[referenceKind]}</p>
    {conflict&&<p className="font-bold text-sm">تعارض یا عدم دسترسی به وضعیت بررسی هویت؛ نیازمند بررسی داروساز.</p>}
    <dl className="space-y-2">{rows.map(row=><div key={row.key} className="border-t pt-2"><dt className="text-xs font-bold">{row.label} — {row.status==='different_text'?'متن متفاوت':row.status==='same_text'?'متن یکسان؛ تأیید نشده':'اطلاعات کافی نیست'}</dt><dd className="text-xs break-words" dir="auto">کاتالوگ: {row.left||'نامشخص'}</dd></div>)}</dl>
    <button type="button" className="mano-btn-outline min-h-[44px]" onClick={()=>navigate({name:'product-atlas',productKey:product.key})}>مشاهده جزئیات و مرجع بسته</button>
   </article>)}
   <p className="text-xs leading-6">هیچ گزینه‌ای مجوز مصرف، جایگزینی، محاسبه دوز یا تطابق قطعی نیست.</p>
  </div>}
 </details>;
}
