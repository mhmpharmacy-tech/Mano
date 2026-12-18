import {buildAtlasNutritionCounseling} from '../domain/atlasNutritionCounseling.ts';

export function AtlasNutritionCounseling({productKey}:{productKey:string}){
 const guide=buildAtlasNutritionCounseling(productKey);
 if(!guide)return null;
 return <section data-testid="atlas-nutrition-counseling" className="min-w-0 space-y-3">
  <section className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3">
   <h2 className="font-display-fa text-base font-extrabold">بیشتر برای چه کودکانی کاربرد دارد؟</h2>
   <p className="text-sm leading-7">{guide.audience}</p>
   <p className="text-xs leading-6 text-[var(--mano-muted)]">راهنمای گروهی آموزشی؛ مناسب‌بودن همین برند برای کودک تأیید نشده است.</p>
   <p className="text-xs font-semibold leading-6" data-testid="atlas-nutrition-evidence-status">{guide.evidenceStatus}</p>
  </section>
  <details className="rounded-xl border border-[var(--mano-border)]">
   <summary className="min-h-[44px] cursor-pointer p-3 text-sm font-bold">ترکیبات ثبت‌شده</summary>
   <div className="space-y-2 border-t border-[var(--mano-hairline)] p-3">
    {guide.ingredients.length?<ul className="list-disc space-y-1.5 pr-5 text-sm leading-7" data-testid="atlas-reported-ingredients">{guide.ingredients.map((item,i)=><li key={i} className="break-words">{item}</li>)}</ul>:<p className="text-sm leading-7">{guide.conflict?'منابع متعارض‌اند؛ جدول کمی نمایش داده نمی‌شود.':'جدول ترکیبات قابل استناد این بسته هنوز ثبت نشده است.'}</p>}
    <p className="text-xs leading-6 text-[var(--mano-muted)]">مقادیر احتمالی فقط رونویسی اولیه منابع همین شناسه‌اند؛ دوز مصرف کودک نیستند.</p>
   </div>
  </details>
  <section data-testid="atlas-nutrition-faq" className="space-y-2">
   <details className="rounded-xl border border-[var(--mano-border)]"><summary className="min-h-[48px] cursor-pointer p-3 font-display-fa font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2">پرسش‌های متداول این فرآورده ({guide.faqs.length.toLocaleString('fa-IR')})</summary><div className="space-y-2 border-t border-[var(--mano-hairline)] p-3">
   {guide.faqs.map(item=><details key={item.question} className="rounded-xl border border-[var(--mano-border)]"><summary className="min-h-[44px] cursor-pointer break-words p-3 text-sm font-bold">{item.question}</summary><p className="break-words border-t border-[var(--mano-hairline)] p-3 text-sm leading-7">{item.answer}</p></details>)}
  </div></details></section>
  <p className="text-xs leading-6 text-[var(--mano-muted)]">منبع آموزش گروهی: <a className="underline" href={guide.source.url} target="_blank" rel="noopener noreferrer">{guide.source.label}</a>؛ نه مرجع تأیید برچسب این برند.</p>
 </section>;
}
