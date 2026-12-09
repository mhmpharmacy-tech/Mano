import { privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useState } from 'react';
import {
  AlertOctagon, ArrowLeft, Calculator, ChevronDown, ChevronLeft, Search, ShieldAlert, Sparkles, Stethoscope,
} from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { initialAgeMonthsFromProfile } from '../domain/liquidDoseVisualizerEngine.ts';
import { getTreatmentSlotCounts } from '../domain/treatmentPlan.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { FEATURES, FEATURE_GROUPS, type FeatureId } from '../navigation/featureCatalog.ts';
import { RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS } from '../data/supplementsHygiene.ts';
import { ManoSupplementGlyph } from '../components/ManoSupplementGlyph.tsx';
import { ManoFeatureGlyph } from '../components/ManoFeatureGlyph.tsx';
import { getFeatureTheme } from '../components/featureTheme.ts';
import { FeverDoseTimelineCard } from '../components/FeverDoseTimelineCard.tsx';
import { NonDrugFeverCareSheet } from '../components/NonDrugFeverCareSheet.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';
import { PharmacyClinicSummaryCard } from '../components/PharmacyClinicSummaryCard.tsx';
import { HomeActiveSafetyDigestCard } from '../components/HomeActiveSafetyDigestCard.tsx';
import {
  OrbitCareFiveActionCards,
  OrbitCareHeroTrustStrip,
  OrbitCareSidebarCard,
  OrbitCareThreeStatusCards,
  OrbitCareTopicCategoryBar,
} from '../components/OrbitCareDashboardSections.tsx';

// Core tasks read as a continuous list rather than independent cards.
const PRACTICAL_TOOL_IDS: readonly FeatureId[] = [
  'symptoms',
  'fever-dose',
  'syrup-scanner',
  'treatment-plan',
  'vaccines',
  'growth',
  'nutrition',
  'medicines',
  'faq',
  'supplements-hygiene',
];

const VISIBLE_FEATURE_IDS = new Set<FeatureId>(['my-child', ...PRACTICAL_TOOL_IDS]);
const GUIDE_GROUPS = FEATURE_GROUPS.map((group) => ({
  ...group,
  featureIds: group.featureIds.filter((id) => !VISIBLE_FEATURE_IDS.has(id)),
})).filter((group) => group.featureIds.length > 0);

const SUPPLEMENT_HIGHLIGHTS = RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS.filter((p) => p.group === 'supplements');
const SUPPLEMENT_HIGHLIGHT_GUIDE_IDS: Record<string, string> = {
  rec_vit_d3: 'supp_vit_ad_d3',
  rec_iron_drops: 'supp_iron',
  rec_zinc_multi: 'supp_zinc_multi',
  rec_probiotic: 'supp_probiotic',
  rec_omega3: 'supp_omega3',
};

