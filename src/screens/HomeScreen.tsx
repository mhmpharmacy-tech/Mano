import { privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useState } from 'react';
import {
  AlertOctagon, ArrowLeft, Calculator, ChevronDown, ChevronLeft, Moon, Search, ShieldAlert, Sparkles, Stethoscope, Sun,
} from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { initialAgeMonthsFromProfile } from '../domain/liquidDoseVisualizerEngine.ts';
import { getTreatmentSlotCounts } from '../domain/treatmentPlan.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { FEATURES, FEATURE_GROUPS, type FeatureId } from '../navigation/featureCatalog.ts';
import { RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS } from '../data/supplementsHygiene.ts';
import { ManoFeatureGlyph } from '../components/ManoFeatureGlyph.tsx';
import { getFeatureTheme } from '../components/featureTheme.ts';
import { FeverDoseTimelineCard } from '../components/FeverDoseTimelineCard.tsx';
import { NonDrugFeverCareSheet } from '../components/NonDrugFeverCareSheet.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';
import { PharmacyClinicSummaryCard } from '../components/PharmacyClinicSummaryCard.tsx';

// Core tasks read as a continuous list rather than independent cards.
const PRACTICAL_TOOL_IDS: readonly FeatureId[] = [
  'symptoms',
  'fever-dose',
  'syrup-scanner',
  'treatment-plan',
  'vaccines',
  'growth',
  'medicines',
  'faq',
  'supplements-hygiene',
];

const VISIBLE_FEATURE_IDS = new Set<FeatureId>(['my-child', ...PRACTICAL_TOOL_IDS]);
const GUIDE_GROUPS = FEATURE_GROUPS.map((group) => ({
  ...group,
  featureIds: group.featureIds.filter((id) => !VISIBLE_FEATURE_IDS.has(id)),
})).filter((group) => group.featureIds.length > 0);

const SUPPLEMENT_HIGHLIGHTS = RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS.filter((p) => p.group === 'supplements' && p.photoPath);
const SUPPLEMENT_HIGHLIGHT_GUIDE_IDS: Record<string, string> = {
  rec_vit_d3: 'supp_vit_ad_d3',
  rec_iron_drops: 'supp_iron',
  rec_zinc_multi: 'supp_zinc_multi',
  rec_probiotic: 'supp_probiotic',
  rec_omega3: 'supp_omega3',
};

