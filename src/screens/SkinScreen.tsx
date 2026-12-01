import React from 'react';
import { AlertTriangle, ArrowRight, Baby, Pill, ShieldCheck, Sparkles, Stethoscope } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { SourceBadge } from '../components/SourceBadge.tsx';
import { ProductComparisonSection } from '../components/ProductComparisonSection.tsx';

interface SkinGuideCard {
  id: string;
  titleFa: string;
  badgeFa: string;
  imagePath: string;
  imageAltFa: string;
  keySignsFa: string[];
  homeCareFa: string;
  whenToSeeDoctorFa: string;
  symptomFlowId: 'skin_rash' | 'diaper_rash';
}

const PEDIATRIC_SKIN_GUIDES: SkinGuideCard[] = [
  {
    id: 'glass-test-viral',
    titleFa: 'آزمون لیوان شیشه‌ای و بثورات همراه تب',
    badgeFa: 'غربالگری حیاتی فوری',
    imagePath: '/assets/images/img_guide_skin_glass_test.jpg',
    imageAltFa: 'آموزش ملایم آزمون لیوان شیشه‌ای روی پوست کودک برای بررسی کم‌رنگ شدن لکه',
    keySignsFa: [
      'بثورات ویروسی معمول اغلب با فشار ملایم لیوان شیشه‌ای شفاف لحظه‌ای کم‌رنگ می‌شوند.',
      'لکه‌های بنفش یا قرمز تیره که با فشار لیوان محو نمی‌شوند (پتشی/پورپورا) علامت هشدار اورژانسی‌اند.',
    ],
    homeCareFa: 'در بثورات بدون تب و حال عمومی خوب، پوست را خنک و با لباس نخی گشاد نگه دارید و بدون نسخه داروی موضعی نزنید.',
    whenToSeeDoctorFa: 'اگر لکه با لیوان کم‌رنگ نشد یا همراه تب، بی‌حالی، سفتی گردن یا تورم لب بود، فوراً با ۱۱۵ یا اورژانس تماس بگیرید.',
    symptomFlowId: 'skin_rash',
  },
  {
    id: 'eczema-dryness',
    titleFa: 'اگزما (درماتیت آتوپیک) و خشکی پوست کودک',
    badgeFa: 'مراقبت روزانه سد پوستی',
    imagePath: '/assets/images/img_guide_skin_eczema.jpg',
    imageAltFa: 'تصویر آموزشی ملایم نواحی شایع اگزمای کودک مانند چین آرنج و زانو و روش مرطوب‌سازی',
    keySignsFa: [
      'لکه‌های خشک، زبر، قرمز و خارش‌دار به‌ویژه روی گونه‌ها، چین آرنج، پشت زانو و مچ‌ها.',
      'تشدید با هوای خشک، آب داغ، صابون عطردار یا لباس پشمی و پلاستیکی.',
    ],
    homeCareFa: 'حمام کوتاه ۵ تا ۱۰ دقیقه‌ای با آب ولرم و شوینده ملایم بدون عطر؛ سپس ظرف ۳ دقیقه پس از خشک کردن ضربه‌ای، کرم امولینت ساده بدون اسانس بزنید.',
    whenToSeeDoctorFa: 'پوسته زرد عسلی، ترشح چرکی، ترک‌های خونریزی‌دهنده یا خارش مانع خواب نیازمند ویزیت پزشک است.',
    symptomFlowId: 'skin_rash',
  },
  {
    id: 'hives-heat-rash',
    titleFa: 'کهیر آلرژیک و عرق‌سوز (میلیاریا)',
    badgeFa: 'تفکیک خارش و گرما',
    imagePath: '/assets/images/img_guide_skin_hives_heat.jpg',
    imageAltFa: 'تصویر آموزشی تفاوت برجستگی‌های صورتی کهیر و دانه‌های ریز عرق‌سوز در چین گردن کودک',
    keySignsFa: [
      'عرق‌سوز: دانه‌های بسیار ریز صورتی در چین گردن، کشاله ران یا پشت در هوای گرم و پوشش زیاد.',
      'کهیر: برجستگی‌های صورتی-سفید خارش‌دار که در چند ساعت جای آن‌ها تغییر می‌کند.',
    ],
    homeCareFa: 'برای عرق‌سوز محیط را خنک کنید و لباس نخی سبک بپوشانید؛ برای کهیر خفیف بدون علائم تنفسی، از خاراندن و کمپرس داغ پرهیز کرده و با پزشک/داروساز مشورت کنید.',
    whenToSeeDoctorFa: 'هر کهیر همراه تورم لب/پلک، خس‌خس، سرفه ناگهانی، گرفتگی صدا یا استفراغ اورژانس فوری (آنافیلاکسی) است.',
    symptomFlowId: 'skin_rash',
  },
  {
    id: 'diaper-candida',
    titleFa: 'سوختگی پوشک و عفونت قارچی (کاندیدا)',
    badgeFa: 'ناحیه پوشک و چین‌ها',
    imagePath: '/assets/images/img_hyg_diaper_cream.jpg',
    imageAltFa: 'کرم محافظ زینک اکساید مخصوص پیشگیری و آرام‌سازی سوختگی پوشک نوزاد',
    keySignsFa: [
      'التهاب تماسی ساده اغلب روی سطوح برجسته پوست است و داخل چین‌های عمیق را درگیر نمی‌کند.',
      'در عفونت قارچی کاندیدا، قرمزی براق وارد چین کشاله ران می‌شود و نقطه‌های قرمز اقماری در اطراف دیده می‌شود.',
    ],
    homeCareFa: 'تعویض مکرر پوشک، شست‌وشو با آب ولرم، خشک کردن ملایم، هواخوری کوتاه و لایه ضخیم زینک اکساید بدون عطر.',
    whenToSeeDoctorFa: 'در صورت عدم بهبود پس از ۷۲ ساعت، درگیری چین‌ها، تاول، ترشح یا تب حتماً به پزشک مراجعه کنید.',
    symptomFlowId: 'diaper_rash',
  },
];

