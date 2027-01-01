import { getCatalogReferenceProfile } from '../domain/catalogReferenceProfiles.ts';
import { FamilyProductFacts } from './FamilyProductFacts.tsx';
import { ProductCriteria } from './ProductCriteria.tsx';
import { atlasPackageRevisionsFor } from '../domain/atlasPackageRevisions.ts';
import ownerSidePanel from '../data/catalog-review/folimax-owner-side-panel.json';
import fefolLabel from '../data/catalog-review/fefol-kids-immunity-label-reference.json';
import ownerDecisions from '../data/catalog-review/owner-product-reference-decisions-20261221.json';
import iranCompositionEvidence from '../data/clinical-rules/iranian-composition-evidence.json';
import thymexReconstruction from '../data/catalog-review/thymex-public-reconstruction.json';
import proFlorReconstruction from '../data/catalog-review/proflor-public-reconstruction.json';
import { atlasPediatricSafetyNote } from '../domain/atlasPediatricSafetyNotes.ts';
import { AtlasDisclosure } from './AtlasDisclosure.tsx';
import { AtlasIntakePackageFacts } from './AtlasIntakePackageFacts.tsx';
import { AtlasReferenceProfileSections } from './AtlasReferenceProfileSections.tsx';
import { atlasOwnerPackageEntry } from '../domain/atlasOwnerPackageIntake.ts';
import { buildAtlasBabyCareCounseling } from '../domain/atlasBabyCareCounseling.ts';
import { buildAtlasDermatologyCounseling } from '../domain/atlasDermatologyCounseling.ts';
import { buildAtlasRespiratoryCounseling } from '../domain/atlasRespiratoryCounseling.ts';
import { AtlasNutritionCounseling } from './AtlasNutritionCounseling.tsx';
import { MedicationUseEducation } from './MedicationUseEducation.tsx';
import { publicPackshotCopy, packshotNotice, isReconstructedPackshot, isLowResolutionPackshot, packshotZoomPath, normalizedPackshotPath, recoverPackshotImage } from '../domain/normalizedPackshotPath.ts';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useMano } from '../state/ManoStore.tsx';
import { atlasProductPhotoState, ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE, findActiveAtlasProduct } from '../domain/publicAtlasProduct.ts';
import { atlasResidualReference } from '../domain/atlasResidualReference.ts';
import manufacturerReferences from '../data/catalog-review/atlas-manufacturer-reference-review.json';
import packReviews from '../data/clinical-rules/catalog-owner-confirmed-packs.json';
import { atlasReportedFacts, atlasPackForDisplay } from '../domain/atlasReportedFacts.ts';
import { ATLAS_IDENTITY_FIELDS } from '../domain/atlasComparison.ts';

function DifferentPackageDisclosure({children,adultPack=false}:{children:ReactNode;adultPack?:boolean}) {
  const [open,setOpen]=useState(false);
  const panelId=useId();
  return <div data-testid="atlas-different-package-reference" className="space-y-2">
    {!adultPack&&<p className="text-sm font-bold">عکس دقیق این فرآورده ثبت نشده است.</p>}
    <button type="button" className="mano-btn-outline min-h-[44px]" aria-expanded={open} aria-controls={panelId} onClick={()=>setOpen(!open)}>{adultPack?(open?'پنهان‌کردن عکس بستهٔ بزرگسالان':'نمایش عکس بستهٔ بزرگسالان'):(open?'پنهان‌کردن تصویر مرجع متفاوت':'نمایش تصویر مرجع متفاوت')}</button>
    <div id={panelId} hidden={!open}>{open?children:null}</div>
  </div>;
}

