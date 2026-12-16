import { BookOpen, ExternalLink } from 'lucide-react';
import { routeToHash, type AppRoute } from '../navigation/routes.ts';

const lessons: ReadonlyArray<{id:string; title:string; route:AppRoute}> = [
  {id:'dropper',title:'قطره خوراکی و قطره‌چکان',route:{name:'devices',initialGuideId:'dropper_and_iron_dental_care'}},
  {id:'spacer',title:'اسپری تنفسی و دمیار (آسم‌یار)',route:{name:'devices',initialGuideId:'nasal_oral_inhaler_spacer'}},
  {id:'syringe',title:'شربت و سرنگ مدرج خوراکی',route:{name:'devices',initialGuideId:'oral_syringe_liquid'}},
  {id:'multivitamin',title:'شربت و قطره مولتی‌ویتامین',route:{name:'supplements-hygiene',initialTab:'supplements',initialGuideId:'supp_zinc_multi'}},
  {id:'vitamin-ad',title:'قطره ویتامین A+D و D3',route:{name:'supplements-hygiene',initialTab:'supplements',initialGuideId:'supp_vit_ad_d3'}},
];

export function MedicationUseEducation({newTab=false}:{newTab?:boolean}) {
  return <section dir="rtl" data-testid="medication-use-education" className="space-y-3 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-4">
    <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[var(--mano-ink)]">
      <BookOpen className="h-5 w-5 shrink-0 text-[var(--mano-primary)]" aria-hidden="true"/>
      آموزش مصرف دارو
    </h2>
    <p className="text-sm leading-7 text-[var(--mano-muted)]">راهنمای عمومی متناسب با وسیله و شکل دارویی را خودتان انتخاب کنید. این راهنماها برای محصول یا دوز این کارت تجویز نشده‌اند؛ دستور تأییدشده داروساز و برچسب همان فرآورده ملاک است.</p>
    <div className="grid gap-2 sm:grid-cols-2">
      {lessons.map(lesson=><a key={lesson.id} data-testid={'medication-education-'+lesson.id} href={routeToHash(lesson.route)} {...(newTab?{target:'_blank',rel:'noopener noreferrer'}:{})} className="mano-btn-outline flex min-h-[44px] items-center justify-between gap-2 px-3 py-2 text-start text-sm">
        <span>{lesson.title}{newTab&&<span className="sr-only"> (در زبانه جدید)</span>}</span>
        {newTab&&<ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true"/>}
      </a>)}
    </div>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">برای روش آماده‌سازی سوسپانسیون، قطره چشمی یا گوشی و سایر موارد اختصاصی، دستور داروساز همان فرآورده را بررسی کنید. آموزش اختصاصی این موارد هنوز در این بخش ارائه نشده است.</p>
  </section>;
}