export const HomeScreen: React.FC = () => {
  const {
    navigate, childProfile, vaccineBirthDateEpochMs,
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
        className="group grid min-h-[64px] w-full min-w-0 grid-cols-[40px_minmax(0,1fr)_24px] items-center gap-3 border-b border-[var(--mano-hairline)] px-1.5 py-3 text-right transition-colors duration-150 hover:bg-[var(--mano-band-sage)]/55 focus-visible:ring-2 focus-visible:ring-[var(--mano-primary)]"
      >
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] ${family.iconTileClass}`}>
          <ManoFeatureGlyph iconKey={feature.iconKey} className="h-5 w-5 shrink-0" />
        </span>
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <span className="font-display-fa block text-sm font-bold leading-[1.4] text-[var(--mano-ink)]">{feature.labelFa}</span>
          <span className="mt-0.5 block text-xs leading-[1.5] text-[var(--mano-muted)]">{feature.descriptionFa}</span>
        </span>
        <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-primary)]" />
      </button>
    );
  };

  return (
    <div className="mano-flow-page grid min-w-0 grid-cols-1 items-start gap-5 [overflow-wrap:anywhere] xl:grid-cols-12 xl:gap-6" data-testid="home-screen">
      {/* RTL-RIGHT (Start) Desktop Sidebar: Child Profile & Quick-Navigation */}
      <div className="hidden xl:col-span-3 xl:block">
        <OrbitCareSidebarCard
          childAliasFa={childProfile.aliasFa}
          ageLabel={ageLabel}
          weightKgText={childProfile.weightKgText}
          hasProfileDetails={profileHasDetails}
          privateCareEnabled={privateCareEnabled}
          onNavigate={navigate}
          onOpenSearch={() => setSearchOpen(true)}
        />
      </div>

      {/* Main Editorial Organic Workspace */}
      <div className="min-w-0 space-y-6 sm:space-y-8 xl:col-span-9">
      {/* ATMOSPHERIC EDITORIAL HERO SANCTUARY (Seamless Organic Wash — Zero Heavy Box Border) */}
      <section
        aria-labelledby="home-heading"
        data-testid="home-hero-banner"
        className="relative isolate overflow-clip rounded-[26px] bg-gradient-to-br from-[var(--mano-family-hero-start)] via-[var(--mano-family-hero-mid)] to-[var(--mano-family-hero-end)] p-5 text-[var(--mano-family-hero-ink)] sm:p-8"
      >
        {/* Custom Illustrated Pediatric Sanctuary Backdrop */}
        <img
          src="/assets/images/img_mano_hero_banner.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.04] dark:opacity-[0.09] mix-blend-luminosity [mask-image:linear-gradient(to_bottom,black_20%,transparent_100%)]"
        />

        {/* Luminous Teal & Warm Apricot Sanctuary Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[var(--mano-hero-glow)]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-1/3 h-56 w-56 rounded-full bg-[var(--mano-hero-halo)]/12 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8">
          {/* Right Column (RTL Start): Orbit Care Plus Eyebrow, Parent-Facing Headline, 3-Pill Trust Strip, CTAs, Frosted Child Strip */}
          <div className="min-w-0 space-y-3 md:col-span-7 md:space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--mano-primary-border)] bg-white/80 px-3 py-1 text-xs font-bold text-[var(--mano-primary)] dark:border-white/20 dark:bg-white/10 dark:text-[var(--mano-family-hero-muted)] backdrop-blur-md">
                <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)] dark:text-[var(--mano-hero-halo)]" />
                <span>دستیار سلامت کودک و خانواده مانو</span>
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="flex min-w-0 items-center gap-[10px]">
              <h1
                id="home-heading"
                className="font-display-fa min-w-0 flex-1 text-balance text-xl font-bold leading-[1.42] text-[var(--mano-family-hero-ink)] sm:text-3xl lg:text-[1.95rem] lg:leading-[1.35]"
              >
                همراه دارویی و مراقبت ایمن کودک مانو
              </h1>
              {/* Compact Mobile Mascot Medallion visible on phones (< md) */}
              <div className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full p-1.5 md:hidden">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full bg-[var(--mano-hero-glow)]/35 blur-xl" />
                <img
                  src="/assets/images/mano-orbit-transparent.png"
                  alt="دستیار سلامت کودک مانو کید"
                  className="relative z-10 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(8,37,41,0.35)]"
                  referrerPolicy="no-referrer"
                />
              </div>
              </div>
              <p className="max-w-xl text-xs leading-6 text-[var(--mano-family-hero-muted)] sm:text-sm sm:leading-7">
                مراقبت آرام‌تر کودک با اطلاعات روشن و ثبت‌های منظم؛ پایش درمان، نمایش آموزشی حجم دارو و بررسی علائم هشدار در کنار پزشک و داروساز.
              </p>
              <OrbitCareHeroTrustStrip />
            </div>

            {/* Primary Pill + Secondary Frosted Glass CTA */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => navigate(FEATURES.symptoms.route)}
                data-testid="home-cta-symptoms"
                className="flex min-w-0 min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-[var(--mano-primary)] px-5 py-3 text-sm font-bold text-[var(--mano-on-primary)] transition-colors duration-150 hover:bg-[var(--mano-primary-hover)]"
              >
                <Stethoscope aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span>بررسی علائم کودک</span>
              </button>

              <button
                type="button"
                onClick={() => navigate(FEATURES['fever-dose'].route)}
                data-testid="home-cta-fever-dose"
                className="flex min-w-0 min-h-[52px] items-center justify-center gap-2.5 rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-surface)]/80 px-5 py-3 text-sm font-bold text-[var(--mano-family-hero-ink)] backdrop-blur-sm transition-colors duration-150 hover:bg-[var(--mano-surface)] dark:border-white/25 dark:bg-white/10 dark:hover:bg-white/16"
              >
                <Calculator aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span>نمایش حجم تب‌بر</span>
              </button>
            </div>

            {/* Frosted Glass Active Child Profile Strip + Subtle Desktop Utilities */}
            <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--mano-primary-border)]/70 pt-3 dark:border-white/15">
              <button
                type="button"
                onClick={() => navigate(FEATURES['my-child'].route)}
                data-testid="home-child-profile-btn"
                className="flex min-w-0 min-h-[52px] w-full items-center gap-3 rounded-full bg-[var(--mano-surface)]/80 px-3.5 py-2 text-right text-[var(--mano-family-hero-ink)] backdrop-blur-sm transition-colors hover:bg-[var(--mano-surface)] dark:bg-white/10 dark:text-[var(--mano-family-hero-ink)] md:w-auto md:min-w-[290px]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--mano-primary-soft)]/80 p-1.5 dark:bg-white/15">
                  <img
                    src="/assets/images/mano-orbit-transparent.png"
                    alt=""
                    className="h-6 w-6 object-contain"
                    referrerPolicy="no-referrer"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold text-[var(--mano-family-hero-ink)]">
                    {privateCareEnabled ? 'ورود به حساب خانواده و ایجاد پرونده' : profileHasDetails ? `پرونده فعال کودک — ${childProfile.aliasFa}` : 'ایجاد پرونده کودک'}
                  </span>
                  <span data-testid="home-child-age" className="mt-0.5 block text-xs text-[var(--mano-family-hero-muted)]">
                    {privateCareEnabled ? 'ثبت و مرور فرزندان در حساب مستقل مراقبت' : `${ageLabel}${childProfile.weightKgText.trim() ? ` · ${toPersianDigits(childProfile.weightKgText.trim())} کیلوگرم` : ''}`}
                  </span>
                </span>
                <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-family-hero-muted)]" />
              </button>

              <div className="hidden items-center gap-2 lg:flex">
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  data-testid="home-search-btn"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--mano-surface)]/70 px-4 text-xs font-bold text-[var(--mano-family-hero-ink)] backdrop-blur-sm transition-colors hover:bg-[var(--mano-surface)] dark:bg-white/10 dark:text-[var(--mano-family-hero-ink)]"
                >
                  <Search aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-[var(--mano-primary)]" />
                  <span>جست‌وجو</span>
                </button>
              </div>
            </div>
          </div>

          {/* Left Column (Desktop md+): Radiant Floating MANO Mascot over Atmospheric Halo */}
          <div className="relative hidden items-center justify-center md:col-span-5 md:flex">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-68 w-68 rounded-full bg-gradient-to-br from-[var(--mano-hero-glow)]/40 via-[var(--mano-hero-halo)]/24 to-transparent blur-2xl"
            />
            <div className="relative z-10 flex h-44 w-44 max-w-full items-center justify-center rounded-full p-1 lg:h-52 lg:w-52">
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
          className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-4 text-xs font-bold text-[var(--mano-gold-ink)] hover:border-[var(--mano-gold)]"
        >
          <span>ادامهٔ مراقبت داروخانه (کارت مراقبت)</span>
          <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
        </button>
      )}

      {/* 5-Card Orbit Care Plus Core Action Strip */}
      <OrbitCareFiveActionCards onNavigate={navigate} />

      <HomeActiveSafetyDigestCard />

      {/* 3-Card Orbit Care Plus Status Row (Safety Tips + Corrected 4-Step Care Timeline + Latest Guidance) */}
      <OrbitCareThreeStatusCards
        completedTodaySlots={slotCounts.completedTodaySlots}
        totalDailySlots={slotCounts.totalDailySlots}
        nextVaccineTitleFa={vaccineSummary.nextUpcoming?.definition.titleFa ?? null}
        hasVaccineBirthDate={vaccineBirthDateEpochMs !== null}
        onOpenEmergency={() => setEmergencyOpen(true)}
        onNavigate={navigate}
      />

      {/* MAIN EDITORIAL WORKSPACE: Open Hairline Tools Canvas (8 cols) + Single Elevated Focal Anchor Timeline (4 cols) */}
      <div className="mano-editorial-open grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <section
          aria-labelledby="home-daily-tools-heading"
          className="min-w-0 space-y-4 lg:col-span-8"
        >
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold tracking-wide text-[var(--mano-primary)]">کاربردی و روزمره</p>
              <h2 id="home-daily-tools-heading" className="font-display-fa mt-0.5 text-lg font-bold text-[var(--mano-ink)]">
                ابزارهای کاربردی مراقبت امروز
              </h2>
            </div>
            <span className="rounded-full bg-[var(--mano-band-sage)] px-3 py-1 text-xs font-bold text-[var(--mano-primary)]">
              {toPersianDigits(PRACTICAL_TOOL_IDS.length)} ابزار کلیدی
            </span>
          </div>
          <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {PRACTICAL_TOOL_IDS.map(renderFeature)}
          </div>
        </section>

        <div className="mano-focal-anchor min-w-0 overflow-hidden p-1 lg:col-span-4">
          <FeverDoseTimelineCard compact />
        </div>
      </div>

      {/* EDITORIAL TINTED ORGANIC BANDS: Coral Safety Wash (5 cols) + Warm Sand Supplements Wash (7 cols) */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <section
          aria-labelledby="home-records-heading"
          className="mano-band-coral min-w-0 space-y-4 p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <h2 id="home-records-heading" className="font-display-fa text-base font-bold text-[var(--mano-ink)]">
              پشتیبانی فوری و گزارش کلینیک
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mano-danger-soft)] px-2.5 py-1 text-xs font-bold text-[var(--mano-danger)]">
              <ShieldAlert aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>آماده در شرایط فوری</span>
            </span>
          </div>

          <p className="border-r-2 border-[var(--mano-danger)] pr-3 text-xs leading-6 text-[var(--mano-danger-ink)]">
            در نوزاد زیر ۳ ماه با تب ۳۸ درجه یا علائم شدید (تنگی نفس، بی‌حالی، تشنج)، بدون معطلی به اورژانس مراجعه کنید.
          </p>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setEmergencyOpen(true)}
              data-testid="open-offline-emergency-btn"
              aria-haspopup="dialog"
              className="flex min-h-[50px] w-full items-center justify-between gap-3 rounded-full bg-[var(--mano-danger-solid)] px-4 py-2.5 text-right text-xs font-bold text-[var(--mano-on-danger)] transition-colors hover:bg-[var(--mano-danger-solid-hover)]"
            >
              <span className="flex items-center gap-2">
                <AlertOctagon aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span>راهنمای علائم خطر و تماس ۱۱۵</span>
              </span>
              <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setComfortSheetOpen(true)}
              data-testid="home-fever-comfort-btn"
              className="flex min-h-[46px] w-full items-center justify-between gap-3 rounded-full bg-[var(--mano-surface)]/85 px-4 py-2.5 text-right text-xs font-bold text-[var(--mano-primary)] transition-colors hover:bg-[var(--mano-surface)]"
            >
              <span>راهنمای مراقبت غیردارویی تب در خانه</span>
              <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            </button>
          </div>

          <PharmacyClinicSummaryCard compact />
        </section>

        <section
          aria-labelledby="home-supplements-heading"
          data-testid="home-supplements-card"
          className="mano-band-warm min-w-0 space-y-4 p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--mano-gold-soft)] text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
                <ManoFeatureGlyph iconKey="Droplets" className="h-5 w-5 shrink-0" />
              </span>
              <div>
                <h2 id="home-supplements-heading" className="font-display-fa text-base font-bold text-[var(--mano-ink)]">
                  مکمل‌های پرمصرف و بهداشت کودک
                </h2>
                <p className="text-xs text-[var(--mano-muted)]">
                  زمان و نحوه مصرف قطره و شربت‌های رایج (پدی‌لاکت، بایوکید، پروکید، آهن، مولتی‌ویتامین)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'supplements-hygiene' })}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--mano-surface)]/85 px-4 text-xs font-bold text-[var(--mano-gold-ink)] transition-colors hover:bg-[var(--mano-surface)] dark:text-[var(--mano-gold)]"
            >
              <span>اطلاعات بیشتر</span>
              <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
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
                className="group flex min-h-[60px] min-w-0 items-center gap-3 border-b border-[var(--mano-hairline)] px-1.5 py-2.5 text-right transition-colors hover:bg-[var(--mano-surface)]/55"
              >
                <ManoSupplementGlyph productId={item.id} />
                <div className="min-w-0 flex-1">
                  <div className="break-words text-xs font-extrabold leading-[1.45] text-[var(--mano-ink)]">{item.categoryTagFa}</div>
                  <div className="mt-0.5 break-words text-xs leading-[1.55] text-[var(--mano-muted)]">{item.ageHintFa}</div>
                </div>
                <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5" />
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Expandable Secondary Guides — Open Editorial Canvas (Zero Box Container) */}
      {GUIDE_GROUPS.length > 0 ? (
        <section
          aria-labelledby="home-guides-heading"
          className="mano-editorial-open min-w-0 space-y-3"
        >
          <div>
            <p className="text-[11px] font-bold tracking-wide text-[var(--mano-primary)]">مطالعه تکمیلی</p>
            <h2 id="home-guides-heading" className="font-display-fa mt-0.5 text-base font-bold text-[var(--mano-ink)]">راهنماهای تکمیلی</h2>
            <p className="mt-0.5 text-xs leading-6 text-[var(--mano-muted)]">سایر بخش‌های آموزشی، تغذیه، پوست و تجهیزات خانگی کودک</p>
          </div>
          <div className="grid grid-cols-1 divide-y divide-[var(--mano-hairline)]">
            {GUIDE_GROUPS.map((group) => (
              <details key={group.id} data-testid={`home-guide-group-${group.id}`} className="group min-w-0">
                <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-3 px-1 py-3 text-sm font-bold text-[var(--mano-ink)] marker:content-none [&::-webkit-details-marker]:hidden">
                  <span>{group.titleFa}</span>
                  <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-open:rotate-180" />
                </summary>
                <div className="grid min-w-0 grid-cols-1 gap-x-6 pb-4 pt-1 sm:grid-cols-2">{group.featureIds.map(renderFeature)}</div>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      {/* Bottom 7-Topic Quick-Category Pill Bar */}
      <OrbitCareTopicCategoryBar onNavigate={navigate} />
      </div>

      <NonDrugFeverCareSheet open={comfortSheetOpen} onClose={() => setComfortSheetOpen(false)} />
      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
};
