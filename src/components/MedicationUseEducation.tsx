import { BookOpen, ExternalLink } from 'lucide-react';
import { routeToHash, type AppRoute } from '../navigation/routes.ts';

const lessons: ReadonlyArray<{id:string; title:string; route:AppRoute}> = [
  {id:'spacer',title:'اسپری تنفسی و دمیار (آسم‌یار)',route:{name:'devices',initialGuideId:'inhaler_spacer'}},
  {id:'nasal-spray',title:'اسپری بینی کودک',route:{name:'devices',initialGuideId:'nasal_spray'}},
  {id:'suspension',title:'تهیه و نگهداری سوسپانسیون',route:{name:'devices',initialGuideId:'antibiotic_suspension'}},
  {id:'eye-drops',title:'قطره چشمی و مهلت دورریزی',route:{name:'devices',initialGuideId:'eye_drops'}},
  {id:'ear-drops',title:'قطره گوشی کودک',route:{name:'devices',initialGuideId:'ear_drops'}},
  {id:'multivitamin',title:'مولتی‌ویتامین کودک (مجزا از زینک)',route:{name:'devices',initialGuideId:'multivitamin_drops'}},
  {id:'vitamin-ad',title:'قطره ویتامین A+D و D3',route:{name:'devices',initialGuideId:'vitamin_ad_d3'}},
  {id:'syringe',title:'شربت و سرنگ مدرج خوراکی',route:{name:'devices',initialGuideId:'oral_syringe_liquid'}},
  {id:'dropper',title:'قطره خوراکی و قطره‌چکان',route:{name:'devices',initialGuideId:'dropper_and_iron_dental_care'}},
];

export function MedicationUseEducation({newTab=false}:{newTab?:boolean}) {
  return <section dir="rtl" data-testid="medication-use-education" className="space-y-3 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-4">
    <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[var(--mano-ink)]">
      <BookOpen className="h-5 w-5 shrink-0 text-[var(--mano-primary)]" aria-hidden="true"/>
      آموزش مصرف دارو
    </h2>
    <p className="text-sm leading-7 text-[var(--mano-muted)]">راهنمای تعاملی متناسب با وسیله و شکل دارویی (شامل چک‌لیست، زمان‌سنج و ثبت تاریخ دورریزی) را انتخاب کنید. این راهنماها جایگزین دستور داروساز و برچسب فرآورده نیستند.</p>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {lessons.map(lesson=><a key={lesson.id} data-testid={'medication-education-'+lesson.id} href={routeToHash(lesson.route)} {...(newTab?{target:'_blank',rel:'noopener noreferrer'}:{})} className="mano-btn-outline flex min-h-[48px] items-center justify-between gap-2 px-3 py-2 text-start text-sm">
        <span>{lesson.title}{newTab&&<span className="sr-only"> (در زبانه جدید)</span>}</span>
        {newTab&&<ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true"/>}
      </a>)}
    </div>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">همیشه نام دقیق فرآورده، غلظت، دما و مدت نگهداری پس از باز شدن را با بروشور بسته و برچسب داروساز تطبیق دهید.</p>
  </section>;
}
