import { useId, type ReactNode } from 'react';
import { ChevronDown, ClipboardList, HelpCircle, Users } from 'lucide-react';
import {buildAtlasNutritionCounseling} from '../domain/atlasNutritionCounseling.ts';

function NutritionDrawer({label, icon, children}:{label:ReactNode;icon?:ReactNode;children:ReactNode}){
 return <details className="[&[open]>summary>svg[data-atlas-disclosure]]:rotate-180 min-w-0 overflow-hidden rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] open:border-[var(--mano-primary-border)]">
  <summary className="flex min-h-[48px] cursor-pointer list-none items-center gap-2.5 px-3 py-2.5 text-sm font-bold text-[var(--mano-ink)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--mano-primary)] [&::-webkit-details-marker]:hidden">
   {icon}<span className="min-w-0 flex-1 break-words leading-6">{label}</span>
   <ChevronDown aria-hidden="true" data-atlas-disclosure="" className="h-4 w-4 shrink-0 text-[var(--mano-primary)] motion-safe:transition-transform"/>
  </summary>
  <div className="min-w-0 space-y-2 border-t border-[var(--mano-hairline)] p-3">{children}</div>
 </details>;
}

export function AtlasNutritionCounseling({productKey}:{productKey:string}){
 const titleId = useId();
 const guide=buildAtlasNutritionCounseling(productKey);
 if(!guide)return null;
 return <section aria-labelledby={titleId} data-testid="atlas-nutrition-counseling" className="min-w-0 space-y-3">
  <section className="min-w-0 overflow-hidden rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)]">
   <div className="flex items-start gap-3 bg-[var(--mano-primary-soft)] p-3 sm:p-4">
    <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] text-[var(--mano-primary)]"><Users className="h-4 w-4"/></span>
    <div className="min-w-0 space-y-1">
     <h2 id={titleId} className="font-display-fa break-words text-base font-extrabold leading-7 text-[var(--mano-ink)]">بیشتر برای چه کودکانی کاربرد دارد؟</h2>
     <p className="break-words text-sm leading-7 text-[var(--mano-ink)]">{guide.audience}</p>
    </div>
   </div>
   <div data-testid="atlas-nutrition-visible-caution" className="space-y-1 border-t border-[var(--mano-primary-border)] p-3 sm:px-4">
    <p className="break-words text-sm font-semibold leading-7 text-[var(--mano-ink)]">راهنمای گروهی آموزشی؛ مناسب‌بودن همین برند برای کودک تأیید نشده است.</p>
    <p className="break-words text-xs font-semibold leading-6 text-[var(--mano-muted)]" data-testid="atlas-nutrition-evidence-status">{guide.evidenceStatus}</p>
   </div>
  </section>
  <NutritionDrawer label="ترکیبات ثبت‌شده" icon={<ClipboardList aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)]"/>}>
   {guide.ingredients.length?<ul className="list-disc space-y-1.5 ps-5 text-sm leading-7" data-testid="atlas-reported-ingredients">{guide.ingredients.map((item,i)=><li key={i} className="break-words"><bdi>{item}</bdi></li>)}</ul>:<p className="text-sm leading-7">{guide.conflict?'منابع متعارض‌اند؛ جدول کمی نمایش داده نمی‌شود.':'جدول ترکیبات قابل استناد این بسته هنوز ثبت نشده است.'}</p>}
   <p className="text-xs leading-6 text-[var(--mano-muted)]">مقادیر احتمالی فقط رونویسی اولیه منابع همین شناسه‌اند؛ دوز مصرف کودک نیستند.</p>
  </NutritionDrawer>
  <section data-testid="atlas-nutrition-faq" className="space-y-2">
   <NutritionDrawer label={<>پرسش‌های متداول این فرآورده ({guide.faqs.length.toLocaleString('fa-IR')})</>} icon={<HelpCircle aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)]"/>}>
    {guide.faqs.map(item=><NutritionDrawer key={item.question} label={item.question}><p className="break-words text-sm leading-7">{item.answer}</p></NutritionDrawer>)}
   </NutritionDrawer>
  </section>
  <p className="break-words text-xs leading-6 text-[var(--mano-muted)]">منبع آموزش گروهی: <a className="inline-block max-w-full rounded-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2" href={guide.source.url} target="_blank" rel="noopener noreferrer">{guide.source.label}</a>؛ نه مرجع تأیید برچسب این برند.</p>
 </section>;
}