export const HomeScreen: React.FC = () => {
  const {
    navigate, theme, toggleTheme, childProfile, vaccineBirthDateEpochMs,
    treatmentPlan, vaccineSummary, setSearchOpen,
  } = useMano();
  const [comfortSheetOpen, setComfortSheetOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const slotCounts = getTreatmentSlotCounts(treatmentPlan);
  const knownAgeMonths = initialAgeMonthsFromProfile(childProfile, vaccineBirthDateEpochMs);
  const ageLabel = knownAgeMonths === null ? 'سن کودک ثبت نشده است' : `${toPersianDigits(knownAgeMonths)} ماه`;
  const profileHasDetails = knownAgeMonths !== null || Boolean(childProfile.weightKgText.trim()) || Boolean(childProfile.allergiesFa.trim());

  const renderFeature = (id: FeatureId) => {
    const feature = FEATURES[id];
    const family = getFeatureTheme(id);
    return (
      <button
        key={id}
        type="button"
        onClick={() => navigate(feature.route)}
        data-testid={`home-tool-${id}`}
        className={`group grid min-h-[72px] w-full min-w-0 grid-cols-[42px_minmax(0,1fr)_16px] items-center gap-[8px] rounded-[16px] border border-[#E5E0D5]/75 bg-[#FBF9F4]/70 px-[8px] py-[10px] text-right transition-all hover:shadow-xs dark:border-[#264148]/80 dark:bg-[#192F34]/55 ${family.cardHoverClass}`}
      >
        <span className={`flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full transition-colors ${family.iconTileClass}`}>
          <ManoFeatureGlyph iconKey={feature.iconKey} className="h-[22px] w-[22px]" />
        </span>
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <span className="font-display-fa block text-sm font-bold leading-[1.4] text-[#122B2A] dark:text-[#F6F4EE]">{feature.labelFa}</span>
          <span className="mt-0.5 block text-xs leading-[1.5] text-[#476260] dark:text-[#A4BEB9]">{feature.descriptionFa}</span>
        </span>
        <ChevronLeft aria-hidden="true" className="h-[16px] w-[16px] shrink-0 text-[#476260] transition-transform group-hover:-translate-x-0.5 dark:text-[#A4BEB9]" />
      </button>
    );
  };

  return (
    <div className="space-y-6" data-testid="home-screen">
      {/* BESPOKE ILLUSTRATED DEEP-GRADIENT HERO BANNER (Mobile & Desktop 1:1 Parity with Android) */}
      <section
        aria-labelledby="home-heading"
        data-testid="home-hero-banner"
        className="relative isolate overflow-clip rounded-[28px] border border-[#1E5C5E]/40 bg-gradient-to-br from-[#0C3D42] via-[#135D5B] to-[#1F4A68] px-4 pb-6 pt-5 text-white shadow-[0_16px_38px_rgba(12,61,66,0.18)] dark:border-[#265553]/70 dark:from-[#082529] dark:via-[#0E3B3E] dark:to-[#15324A] sm:rounded-[34px] sm:px-8 sm:py-8"
      >
        {/* Custom Illustrated Pediatric Sanctuary Backdrop */}
        <img
          src="/assets/images/img_mano_hero_banner.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.14] mix-blend-luminosity [mask-image:linear-gradient(to_bottom,black_20%,transparent_100%)]"
        />

        {/* Luminous Teal & Warm Apricot Sanctuary Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#4CC9B8]/28 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-1/3 h-56 w-56 rounded-full bg-[#F2A679]/20 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8">
          {/* Right Column (RTL Start): Eyebrow, Readex Pro Headline, High-Contrast CTAs, Frosted Child Strip */}
          <div className="space-y-4 md:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D2E7E3] bg-white/70 px-3 py-1 text-[11px] font-bold text-[#0F5C58] dark:border-white/25 dark:bg-white/14 dark:text-[#E0F4F2] backdrop-blur-md">
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-[#317F79] dark:text-[#F2A679]" />
                <span>ابزارهای آموزشی و ثبت مراقبت کودک</span>
              </span>

              {/* Compact Mobile Mascot Medallion visible on phones (< md) */}
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/14 p-1.5 backdrop-blur-md md:hidden">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full bg-[#4CC9B8]/35 blur-xl" />
                <img
                  src="/assets/images/mano-orbit-transparent.png"
                  alt="دستیار سلامت کودک مانو کید"
                  className="relative z-10 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(8,37,41,0.35)]"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            <div className="space-y-2">
              <h1
                id="home-heading"
                className="font-display-fa text-balance text-2xl font-bold leading-[1.42] text-white sm:text-3xl lg:text-[2.15rem] lg:leading-[1.35]"
              >
                مراقبت آرام‌تر کودک با اطلاعات روشن و ثبت‌های منظم
              </h1>
              <p className="max-w-xl text-xs leading-6 text-[#476260] dark:text-[#E0F4F2]/92 sm:text-sm sm:leading-7">
                مرور آموزشی علائم هشدار، نمایش حجم داروی مایع بر پایه اطلاعات واردشده و مرور ثبت‌های مصرف؛ در کنار پزشک و داروساز.
              </p>
            </div>

            {/* Primary White Pill + Secondary Frosted Glass CTA */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => navigate(FEATURES.symptoms.route)}
                data-testid="home-cta-symptoms"
                className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-white px-5 py-3 text-sm font-extrabold text-[#0C3D42] shadow-md transition-all hover:bg-[#E1F3F0]"
              >
                <Stethoscope aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span>بررسی علائم کودک</span>
              </button>

              <button
                type="button"
                onClick={() => navigate(FEATURES['fever-dose'].route)}
                data-testid="home-cta-fever-dose"
                className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-full border border-white/35 bg-white/14 px-5 py-3 text-sm font-bold text-white backdrop-blur-md transition-all hover:bg-white/22"
              >
                <Calculator aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span>نمایش حجم تب‌بر</span>
              </button>
            </div>

            {/* Frosted Glass Active Child Profile Strip + Subtle Desktop Utilities */}
            <div className="flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-3.5">
              <button
                type="button"
                onClick={() => navigate(FEATURES['my-child'].route)}
                data-testid="home-child-profile-btn"
                className="flex min-h-[60px] w-full items-center gap-3 rounded-[20px] border border-white/25 bg-white/14 px-3.5 py-2.5 text-right text-white backdrop-blur-md transition-colors hover:bg-white/22 md:w-auto md:min-w-[290px]"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/12 p-1">
                  <img
                    src="/assets/images/mano-orbit-transparent.png"
                    alt=""
                    className="h-full w-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-extrabold text-white">
                    {profileHasDetails ? `پرونده فعال کودک — ${childProfile.aliasFa}` : 'پرونده فعال کودک — ثبت مشخصات'}
                  </span>
                  <span data-testid="home-child-age" className="mt-0.5 block truncate text-[11px] text-[#E0F4F2]">
                    {ageLabel}{childProfile.weightKgText.trim() ? ` · ${toPersianDigits(childProfile.weightKgText.trim())} کیلوگرم` : ''}
                  </span>
                </span>
                <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[#E0F4F2]" />
              </button>

              <div className="hidden items-center gap-2 lg:flex">
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  data-testid="home-search-btn"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border border-white/25 bg-white/12 px-3 text-xs font-bold text-white backdrop-blur-md transition-colors hover:bg-white/22"
                >
                  <Search aria-hidden="true" className="h-4 w-4 text-[#66DFD1]" />
                  <span>جست‌وجو</span>
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  data-testid="home-theme-toggle-btn"
                  aria-label={theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border border-white/25 bg-white/12 px-3 text-xs font-bold text-white backdrop-blur-md transition-colors hover:bg-white/22"
                >
                  {theme === 'dark' ? <Sun aria-hidden="true" className="h-4 w-4 text-[#F0C674]" /> : <Moon aria-hidden="true" className="h-4 w-4 text-[#E0F4F2]" />}
                  <span>{theme === 'dark' ? 'روشن' : 'تیره'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Left Column (Desktop md+): Radiant Floating MANO Mascot over Atmospheric Halo */}
          <div className="relative hidden items-center justify-center md:col-span-5 md:flex">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-68 w-68 rounded-full bg-gradient-to-br from-[#4CC9B8]/40 via-[#F2A679]/24 to-transparent blur-2xl"
            />
            <div className="relative z-10 flex h-56 w-56 max-w-full items-center justify-center rounded-full border border-white/25 bg-white/12 p-5 backdrop-blur-md shadow-[0_20px_42px_rgba(8,37,41,0.36)] lg:h-64 lg:w-64">
              <img
                src="/assets/images/mano-orbit-transparent.png"
                alt="دستیار دیجیتال سلامت کودک مانو کید"
                className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(8,37,41,0.42)]"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      </section>

      {privateCareEnabled && (
        <button
          type="button"
          onClick={() => navigate({ name: 'care-cards' })}
          className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#EAD19E] bg-[#FBF1DC] px-4 text-xs font-bold text-[#74450A] hover:border-[#945B10] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]"
        >
          <span>ادامهٔ مراقبت داروخانه (کارت مراقبت)</span>
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      )}

      {/* MAIN WORKSPACE: 8-col Curated 6-Family Tools Card + 4-col Live 24h Fever & Dose Timeline Card */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <section
          aria-labelledby="home-daily-tools-heading"
          className="min-w-0 space-y-4 rounded-[22px] border border-[#E5E0D5] bg-white p-[12px] sm:p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:bg-[#122226] lg:col-span-8"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="home-daily-tools-heading" className="font-display-fa text-base font-bold text-[#122B2A] dark:text-[#F6F4EE]">
              ابزارهای کاربردی مراقبت امروز
            </h2>
            <span className="rounded-full border border-[#BCE2DC] bg-[#E1F3F0] px-2.5 py-0.5 text-xs font-bold text-[#0F5C58] dark:border-[#265553] dark:bg-[#143232] dark:text-[#66DFD1]">
              {toPersianDigits(PRACTICAL_TOOL_IDS.length)} ابزار کلیدی
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {PRACTICAL_TOOL_IDS.map(renderFeature)}
          </div>
        </section>

        <div className="min-w-0 lg:col-span-4">
          <FeverDoseTimelineCard compact />
        </div>
      </div>

      {/* BOTTOM SUMMARY ROW: Safety Monitoring Summary Card + Supplements Highlights Card */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <section
          aria-labelledby="home-records-heading"
          className="min-w-0 space-y-3.5 rounded-[22px] border border-[#E5E0D5] bg-white p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:bg-[#122226] lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="home-records-heading" className="font-display-fa text-base font-bold text-[#122B2A] dark:text-[#F6F4EE]">
              خلاصه پایش ایمنی
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#F2C9BE] bg-[#FCECE7] px-2.5 py-1 text-[11px] font-bold text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">
              <ShieldAlert aria-hidden="true" className="h-3.5 w-3.5" />
              <span>مرزهای اورژانسی</span>
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
            <div className="space-y-1 rounded-[14px] border border-[#E5E0D5]/80 bg-[#FBF9F4] px-3.5 py-2.5 dark:border-[#264148] dark:bg-[#192F34]/65">
              <h3 className="text-xs font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">{FEATURES['treatment-plan'].labelFa}</h3>
              <p className="text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">
                {slotCounts.totalDailySlots > 0
                  ? `${toPersianDigits(slotCounts.completedTodaySlots)} از ${toPersianDigits(slotCounts.totalDailySlots)} نوبت امروز ثبت شده`
                  : 'هنوز برنامه دارویی برای امروز ثبت نشده است.'}
              </p>
            </div>
            <div className="space-y-1 rounded-[14px] border border-[#E5E0D5]/80 bg-[#FBF9F4] px-3.5 py-2.5 dark:border-[#264148] dark:bg-[#192F34]/65">
              <h3 className="text-xs font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">{FEATURES.vaccines.labelFa}</h3>
              <p data-testid="home-vaccine-next-summary" className="text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">
                {vaccineBirthDateEpochMs === null
                  ? 'تاریخ تولد کودک را برای زمان‌بندی واکسن‌ها ثبت کنید.'
                  : vaccineSummary.nextUpcoming
                    ? `موعد بعدی: ${vaccineSummary.nextUpcoming.definition.titleFa}`
                    : 'در جدول فعلی نوبت آینده‌ای نمایش داده نمی‌شود.'}
              </p>
            </div>
          </div>

          <p className="rounded-[14px] border border-[#F2C9BE] bg-[#FCECE7]/85 px-3.5 py-2.5 text-xs leading-6 text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E]/90 dark:text-[#FCECE7]">
            در نوزاد زیر ۳ ماه با تب ۳۸ درجه یا علائم شدید (تنگی نفس، بی‌حالی، تشنج)، فوراً به اورژانس مراجعه کنید.
          </p>

          <button
            type="button"
            onClick={() => setEmergencyOpen(true)}
            data-testid="open-offline-emergency-btn"
            aria-haspopup="dialog"
            className="flex min-h-[50px] w-full items-center justify-between gap-3 rounded-[14px] bg-[#B84231] px-4 py-2.5 text-right text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#9E3526] dark:bg-[#9E3526] dark:hover:bg-[#B84231]"
          >
            <span className="flex items-center gap-2">
              <AlertOctagon aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>حالت بحران آفلاین و تماس فوری ۱۱۵</span>
            </span>
            <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setComfortSheetOpen(true)}
            data-testid="home-fever-comfort-btn"
            className="flex min-h-[46px] w-full items-center justify-between gap-3 rounded-[14px] border border-[#BCE2DC] bg-[#F1F7F5] px-4 py-2.5 text-right text-xs font-bold text-[#0F5C58] transition-colors hover:border-[#0F5C58] dark:border-[#265553] dark:bg-[#143232] dark:text-[#66DFD1]"
          >
            <span>راهنمای مراقبت غیردارویی تب در خانه</span>
            <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>

          <PharmacyClinicSummaryCard compact />
        </section>

        <section
          aria-labelledby="home-supplements-heading"
          data-testid="home-supplements-card"
          className="min-w-0 space-y-4 rounded-[22px] border border-[#E5E0D5] bg-white p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:bg-[#122226] lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-[#EAD19E] bg-[#FBF1DC] text-[#945B10] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]">
                <ManoFeatureGlyph iconKey="Droplets" className="h-5 w-5" />
              </span>
              <div>
                <h2 id="home-supplements-heading" className="font-display-fa text-sm font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                  مکمل‌های پرمصرف و بهداشت کودک
                </h2>
                <p className="text-xs text-[#476260] dark:text-[#A4BEB9]">
                  زمان و نحوه مصرف قطره و شربت‌های رایج (پدی‌لاکت، بایوکید، پروکید، آهن، مولتی‌ویتامین)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'supplements-hygiene' })}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border border-[#EAD19E] bg-[#FBF1DC] px-3.5 text-xs font-bold text-[#74450A] transition-colors hover:bg-[#F6E6C6] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]"
            >
              <span>اطلاعات بیشتر</span>
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {SUPPLEMENT_HIGHLIGHTS.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`home-supplement-${item.id}`}
                onClick={() =>
                  navigate({
                    name: 'supplements-hygiene',
                    initialTab: 'supplements',
                    initialGuideId: SUPPLEMENT_HIGHLIGHT_GUIDE_IDS[item.id],
                  })
                }
                className="flex min-w-0 items-center gap-3 rounded-[14px] border border-[#E5E0D5]/80 bg-[#FBF9F4]/70 p-2.5 text-right transition-colors hover:border-[#EAD19E] hover:bg-[#FBF1DC]/55 dark:border-[#264148] dark:bg-[#192F34]/55 dark:hover:border-[#5C4624] dark:hover:bg-[#192F34]"
              >
                {item.photoPath ? (
                  <img
                    src={item.photoPath}
                    alt={item.titleFa}
                    className="mano-product-photo h-12 w-12 shrink-0 rounded-[10px] border border-[#E5E0D5] object-contain dark:border-[#264148]"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">{item.categoryTagFa}</div>
                  <div className="mt-0.5 truncate text-[11px] text-[#476260] dark:text-[#A4BEB9]">{item.ageHintFa}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Expandable Secondary Guides */}
      {GUIDE_GROUPS.length > 0 ? (
        <section
          aria-labelledby="home-guides-heading"
          className="min-w-0 space-y-3 rounded-[22px] border border-[#E5E0D5] bg-white p-5 shadow-[0_4px_20px_rgba(18,43,42,0.04)] dark:border-[#264148] dark:bg-[#122226]"
        >
          <div>
            <h2 id="home-guides-heading" className="font-display-fa text-base font-bold text-[#122B2A] dark:text-[#F6F4EE]">راهنماهای تکمیلی</h2>
            <p className="mt-0.5 text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">سایر بخش‌های آموزشی، تغذیه، پوست و تجهیزات خانگی کودک</p>
          </div>
          <div className="grid grid-cols-1 divide-y divide-[#E5E0D5]/80 dark:divide-[#264148]">
            {GUIDE_GROUPS.map((group) => (
              <details key={group.id} data-testid={`home-guide-group-${group.id}`} className="group min-w-0">
                <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 px-2 py-3 text-sm font-bold text-[#122B2A] marker:content-none [&::-webkit-details-marker]:hidden dark:text-[#F6F4EE]">
                  <span>{group.titleFa}</span>
                  <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-[#476260] transition-transform group-open:rotate-180 dark:text-[#A4BEB9]" />
                </summary>
                <div className="grid min-w-0 grid-cols-1 gap-2.5 pb-3 pt-1 sm:grid-cols-2">{group.featureIds.map(renderFeature)}</div>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      <NonDrugFeverCareSheet open={comfortSheetOpen} onClose={() => setComfortSheetOpen(false)} />
      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
};
