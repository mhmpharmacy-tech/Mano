import { AtlasNutritionCounseling } from './AtlasNutritionCounseling.tsx';
import { MedicationUseEducation } from './MedicationUseEducation.tsx';
import { normalizedPackshotPath } from '../domain/normalizedPackshotPath.ts';
import { useState } from 'react';
import { useMano } from '../state/ManoStore.tsx';
import { findPublicAtlasProduct, findActiveAtlasProduct } from '../domain/publicAtlasProduct.ts';
import { atlasResidualReference } from '../domain/atlasResidualReference.ts';
import { ATLAS_IDENTITY_FIELDS } from '../domain/atlasComparison.ts';

export function AtlasProductDetail({productKey}:{productKey:string}) {
  const {navigate}=useMano();
  const product=findActiveAtlasProduct(productKey);
  const entry=findPublicAtlasProduct(productKey);
  const residual=atlasResidualReference(productKey);
  const [failed,setFailed]=useState(false);
  return <section className="space-y-4 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4" dir="rtl" data-testid="atlas-product-detail">
    <button type="button" className="mano-btn-outline min-h-[48px] min-w-0 whitespace-normal" onClick={()=>navigate({name:'product-atlas'})}>بازگشت به اطلس</button>
    {!product?<p role="status">این محصول در کاتالوگ فعال در دسترس نیست. از اطلس دوباره جست‌وجو کنید.</p>:<>
      <h1 className="font-display-fa text-xl font-extrabold break-words">{product.name}</h1>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" data-testid="atlas-detail-identity-layout">
      <div className="min-w-0 space-y-3">
      {entry?<>
      <p className="text-sm leading-7">{entry.visual.identityConflictReferenceOnly?'مرجع ظاهر بسته؛ فرمول و غلظت تأیید نشده است.':entry.representative?'تصویر نماینده خانواده؛ عکس دقیق این فرآورده نیست.':'مرجع ظاهری بسته؛ اصالت و متن برچسب را مستقل بررسی کنید.'}</p>
      {entry.visual.visualKind==='reference_reconstruction'&&<p className="text-sm font-bold">بازسازی تصویری بسته؛ متن برچسب قابل استناد نیست.</p>}
      {failed?<p role="status">تصویر در دسترس نیست</p>:<a href={entry.visual.path} target="_blank" rel="noopener noreferrer" aria-label="بزرگ‌نمایی تصویر بسته در پنجره جدید" className="mx-auto block aspect-square w-full max-w-[360px] overflow-hidden rounded-xl bg-white p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"><img src={normalizedPackshotPath(entry.visual.path)} alt={'مرجع ظاهری '+(entry.visual.sourceName??entry.visual.name)} className="block h-full w-full object-contain" onError={()=>setFailed(true)}/></a>}
      {(entry.representative||entry.visual.sourceName)&&<p className="text-xs">بسته مرجع: {entry.visual.sourceName??entry.visual.name}</p>}
      {entry.visual.limitation&&<p className="text-xs leading-6">{entry.visual.limitation}</p>}
      {entry.visual.otherBrandNames?.length?<p className="text-sm">نام‌های مرتبط (فقط برای شناسایی؛ معادل‌بودن تأیید نشده): {entry.visual.otherBrandNames.join('، ')}</p>:null}
      </>:residual?<section className="space-y-3 rounded-xl border border-[var(--mano-border)] p-3" data-testid="atlas-residual-reference">
        <h2 className="font-bold">{residual.title}</h2>
        <p className="text-sm font-bold leading-7">{residual.warning}</p>
        {failed?<p role="status">تصویر مرجع در دسترس نیست</p>:<a href={residual.path} target="_blank" rel="noopener noreferrer" className="mx-auto block aspect-square w-full max-w-[360px] overflow-hidden rounded-xl bg-white p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"><img src={normalizedPackshotPath(residual.path)} alt={residual.title} onError={()=>setFailed(true)} className="block h-full w-full object-contain"/></a>}
        {residual.noticeUrl&&<a href={residual.noticeUrl} target="_blank" rel="noopener noreferrer" className="text-sm underline">اطلاعیه فراخوان سازنده</a>}
        <p className="text-xs">این مرجع تصویر دقیق محصول و مجوز مصرف یا جایگزینی نیست.</p>
      </section>:<p className="rounded-xl border border-[var(--mano-border)] p-3 text-sm">مرجع تصویری عمومی ثبت نشده است. اطلاعات زیر صرفاً داده‌های متنی کاتالوگ هستند.</p>}
      </div>
      <section className="min-w-0 space-y-3" aria-labelledby="atlas-detail-identity-heading">
      <h2 id="atlas-detail-identity-heading" className="font-bold leading-7">مشخصات ثبت‌شده در کاتالوگ (تأیید برچسب نیست)</h2>
      <dl className="grid min-w-0 gap-2 sm:grid-cols-2">{ATLAS_IDENTITY_FIELDS.map(({key,label})=><div key={key} className={'min-w-0 rounded-xl border p-3 '+(key==='strength'?'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] sm:col-span-2':'border-[var(--mano-border)]')}><dt className="text-xs text-[var(--mano-muted)]">{label}</dt><dd className={key==='strength'?'text-xl font-extrabold tabular-nums break-words text-[var(--mano-primary)]':'text-sm font-medium break-words'} dir="auto">{product.reportedIdentity?.[key]||'اطلاعات کافی نیست'}</dd></div>)}</dl>
      <p className="text-xs leading-6">این صفحه توصیه مصرف، تأیید موجودی یا مجوز جایگزینی نیست. نام و غلظت بسته واقعی را با داروساز بررسی کنید.</p>
      </section>
      </div>
      <AtlasNutritionCounseling productKey={product.key} />
      <details className="rounded-xl border border-[var(--mano-border)]"><summary className="min-h-[44px] cursor-pointer p-3 text-sm font-bold">آموزش عمومی مصرف دارو</summary><MedicationUseEducation /></details>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="mano-btn-primary min-h-[48px] min-w-0 whitespace-normal" onClick={()=>navigate({name:'ask-pharmacist',initialTopic:'atlas:'+product.key})}>پرسش از داروساز درباره این محصول</button>
        <button type="button" className="mano-btn-outline min-h-[48px] min-w-0 whitespace-normal" onClick={()=>navigate({name:'care-cards'})}>کارت مراقبت و بررسی بسته</button>
      </div>
    </>}
  </section>;
}