export const SkinScreen: React.FC = () => {
  const { navigate } = useMano();

  return (
    <div className="space-y-6" data-testid="skin-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#F2C9BE]/80 bg-gradient-to-l from-[#FCECE7] via-[#FBF9F4] to-white p-4 shadow-xs dark:border-[#6B3934]/80 dark:from-[#3A201E]/70 dark:via-[#122226] dark:to-[#122226]">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FCECE7] px-2.5 py-0.5 text-[11px] font-bold text-[#8E2B1E] dark:bg-[#3A201E] dark:text-[#F49586]">
            راهنمای تصویری پوست کودک
          </span>
          <h1 className="font-display-fa mt-1 text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            مشکلات پوستی رایج، تست لیوان و مراقبت پوشک
          </h1>
          <p className="mt-1 text-xs text-[#476260] dark:text-[#A4BEB9]">
            آموزش تصویری اگزما، کهیر، عرق‌سوز، آزمون لیوان شیشه‌ای، سوختگی پوشک و مقایسه کرم‌های محافظ بازار ایران
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E0D5] bg-white px-3.5 text-xs font-bold text-[#122B2A] transition-colors hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
        >
          <ArrowRight className="h-4 w-4" />
          <span>خانه</span>
        </button>
      </div>

      {/* Quick Triage CTAs */}
      <section className="grid grid-cols-1 items-center gap-5 rounded-[20px] border border-[#E5E0D5] bg-white p-5 shadow-xs dark:border-[#264148] dark:bg-[#122226] md:grid-cols-3">
        <div className="space-y-3 md:col-span-2">
          <h2 className="font-display-fa flex items-center gap-2 text-base font-extrabold text-[#B84231] dark:text-[#F49586]">
            <Baby className="h-5 w-5" />
            <span>چهار اصل طلایی مراقبت از سد محافظتی پوست نوزاد و کودک</span>
          </h2>
          <ul className="list-disc space-y-1.5 pr-5 text-xs leading-6 text-[#122B2A] dark:text-[#F6F4EE]">
            <li>پیش از هر مراقبت خانگی برای بثورات همراه تب، آزمون لیوان شیشه‌ای و نشانه‌های تنفسی را بررسی کنید.</li>
            <li>در ۳ دقیقه پس از حمام کوتاه با آب ولرم، پوست را با کرم امولینت بدون عطر مرطوب کنید.</li>
            <li>در ناحیه پوشک، لایه محافظ زینک اکساید بدون اسانس بزنید و از دستمال عطردار یا پودر تالک پرهیز کنید.</li>
            <li>هرگز پماد کورتونی قوی یا ترکیبی (مثل کلوبتازول/بتامتازون/تریامسینولون N.N) را خودسرانه مصرف نکنید.</li>
          </ul>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              data-testid="skin-triage-rash-btn"
              onClick={() => navigate({ name: 'symptoms', initialFlowId: 'skin_rash' })}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B84231] px-4 text-xs font-bold text-white transition-colors hover:bg-[#993527]"
            >
              <AlertTriangle className="h-4 w-4" />
              <span>ارزیابی علائم بثورات پوستی</span>
            </button>
            <button
              type="button"
              data-testid="skin-triage-diaper-btn"
              onClick={() => navigate({ name: 'symptoms', initialFlowId: 'diaper_rash' })}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F5C58] px-4 text-xs font-bold text-white transition-colors hover:bg-[#0B4643] dark:bg-[#4CC9B8] dark:text-[#0B1618]"
            >
              <Stethoscope className="h-4 w-4" />
              <span>بررسی سوختگی پوشک</span>
            </button>
          </div>
        </div>

        <div className="flex justify-center">
          <img
            src="/assets/images/img_guide_skin_glass_test.jpg"
            alt="آزمون لیوان شیشه‌ای برای بررسی بثورات پوستی کودک"
            className="aspect-[4/3] w-full max-w-[260px] rounded-[20px] border border-[#F2C9BE] object-cover shadow-xs dark:border-[#6B3934]"
          />
        </div>
      </section>

      {/* Parent-Friendly Visual Guide Grid */}
      <section className="space-y-3" data-testid="skin-visual-atlas">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display-fa text-base font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            اطلس تصویری مشکلات پوستی رایج کودکان (آموزشی، غیرتشخیصی)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PEDIATRIC_SKIN_GUIDES.map((item) => (
            <article
              key={item.id}
              data-testid={`skin-guide-card-${item.id}`}
              className="flex flex-col overflow-hidden rounded-[20px] border border-[#E5E0D5] bg-white shadow-xs dark:border-[#264148] dark:bg-[#122226]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F7F5] dark:bg-[#192F34]">
                <img
                  src={item.imagePath}
                  alt={item.imageAltFa}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute right-3 top-3 rounded-full bg-[#122B2A]/85 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                  {item.badgeFa}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between space-y-3 p-4">
                <div className="space-y-2.5">
                  <h3 className="font-display-fa text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                    {item.titleFa}
                  </h3>
                  <ul className="list-disc space-y-1 pr-4 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
                    {item.keySignsFa.map((sign, idx) => (
                      <li key={idx}>{sign}</li>
                    ))}
                  </ul>
                  <div className="rounded-xl bg-[#F1F7F5] p-3 text-xs leading-5 text-[#122B2A] dark:bg-[#192F34] dark:text-[#F6F4EE]">
                    <span className="font-bold text-[#0F5C58] dark:text-[#66DFD1]">مراقبت حمایتی: </span>
                    {item.homeCareFa}
                  </div>
                  <div className="rounded-xl border border-[#F2C9BE]/70 bg-[#FCECE7]/70 p-3 text-xs leading-5 text-[#8E2B1E] dark:border-[#6B3934] dark:bg-[#3A201E]/60 dark:text-[#F49586]">
                    <span className="font-bold">زمان مراجعه پزشکی: </span>
                    {item.whenToSeeDoctorFa}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate({ name: 'symptoms', initialFlowId: item.symptomFlowId })}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#BCE2DC] bg-[#E1F3F0]/60 px-3 text-xs font-bold text-[#0F5C58] transition-colors hover:bg-[#E1F3F0] dark:border-[#265553] dark:bg-[#143232] dark:text-[#66DFD1]"
                >
                  <Stethoscope className="h-4 w-4" />
                  <span>بررسی نشانه‌های خطر مرتبط</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <SeverityAlert
        severity="danger"
        title="هشدار حیاتی: ممنوعیت مصرف خودسرانه کورتون‌های قوی زیر پوشک و روی صورت"
        body="پوست مرطوب و پوشیده‌شده زیر پوشک یا پوست نازک صورت جذب کورتون موضعی (مانند بتامتازون، کلوبتازول یا تریامسینولون N.N) را چند برابر می‌کند و می‌تواند به نازک شدن پوست، تشدید عفونت قارچی یا عوارض هورمونی منجر شود. استفاده از پودر تالک نیز به دلیل خطر استنشاق ریوی در نوزادان ممنوع است."
      />

      {/* Validated Medication & Hygiene Shortcuts */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => navigate({ name: 'medicine-detail', slug: 'topical-zinc-vs-steroid-cream' })}
          className="rounded-[20px] border border-[#E5E0D5] bg-white p-4 text-right shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#B84231] dark:border-[#264148] dark:bg-[#122226] dark:hover:border-[#F49586]"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#B84231] dark:text-[#F49586]">
            <ShieldCheck className="h-4 w-4" />
            <span>راهنمای دارویی</span>
          </div>
          <h3 className="font-display-fa mt-1.5 text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            زینک اکساید در برابر پماد کورتونی
          </h3>
          <p className="mt-1 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
            سد فیزیکی ایمن ناحیه پوشک و هشدار مصرف خودسرانه کورتون
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate({ name: 'medicine-detail', slug: 'cetirizine-antihistamine-pediatric' })}
          className="rounded-[20px] border border-[#E5E0D5] bg-white p-4 text-right shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#122226] dark:hover:border-[#66DFD1]"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F5C58] dark:text-[#66DFD1]">
            <Pill className="h-4 w-4" />
            <span>راهنمای دارویی</span>
          </div>
          <h3 className="font-display-fa mt-1.5 text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            شربت سیتیریزین در کهیر و خارش
          </h3>
          <p className="mt-1 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
            محدودیت سنی و تاکید بر تمایز کهیر ساده از واکنش حساسیتی اورژانسی
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate({ name: 'supplements-hygiene' })}
          className="rounded-[20px] border border-[#E5E0D5] bg-white p-4 text-right shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#122226] dark:hover:border-[#66DFD1]"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-[#0F5C58] dark:text-[#66DFD1]">
            <Sparkles className="h-4 w-4" />
            <span>کاتالوگ محصولات ایران</span>
          </div>
          <h3 className="font-display-fa mt-1.5 text-sm font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
            مقایسه کرم‌ها و شوینده‌های کودک ایران
          </h3>
          <p className="mt-1 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">
            بررسی ترکیبات زینک، پانتنول، سرامید و ضدآفتاب مینرال برندهای ایرانی
          </p>
        </button>
      </section>

      <ProductComparisonSection />

      <SourceBadge sourceIds={['applied12_diaper', 'nelson_22_general']} reviewStatus="VERIFIED" />
    </div>
  );
};
