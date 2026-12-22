import {useState} from 'react';
import {antibioticLabelRegistry,buildAntibioticLabelDraft,type AntibioticLabelDraft} from '../domain/antibioticLabelReview.ts';
export function AntibioticLabelDesk(){
 const [id,setId]=useState(''),[values,setValues]=useState<AntibioticLabelDraft>({}),[confirmed,setConfirmed]=useState(false),[notice,setNotice]=useState('');
 const drug=antibioticLabelRegistry.drugs.find(d=>d.id===id);
 const draft=buildAntibioticLabelDraft(id,values,confirmed);
 const cls='mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2 text-sm dark:bg-[var(--mano-surface-soft)]';
 return <section data-testid="antibiotic-label-desk" className="space-y-3 border-t border-[var(--mano-border)] py-4">
 <h3 className="font-display-fa text-base font-extrabold">تطبیق برچسب آنتی‌بیوتیک اطفال</h3>
 <p className="text-xs leading-6">فقط پیش‌نویس مستندات داروساز. حجم نهایی با حجم حلال افزودنی متفاوت است. هیچ عددی پیش‌فرض نیست؛ اطلاعات بیمار یا دستور نسخه شخصی وارد نکنید.</p>
 <details><summary className="min-h-[44px] cursor-pointer font-bold text-sm">باز کردن فرم فرآورده واقعی</summary>
 <label className="block text-xs font-bold">گروه دارو<select value={id} onChange={e=>{setId(e.target.value);setValues({});setConfirmed(false);setNotice('')}} className={cls}><option value="">انتخاب گروه</option>{antibioticLabelRegistry.drugs.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select></label>
 {drug&&<>
 <p className="text-xs">مواد مورد بررسی: {drug.ingredients.join('، ')}</p>
 {antibioticLabelRegistry.fields.filter(f=>f.id!=='strength2'||drug.ingredients.length===2).map(f=><label key={f.id} className="block text-xs py-1">{f.label}{f.id==='strength1'?' — '+drug.ingredients[0]:f.id==='strength2'?' — '+drug.ingredients[1]:''}<input data-testid={'antibiotic-label-'+f.id} maxLength={f.id==='waterMl'?30:1000} value={values[f.id]??''} inputMode={['strength1','strength2','basisMl','waterMl','finalMl'].includes(f.id)?'decimal':'text'} onChange={e=>{setValues(v=>({...v,[f.id]:e.target.value}));setConfirmed(false);setNotice('')}} className={cls}/></label>)}
 <label className="flex items-start gap-2 text-xs leading-6"><input type="checkbox" checked={confirmed} onChange={e=>{setConfirmed(e.target.checked);setNotice('')}} className="mt-1 h-5 w-5 shrink-0"/>اطلاعات از بروشور همین بسته رونویسی شده؛ هیچ تأیید بالینی ثبت نشده است.</label>
 {drug.sources.map((s,i)=><p key={s} className="text-xs"><a className="underline" href={s} target="_blank" rel="noopener noreferrer">نمونه مرجع خارجی {i+1}؛ برای تطبیق مستقل</a></p>)}
 {!draft?<p role="status" className="text-xs">فیلدهای لازم یا تأیید رونویسی کامل نیست؛ پیش‌نویس صادر نمی‌شود. حجم حلال در صورت نامعلوم بودن خالی بماند.</p>:<><pre className="whitespace-pre-wrap break-words font-sans text-xs" data-testid="antibiotic-label-draft">{draft}</pre><button type="button" className="min-h-[44px] rounded-lg border px-3 text-xs" onClick={async()=>{try{await navigator.clipboard.writeText(draft);setNotice('پیش‌نویس کپی شد؛ تأیید ثبت نشد.')}catch{setNotice('متن را دستی انتخاب کنید.')}}}>کپی پیش‌نویس</button><p role="status">{notice}</p></>}
 </>}
 </details></section>;
}
