import {reportedBrandGroup,productStorageEvidence,catalogIdentityConflict,requiresPreparationStorageReview} from '../domain/catalogStorageBrandReview.ts';
import {readIdentityConflictKeys} from '../domain/identityConflictGate.ts';
import overlapRegistry from '../data/clinical-rules/ingredient-overlap-review.json';
import quantitativeComparison from '../data/clinical-rules/quantitative-comparison-review.json';
import quantitativeEvidence from '../data/clinical-rules/quantitative-evidence-display.json';
import {ApprovedPackagePhoto} from './ApprovedPackagePhoto.tsx';
import {PreservedPackshotEvidence,PrivateCompactPackshot} from './PreservedPackshotEvidence.tsx';
import {manufacturerEvidenceFor} from '../domain/familyCareIntake.ts';
import {CounselingReviewDesk} from './CounselingReviewDesk.tsx';
import {useState,useMemo} from 'react';
import {medicineTextGuideGroups,medicineTextGuideScope} from '../domain/medicineTextGuide.ts';
import {nonMedicineTextGuideKeys,nonMedicineTextGuideScope} from '../domain/nonMedicineTextGuide.ts';
import {ingredientReviewFor,ingredientSourceLinks} from '../domain/ingredientClinicalReview.ts';
import {internationalDossierFor} from '../domain/internationalClinicalDossiers.ts';
import {iranianStandardDosingMatch} from '../domain/iranianStandardDosingMatch.ts';
import {InlineIranianSyringeCalculator,CatalogHiddenOverlapPanel} from './IranianDosingAndOverlapPanels.tsx';
import {recallNotices,checkHistoricalRecall,recallLabels} from '../domain/recallReview.ts';
import {unifiedProductReview as data,validateUnifiedProductReview,searchUnifiedProducts,compareUnifiedProducts,sourceStatusLabels,reviewGapLabels,productEvidenceLinks,compactCatalogEntries,compactCardRepresentative,reportedBrandLabels,ownerCatalogVisibleProducts,isOwnerCatalogVisible,ownerCatalogDisplayProduct,ownerScopedClinicalCoverage,type UnifiedProduct} from '../domain/unifiedProductReview.ts';
const field='mano-input';
const missing='نامشخص — نیازمند تطبیق';
function RecallReview({productKey}:{productKey:string}){
 const [lot,setLot]=useState('');
 const notice=recallNotices.find(n=>n.productKey===productKey);
 if(!notice&&productKey!=='family:alfamino-400-recall-review')return null;
 const result=checkHistoricalRecall(productKey,lot);
 return <section className="space-y-2 rounded-[14px] border border-[var(--mano-gold-border)] p-3" aria-label="بازبینی فراخوان تاریخی">
 <h4 className="font-bold">بررسی سری ساخت — فراخوان تاریخی</h4>
 <p className="text-xs">تاریخ اطلاعیه: ۱ بهمن ۱۴۰۴ · داده ایستا؛ بررسی ابلاغیه جاری و بسته واقعی الزامی است.</p>
 <label className="block text-xs">شماره LOT روی بسته<input dir="ltr" className={field} maxLength={64} value={lot} onChange={e=>setLot(e.target.value)} autoComplete="off" spellCheck={false}/></label>
 <p role="status" className="text-sm font-medium">{recallLabels[result]}</p>
 {notice?.sources.map((s,i)=><p key={s}><a className="underline text-xs" href={s} target="_blank" rel="noopener noreferrer">بازنشر اطلاعیه {i+1}</a></p>)}
 </section>;
}
function IngredientReference({p}:{p:UnifiedProduct}){
 if(!['medicine','cough','supplement'].includes(p.group))return null;
 const r=ingredientReviewFor(p);
 if(!r){
  const dossier=import.meta.env.VITE_MANO_CATALOG_REVIEW==='true'?internationalDossierFor(p):null;
  if(dossier){
   return <details className="space-y-2 border-t border-[var(--mano-border)] py-3" data-testid="international-clinical-dossier">
   <summary className="cursor-pointer font-bold">پیش‌نویس پرونده علمی — بازبینی داخلی داروساز</summary>
   <p className="rounded-lg border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--mano-gold-ink)]">منابع و برچسب ایران هنوز تأیید نهایی نشده‌اند؛ این پیش‌نویس دستور مصرف، توصیه درمان یا مجوز محاسبه دوز نیست.</p>
   <p className="font-bold">{dossier.classNameFa}</p>
   <p className="text-xs leading-6">{dossier.scopeFa}</p>
   <p className="text-xs font-semibold text-[var(--mano-danger)]">محدودیت سنی: {dossier.ageRestrictionFa}</p>
   <h5 className="font-bold text-xs">هشدارهای پیشنهادی برای بازبینی</h5>
   <ul className="list-disc space-y-1 ps-5 text-xs leading-6">{dossier.warningsFa.map(w=><li key={w}>{w}</li>)}</ul>
   <h5 className="font-bold text-xs">تداخلات مهم</h5>
   <ul className="list-disc space-y-1 ps-5 text-xs leading-6">{dossier.interactionsFa.map(w=><li key={w}>{w}</li>)}</ul>
   <p className="text-xs leading-6">{dossier.administrationFa}</p>
   <section aria-label="منابع پیشنهادی؛ نیازمند اعتبارسنجی مستقل" className="space-y-1" data-testid="international-dossier-sources">
   <h5 className="font-bold text-xs">منابع پیشنهادی؛ نیازمند اعتبارسنجی مستقل</h5>
   {dossier.sources.map((src,i)=><p key={src.url}><a className="underline break-all text-xs" href={src.url} target="_blank" rel="noopener noreferrer" dir="ltr">{i+1}. [{src.authority}] {src.title} — {src.url}</a></p>)}
   </section>
   </details>;
  }
  return <p className="text-xs border-t py-2" data-testid="ingredient-reference-unavailable">مرجع علمی اختصاصی این فرآورده هنوز متصل یا قابل نمایش نیست؛ هویت، تعارض منابع و برچسب نیازمند بررسی داروساز است.</p>;
 }
 return <details className="space-y-2 border-t border-[var(--mano-border)] py-3" data-testid="ingredient-reference-review">
 <summary className="cursor-pointer font-bold">مرجع علمی مادهٔ مؤثره — پیش‌نویس بازبینی</summary>
 <p className="text-xs">مرجع بین‌المللی مادهٔ مؤثره؛ نه برچسب ایرانی، نه دستور مصرف یا تأیید بالینی.</p>
 {!p.reportedIdentity?.strength&&<p className="text-xs font-bold" data-testid="ingredient-strength-unverified">غلظت یا قدرت دقیق این فرآورده مشخص نیست؛ از این مرجع برای محاسبهٔ مقدار مصرف استفاده نشود.</p>}
 <p>{r.className}</p><p>{r.scope}</p>
 <h5 className="font-bold">هشدارهای منتخب</h5><ul className="list-disc ps-5">{r.warnings.map(w=><li key={w}>{w}</li>)}</ul>
 <h5 className="font-bold">تداخلات منتخب</h5><ul className="list-disc ps-5">{r.interactions.map(w=><li key={w}>{w}</li>)}</ul>
 <p>{r.administration}</p><p className="text-xs">دوزینگ، حداقل سن، تنظیم کلیوی و کبدی، و شناسنامه برچسب ایران هنوز تأیید نشده‌اند.</p>
 <section aria-label="منابع علمی برای بازبینی" className="space-y-1" data-testid="ingredient-source-links">
 <h5 className="font-bold">منابع علمی — در انتظار تأیید نهایی</h5>
 {ingredientSourceLinks(r.source,r.sourceSection).map((url,i)=><p key={url}><a className="underline break-all text-xs" href={url} target="_blank" rel="noopener noreferrer" dir="ltr">{i+1}. {new URL(url).hostname} — {url}</a></p>)}
 <details className="text-xs"><summary className="cursor-pointer">جزئیات و بخش‌های منابع</summary><p dir="auto" className="break-words">{r.sourceSection}</p></details>
 </section>
 </details>;
}
const compositionScopeLabels:Record<string,string>={
 source_reported_not_verified:'گزارش منبع؛ برچسب تأیید نشده',
 pictured_carton_transcription:'رونویسی بسته تصویری؛ صرفاً همان نمونه',
 historical_study_not_current_label:'مطالعه تاریخی؛ نه برچسب فعلی',
 foreign_market_not_local_label:'فرمول بازار خارجی؛ نه برچسب ایران'
};
function QuantitativeEvidenceReview({productKey}:{productKey:string}){
 const valid=quantitativeEvidence.schemaVersion===1&&quantitativeEvidence.mode==='quantitative_evidence_display_review_only';
 if(!valid)return <p role="status">رجیستر کمی معتبر نیست؛ نمایش متوقف شد.</p>;
 const records=quantitativeEvidence.rows.filter(r=>r.productKey===productKey);
 if(!records.length)return null;
 const safe=records.every(r=>r.clinicalApproved===false&&r.labelVerified===false&&r.eligibleForDoseCalculation===false&&r.dose===null&&Object.hasOwn(compositionScopeLabels,r.scope)&&r.entries.length>0&&r.entries.every(e=>[e.component,e.componentFa,e.valueText,e.basisText].every(v=>typeof v==='string'&&v.trim().length>0))&&/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/|$)/i.test(r.sourceUrl));
 if(!safe)return <p role="status">شواهد کمی این فرآورده معتبر نیست؛ نمایش متوقف شد.</p>;
 return <details className="space-y-3 border-t border-[var(--mano-border)] py-3" data-testid="quantitative-evidence-review">
 <summary className="cursor-pointer font-bold">ترکیبات کمی گزارش‌شده — بازبینی داروساز ({records.length})</summary>
 <p className="text-xs font-bold">فقط بازبینی منابع؛ نه دوز، نه غلظت تأییدشده و نه مبنای جایگزینی. مقادیر منابع جداگانه‌اند؛ مبنای نامشخص یا متعارض را تبدیل نکنید.</p>
 {records.map((r,i)=><section key={r.id} className="space-y-2 border-t border-[var(--mano-border)] py-2" data-testid="quantitative-source">
 <h5 className="font-bold text-sm">منبع {i+1} · {compositionScopeLabels[r.scope]}</h5>
 <table className="w-full table-fixed text-start text-xs leading-6">
 <thead><tr>{['ترکیب / نام منبع','مقدار گزارش‌شده','مبنای مقدار'].map(label=><th key={label} scope="col" className="p-1 text-start">{label}</th>)}</tr></thead>
 <tbody>{r.entries.map((e,j)=><tr key={j} className="border-b border-[var(--mano-border)]"><th scope="row" className="p-1 break-words text-start"><bdi>{e.componentFa}</bdi><p dir="ltr" className="text-xs font-normal break-words">{e.component}</p></th><td className="p-1 break-words"><bdi>{e.valueText}</bdi>{e.detail&&<p dir="ltr" className="break-all text-xs">شکل درج‌شده در برچسب: {e.detail}</p>}</td><td className="p-1 break-words"><bdi>{e.basisText}</bdi></td></tr>)}</tbody>
 </table>
 {r.notes.map((note,j)=><p key={j} dir="auto" className="text-xs break-words">{note}</p>)}
 <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline break-all text-xs" dir="ltr">{r.sourceUrl}</a>
 </section>)}
 </details>;
}
function ProductEvidence({p}:{p:UnifiedProduct}){
 const facts=manufacturerEvidenceFor(p.key);
 const related=ownerCatalogVisibleProducts(reportedBrandGroup(p));
 const representative=related[0]??p;
 const storage=productStorageEvidence(p.key);
 const conflict=catalogIdentityConflict(p.key);
 const standardDosing=p.clinicalApproved===true&&p.labelVerified===true?iranianStandardDosingMatch(p):null;
 return <div className="space-y-2 text-sm leading-6" data-testid={'unified-detail-'+p.key}>
 <h4 className="font-bold">{p.name}</h4>
 {conflict&&<section role="alert" data-testid="product-identity-conflict" className="space-y-1 rounded-[14px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-xs text-[var(--mano-danger-ink)] dark:text-[var(--mano-danger)]"><h5 className="font-bold">هشدار تعارض هویت، غلظت یا فرمولاسیون — تأیید نشده</h5><p className="leading-6">{conflict.reason}</p><p className="font-bold">تا تطبیق فیزیکی بسته ایران، مقایسه، جایگزینی و توصیه مصرف قفل است.</p>{conflict.sources.map((url,i)=><a key={url} className="block underline break-all" href={url} target="_blank" rel="noopener noreferrer">مرجع تعارض {i+1}</a>)}</section>}
 {standardDosing&&<section data-testid="iranian-standard-dosing-ready" className="space-y-1 rounded-[14px] border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-3 text-xs text-[var(--mano-ink)]"><h5 className="font-bold text-[var(--mano-primary)]">مرجع دوز استاندارد — کنترل بالینی و برچسب الزامی</h5><p className="font-semibold">{standardDosing.titleFa} · غلظت: {standardDosing.concentrationFa}</p><p className="leading-6">{standardDosing.dosingRuleFa}</p><p className="leading-6">فاصله مصرف: {standardDosing.intervalFa}</p><p className="leading-6">حد سنی: {standardDosing.ageLimitFa}</p><p className="leading-6 opacity-90">{standardDosing.safetyNoteFa}</p>{standardDosing.calibratedFormulation&&<InlineIranianSyringeCalculator formulation={standardDosing.calibratedFormulation}/>}</section>}
 <ApprovedPackagePhoto category={p.sourceCategory} productId={p.id} name={p.name} family={p.origin==='family'} identity={p.reportedIdentity}/>
  <PreservedPackshotEvidence productKey={p.key}/>
 {related.length>1&&<section className="space-y-1 text-xs" data-testid="related-reported-brands">
 <h5 className="font-bold">نماینده پیشنهادی گروه (در انتظار تطبیق عکس): {representative.name}</h5>
 <p>سایر نام‌های تجاری و شرکت‌های گزارش‌شده:</p>
 <ul>{related.slice(1).map(q=><li key={q.key}>{q.name} · {q.company}</li>)}</ul>
 <p>فقط گروه‌بندی نمایشی؛ نه تأیید قابلیت جایگزینی یا شرایط نگهداری مشترک.</p>
 </section>}
 {['medicine','supplement','cough'].includes(p.group)&&<section className="space-y-1 border-t py-2 text-xs" data-testid="product-storage-review">
 <h5 className="font-bold">شرایط نگهداری اختصاصی فرآورده انتخاب‌شده</h5>
 {requiresPreparationStorageReview(p)&&<p className="font-medium" data-testid="exact-preparation-storage-review">پیش از آماده‌سازی یا تحویل، روش آماده‌سازی، مقدار آب (در صورت نیاز)، دما و مهلت مصرف یا دورریزی را از برچسب همین بسته و با داروساز تأیید کنید. یخچالی بودن را از نام ماده مؤثره نتیجه نگیرید.</p>}
 <p>پیش از باز کردن یا آماده‌سازی: {storage?.before??'هنوز از برچسب همین فرآورده تأیید نشده.'}</p>
 <p>پس از باز کردن یا آماده‌سازی: {storage?.after??'دما، نیاز به یخچال و مدت مصرف هنوز تأیید نشده‌اند.'}</p>
 <p>مهلت مصرف یا دورریزی: {storage?.discard??'نامعلوم؛ برچسب همین بسته بررسی شود.'}</p>
 {storage&&<><p>اطلاعات اولیه منبع؛ برچسب همین بسته در ایران هنوز تأیید نشده.</p>{storage.sources.map(url=><a key={url} className="block underline break-all" href={url} target="_blank" rel="noopener noreferrer">مرجع نگهداری</a>)}</>}
 <p>دستور نگهداری یک برند را به برند دیگر تعمیم ندهید.</p>
 </section>}
 <dl className="grid gap-1"><dt className="font-bold">نام تجاری یا شرکت درج‌شده در منبع</dt><dd>{p.company??missing}</dd><dt className="font-bold">مقدار بسته در منبع</dt><dd>{p.reportedIdentity?.pack??p.pack??missing}</dd>
 {p.reportedIdentity && Object.entries({active:'مادهٔ مؤثره',form:'شکل فرآورده',strength:'قدرت یا غلظت',manufacturer:'تولیدکننده',authorizationHolder:'صاحب پروانه'} as const).map(([key,label])=><div key={key}><dt className="font-bold">{label}</dt><dd><bdi>{p.reportedIdentity?.[key as keyof NonNullable<UnifiedProduct['reportedIdentity']>]??missing}</bdi></dd></div>)}<dt className="font-bold">ترکیبات اولیه منبع (ناقص)</dt><dd>{p.ingredients.length?p.ingredients.join('، '):missing}</dd><dt className="font-bold">وضعیت شواهد</dt><dd>{sourceStatusLabels[p.sourceStatus]}</dd><dt className="font-bold">سن، دوز و برچسب</dt><dd>{standardDosing?'مرجع دوز استاندارد؛ تطبیق شرایط فردی کودک الزامی است':missing}</dd><dt className="font-bold">عکس</dt><dd>{p.photoReference?'مرجع اولیه؛ فایل و مجوز انتشار تأیید نشده':'مرجع عکس ثبت نشده در این رجیستر'}</dd></dl>
 {p.note&&<p>{p.note}</p>}
 {productEvidenceLinks(p.sources,p.photoReference,facts?.source).map(link=><p key={link.url}><a className="underline break-all" href={link.url} target="_blank" rel="noopener noreferrer">{link.roles.join(" · ")}</a></p>)}
 {p.duplicateCandidates.length>0&&<p className="font-bold">نام/شناسه مشابه: {p.duplicateCandidates.join('، ')}؛ ادغام نشده</p>}
 <p className="text-xs">موجودی نامعلوم · بدون تأیید بالینی · بدون مجوز عکس</p>
 {facts&&<section aria-label="مشخصات اعلام‌شده سازنده" className="space-y-1 border-t py-2">
 <h5 className="font-bold">مشخصات اعلام‌شده سازنده · در انتظار تأیید داروساز</h5>
 {facts.stageFromCompletedMonths!==null&&<p>مرحلهٔ غذایی از پایان {facts.stageFromCompletedMonths.toLocaleString('fa-IR')} ماهگی</p>}
 {facts.basis&&<><p>مقدار ترکیبات در <bdi>{facts.basis.value} {facts.basis.unit}</bdi></p>
 <ul>{facts.amounts.map(a=><li key={a.ingredient}>{a.ingredient} <bdi>{a.value} {a.unit}</bdi></li>)}</ul></>}
 <p>{facts.note}</p><p className="text-xs">تاریخ بررسی سازنده: {facts.checkedOn}</p>
 </section>}
 <RecallReview productKey={p.key}/>
 <QuantitativeEvidenceReview productKey={p.key}/>
 <IngredientReference p={p}/>
 <CounselingReviewDesk productName={p.name}/>
 </div>;
}
function QuantitativeComparison({pair}:{pair:UnifiedProduct[]}){
 const valid=quantitativeComparison.schemaVersion===1&&quantitativeComparison.mode==='exact_reported_quantity_comparison_review_only'&&quantitativeEvidence.schemaVersion===1&&quantitativeEvidence.mode==='quantitative_evidence_display_review_only';
 if(!valid||pair.length!==2)return null;
 const matches=quantitativeComparison.pairs.filter(p=>(p.leftKey===pair[0].key&&p.rightKey===pair[1].key)||(p.leftKey===pair[1].key&&p.rightKey===pair[0].key));
 const safe=(r:typeof quantitativeEvidence.rows[number])=>r.clinicalApproved===false&&r.labelVerified===false&&r.eligibleForDoseCalculation===false&&r.dose===null&&['source_reported_not_verified','pictured_carton_transcription'].includes(r.scope)&&/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/|$)/i.test(r.sourceUrl);
 const unit=(v:string)=>v.match(/^\d+(?:\.\d+)? (mg|mcg|IU|mcg RE|mg NE|mg alpha-TE)$/)?.[1];
 const sections=matches.flatMap(m=>{
  const l=quantitativeEvidence.rows.find(r=>r.id===m.leftId&&r.productKey===m.leftKey);
  const r=quantitativeEvidence.rows.find(r=>r.id===m.rightId&&r.productKey===m.rightKey);
  if(!l||!r||!safe(l)||!safe(r)||l.scope!==r.scope)return [];
  const reverse=l.productKey!==pair[0].key;
  const entries=m.matches.flatMap(x=>{
   const a=l.entries[x.leftEntry],b=r.entries[x.rightEntry];
   if(!a||!b||a.component!==b.component||!quantitativeComparison.allowedComponents.includes(a.component)||a.detail!==null||b.detail!==null||!/^\d+(?:\.\d+)? mL$/.test(a.basisText)||a.basisText!==b.basisText||!unit(a.valueText)||unit(a.valueText)!==unit(b.valueText))return [];
   return [{name:a.componentFa,term:a.component,basis:a.basisText,values:reverse?[b.valueText,a.valueText]:[a.valueText,b.valueText]}];
  });
  return entries.length?[{id:l.id+'-'+r.id,entries,sources:reverse?[r,l]:[l,r]}]:[];
 });
 const hasEvidence=pair.some(p=>quantitativeEvidence.rows.some(r=>r.productKey===p.key));
 if(!hasEvidence)return null;
 return <section className="space-y-2 border-t py-2" aria-label="مقایسه کمی منابع" data-testid="quantitative-comparison-review">
 <h5 className="font-bold">مقایسه مقادیر گزارش‌شده</h5>
 <p className="text-xs">فقط نام ثبت‌شده، واحد و حجم مبنای یکسان. شکل شیمیایی و برچسب ممکن است متفاوت باشد؛ این جدول معادل بودن، دوز، برتری یا جایگزینی را نشان نمی‌دهد. مقادیر محاسبه یا تبدیل نشده‌اند.</p>
 {!sections.length&&<p className="text-xs">جفت داده کمی قابل کنارهم‌گذاری با معیارهای فعلی وجود ندارد؛ جدول منابع هر محصول را جداگانه بررسی کنید.</p>}
 {sections.map((s,i)=><details key={s.id} className="border-t py-2"><summary className="cursor-pointer">جفت منبع {i+1} · {compositionScopeLabels[s.sources[0].scope]}</summary>
 <table className="w-full table-fixed text-start text-xs leading-6"><thead><tr><th scope="col">ترکیب و مبنا</th>{pair.map(p=><th key={p.key} scope="col" className="break-words">{p.name}</th>)}</tr></thead>
 <tbody>{s.entries.map((e,j)=><tr key={j} className="border-b"><th scope="row" className="text-start break-words">{e.name}<p dir="ltr">{e.term} · {e.basis}</p></th>{e.values.map((v,k)=><td key={k} className="break-words"><bdi>{v}</bdi></td>)}</tr>)}</tbody></table>
 {s.sources.map((r,j)=><div key={r.id} className="text-xs"><p>{pair[j].name}</p><a className="underline break-all" href={r.sourceUrl} target="_blank" rel="noopener noreferrer" dir="ltr">{r.sourceUrl}</a>{r.notes.map((n,k)=><p key={k} dir="auto">{n}</p>)}</div>)}
 </details>)}
 </section>;
}
function EvidenceComparison({pair}:{pair:UnifiedProduct[]}) {
 const rows: [string, (p:UnifiedProduct)=>string|null|undefined][] = [
  ['مادهٔ مؤثره', p=>p.reportedIdentity?.active],
  ['قدرت یا غلظت', p=>p.reportedIdentity?.strength],
  ['شکل فرآورده', p=>p.reportedIdentity?.form],
  ['مقدار بسته', p=>p.reportedIdentity?.pack??p.pack],
  ['برند یا شرکت منبع', p=>p.company],
  ['تولیدکننده', p=>p.reportedIdentity?.manufacturer],
  ['صاحب پروانه', p=>p.reportedIdentity?.authorizationHolder],
  ['ترکیبات ثبت‌شده', p=>p.ingredients.join('، ')],
  ['وضعیت شواهد', p=>sourceStatusLabels[p.sourceStatus]],
 ];
 return <section aria-label="مقایسه مستندات" className="space-y-2" data-testid="product-comparison">
  <table className="w-full table-fixed border-collapse text-start text-xs leading-6">
   <caption className="pb-2 text-start font-bold text-base">مقایسه مشخصات گزارش‌شده</caption>
   <thead><tr className="bg-[var(--mano-primary-soft)]"><th scope="col" className="w-1/4 p-2 text-start">مشخصه</th>
    {pair.map(p=><th key={p.key} scope="col" className="break-words p-2 text-start"><span title={p.name}>{p.name.split(/ — |،/)[0]}</span></th>)}</tr></thead>
   <tbody>{rows.filter(([,get])=>pair.some(p=>get(p))).map(([label,get])=><tr key={label} className="border-b border-[var(--mano-border)]">
    <th scope="row" className="p-2 text-start">{label}</th>
    {pair.map(p=><td className="break-words p-2 align-top" key={p.key}><bdi>{get(p)||'نامشخص'}</bdi></td>)}
   </tr>)}</tbody>
  </table>
  <p className="text-xs leading-6">تطبیق هویت و برچسب هر دو بسته در انتظار بررسی داروساز است. IRC و GTIN اختیاری‌اند. این مقایسه مبنای جایگزینی دارو یا شیرخشک نیست.</p>
 <QuantitativeComparison pair={pair}/>
 </section>;
}
function IngredientOverlapReview({keys}:{keys:string[]}){
 if(keys.length!==2||keys[0]===keys[1])return null;
 const products=keys.map(key=>data.items.find(p=>p.key===key));
 if(products.some(p=>!p||!['medicine','supplement','cough'].includes(p.group)))return null;
 const labels:Record<string,string>=overlapRegistry.labels;
 const selectedRows=keys.map(key=>overlapRegistry.rows.filter(r=>r.productKey===key));
 if(overlapRegistry.schemaVersion!==1||overlapRegistry.mode!=='selected_product_overlap_review_only'||selectedRows.some(rows=>rows.length>1||rows.some(r=>r.clinicalApproved!==false||r.labelVerified!==false||r.dose!==null||!r.markers.length||new Set(r.markers).size!==r.markers.length||r.markers.some(m=>!Object.hasOwn(labels,m)))))return <p role="status">رجیستر هم‌پوشانی معتبر نیست.</p>;
 const records=selectedRows.map(rows=>rows[0]);
 const shared=(records[0]?.markers??[]).filter(m=>records[1]?.markers.includes(m));
 const missing=products.filter((_,i)=>!records[i]).map(p=>p?.name);
 return <section className="space-y-2 border-t py-2" data-testid="ingredient-overlap-review">
 <h5 className="font-bold">بازبینی محدود مواد مشترک</h5>
 <p className="text-xs">{products.map(p=>p?.name).join(' / ')}</p>
 {missing.length>0&&<p role="status" className="font-bold">پوشش داده ناکافی: {missing.join('، ')}؛ نتیجه منفی قابل تفسیر نیست.</p>}
 {shared.length?<p role="status" className="font-bold">ماده مشترک گزارش‌شده: {shared.map(m=>labels[m]).join('، ')}؛ ترکیبات و مصرف هم‌زمان بررسی شود.</p>:missing.length===0?<p role="status">در داده محدود موجود، هم‌پوشانی شناسایی نشد؛ این نتیجه به معنای نبود ماده مشترک یا ایمن بودن مصرف هم‌زمان نیست.</p>:null}
 <p className="text-xs">فقط ۱۱ نشانگر منتخب از هویت گزارش‌شده و بسته تصویری؛ مقادیر و برچسب تأیید نشده‌اند. همه داروها، مکمل‌ها و منابع غذایی بررسی نشده‌اند. نه بررسی کامل تداخل و نه محاسبه دوز تجمعی.</p>
 </section>;
}
export function UnifiedProductReviewDesk(){
 const [query,setQuery]=useState(''),[group,setGroup]=useState('all'),[status,setStatus]=useState('all'),[photo,setPhoto]=useState('all'),[gap,setGap]=useState('all'),[page,setPage]=useState(0),[selected,setSelected]=useState<string[]>([]),[detail,setDetail]=useState('');
 const [formulationView,setFormulationView]=useState(true);
 const [textGuide,setTextGuide]=useState<'all'|'medicine'|'other'>('all');
 const guideAvailable=import.meta.env.VITE_MANO_CATALOG_REVIEW==='true';
 const guideActive=guideAvailable&&textGuide!=='all';
 const valid=useMemo(()=>validateUnifiedProductReview(),[]);
 const clinicalCoverage=useMemo(()=>ownerScopedClinicalCoverage(),[]);
 const results=useMemo(()=>{const rows=ownerCatalogVisibleProducts(searchUnifiedProducts(query,group,status,photo,gap));return !guideActive?rows:textGuide==='medicine'?medicineTextGuideScope(rows):nonMedicineTextGuideScope(rows);},[query,group,status,photo,gap,guideActive,textGuide]);
 const identityRegistryReady=useMemo(()=>readIdentityConflictKeys(data.items)!==null,[]);
 const conflictSelection=!identityRegistryReady||selected.some(k=>!isOwnerCatalogVisible(k)||!!catalogIdentityConflict(k)||data.items.find(p=>p.key===k)?.sourceStatus==='conflict');
 const pair=useMemo(()=>{if(conflictSelection)return null;const p=compareUnifiedProducts(selected);return p?p.map(ownerCatalogDisplayProduct):null;},[selected,conflictSelection]);
 const reset=()=>{setPage(0);setDetail('');};
 const selectGuide=(next:'all'|'medicine'|'other')=>{setTextGuide(next);setQuery('');setGroup('all');setStatus('all');setPhoto('all');setGap('all');setSelected([]);reset();};
 const current=results.slice(page*12,page*12+12);
 const exactLookup=results.some(p=>p.id.toLowerCase()===query.trim().toLowerCase());
 const compactVisible=!guideActive&&formulationView&&identityRegistryReady&&!exactLookup;
 const choice=(p:UnifiedProduct)=><label className="flex min-h-[44px] items-center gap-2 text-xs"><input type="checkbox" checked={selected.includes(p.key)} disabled={!identityRegistryReady||p.sourceStatus==='conflict'||!!catalogIdentityConflict(p.key)||(selected.length>=2&&!selected.includes(p.key))} onChange={e=>setSelected(s=>e.target.checked?[...s,p.key]:s.filter(k=>k!==p.key))}/>انتخاب برای بازبینی هم‌پوشانی / مقایسه مستندات</label>;
 const formulations=useMemo(()=>compactCatalogEntries(results,new Set(results.filter(p=>catalogIdentityConflict(p.key)).map(p=>p.key))),[results]);
 return <details className="mano-card space-y-4 p-4" data-testid="unified-product-review">
 <summary className="cursor-pointer font-bold">بانک یکپارچه فرآورده‌های ایران — بازبینی داروساز</summary>
 {!valid?<p role="alert">تطبیق دو رجیستر ناموفق است؛ نمایش متوقف شد.</p>:<>
 {guideAvailable&&<div className="space-y-2 rounded-[14px] border border-[var(--mano-border)] p-3" data-testid="medicine-text-guide">
  <div className="flex flex-wrap gap-2">
   <button type="button" aria-pressed={textGuide==='medicine'} className="mano-btn-outline" onClick={()=>selectGuide(textGuide==='medicine'?'all':'medicine')}>راهنمای نوشتاری داروها و سرفه</button>
   <button type="button" aria-pressed={textGuide==='other'} className="mano-btn-outline" data-testid="nonmedicine-text-guide-toggle" onClick={()=>selectGuide(textGuide==='other'?'all':'other')}>مکمل، تغذیه و مراقبت</button>
   {guideActive&&<button type="button" className="mano-btn-outline" onClick={()=>selectGuide('all')}>بازگشت به بانک کامل</button>}
  </div>
  {guideActive&&<p className="text-xs leading-6" data-testid="text-guide-scope-note">{textGuide==='medicine'?medicineTextGuideGroups.length.toLocaleString('fa-IR')+' گروه':nonMedicineTextGuideKeys.length.toLocaleString('fa-IR')+' رکورد'} در فهرست بازبینی اولیه؛ اطلاعات از بانک فعلی خوانده می‌شود. تصاویر فقط راهنمای شناخت بسته‌اند؛ نبود تصویر دلیل هشدار یا برتری برند نیست. هیچ تأیید بالینی جدیدی صادر نمی‌شود.</p>}
 </div>}
 <p className="text-sm leading-6">{ownerCatalogVisibleProducts(data.items).length.toLocaleString('fa-IR')} رکورد نمایشی، نه محصول یکتای تأییدشده. هویت و اطلاعات علمی همچنان نیازمند بررسی است.</p>
 {clinicalCoverage&&<p className="text-xs leading-6" data-testid="owner-scoped-clinical-coverage">دامنه نمایشی دارو، مکمل و سرفه: {clinicalCoverage.linked.toLocaleString('fa-IR')} از {clinicalCoverage.eligible.toLocaleString('fa-IR')} رکورد دارای اتصال علمی؛ {clinicalCoverage.pending.toLocaleString('fa-IR')} در صف تکمیل اتصال. {clinicalCoverage.excludedRecords.toLocaleString('fa-IR')} رکورد خارج از نمایش، در سوابق منبع حفظ شده‌اند. اتصال علمی به معنی تأیید بالینی نیست.</p>}
 <div className="grid gap-2 sm:grid-cols-2"><label className="text-xs">جست‌وجو<input className={field} maxLength={100} placeholder="نام، ترکیب، غلظت، شرکت" value={query} onChange={e=>{setQuery(e.target.value);reset();}}/></label><label className="text-xs">گروه<select className={field} value={group} onChange={e=>{setGroup(e.target.value);reset();}}><option value="all">همه</option>{Object.entries(data.groups).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label className="text-xs">شواهد<select className={field} value={status} onChange={e=>{setStatus(e.target.value);reset();}}><option value="all">همه</option>{Object.entries(sourceStatusLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label className="text-xs">مرجع عکس<select className={field} value={photo} onChange={e=>{setPhoto(e.target.value);reset();}}><option value="all">همه</option><option value="linked">مرجع ثبت‌شده</option><option value="missing">بدون مرجع ثبت‌شده</option></select></label><label className="text-xs">صف بازبینی<select className={field} value={gap} onChange={e=>{setGap(e.target.value);reset();}}>{Object.entries(reviewGapLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
 <p className="text-xs leading-6">صف بازبینی فقط نواقص داده را مشخص می‌کند؛ ثبت نام تجاری یا شرکت معادل تأیید تولیدکننده نیست. IRC و GTIN اختیاری‌اند؛ برای هر محصول یک عکس واقعی کافی است. عکس نمایندهٔ دارو فقط با تطابق ماده، شکل و غلظت و عنوان صریح نماینده قابل استفاده است.</p>
 {!identityRegistryReady&&<p role="alert">رجیستر تعارض هویت در دسترس یا معتبر نیست؛ گروه‌بندی، مقایسه و هم‌پوشانی متوقف شده‌اند.</p>}
 <button type="button" className="mano-btn-outline" disabled={guideActive||!identityRegistryReady||exactLookup} aria-pressed={compactVisible} onClick={()=>{setFormulationView(v=>!v);setSelected([]);reset();}}>{compactVisible?'نمای کامل رکوردهای منبع':'نمای فشرده همه دسته‌ها'}</button>
 {selected.length>0&&<div className="space-y-1 text-xs"><p>انتخاب فعلی: {selected.map(k=>ownerCatalogVisibleProducts(data.items).find(p=>p.key===k)?.name??k).join(' / ')}</p><button type="button" className="min-h-[44px] underline" onClick={()=>setSelected([])}>پاک کردن انتخاب</button></div>}
 {conflictSelection?<p role="alert">مقایسه و هم‌پوشانی متوقف شد: تعارض هویت فرآورده باید رفع شود.</p>:<><IngredientOverlapReview keys={selected}/><CatalogHiddenOverlapPanel products={selected.map(k=>data.items.find(p=>p.key===k)).filter((p):p is UnifiedProduct=>Boolean(p))}/></>}
 {selected.length===2 && !conflictSelection && (pair?<EvidenceComparison pair={pair}/>:<p role="status">مقایسه مجاز نیست: شیرخشک و غذای ویژه پزشکی تا بررسی بالینی فقط جداگانه نمایش داده می‌شوند؛ برای دارو نیز دسته، ماده مؤثره و شکل لازم باید مطابق باشد.</p>)}
 {compactVisible?<section className="space-y-3" data-testid="medicine-formulation-review"><p className="text-xs">{formulations.length.toLocaleString('fa-IR')} کارت در فیلتر فعلی؛ داروها گروه‌بندی شده‌اند؛ رکوردهای تکراریِ تطبیق‌یافته یک کارت دارند. فقط برای بازبینی.</p>{formulations.length===0&&<p role="status">رکوردی با این فیلترها پیدا نشد.</p>}
 {formulations.slice(page*12,page*12+12).map(entry=>{
 if(entry.kind==='individual'){const p=entry.product;return <article key={entry.key} className="border-b py-3 space-y-2"><button type="button" className="w-full text-right font-bold min-h-[44px]" aria-expanded={detail===p.key} onClick={()=>setDetail(detail===p.key?'':p.key)}>{p.name}</button><p className="text-xs">{sourceStatusLabels[p.sourceStatus]}</p>{identityRegistryReady&&p.sourceStatus!=='conflict'&&!catalogIdentityConflict(p.key)&&<PrivateCompactPackshot members={[p]} quiet/>}{choice(p)}{detail===p.key&&<ProductEvidence key={p.key} p={p}/>} {entry.members.length>1&&<div data-testid="compact-duplicate-source-records" className="space-y-2"><p className="text-xs">یک بسته نمایشی؛ رکوردهای منبع مستقل و تأیید علمی جداگانه محفوظ‌اند.</p>{entry.members.filter(m=>m.key!==p.key).map(m=><div key={m.key}><button type="button" className="min-h-[44px] text-right" aria-expanded={detail===m.key} onClick={()=>setDetail(detail===m.key?'':m.key)}>{m.name}</button>{choice(m)}{detail===m.key&&<ProductEvidence key={m.key} p={m}/>}</div>)}</div>}</article>;}
 const g=entry.card;const representative=compactCardRepresentative(entry);
 return <article key={entry.key} className="border-b py-3 space-y-2"><h4 className="font-bold">{g.title}</h4>{representative?<div className="flex items-start gap-2"><ApprovedPackagePhoto category={representative.sourceCategory} productId={representative.id} name={representative.name} family={representative.origin==='family'} identity={representative.reportedIdentity}/><p className="text-xs">مرجع بسته نماینده: <bdi>{representative.reportedIdentity?.strength}</bdi> · {representative.name}؛ نه تصویر تمام قدرت‌ها.</p></div>:<PrivateCompactPackshot members={g.strengths.flatMap(v=>v.members).filter(p=>p.sourceStatus!=='conflict'&&!catalogIdentityConflict(p.key))}/>} {g.strengths.map(v=><div key={v.key} className="text-xs"><p className="min-h-[32px]"><bdi>{v.strength}</bdi> — {reportedBrandLabels(v.members).join('، ')}</p>{v.members.map(p=><div key={p.key}><button type="button" className="min-h-[44px] text-right" aria-expanded={detail===p.key} onClick={()=>setDetail(detail===p.key?'':p.key)}>{p.name}</button>{choice(p)}{detail===p.key&&<ProductEvidence key={p.key} p={p}/>}</div>)}</div>)}{g.additionalStrengths.map(v=><p key={v.strength} className="text-xs"><bdi>{v.strength}</bdi> · {v.brand} — <a href={v.source} target="_blank" rel="noopener noreferrer">مرجع سازنده؛ هنوز رکورد مستقل مانو نیست</a></p>)}<p className="text-xs">قدرت‌ها و برندها هم‌ارز تلقی نمی‌شوند.</p></article>;
 })}
 <div className="flex gap-2"><button type="button" disabled={page===0} onClick={()=>setPage(p=>p-1)}>قبلی</button><button type="button" disabled={(page+1)*12>=formulations.length} onClick={()=>setPage(p=>p+1)}>بعدی</button></div></section>:<>
 <p role="status" className="text-xs">{results.length.toLocaleString('fa-IR')} نتیجه · منشأ تصاویر جداگانه مشخص است؛ نمایش تصویر به معنی تأیید علمی نیست</p>
 {results.length===0&&<p className="text-sm">رکوردی با این فیلترها پیدا نشد.</p>}
 <div className="divide-y divide-[var(--mano-border)]">{current.map(p=><article key={p.key} className="space-y-2 py-3"><button type="button" className="min-h-[44px] w-full text-right font-bold text-sm" aria-expanded={detail===p.key} onClick={()=>setDetail(detail===p.key?'':p.key)}>{p.name}</button><p className="text-xs">{sourceStatusLabels[p.sourceStatus]}{!guideActive&&<> · {p.photoReference?'مرجع عکس دارد':'بدون مرجع عکس'}</>}</p>{guideActive&&p.reportedIdentity&&<p className="text-sm leading-6">{p.reportedIdentity.active} · {p.reportedIdentity.form} · <bdi>{p.reportedIdentity.strength}</bdi></p>}<label className="flex min-h-[44px] items-center gap-2 text-xs"><input type="checkbox" checked={selected.includes(p.key)} disabled={!identityRegistryReady||p.sourceStatus==='conflict'||!!catalogIdentityConflict(p.key)||(selected.length>=2&&!selected.includes(p.key))} onChange={e=>setSelected(s=>e.target.checked?[...s,p.key]:s.filter(k=>k!==p.key))}/>انتخاب برای بازبینی هم‌پوشانی / مقایسه مستندات</label>{detail===p.key&&<ProductEvidence key={p.key} p={p}/>}</article>)}</div>
 <div className="flex flex-wrap gap-2"><button type="button" disabled={page===0} className="mano-btn-outline disabled:opacity-40" onClick={()=>setPage(p=>p-1)}>قبلی</button><button type="button" disabled={(page+1)*12>=results.length} className="mano-btn-outline disabled:opacity-40" onClick={()=>setPage(p=>p+1)}>بعدی</button><button type="button" className="mano-btn-outline" onClick={()=>setSelected([])}>پاک کردن انتخاب</button></div>
 </>}
 </>}
 </details>;
}
