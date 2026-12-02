import {useState} from 'react';
import {g6pdReviewData,findG6pdReviewIngredient,G6PD_UNKNOWN_FA} from '../domain/g6pdReview.ts';
const riskFa: Record<string,string>={HIGH:'پرخطر',MEDIUM:'ریسک متوسط',LOW_TO_NO:'ریسک افزوده کم تا ناچیز'};
const strengthFa: Record<string,string>={STRONG:'قوی',MODERATE:'متوسط',OPTIONAL:'اختیاری'};
export function G6pdReviewDesk(){
  const [query,setQuery]=useState('');
  const data=g6pdReviewData();
  const match=findG6pdReviewIngredient(query);
  return <section data-testid="g6pd-review-desk" className="space-y-3 border-t border-[#E5E0D5] py-4 dark:border-[#264148]">
    <h3 className="font-display-fa text-base font-extrabold">فاویسم | بازبینی علمی G6PD</h3>
    {!data?<p role="alert">رجیستر قابل اعتبارسنجی نیست؛ بررسی متوقف است.</p>:<>
      <p className="text-xs leading-6">نسخه {data.revision} · {data.entries.length} ماده منتخب · فقط بررسی داروساز؛ بدون مجوز مصرف.</p>
      <p className="text-xs"><a className="underline" href={data.source.url} target="_blank" rel="noopener noreferrer">CPIC 2023 — جدول ۲ و توصیه‌های مرتبط</a></p>
      <label className="block text-xs font-bold">جست‌وجوی نام دقیق ماده مؤثره (فارسی یا انگلیسی)
        <input data-testid="g6pd-ingredient-search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={100} className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E5E0D5] bg-white p-2 text-sm dark:border-[#264148] dark:bg-[#192F34]" placeholder="نام ژنریک، نه نام تجاری"/>
      </label>
      {query.trim()&&<div role="status" className="space-y-1 rounded-xl bg-[#F1F7F5] p-3 text-xs leading-6 dark:bg-[#192F34]">{match?<><p className="font-bold">{match.fa} — {riskFa[match.risk]}</p><p>قوت توصیه CPIC: {strengthFa[match.strength]}</p><p>نیازمند بررسی بالینی؛ این نتیجه ایمنی مصرف را تأیید نمی‌کند.</p></>:G6PD_UNKNOWN_FA}</div>}
      <details><summary className="min-h-[44px] cursor-pointer font-bold text-xs">مواد بررسی‌شده در این نسخه</summary><div className="divide-y divide-[#E5E0D5] dark:divide-[#264148]">{data.entries.map(e=><button type="button" key={e.ingredient} onClick={()=>setQuery(e.ingredient)} className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-2 py-2 text-start text-xs"><span>{e.fa}</span><span>{riskFa[e.risk]}</span></button>)}</div></details>
      <ul className="list-disc space-y-1 pr-4 text-xs leading-6">{data.limitationsFa.map(l=><li key={l}>{l}</li>)}</ul>
    </>}
  </section>;
}
