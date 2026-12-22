import {useState} from 'react';
import {compareSupplementLabels,emptySupplementLabel,REVIEW_NUTRIENTS,type LabelDraft} from '../domain/supplementCompareReview.ts';
const fmt=(n:number|null)=>n===null?'نامعلوم':String(Number(n.toPrecision(6)));
function LabelForm({title,draft,change}:{title:string;draft:LabelDraft;change:(d:LabelDraft)=>void}){
 const fields=[['product','نام دقیق و شناسه فرآورده'],['labelRef','مرجع برچسب / نسخه / تاریخ'],['servingMl','حجم مبنای جدول ترکیبات (mL)'],['packMl','حجم کل بسته (mL، اختیاری)'],['priceToman','قیمت همان بسته (تومان، اختیاری)']] as const;
 const cls='my-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2 text-xs dark:bg-[var(--mano-surface-soft)]';
 return <fieldset className="space-y-2 border border-[var(--mano-border)] rounded-xl p-3"><legend className="font-bold text-xs">{title}</legend>
 {fields.map(([id,label])=><label key={id} className="block text-xs">{label}<input value={draft[id]} maxLength={150} inputMode={id==='product'||id==='labelRef'?'text':'decimal'} onChange={e=>change({...draft,[id]:e.target.value,confirmed:false})} className={cls}/></label>)}
 {REVIEW_NUTRIENTS.map(([id,label])=><label key={id} className="block text-xs">{label} در حجم مبنا<input value={draft.amounts[id]} maxLength={30} inputMode="decimal" placeholder="خالی = نامعلوم" onChange={e=>change({...draft,amounts:{...draft.amounts,[id]:e.target.value},confirmed:false})} className={cls}/></label>)}
 <label className="flex items-start gap-2 text-xs leading-6"><input type="checkbox" checked={draft.confirmed} onChange={e=>change({...draft,confirmed:e.target.checked})}/>اعداد و واحدها را از برچسب همین محصول ثبت کرده‌ام؛ نه تأیید مصرف.</label>
 </fieldset>;
}
export function SupplementCompareDesk(){
 const [a,setA]=useState(emptySupplementLabel),[b,setB]=useState(emptySupplementLabel);
 const result=compareSupplementLabels(a,b);
 return <section data-testid="supplement-compare-review" className="space-y-3 border-t border-[var(--mano-border)] py-4">
 <h3 className="font-display-fa text-base font-extrabold">مقایسه برچسب مولتی‌ویتامین‌ها</h3>
 <p className="text-xs leading-6">بازبینی داروساز؛ دو برچسب واقعی را با واحد یکسان مقایسه کنید. آهن و زینک فقط المنتال؛ ویتامین A فقط RAE ثبت‌شده و D فقط IU. صفر فقط در صورت تصریح برچسب؛ خالی یعنی نامعلوم. اطلاعات بیمار وارد نکنید.</p>
 <details><summary className="min-h-[44px] cursor-pointer font-bold text-xs">ورود دو برچسب و مقایسه</summary>
 <div className="grid gap-3 md:grid-cols-2"><LabelForm title="فرآورده اول" draft={a} change={setA}/><LabelForm title="فرآورده دوم" draft={b} change={setB}/></div>
 {!result?<p role="status" className="text-xs py-2">نام، مرجع برچسب، حجم مبنا و تأیید ورود هر دو لازم است.</p>:<div role="status" className="space-y-2 text-xs leading-6 pt-3">
 <p className="font-bold">مقدار محاسباتی در هر ۱ mL (نه دوز مصرفی)</p>
 {result.rows.map(row=><div key={row.id} className="border-b border-[var(--mano-border)] pb-2"><p>{row.label}</p><p>اول: {fmt(row.left)} · دوم: {fmt(row.right)}</p><p>{row.overlap==='PRESENT'?'ماده در هر دو گزارش شده؛ نیازمند بررسی دریافت تجمعی':row.overlap==='UNKNOWN'?'هم‌پوشانی نامعلوم':'هم‌پوشانی در این دو داده مشاهده نشد؛ نه تأیید ایمنی'}</p></div>)}
 <p>قیمت محاسباتی هر mL (تومان): اول {fmt(result.leftPricePerMl)} · دوم {fmt(result.rightPricePerMl)}</p></div>}
 <p className="text-xs leading-6">قیمت بر واحد حجم، ارزش درمانی یا مناسب‌بودن برای سن نیست. مقدار بیشتر مزیت قطعی نیست. این مقایسه دریافت روزانه یا حدود ایمنی را تعیین نمی‌کند؛ داده‌ها محلی و بدون ثبت رسمی‌اند.</p>
 </details><p className="text-xs">منابع واحد و ترکیبات: <a className="underline" href="https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/" target="_blank" rel="noopener noreferrer">NIH آهن</a> · <a className="underline" href="https://ods.od.nih.gov/factsheets/Zinc-HealthProfessional/" target="_blank" rel="noopener noreferrer">NIH زینک</a> · <a className="underline" href="https://ods.od.nih.gov/factsheets/VitaminA-HealthProfessional/" target="_blank" rel="noopener noreferrer">NIH ویتامین A</a></p>
 </section>;
}
