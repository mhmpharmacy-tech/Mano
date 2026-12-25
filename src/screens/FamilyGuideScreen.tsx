import React, { useState } from 'react';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { NonDrugFeverCareSheet } from '../components/NonDrugFeverCareSheet.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';
import { useMano } from '../state/ManoStore.tsx';
import { routeToHash, type AppRoute, type FamilyGuideId } from '../navigation/routes.ts';

const FDA = 'https://www.fda.gov/consumers/consumer-updates/dont-overuse-acetaminophen';
const FDA_SUPPLEMENTS = 'https://www.fda.gov/consumers/consumer-updates/mixing-medications-and-dietary-supplements-can-endanger-your-health';
const NICE = 'https://www.nice.org.uk/guidance/ng143/chapter/Recommendations';
const AAP = 'https://www.healthychildren.org/English/healthy-living/nutrition/Pages/Do-Kids-Really-Need-Vitamins-or-Supplements-to-Stay-Healthy-and-Boost-Immunity.aspx';
const CDC = 'https://www.cdc.gov/infant-toddler-nutrition/vitamins-minerals/vitamin-d.html';

type Guide = {
  title: string;
  description: string;
  questions: readonly { title: string; answer: string }[];
  links: readonly { title: string; route: AppRoute; testId?: string }[];
  sources: readonly { title: string; url: string }[];
};

const GUIDES: Record<FamilyGuideId, Guide> = {
  fever: {
    title: 'راهنمای تب و درد کودک',
    description: 'اول علائم خطر را بررسی کنید؛ سپس مراقبت در خانه و ایمنی دارو را بخوانید.',
    questions: [
      { title: 'چه کار کنم؟', answer: 'دمای کودک، زمان و روش اندازه‌گیری را یادداشت کنید و حال عمومی، نوشیدن و ادرار کودک را زیر نظر بگیرید. اگر دارویی داده‌اید، نام، مقدار و ساعت مصرف را هم یادداشت کنید.' },
      { title: 'چه کار نکنم؟', answer: 'دو فرآوردهٔ حاوی استامینوفن را با هم ندهید؛ بعضی فرآورده‌های ترکیبی هم استامینوفن دارند. استامینوفن و ایبوپروفن را برای تب هم‌زمان ندهید و بدون برنامهٔ روشن پزشک یا داروساز نوبت‌هایشان را جابه‌جا نکنید.' },
      { title: 'کی باید مراجعه کنم؟', answer: 'در صورت علائم خطر، منتظر اثر تب‌بر یا پاسخ آنلاین نمانید. بخش علائم هشدار همین صفحه برای پیدا کردن مسیر مراجعه است.' },
    ],
    links: [
      { title: 'بررسی علائم همراه تب', route: { name: 'symptoms', initialFlowId: 'fever' } },
      { title: 'راهنمای اندازه‌گیری دما', route: { name: 'devices', initialGuideId: 'thermometry' } },
      { title: 'ابزار آموزشی نمایش حجم تب‌بر', route: { name: 'fever-dose' }, testId: 'family-guide-fever-dose' },
    ],
    sources: [{ title: 'راهنمای تب کودکان زیر پنج سال (NICE)', url: NICE }, { title: 'پیشگیری از مصرف تکراری استامینوفن (FDA)', url: FDA }],
  },
  nutrition: {
    title: 'راهنمای رشد، تغذیه و مکمل کودک',
    description: 'نیاز تغذیه‌ای کودک، برنامهٔ مکمل‌یاری و انتخاب یک محصول سه سؤال جدا هستند.',
    questions: [
      { title: 'آیا همهٔ کودکان مولتی‌ویتامین لازم دارند؟', answer: 'بیشتر کودکان سالم که غذای متنوع و متعادل می‌خورند به مولتی‌ویتامین اضافه نیاز ندارند. این نکته جایگزین برنامهٔ مکمل‌یاری شیرخواران نیست.' },
      { title: 'ویتامین D و آهن را چطور بررسی کنم؟', answer: 'برای شیرخوار، سن، نوع تغذیه و برنامهٔ مرکز بهداشت را با پزشک یا داروساز مرور کنید. برای ویتامین D، مقدار دریافتی از منابع مختلف اهمیت دارد. دربارهٔ آهن، برنامهٔ پیشگیری با درمان کمبود یکی نیست؛ در نوزاد نارس یا کم‌وزن برنامه را جداگانه بپرسید.' },
      { title: 'چه کار نکنم و کی مشورت بگیرم؟', answer: 'مولتی‌ویتامین، قطرهٔ A+D و مکمل جداگانه را بدون بررسی جدول ترکیبات روی هم ندهید. اگر نگران رشد، رژیم محدود یا کمبود هستید، روند قد و وزن و عکس برچسب مکمل‌های فعلی را به پزشک یا داروساز نشان دهید.' },
    ],
    links: [
      { title: 'ثبت و مرور قد و وزن', route: { name: 'growth' } },
      { title: 'تغذیه و غذای کمکی', route: { name: 'nutrition' } },
      { title: 'مشاهدهٔ برچسب و اطلاعات مکمل‌ها', route: { name: 'supplements-hygiene', initialTab: 'supplements' } },
    ],
    sources: [{ title: 'نیاز به مکمل در کودکان (آکادمی اطفال آمریکا)', url: AAP }, { title: 'ویتامین D در شیرخواران (CDC)', url: CDC }, { title: 'پیشگیری و درمان کمبود آهن (آکادمی اطفال آمریکا)', url: 'https://doi.org/10.1542/peds.2026-077414' }],
  },
  medicines: {
    title: 'پرسش‌های روزمرهٔ ایمنی دارو',
    description: 'پیش از اضافه‌کردن دارو، نام تجاری به‌تنهایی کافی نیست.',
    questions: [
      { title: 'چه کار کنم؟', answer: 'از هر دارو یا مکمل، نام مادهٔ مؤثره، غلظت و مقدار و زمان آخرین مصرف را یادداشت کنید. عکس جلوی بسته و جدول ترکیبات برای گفت‌وگو با داروساز مفید است.' },
      { title: 'چه چیزی را هم‌زمان ندهم؟', answer: 'نمونهٔ مهم: شربت یا قطرهٔ استامینوفن را با فرآوردهٔ ترکیبی دیگری که استامینوفن دارد هم‌زمان ندهید. نام تجاری متفاوت لزوماً به معنی مادهٔ مؤثرهٔ متفاوت نیست.' },
      { title: 'کی از داروساز بپرسم؟', answer: 'اگر مادهٔ مؤثره یا غلظت مشخص نیست، یا قرار است دارو یا مکمل تازه‌ای به مصرف فعلی اضافه شود، پیش از مصرف مشورت بگیرید. پیدا نکردن یک زوج دارویی در ابزار، بی‌خطر بودن مصرف هم‌زمان را ثابت نمی‌کند.' },
    ],
    links: [
      { title: 'دارونامه و ابزار بررسی تداخل', route: { name: 'medicines' } },
      { title: 'آماده‌سازی پرسش برای داروساز', route: { name: 'ask-pharmacist' } },
    ],
    sources: [{ title: 'خواندن برچسب و پیشگیری از مصرف تکراری (FDA)', url: FDA }, { title: 'مصرف هم‌زمان دارو و مکمل (FDA)', url: FDA_SUPPLEMENTS }],
  },
};

