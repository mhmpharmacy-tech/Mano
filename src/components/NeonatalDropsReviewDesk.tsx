import {useState} from 'react';
import {dropsReviewData,theoreticalDropCount} from '../domain/neonatalDropsReview.ts';
export function NeonatalDropsReviewDesk(){
 const d=dropsReviewData();
 const [v,setV]=useState({product:'',device:'',source:'',volumeMl:'',dropsPerMl:'',confirmed:false});
 const [selected,setSelected]=useState('');
 const entry=d?.entries.find(e=>e.id===selected);
 const count=theoreticalDropCount(v);
 const fields=[['product','نام و غلظت دقیق فرآورده'],['device','شناسه قطره‌چکان همان محصول'],['source','مرجع ضریب (نسخه برچسب یا مستند کالیبراسیون)'],['volumeMl','حجم ثبت‌شده (mL)'],['dropsPerMl','ضریب مستند قطره در هر mL']] as const;
 return <section data-testid="neonatal-drops-review-desk" className="space-y-3 border-t border-[var(--mano-border)] py-4">
 <h3 className="font-display-fa text-base font-extrabold">قطره‌های نوزاد | بازبینی علمی</h3>
 {!d?<p role="alert">رجیستر معتبر نیست.</p>:<>
 <p className="text-xs leading-6">فقط بازبینی داروساز؛ {d.entries.length} گروه منتخب، بدون تأیید مصرف</p>
 <label className="block text-xs font-bold">گروه ماده<select value={selected} onChange={e=>setSelected(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2 dark:bg-[var(--mano-surface-soft)]"><option value="">انتخاب</option>{d.entries.map(e=><option key={e.id} value={e.id}>{e.titleFa}</option>)}</select></label>
 {entry&&<div className="space-y-2 text-xs leading-6"><p className="font-bold">{entry.unitFa}</p><p>{entry.reviewFa}</p>{d.sources.filter(s=>entry.sourceIds.includes(s.id)).map(s=><p key={s.id}><a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.title}</a></p>)}</div>}
 <details><summary className="min-h-[44px] cursor-pointer font-bold text-xs">محاسبه نظری حجم و تعداد قطره (فقط مستندسازی)</summary>
 <p className="text-xs leading-6">ضریب عمومی وجود ندارد. فقط ضریب مستند همین فرآورده و همین وسیله را وارد کنید؛ این ابزار دستور مصرف نمی‌دهد. اطلاعات بیمار وارد نکنید.</p>
 {fields.map(([k,label])=><label key={k} className="block text-xs font-bold">{label}<input value={v[k]} maxLength={150} inputMode={k==='volumeMl'||k==='dropsPerMl'?'decimal':'text'} onChange={e=>setV(old=>({...old,[k]:e.target.value,confirmed:false}))} className="my-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2 dark:bg-[var(--mano-surface-soft)]"/></label>)}
 <label className="flex items-start gap-2 text-xs leading-6"><input type="checkbox" checked={v.confirmed} onChange={e=>setV(old=>({...old,confirmed:e.target.checked}))}/>ضریب را از مستند همین فرآورده و قطره‌چکان بررسی کرده‌ام؛ نه تأیید دوز.</label>
 <p role="status" className="text-xs leading-6">{count===null?'محاسبه ناممکن؛ اطلاعات و تأیید مستند لازم است.':'تعداد نظری: حدود '+Number(count.toPrecision(6))+' قطره؛ به تعداد قابل مصرف گرد نمی‌شود و مجوز مصرف نیست.'}</p>
 </details></>}
 </section>;
}
