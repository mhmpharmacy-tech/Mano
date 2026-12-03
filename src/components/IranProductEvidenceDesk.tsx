import {useState} from 'react';
import {readProductEvidence,filterProductEvidence,evidenceStatus,buildProductCounselingWorksheet} from '../domain/iranProductEvidence.ts';

export function IranProductEvidenceDesk(){
 const data=readProductEvidence();
 const [query,setQuery]=useState('');
 const [status,setStatus]=useState('RESEARCHED');
 const [selected,setSelected]=useState('');
 const results=data?filterProductEvidence(data.products,query,status):[];
 const item=results.find(p=>p.id===selected);
 const worksheet=item?buildProductCounselingWorksheet(item.id,data):null;
 const [copyNotice,setCopyNotice]=useState('');
 const cls='mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2 text-xs dark:bg-[var(--mano-surface-soft)]';
 return <section data-testid="iran-product-evidence-desk" className="space-y-3 border-t border-[var(--mano-border)] py-4">
 <h3 className="font-display-fa text-base font-extrabold">پرونده شواهد فرآورده‌های ایران</h3>
 {!data?<p role="alert">رجیستر معتبر نیست؛ بررسی متوقف است.</p>:<>
 <p className="text-xs leading-6">{data.products.length} نام ورودی · {data.products.filter(p=>p.status==='pending').length} بررسی نشده · {data.products.filter(p=>p.status==='conflict').length} تعارض · نسخه {data.revision}</p>
 <p className="text-xs leading-6">این پرونده‌ها فقط برای بازبینی هستند؛ نه تأیید مصرف، موجودی یا مجوز تصویر.</p>
 <details><summary className="min-h-[44px] cursor-pointer text-xs font-bold">مشاهده مستندات فرآورده</summary>
 <label className="block text-xs">وضعیت<select className={cls} value={status} onChange={e=>{setStatus(e.target.value);setSelected('')}}><option value="RESEARCHED">بررسی اولیه و تعارض</option><option value="ALL">همه</option>{Object.entries(evidenceStatus).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 <label className="block text-xs">نام یا شناسه<input className={cls} maxLength={100} value={query} onChange={e=>{setQuery(e.target.value);setSelected('')}}/></label>
 <label className="block text-xs">نتایج ({results.length})<select className={cls} value={selected} onChange={e=>{setSelected(e.target.value);setCopyNotice('')}}><option value="">انتخاب پرونده</option>{results.map(p=><option key={p.id} value={p.id}>{p.nameFa}</option>)}</select></label>
 {results.length===0&&<p className="text-xs">نتیجه‌ای در این فهرست نیست؛ نه نشانه عدم موجودی در بازار.</p>}
 {item&&<div className="space-y-2 rounded-xl bg-[var(--mano-surface-soft)] p-3 text-xs leading-6">
 <p className="font-bold">{item.nameFa}</p><p>{evidenceStatus[item.status]}</p>
 <p>شناسه داخلی: {item.id}</p><p>سازنده: {item.manufacturer??'نامعلوم'} · کد سازنده: {item.manufacturerSku??'نامعلوم'}</p><p>بسته گزارش‌شده: {item.pack??'نامعلوم'}</p>
 <p>ترکیبات گزارش‌شده (ناقص): {item.ingredients.join('، ')||'نامعلوم'}</p><p>یادداشت: {item.note}</p>
 <p>IRC و GTIN تأیید نشده‌اند. موجودی نامعلوم است.</p>
 <p>تصویر: {item.photoStatus==='front_match_candidate'?'نامزد تطبیق نمای جلو؛ نه تأیید بسته':'تطبیق نشده'}؛ فاقد مجوز انتشار.</p>
 {item.sources.map((url,i)=><p key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="underline">مرجع {i+1} برای بررسی مستقل</a></p>)}
 {worksheet&&<details><summary className="min-h-[44px] cursor-pointer font-bold">برگه مستندسازی همین فرآورده</summary><pre data-testid="product-counseling-worksheet" className="whitespace-pre-wrap break-words font-sans">{worksheet}</pre><button type="button" className="min-h-[44px] rounded-lg border border-[var(--mano-border)] px-3 font-bold" onClick={async()=>{try{await navigator.clipboard.writeText(worksheet);setCopyNotice('پیش‌نویس کپی شد؛ تأییدی ثبت نشده است.')}catch{setCopyNotice('متن را دستی انتخاب کنید.')}}}>کپی پیش‌نویس</button><p role="status">{copyNotice}</p></details>}
 </div>}
 </details></>}
 </section>;
}