export function FamilyGuideScreen({ guide }: { guide: FamilyGuideId }) {
  const page = GUIDES[guide];
  const { navigate } = useMano();
  const [dialog, setDialog] = useState<'comfort' | 'emergency' | null>(null);

  return (
    <div className="mano-sheet min-w-0" data-testid={`family-guide-${guide}`}>
      <ManoPageHeader
        variant="sheet"
        density="compact"
        accentTone={guide === 'nutrition' ? 'olive' : 'emerald'}
        eyebrowFa="راهنمای خانواده"
        titleFa={page.title}
        descriptionFa={page.description}
        withMascot={false}
        onBackHome={() => navigate({ name: 'home' })}
      />
      {guide === 'fever' && (
        <section className="mano-sheet-section mano-sheet-band-coral" aria-label="هشدارهای فوری">
          <button type="button" aria-haspopup="dialog" className="mano-btn-danger min-h-[44px]" onClick={() => setDialog('emergency')}>علائم خطر و مراجعهٔ فوری</button>
        </section>
      )}
      <section className="mano-sheet-section space-y-3" aria-label="پرسش‌ها و پاسخ‌های کوتاه">
        {page.questions.map(item => (
          <div className="min-w-0 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-4" key={item.title}>
            <h2 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">{item.title}</h2>
            <p className="mt-1 text-sm leading-7 text-[var(--mano-ink)]">{item.answer}</p>
          </div>
        ))}
      </section>
      <nav className="mano-sheet-section flex flex-wrap gap-2.5" aria-label="ابزارها و راهنماهای مرتبط">
        {guide === 'fever' && (
          <button type="button" aria-haspopup="dialog" className="mano-btn-outline min-h-[44px]" onClick={() => setDialog('comfort')}>مراقبت غیردارویی در خانه</button>
        )}
        {page.links.map(link => (
          <a key={link.title} className="mano-btn-outline min-h-[44px] max-w-full" href={routeToHash(link.route)} data-testid={link.testId}>{link.title}</a>
        ))}
      </nav>
      <section className="mano-sheet-section space-y-2 text-sm leading-7" aria-label="منابع آموزشی">
        <p>این راهنما آموزشی است؛ برای کودک شما دارو یا مقدار مصرف تعیین نمی‌کند.</p>
        <ul className="list-disc ps-5">
          {page.sources.map(source => (
            <li key={source.url}><a href={source.url} className="underline underline-offset-4">{source.title}</a></li>
          ))}
        </ul>
        <a className="mano-btn-outline min-h-[44px]" href="#/faq">همهٔ پرسش‌های متداول</a>
      </section>
      {guide === 'fever' && (
        <>
          <NonDrugFeverCareSheet open={dialog === 'comfort'} onClose={() => setDialog(null)} />
          <OfflineEmergencyModal open={dialog === 'emergency'} onClose={() => setDialog(null)} />
        </>
      )}
    </div>
  );
}