export function AtlasProductDetail({productKey}:{productKey:string}) {
  const {navigate}=useMano();
  const product=findActiveAtlasProduct(productKey);
  const safetyProfile=getCatalogReferenceProfile(productKey);
  const manufacturerReference=manufacturerReferences.entries.find(row=>row.productKey===productKey);
  const compositionEvidence=iranCompositionEvidence.entries.find(row=>row.productKey===productKey);
  const reported=atlasReportedFacts(product?.reportedIdentity,compositionEvidence,product);
  const facts={...reported,pack:atlasPackForDisplay(productKey,reported.pack,packReviews.entries)};
  const pediatricNote=atlasPediatricSafetyNote(productKey);
  const packageReference=atlasOwnerPackageEntry(productKey);
  const photo=atlasProductPhotoState(productKey);
  const residual=atlasResidualReference(productKey);
  const regionalPack=residual?.kind==='regional_pack';
  const adultPack=residual?.kind==='adult_pack';
  const deviceOnly=residual?.kind==='device_only';
  const entry=!regionalPack&&!adultPack&&photo.kind==='available'?photo.entry:undefined;
  const babyCare=buildAtlasBabyCareCounseling(productKey);
  const dermatology=buildAtlasDermatologyCounseling(productKey);
  const respiratory=buildAtlasRespiratoryCounseling(productKey);
  const [failed,setFailed]=useState(false);
  const headingRef=useRef<HTMLHeadingElement>(null);
  useLayoutEffect(()=>{
    headingRef.current?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  },[productKey]);
  const residualImage=residual && residual.path && (failed?<p role="status" className="mx-auto flex aspect-square w-full max-w-[360px] items-center justify-center rounded-xl border border-[var(--mano-border)] p-3 text-center">تصویر مرجع در دسترس نیست</p>:<a href={regionalPack||deviceOnly?residual.path:packshotZoomPath(residual.path)} target="_blank" rel="noopener noreferrer" className="mx-auto block aspect-square w-full max-w-[360px] overflow-hidden rounded-xl bg-white p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"><img src={regionalPack||deviceOnly?residual.path:normalizedPackshotPath(residual.path)} decoding="async" loading="eager" alt={residual.title} onError={event=>{if(!recoverPackshotImage(event.currentTarget,residual.path))setFailed(true);}} className="block h-full w-full object-contain"/></a>);
  return <section className="space-y-4 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4" dir="rtl" data-testid="atlas-product-detail">
    <button type="button" className="mano-btn-outline min-h-[48px] min-w-0 whitespace-normal" onClick={()=>navigate({name:'product-atlas'})}>بازگشت به اطلس</button>
    {!product?<p role="status">این محصول در کاتالوگ فعال در دسترس نیست. از اطلس دوباره جست‌وجو کنید.</p>:<>
      <header className="min-w-0 space-y-3 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-3 sm:p-4" data-testid="atlas-detail-product-header">
        <p className="text-xs font-bold text-[var(--mano-primary)]">اطلس محصولات مانو · شناسایی فرآورده</p>
        <h1 ref={headingRef} tabIndex={-1} aria-label={product.name} className="rounded-md font-display-fa break-words text-xl font-extrabold leading-9 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] sm:text-2xl">{product.name.split(' — ', 1)[0]}</h1>
        <dl className="grid min-w-0 grid-cols-1 gap-2 min-[360px]:grid-cols-2" aria-label="مشخصات برای تطبیق با بسته">
          <div className="min-w-0 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2.5">
            <dt className="text-xs text-[var(--mano-muted)]">غلظت ثبت‌شده</dt>
            <dd data-testid="atlas-detail-key-strength" dir="auto" className="break-words font-extrabold leading-7 tabular-nums text-[var(--mano-primary)]">{facts.strength || 'نیازمند بررسی بسته'}</dd>
          </div>
          <div className="min-w-0 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2.5">
            <dt className="text-xs text-[var(--mano-muted)]">شکل فرآورده</dt>
            <dd dir="auto" className="break-words font-bold leading-7">{facts.form || 'ثبت نشده'}</dd>
          </div>
        </dl>
        {(facts.pack || facts.company) && <dl className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-xs leading-6" aria-label="مشخصات بسته و سازنده">
          {facts.pack && <div className="flex min-w-0 flex-wrap gap-1"><dt className="text-[var(--mano-muted)]">بسته:</dt><dd dir="auto" className="break-words font-bold">{facts.pack}</dd></div>}
          {facts.company && <div className="flex min-w-0 flex-wrap gap-1"><dt className="text-[var(--mano-muted)]">سازنده:</dt><dd dir="auto" className="break-words font-bold">{facts.company}</dd></div>}
        </dl>}
        <p className="text-xs leading-6 text-[var(--mano-ink)]">از روی بستهٔ خودتان تطبیق دهید؛ این اطلاعات تأیید برچسب یا توصیهٔ مصرف نیست.</p>
      </header>
      {(safetyProfile?.recallNoticeFa || safetyProfile?.identityConflictFa || safetyProfile?.redFlagsFa) && <aside
        aria-label="هشدارهای مهم محصول" className="space-y-2 rounded-xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-[var(--mano-gold-ink)]">
        <h2 className="font-bold">هشدارهای مهم محصول</h2>
        {[safetyProfile.recallNoticeFa, safetyProfile.identityConflictFa, safetyProfile.redFlagsFa].filter(Boolean).map((notice, i) =>
          <p key={i} className="text-sm leading-7">{notice}</p>)}
      </aside>}
      {!product.packageIdentificationOnly && <ProductCriteria key={productKey} productKey={productKey}/>}
      {manufacturerReference&&<details className="rounded-xl border border-[var(--mano-border)] p-3" data-testid="atlas-manufacturer-reference">
        <summary className="min-h-[44px] cursor-pointer py-2 font-bold">اطلاعات مرجع خارجی سازنده</summary>
        <div className="space-y-2">
          <p className="text-sm font-semibold">{manufacturerReference.name} · {manufacturerReference.market}</p>
          <p className="text-sm">شکل مرجع {manufacturerReference.form}{manufacturerReference.pack ? ` · بسته مرجع ${manufacturerReference.pack}` : ''}</p>
          <p className="text-xs text-[var(--mano-muted)]">{manufacturerReference.basis}</p>
          <ul className="list-disc space-y-1 pr-5 text-sm">{manufacturerReference.facts.map(fact=><li key={fact} dir="auto">{fact}</li>)}</ul>
          <p className="rounded-lg bg-[var(--mano-surface-soft)] p-2 text-sm leading-7">{manufacturerReference.note}</p>
          <a href={manufacturerReference.source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-sm underline">صفحه رسمی سازنده</a>
        </div>
      </details>}
      {pediatricNote&&<section aria-label="ملاحظات سن و پروانه" className="space-y-2 rounded-xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
        <h2 className="font-bold">ملاحظات سنی کودکان و پروانه</h2>
        <p className="text-sm leading-7">{pediatricNote.age}</p>
        <p className="text-sm leading-7">{pediatricNote.license}</p>
        <a className="inline-flex min-h-[44px] items-center text-sm underline focus-visible:outline-2" href={pediatricNote.source} target="_blank" rel="noopener noreferrer">مرجع اطلاعات سنی</a>
      </section>}
      {productKey===thymexReconstruction.productKey&&<details className="rounded-xl border border-[var(--mano-border)] p-3" data-testid="thymex-reconstruction">
        <summary className="cursor-pointer font-bold">نمای جلوی بسته تیمکس</summary>
        <figure className="space-y-2 pt-3">
          <img src={thymexReconstruction.path} alt="نمای جلوی تیمکس" loading="lazy" decoding="async" className="mx-auto aspect-square w-full max-w-[360px] rounded-xl bg-white object-contain"/>
          <figcaption className="text-sm leading-7">مرجع شناسایی ظاهری؛ نوشته‌ها و حجم از روی این تصویر تأیید نشده‌اند. برای تعیین دوز یا جایگزینی استفاده نشود.</figcaption>
        </figure>
      </details>}
      {iranCompositionEvidence.entries.filter(row=>row.productKey===productKey).map(row=>
        <details id="atlas-composition-sources" key={row.productKey} className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3" data-testid="iran-composition-evidence">
          <summary className="min-h-[44px] cursor-pointer py-1 font-bold">ترکیبات گزارش‌شده بسته ایرانی</summary>
          {(row.reportedStrength || row.pack) && (
            <dl className="grid gap-2 sm:grid-cols-2">
              {row.reportedStrength && (
                <div className="rounded-lg border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-2">
                  <dt className="text-xs text-[var(--mano-muted)]">غلظت گزارش‌شده</dt>
                  <dd dir="ltr" className="text-start text-sm font-bold tabular-nums">{row.reportedStrength}</dd>
                </div>
              )}
              {row.pack && (
                <div className="rounded-lg border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-2">
                  <dt className="text-xs text-[var(--mano-muted)]">حجم / بسته گزارش‌شده</dt>
                  <dd dir="auto" className="text-start text-sm font-bold tabular-nums">{row.pack}</dd>
                </div>
              )}
            </dl>
          )}
          <p className="text-sm leading-7">{row.note}</p>
          <ul className="list-disc space-y-1 pr-5 text-sm tabular-nums">{row.ingredients.map((ingredient,index)=><li key={index}>{ingredient}</li>)}</ul>
          <p className="text-xs text-[var(--mano-muted)]">اطلاعات منبع برای شناسایی است. تأیید بالینی و تأیید کامل برچسب انجام نشده است.{row.retrievedOn ? ` (تاریخ بررسی: ${row.retrievedOn})` : ''}</p>
          <div className="flex flex-wrap gap-3">{row.sources.map((url,index)=><a key={url} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-xs underline">منبع {index+1}</a>)}</div>
        </details>)}
      {productKey===ownerSidePanel.productKey&&<details className="rounded-xl border border-[var(--mano-border)] p-3" data-testid="folimax-owner-side-panel">
        <summary className="cursor-pointer font-bold">عکس نمای جانبی بسته ارسالی</summary>
        <figure className="space-y-2 pt-3">
          <img src={ownerSidePanel.path} alt="نمای جانبی بسته فولیمکس آلتون" loading="lazy" decoding="async" className="mx-auto aspect-square w-full max-w-[360px] rounded-xl bg-white object-contain"/>
          <figcaption className="text-sm leading-7">{ownerSidePanel.observedComposition}. این تصویر نمای جانبی است. کاربرد سنی و دوز مصرف از این تصویر تأیید نشده‌اند.</figcaption>
        </figure>
      </details>}
      <nav aria-label="دسترسی به بخش‌های محصول" className="mano-product-steps">
        {([['atlas-package','۱ · ظاهر بسته'],['atlas-identity','۲ · مشخصات'],['atlas-actions','۳ · اقدام بعدی'],['atlas-education','۴ · آموزش']] as const).map(([target,label]) =>
          <button key={target} type="button" onClick={() => { const section = document.getElementById(target); section?.focus({ preventScroll: true }); section?.scrollIntoView({ block: 'start', behavior: 'instant' }); }}>{label}</button>)}
      </nav>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" data-testid="atlas-detail-identity-layout">
      <div id="atlas-package" tabIndex={-1} className="min-w-0 space-y-3 scroll-mt-20">
      {!regionalPack&&!adultPack&&photo.kind==='different-strength'?<p data-testid="atlas-detail-strength-photo-hold" className="rounded-xl border border-[var(--mano-border)] p-3 text-sm font-semibold leading-7">{ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE}</p>:entry?<>
      
      <p data-testid="atlas-detail-photo-status" className="rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-3 text-sm font-semibold leading-7">{productKey==='pack:fteco-pediatric-spacer'?'نمای دمیار اطفال، فقط برای شناسایی دستگاه.':entry.visual.imageOrigin==='manufacturer_pack_render'?'طرح دیجیتال بسته سازنده برای برند مرجع؛ بسته دقیق محصول تأیید نشده است.':entry.familyIdentityReference?'تصویر نماینده از بستهٔ مرجع متفاوت؛ عکس دقیق این محصول نیست. معادل‌بودن بالینی تأیید نشده است.':entry.visual.identityConflictReferenceOnly?'مرجع ظاهر بسته؛ فرمول و غلظت تأیید نشده است.':entry.representative?'تصویر نماینده خانواده؛ عکس دقیق این فرآورده نیست.':'اصالت بسته و متن برچسب را مستقل بررسی کنید.'}{(entry.representative || entry.familyIdentityReference || entry.visual.regionalPhotographicReference) && entry.visual.sourceName && <span className="mt-1 block text-xs" dir="auto">{publicPackshotCopy(entry.visual.sourceName)}</span>}</p>
      <details className="rounded-xl border border-[var(--mano-border)] p-2"><summary className="min-h-[44px] cursor-pointer py-2 text-sm font-bold">وضعیت و منشأ تصویر</summary>
      {entry.visual.ownerVisualApproved === false && <p className="text-sm font-bold text-[var(--mano-muted)]" data-testid="atlas-review-only-visual">مرجع نیازمند بازبینی تصویری؛ برای انتخاب بسته یا تعیین دوز استفاده نکنید.</p>}
      {!failed && isLowResolutionPackshot(normalizedPackshotPath(entry.visual.path,entry.visual.sha256)) && (
        <p data-testid="atlas-low-resolution" className="rounded-xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-sm leading-6 text-[var(--mano-gold-ink)]">
          وضوح عکس محدود است. نام و غلظت را از روی بستهٔ در دستتان بخوانید.
        </p>
      )}
      {entry.visual.imageOrigin==='manufacturer_pack_render'&&<p className="text-sm font-bold">طرح دیجیتال بسته سازنده؛ متن برچسب قابل استناد نیست.</p>}
      {(entry.visual.visualKind==='reference_reconstruction'||entry.visual.imageOrigin==='reference_artwork'||isReconstructedPackshot(normalizedPackshotPath(entry.visual.path,entry.visual.sha256)))&&packshotNotice(normalizedPackshotPath(entry.visual.path,entry.visual.sha256))&&<p className="text-sm font-bold">{packshotNotice(normalizedPackshotPath(entry.visual.path,entry.visual.sha256))}</p>}
      </details>
      {failed?<p role="status" className="mx-auto flex aspect-square w-full max-w-[360px] items-center justify-center rounded-xl border border-[var(--mano-border)] p-3 text-center">تصویر در دسترس نیست</p>:<a href={packshotZoomPath(entry.visual.path,entry.visual.sha256)} target="_blank" rel="noopener noreferrer" aria-label="بزرگ‌نمایی تصویر بسته در پنجره جدید" className="mx-auto block aspect-square w-full max-w-[360px] overflow-hidden rounded-xl bg-white p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"><img src={normalizedPackshotPath(entry.visual.path,entry.visual.sha256)} decoding="async" alt={productKey==='pack:fteco-pediatric-spacer'?'نمای دمیار اطفال و ماسک':('مرجع ظاهری '+publicPackshotCopy(entry.visual.sourceName??entry.visual.name))} className="block h-full w-full object-contain" onError={event=>{if(!recoverPackshotImage(event.currentTarget,entry.visual.path,entry.visual.sha256))setFailed(true);}}/></a>}
      {atlasPackageRevisionsFor(productKey).map(revision=><details key={revision.sha256} className="rounded-xl border border-[var(--mano-border)] p-3">
        <summary className="cursor-pointer font-bold">نمای دیگر بسته‌بندی</summary>
        <figure className="space-y-2 pt-3">
          <img src={revision.path} alt={revision.caption} width={1600} height={1600} loading="lazy" decoding="async" className="mx-auto aspect-square w-full max-w-[360px] rounded-xl bg-white object-contain"/>
          <figcaption className="text-sm leading-7">{revision.caption} · فقط برای شناسایی ظاهری؛ متن برچسب تأیید نشده است.</figcaption>
        </figure>
      </details>)}
      {entry.visual.limitation&&(entry.representative || entry.familyIdentityReference) && <p className="text-xs leading-6 text-[var(--mano-muted)]">{publicPackshotCopy(entry.visual.limitation)}</p>}
      {entry.visual.limitation&&!entry.representative&&!entry.familyIdentityReference&&<details className="text-xs"><summary className="cursor-pointer">جزئیات تصویر</summary><p>{publicPackshotCopy(entry.visual.limitation)}</p></details>}
      {productKey===proFlorReconstruction.productKey&&<details className="rounded-xl border border-[var(--mano-border)] p-3" data-testid="proflor-reconstruction">
        <summary className="cursor-pointer font-bold">نمای جلوی بسته</summary>
        <figure className="space-y-2 pt-3">
          <img src={proFlorReconstruction.path} alt="نمای جلوی پرفلور پویا" loading="lazy" decoding="async" className="mx-auto aspect-square w-full max-w-[360px] rounded-xl bg-white object-contain"/>
          <figcaption className="text-sm leading-7">تصویر مرجع برای شناسایی ظاهری؛ جزئیات ممکن است با بسته واقعی متفاوت باشد. متن برچسب، بارکد و مصرف بالینی تأیید نشده‌اند.</figcaption>
        </figure>
      </details>}
      {entry.visual.otherBrandNames?.length?<p className="text-sm">نام‌های مرتبط (فقط برای شناسایی؛ معادل‌بودن تأیید نشده): {entry.visual.otherBrandNames.map(publicPackshotCopy).join('، ')}</p>:null}
      </>:residual?<section className="space-y-3 rounded-xl border border-[var(--mano-border)] p-3" data-testid="atlas-residual-reference">
        <h2 className="font-bold">{residual.title}</h2>
        <p className="text-sm font-bold leading-7">{residual.warning}</p>
        {deviceOnly?<figure className="space-y-2" aria-label="نمای مرجع دستگاه">
          {residualImage}
          <figcaption className="text-center text-sm font-semibold leading-7" data-testid="atlas-device-photo-caption">{residual.caption}</figcaption>
          {residual.sourceUrl&&<a href={residual.sourceUrl} target="_blank" rel="noopener noreferrer" className="block text-center text-xs underline">منبع عکس فروشگاهی</a>}
        </figure>:regionalPack?<figure className="space-y-2" aria-label="مرجع تصویری خارجی">
          {residualImage}
          <figcaption className="text-center text-sm font-semibold leading-7" data-testid="atlas-foreign-photo-caption">نمونهٔ خارجی؛ بسته‌بندی ایران تأیید نشده.</figcaption>
        </figure>:residual.kind==='related_form'||residual.kind==='related_strength'||adultPack?<DifferentPackageDisclosure key={productKey} adultPack={adultPack}>{residualImage}</DifferentPackageDisclosure>:residualImage}
        {residual.noticeUrl&&<a href={residual.noticeUrl} target="_blank" rel="noopener noreferrer" className="text-sm underline">اطلاعیه فراخوان سازنده</a>}
        {residual.iranNoticeUrl&&<a href={residual.iranNoticeUrl} target="_blank" rel="noopener noreferrer" className="block text-sm underline">بیانیه فارسی نستله ایران</a>}
        {!adultPack&&<p className="text-xs">این مرجع تصویر دقیق محصول و مجوز مصرف یا جایگزینی نیست.</p>}
      </section>:<p className="rounded-xl border border-[var(--mano-border)] p-3 text-sm">مرجع تصویری عمومی ثبت نشده است. اطلاعات زیر صرفاً داده‌های متنی کاتالوگ هستند.</p>}
      </div>
      <section id="atlas-identity" tabIndex={-1} className="min-w-0 space-y-3 scroll-mt-20" aria-label="اطلاعات تکمیلی محصول">
      <div className="rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-3">
        <h2 className="text-xs font-bold text-[var(--mano-muted)]">ماده مؤثره یا ترکیب ثبت‌شده</h2>
        {facts.active ? <p dir="auto" className="break-words text-sm font-bold leading-7">{facts.active}</p> :
          facts.ingredients.length ? <>
            <p className="text-xs text-[var(--mano-muted)]">ترکیبات گزارش‌شده در منابع؛ برچسب و دوز تأیید نشده‌اند.</p>
            <ul className="list-disc space-y-1 pr-5 text-sm leading-7">{facts.ingredients.map((ingredient,index)=><li key={index} dir="auto">{ingredient}</li>)}</ul>
            {facts.ingredientOrigin==='composition' ? <a className="inline-flex min-h-[44px] items-center text-sm underline" href="#atlas-composition-sources" onClick={event=>{event.preventDefault(); const details=document.getElementById('atlas-composition-sources') as HTMLDetailsElement|null; if(details){details.open=true;details.scrollIntoView({block:'nearest'});}}}>مشاهده توضیح و منابع ترکیبات</a> :
            facts.sources.length>0 && <div className="flex flex-wrap gap-3">{facts.sources.map((url,index)=><a key={url} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-sm underline">منبع کاتالوگ {index+1}</a>)}</div>}
          </> : <p className="text-sm">اطلاعات کافی نیست</p>}
      </div>
      <AtlasDisclosure title="مشخصات تکمیلی فرآورده" tone="identity">
      <h2 id="atlas-detail-identity-heading" className="font-bold leading-7">مشخصات ثبت‌شده در کاتالوگ (تأیید برچسب نیست)</h2>
      <dl className="grid min-w-0 gap-2 sm:grid-cols-2">{ATLAS_IDENTITY_FIELDS.filter(({key})=>key!=='strength'&&key!=='form'&&key!=='active').map(({key,label})=><div key={key} className="min-w-0 rounded-xl border border-[var(--mano-border)] p-3"><dt className="text-xs text-[var(--mano-muted)]">{label}</dt><dd className="text-sm font-medium break-words" dir="auto">{(key==='pack'?facts.pack:product.reportedIdentity?.[key] || (key==='manufacturer'?facts.company:null)) || 'اطلاعات کافی نیست'}</dd></div>)}</dl>
      </AtlasDisclosure>
      <p className="text-xs leading-6">این صفحه توصیه مصرف، تأیید موجودی یا مجوز جایگزینی نیست. نام و غلظت بسته واقعی را با داروساز بررسی کنید.</p>
      </section>
      </div>
      {productKey==='family:alfamino-400-recall-review'&&ownerDecisions.decisions.some(d=>d.productKey===productKey&&d.decision==='owner_visual_approved')&&
        <p className="rounded-xl border border-[var(--mano-border)] p-3 text-sm leading-7">تصویر برای شناسایی بسته و بررسی فراخوان به تأیید مالک رسیده است. شماره سری ساخت را با اطلاعیه جاری تطبیق دهید. مصرف سری فراخوان‌شده مجاز نیست.</p>}
      {productKey==='family:tamavir-60-75'&&<p className="rounded-xl border border-[var(--mano-border)] p-3 text-sm leading-7">تاماویر با غلظت ۶۰ mg/5 mL و حجم نهایی ۷۵ mL ثبت شده است. غلظت فرآورده ماه داروی حکیم ۳۰ mg/5 mL است؛ پیش از مصرف بسته را بررسی کنید.</p>}
      {productKey===fefolLabel.productKey&&<section data-testid="fefol-label-reference" className="space-y-3 rounded-xl border border-[var(--mano-border)] p-3">
        <h2 className="font-bold">ترکیبات روی برچسب ففول کیدز پلاس ایمیونیتی</h2>
        <p className="text-sm leading-7">شربت بدون طعم، {fefolLabel.pack} · مقادیر به ازای {fefolLabel.serving}</p>
        <dl className="grid gap-2 sm:grid-cols-2">{fefolLabel.items.map(item=><div key={item.name} className="flex flex-wrap justify-between gap-2 rounded-lg border border-[var(--mano-border)] p-2"><dt>{item.name}</dt><dd dir="auto" className="font-semibold">{item.amount}</dd></div>)}</dl>
        <p className="text-xs leading-6">رونویسی تصویر برچسب ارائه‌شده؛ تأیید مستقل بالینی انجام نشده است. بارکد <bdi>{fefolLabel.gtin}</bdi></p>
        <a className="inline-flex min-h-[44px] items-center underline" href={fefolLabel.sourcePage} target="_blank" rel="noopener noreferrer">صفحه سازنده</a>
      </section>}
      {packageReference&&<AtlasIntakePackageFacts productKey={productKey} />}
      <FamilyProductFacts productKey={productKey}/>
      <details className="rounded-xl border border-[var(--mano-border)] p-3">
        <summary className="min-h-[44px] cursor-pointer py-2 font-bold">شناسنامه تفصیلی و منابع</summary>
        <AtlasReferenceProfileSections productKey={productKey} />
      </details>
      {packageReference&&<section data-testid="atlas-package-identification-source" className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3">
        <h2 className="font-bold">منبع و حدود این صفحه</h2>
        <p className="text-sm leading-7">{packageReference.market==='foreign'?'بسته‌بندی خارجی؛ تطبیق با بسته بازار ایران تأیید نشده است. ':''}این صفحه فقط برای شناسایی بسته است. سن مصرف، دوز، کاربرد درمانی و جایگزینی بررسی نشده‌اند.</p>
        <details><summary className="min-h-[44px] cursor-pointer py-2 font-semibold">{packageReference.evidenceType==='market_reference'?'مرجع بازار برای تطبیق بسته':'مرجع سازنده یا عرضه‌کننده'}</summary>
          <a className="inline-flex min-h-[44px] items-center underline" href={packageReference.sourceUrl} target="_blank" rel="noopener noreferrer">مشاهدهٔ صفحهٔ مرجع</a>
        </details>
      </section>}
      <section id="atlas-actions" tabIndex={-1} aria-label="اقدام‌های بعدی برای این فرآورده" data-testid="atlas-detail-actions" className="space-y-2 rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-3">
        <h2 className="font-bold text-sm">نیاز به بررسی همین فرآورده دارید؟</h2>
        <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" className="mano-btn-primary min-h-[48px] min-w-0 whitespace-normal" onClick={()=>navigate({name:'ask-pharmacist',initialTopic:'atlas:'+product.key})}>پرسش از داروساز درباره این محصول</button>
        <button type="button" className="mano-btn-outline min-h-[48px] min-w-0 whitespace-normal" onClick={()=>navigate({name:'care-cards'})}>کارت مراقبت و بررسی بسته</button>
        </div>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">پرسش دارویی غیرفوری است؛ در صورت علائم خطر منتظر پاسخ نمانید.</p>
      </section>
      <div id="atlas-education" tabIndex={-1} className="space-y-3 scroll-mt-20">
      {!packageReference && <AtlasNutritionCounseling productKey={product.key} />}
      {babyCare&&<section data-testid="atlas-baby-care-counseling" className="min-w-0 space-y-2 rounded-xl border border-[var(--mano-border)] p-3">
        <h2 className="font-bold">پرسش متداول این فرآورده مراقبتی</h2>
        <p className="rounded-lg border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-sm font-semibold leading-7 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">{babyCare.warning}</p>
        <AtlasDisclosure title={babyCare.question} tone="guidance"><p className="break-words text-sm leading-7">{babyCare.answer}</p></AtlasDisclosure>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">{babyCare.limitation}</p>
      </section>}
      {dermatology&&<section data-testid="atlas-dermatology-counseling" className="min-w-0 space-y-2 rounded-xl border border-[var(--mano-border)] p-3">
        <h2 className="font-bold">پرسش متداول این فرآورده پوستی</h2>
        <p className="rounded-lg border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-sm font-semibold leading-7 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">{dermatology.warning}</p>
        <AtlasDisclosure title={dermatology.question} tone="guidance"><p className="break-words text-sm leading-7">{dermatology.answer}</p></AtlasDisclosure>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">{dermatology.limitation}</p>
      </section>}
      {respiratory&&<section data-testid="atlas-respiratory-counseling" className="min-w-0 space-y-2 rounded-xl border border-[var(--mano-border)] p-3">
        <h2 className="font-bold">پرسش متداول این فرآورده تنفسی</h2>
        <p className="rounded-lg border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-3 text-sm font-semibold leading-7 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">{respiratory.warning}</p>
        <AtlasDisclosure title={respiratory.question} tone="guidance"><p className="break-words text-sm leading-7">{respiratory.answer}</p></AtlasDisclosure>
        <p className="text-xs leading-6 text-[var(--mano-muted)]">{respiratory.limitation}</p>
      </section>}
      <AtlasDisclosure title="آموزش عمومی مصرف دارو" tone="guidance"><MedicationUseEducation /></AtlasDisclosure>
      </div>
    </>}
  </section>;
}





