import {useState} from 'react';
import {familyCareRegistry as reg,familyCareCategories,comparePrintedLabRange,labRangeLabel} from '../domain/familyCareIntake.ts';
const surface='space-y-3 rounded-[20px] border border-[#DCE5DD] bg-[#FAF8F3] p-4 text-[#143F3B] dark:border-[#264148] dark:bg-[#122226] dark:text-[#F6F4EE]';
const field='min-h-[44px] w-full rounded-xl border border-[#BFCFC7] bg-white px-3 text-sm dark:border-[#476260] dark:bg-[#192F34]';
export function ComplementaryFoodGuide(){
 return <details className={surface} data-testid="complementary-food-guide"><summary className="cursor-pointer font-bold">سرلاک و غذاهای کمکی</summary>{reg.foodGuide.map(x=><p key={x} className="text-sm leading-7">{x}</p>)}<a className="text-sm underline" href={reg.sources.feeding} target="_blank" rel="noreferrer">راهنمای WHO (۲۰۲۳)</a><p className="text-xs">نمونه‌های بازار ایران در میز مستندسازی داروساز هستند؛ انتخاب فرآورده یا تجویز خودکار انجام نمی‌شود.</p></details>;
}
export function LabRangeWorksheet(){
 const [name,setName]=useState(''),[value,setValue]=useState(''),[low,setLow]=useState(''),[high,setHigh]=useState(''),[unit,setUnit]=useState(''),[confirmed,setConfirmed]=useState(false),[critical,setCritical]=useState(false);
 const result=name.trim()&&!critical?comparePrintedLabRange(value,low,high,unit,confirmed):null;
 const inputs=[['نام آزمایش',name,setName],['نتیجه عددی',value,setValue],['حد پایین چاپ‌شده',low,setLow],['حد بالای چاپ‌شده',high,setHigh],['واحد مشترک نتیجه و محدوده',unit,setUnit]] as const;
 return <details className={surface} data-testid="child-lab-worksheet"><summary className="cursor-pointer font-bold">بررسی آزمایش کودک من — کاربرگ آموزشی</summary><p className="text-sm leading-7">فقط مقایسه عددی یک نتیجه با محدوده چاپ‌شده همان آزمایشگاه؛ تشخیص یا تفسیر بالینی نیست. محدوده باید مخصوص سن، شرایط و روش همان نمونه باشد. اطلاعات ذخیره یا ارسال نمی‌شوند؛ نام کودک و شناسه بیمار وارد نکنید.</p>
 <div className="grid gap-3 sm:grid-cols-2">{inputs.map(([label,val,set])=><label key={label} className="space-y-1 text-xs">{label}<input className={field} maxLength={label==='نام آزمایش'?80:40} value={val} onChange={e=>{set(e.target.value);setConfirmed(false);}}/></label>)}</div>
 <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>محدوده و واحد نتیجه دقیقاً از گزارش همان آزمایش و مناسب کودک رونویسی شده‌اند.</label>
 <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={critical} onChange={e=>{setCritical(e.target.checked);setConfirmed(false);}}/>آزمایشگاه نتیجه را بحرانی یا نیازمند تماس فوری اعلام کرده است.</label>
 {critical?<p role="alert" className="font-bold text-[#9E3526] dark:text-[#F49586]">طبق دستور فوری آزمایشگاه عمل کنید و برای تفسیر منتظر مانو نمانید.</p>:result?<p role="status" className="text-sm font-bold">{labRangeLabel[result]} — این وضعیت معادل سالم یا بیمار بودن کودک نیست.</p>:<p className="text-xs">نتیجه عددی تا تکمیل اطلاعات معتبر و تأیید شما نمایش داده نمی‌شود.</p>}
 <button type="button" className="min-h-[44px] rounded-xl border px-3 text-sm" onClick={()=>{setName('');setValue('');setLow('');setHigh('');setUnit('');setConfirmed(false);setCritical(false);}}>پاک کردن کاربرگ</button>
 <a href={reg.sources.lab} target="_blank" rel="noreferrer" className="block text-xs underline">راهنمای خواندن آزمایش — MedlinePlus</a></details>;
}
export function FamilyCareProductIntake(){
 const [category,setCategory]=useState('all');
 const products=reg.products.filter(p=>category==='all'||category===p.category);
 return <details className={surface}><summary className="cursor-pointer font-bold">فهرست تکمیلی فرآورده‌های ایران — صرفاً بازبینی</summary><p className="text-xs leading-6">شواهد فروشگاهی/دایرکتوری؛ موجودی، IRC، بسته، دوز، سن و تصویر تأیید نشده‌اند.</p><label className="block text-xs">گروه<select className={field} value={category} onChange={e=>setCategory(e.target.value)}><option value="all">همه</option>{Object.entries(familyCareCategories).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><div className="divide-y divide-[#DCE5DD]">{products.map(p=><div key={p.id} className="py-2"><strong className="text-sm">{p.name}</strong><p className="text-xs">{p.brand} · {familyCareCategories[p.category]} · نیازمند تطبیق برچسب</p><a className="text-xs underline" href={p.source} target="_blank" rel="noreferrer">مرجع اولیه</a>{p.photoReference?<p className="text-xs leading-6"><a className="underline" href={p.photoReference.page} target="_blank" rel="noreferrer">مرجع تصویر بسته‌بندی</a> · {p.photoReference.note}؛ فایل محلی دریافت نشده</p>:<p className="text-xs">عکس دقیق هنوز پیدا نشده است.</p>}</div>)}</div></details>;
}
