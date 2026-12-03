import {useState} from 'react';
import {coughReviewData,findCoughReviewIngredient,COUGH_UNKNOWN_FA} from '../domain/coughReview.ts';
const groupFa:Record<string,string>={CHEMICAL:'دارویی غیرگیاهی',HERBAL:'گیاهی',FOOD:'ماده غذایی'};
export function CoughReviewDesk(){
 const data=coughReviewData();const [query,setQuery]=useState('');const [group,setGroup]=useState('ALL');const match=findCoughReviewIngredient(query);
 return <section data-testid="cough-review-desk" className="space-y-3 border-t border-[var(--mano-border)] py-4">
 <h3 className="font-display-fa text-base font-extrabold">شربت‌های سرفه | بازبینی علمی</h3>
 {!data?<p role="alert">رجیستر معتبر نیست؛ بررسی متوقف است.</p>:<>
 <p className="text-xs leading-6">{data.entries.length} ماده منتخب · نسخه {data.revision} · بدون تأیید مصرف</p>
 <label className="block text-xs font-bold">گروه مواد<select value={group} onChange={e=>{setGroup(e.target.value);setQuery('');}} className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2 dark:bg-[var(--mano-surface-soft)]"><option value="ALL">همه</option>{Object.entries(groupFa).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label className="block text-xs font-bold">نام دقیق ماده مؤثره<input data-testid="cough-ingredient-search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={100} className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2 dark:bg-[var(--mano-surface-soft)]"/></label>
 {query.trim()&&<div role="status" className="space-y-2 rounded-xl bg-[var(--mano-surface-soft)] p-3 text-xs leading-6">{match?<><p className="font-bold">{match.fa} · {match.roleFa}</p><p>{match.ageEvidenceFa}</p><p>{match.warningFa}</p><p>نیازمند بررسی بالینی؛ نه مجوز مصرف</p>{data.sources.filter(s=>match.sourceIds.includes(s.id)).map(s=><p key={s.id}><a className="underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> — {s.locator}</p>)}</>:COUGH_UNKNOWN_FA}</div>}
 <details><summary className="min-h-[44px] cursor-pointer text-xs font-bold">فهرست مواد منتخب</summary>{data.entries.filter(e=>group==='ALL'||e.group===group).map(e=><button type="button" key={e.ingredient} onClick={()=>setQuery(e.ingredient)} className="flex min-h-[44px] w-full items-center justify-between gap-2 border-b border-[var(--mano-border)] text-xs">{e.fa}<span>{e.roleFa}</span></button>)}</details>
 <ul className="space-y-1 text-xs leading-6">{data.limitationsFa.map(s=><li key={s}>• {s}</li>)}</ul>
 </>}
 </section>;
}
