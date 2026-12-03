import {useState} from 'react';
import {counselingRegistry,emptyCounselingDraft,emptySection,buildCounselingDraft,type CounselingSection} from '../domain/counselingReview.ts';
export function CounselingReviewDesk({productName=''}:{productName?:string}={}){
 return <CounselingDraftForm key={productName} productName={productName}/>;
}
function CounselingDraftForm({productName}:{productName:string}){
 const [draft,setDraft]=useState(()=>({...emptyCounselingDraft(),product:productName})),[confirmed,setConfirmed]=useState(false),[notice,setNotice]=useState('');
 const output=buildCounselingDraft(draft,confirmed);
 const cls='mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-white p-2 text-sm dark:border-[#264148] dark:bg-[#192F34]';
 function changeSection(id:string,patch:Partial<CounselingSection>){setDraft(d=>({...d,sections:{...d.sections,[id]:{...(d.sections[id]??emptySection()),...patch}}}));setConfirmed(false);setNotice('')}
 return <section data-testid="counseling-review-desk" className="space-y-3 border-t border-[#E5E0D5] py-4 dark:border-[#264148]">
 <h3 className="font-display-fa text-base font-extrabold">پرونده مشاوره اختصاصی فرآورده</h3>
 <p className="text-xs leading-6">مستندسازی عمومی یک فرآورده برای بازبینی مستقل، نه نسخه بیمار. اطلاعات شخصی کودک یا خانواده وارد نکنید. نامعلوم با عدم کاربرد متفاوت است. تغییر نام، شناسه بسته یا مرجع برچسب، مستندات بخش‌ها را پاک می‌کند تا اطلاعات نسخه قبلی منتقل نشود.</p>
 <details><summary className="min-h-[44px] cursor-pointer text-sm font-bold">تکمیل پرونده مستندات</summary>
 {([['product','نام دقیق فرآورده و سازنده'],['identity','شناسه بسته، شکل و غلظت'],['label','مرجع برچسب، نسخه و تاریخ']] as const).map(([id,title])=><label key={id} className="block text-xs">{title}<input value={draft[id]} maxLength={1000} className={cls} onChange={e=>{setDraft(d=>({...d,[id]:e.target.value,...(id==='product'?{identity:'',label:''}:id==='identity'?{label:''}:{}),sections:{}}));setConfirmed(false);setNotice('')}}/></label>)}
 {counselingRegistry.fields.map(f=>{const s=draft.sections[f.id]??emptySection();return <fieldset key={f.id} className="border-t border-[#E5E0D5] py-2 dark:border-[#264148]"><legend className="text-xs font-bold">{f.title}</legend><select aria-label={'وضعیت '+f.title} value={s.status} className={cls} onChange={e=>changeSection(f.id,{status:e.target.value as CounselingSection['status'],note:'',source:''})}><option value="unknown">نامعلوم</option><option value="documented">مستند اولیه</option><option value="not_applicable">عدم کاربرد گزارش‌شده</option></select>
 {s.status!=='unknown'&&<><label className="block text-xs">متن مستند یا دلیل عدم کاربرد<input value={s.note} maxLength={1000} className={cls} onChange={e=>changeSection(f.id,{note:e.target.value})}/></label><label className="block text-xs">مرجع دقیق، نسخه و بخش<input value={s.source} maxLength={1000} className={cls} onChange={e=>changeSection(f.id,{source:e.target.value})}/></label></>}
 </fieldset>})}
 <label className="flex items-start gap-2 text-xs leading-6"><input type="checkbox" checked={confirmed} onChange={e=>{setConfirmed(e.target.checked);setNotice('')}} className="mt-1 h-5 w-5 shrink-0"/>این اطلاعات صرفاً مستندسازی اولیه است و بررسی مستقل لازم دارد.</label>
 <button type="button" className="min-h-[44px] rounded-lg border px-3 text-xs" onClick={()=>{setDraft({...emptyCounselingDraft(),product:productName});setConfirmed(false);setNotice('')}}>پاک کردن پیش‌نویس</button>
 {!output?<p role="status" className="text-xs">هویت، مرجع، اطلاعات بخش‌های انتخاب‌شده و تأیید رونویسی لازم است.</p>:<><pre data-testid="counseling-review-draft" className="whitespace-pre-wrap break-words font-sans text-xs">{output}</pre><button type="button" className="min-h-[44px] rounded-lg border px-3 text-xs" onClick={async()=>{try{await navigator.clipboard.writeText(output);setNotice('پیش‌نویس کپی شد؛ تأیید ثبت نشد.')}catch{setNotice('متن را دستی انتخاب کنید.')}}}>کپی پیش‌نویس</button><p role="status" className="text-xs">{notice}</p></>}
 </details></section>;
}
