import { privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ClipboardList,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { initialAgeMonthsFromProfile } from '../domain/liquidDoseVisualizerEngine.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { loadG6pdShieldEnabled } from '../domain/g6pdActiveShield.ts';
import { useSafetyClock } from '../hooks/useSafetyClock.ts';
import { FEATURES, FEATURE_GROUPS, type FeatureId } from '../navigation/featureCatalog.ts';
import { RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS } from '../data/supplementsHygiene.ts';
import { ManoSupplementGlyph } from '../components/ManoSupplementGlyph.tsx';
import { HomeActiveSafetyDigestCard } from '../components/HomeActiveSafetyDigestCard.tsx';
import { ManoFeatureGlyph } from '../components/ManoFeatureGlyph.tsx';
import { getFeatureTheme, HARMONIC_FAMILIES } from '../components/featureTheme.ts';
import { FeverDoseTimelineCard } from '../components/FeverDoseTimelineCard.tsx';
import { NonDrugFeverCareSheet } from '../components/NonDrugFeverCareSheet.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';
import { PharmacyClinicSummaryCard } from '../components/PharmacyClinicSummaryCard.tsx';
import {
  OrbitCareHeroTrustStrip,
  OrbitCareSidebarCard,
} from '../components/OrbitCareDashboardSections.tsx';

// Curated 6 high-frequency daily essentials (Hero already spotlights Symptoms, Fever Dose & Ask Pharmacist).
const PRACTICAL_TOOL_IDS: readonly FeatureId[] = [
  'syrup-scanner',
  'medicines',
  'treatment-plan',
  'vaccines',
  'supplements-hygiene',
  'faq',
];

const VISIBLE_FEATURE_IDS = new Set<FeatureId>([
  'my-child',
  'symptoms',
  'fever-dose',
  'ask-pharmacist',
  ...PRACTICAL_TOOL_IDS,
]);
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
    navigate,
    childProfile,
    vaccineBirthDateEpochMs,
    vaccineSummary,
    setSearchOpen,
  } = useMano();
  const [comfortSheetOpen, setComfortSheetOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const safetyTick = useSafetyClock();
  const g6pdShieldEnabled = useMemo(() => loadG6pdShieldEnabled(), [safetyTick]);

  const knownAgeMonths = initialAgeMonthsFromProfile(childProfile, vaccineBirthDateEpochMs);
  const ageLabel = knownAgeMonths === null ? 'سن کودک ثبت نشده است' : `${toPersianDigits(knownAgeMonths)} ماه`;
  const profileHasDetails =
    knownAgeMonths !== null ||
    Boolean(childProfile.weightKgText.trim()) ||
    Boolean(childProfile.allergiesFa.trim());

  const remainingToolCount = useMemo(
    () => GUIDE_GROUPS.reduce((total, group) => total + group.featureIds.length, 0),
    [],
  );

  const renderFeature = (id: FeatureId) => {
    const feature = FEATURES[id];
    const family = getFeatureTheme(id);
    return (
      <button
        key={id}
        type="button"
        onClick={() => navigate(feature.route)}
        title={feature.descriptionFa}
        aria-label={`${feature.labelFa} — ${feature.descriptionFa}`}
        data-testid={`home-tool-${id}`}
        className="group flex min-h-[76px] w-full min-w-0 flex-col items-start justify-between gap-2 rounded-[16px] border border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)]/60 p-3 text-right transition-all duration-150 hover:border-[var(--mano-primary-border)] hover:bg-[var(--mano-primary-soft)]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mano-primary)]"
      >
        <div className="flex w-full items-center justify-between gap-2">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] transition-transform duration-150 group-hover:scale-105 ${family.iconTileClass}`}>
            <ManoFeatureGlyph iconKey={feature.iconKey} className="h-[18px] w-[18px] shrink-0" />
          </span>
          <ChevronLeft
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-[var(--mano-muted)]/75 transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-primary)]"
          />
        </div>
        <span className="font-display-fa line-clamp-2 w-full min-w-0 text-xs font-bold leading-[1.45] text-[var(--mano-ink)] [overflow-wrap:anywhere] group-hover:text-[var(--mano-primary)]">
          {feature.labelFa}
        </span>
      </button>
    );
  };

  return (
    <div
      className="mano-flow-page grid min-w-0 grid-cols-1 items-start gap-6 [overflow-wrap:anywhere] xl:grid-cols-12 xl:gap-7"
      data-testid="home-screen"
    >
      {/* RTL-RIGHT (Start) Desktop Sidebar: Child Profile & Quick-Navigation */}
      <div className="hidden xl:col-span-3 xl:block">
        <OrbitCareSidebarCard
          childAliasFa={childProfile.aliasFa}
          ageLabel={ageLabel}
          weightKgText={childProfile.weightKgText}
          hasProfileDetails={profileHasDetails}
          privateCareEnabled={privateCareEnabled}
          g6pdShieldEnabled={g6pdShieldEnabled}
          onNavigate={navigate}
          onOpenSearch={() => setSearchOpen(true)}
        />
      </div>

      {/* Main Calm & Decluttered Soft-Glass Workspace */}
      <div className="min-w-0 space-y-7 sm:space-y-8 xl:col-span-9">
        {/* 1. Luminous Soft-Glass Hero Sanctuary with 3 Primary Spotlight Actions */}
        <section
          aria-labelledby="home-heading"
          data-testid="home-hero-banner"
          className="mano-card-reveal relative isolate overflow-hidden rounded-[28px] border border-[var(--mano-glass-border)] bg-gradient-to-br from-[var(--mano-family-hero-start)] via-[var(--mano-family-hero-mid)] to-[var(--mano-family-hero-end)] p-5 text-[var(--mano-family-hero-ink)] shadow-[var(--mano-shadow-focal),var(--mano-glass-rim)] sm:p-7"
        >
          <img
            src="/assets/images/img_mano_hero_banner.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.04] dark:opacity-[0.09] mix-blend-luminosity [mask-image:linear-gradient(to_bottom,black_20%,transparent_100%)]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[var(--mano-hero-glow)]/12 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 right-1/3 h-56 w-56 rounded-full bg-[var(--mano-hero-halo)]/12 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-5 md:grid-cols-12 md:gap-7">
            <div className="min-w-0 space-y-3 md:col-span-7 md:space-y-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--mano-primary-border)] bg-white/80 px-3 py-1 text-xs font-bold text-[var(--mano-primary)] backdrop-blur-md dark:border-white/20 dark:bg-white/10 dark:text-[var(--mano-family-hero-muted)]">
                  <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)] dark:text-[var(--mano-hero-halo)]" />
                  <span>دستیار سلامت کودک و خانواده مانو</span>
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <h1
                    id="home-heading"
                    className="font-display-fa min-w-0 flex-1 text-balance text-xl font-bold leading-[1.4] text-[var(--mano-family-hero-ink)] sm:text-3xl lg:text-[1.9rem] lg:leading-[1.34]"
                  >
                    همراه دارویی و مراقبت ایمن کودک مانو
                  </h1>
                  <div className="relative flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full p-1 md:hidden">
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
              </div>

              <OrbitCareHeroTrustStrip />

              {/* 3 Primary Highlighted Soft-Glass Hero Actions */}
              <div className="mano-stagger-grid grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => navigate(FEATURES.symptoms.route)}
                  data-testid="home-cta-symptoms"
                  className="group flex min-h-[54px] min-w-0 items-center justify-center gap-2 rounded-[18px] bg-[var(--mano-primary)] px-4 py-3 text-xs font-bold text-[var(--mano-on-primary)] shadow-[var(--mano-shadow-elevated)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--mano-primary-hover)] sm:text-sm"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-white/16">
                    <ManoFeatureGlyph iconKey="Stethoscope" className="h-[18px] w-[18px] shrink-0" />
                  </span>
                  <span>بررسی علائم کودک</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(FEATURES['fever-dose'].route)}
                  data-testid="home-cta-fever-dose"
                  className="group flex min-h-[54px] min-w-0 items-center justify-center gap-2 rounded-[18px] border border-[var(--mano-glass-border)] bg-[var(--mano-glass-strong)] px-4 py-3 text-xs font-bold text-[var(--mano-family-hero-ink)] shadow-[var(--mano-shadow-glass)] backdrop-blur-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--mano-surface)] dark:border-white/20 dark:bg-white/12 dark:hover:bg-white/18 sm:text-sm"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-white/15 dark:text-[var(--mano-hero-glow)]">
                    <ManoFeatureGlyph iconKey="Calculator" className="h-[18px] w-[18px] shrink-0" />
                  </span>
                  <span>نمایش حجم تب‌بر</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(FEATURES['ask-pharmacist'].route)}
                  data-testid="home-tool-ask-pharmacist"
                  className="group flex min-h-[54px] min-w-0 items-center justify-center gap-2 rounded-[18px] border border-[var(--mano-plum)] bg-[var(--mano-plum)] px-4 py-3 text-xs font-extrabold text-[var(--mano-on-plum)] shadow-[var(--mano-shadow-elevated)] transition-all duration-150 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mano-plum)] sm:text-sm"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-white/18">
                    <ManoFeatureGlyph iconKey="NotebookPen" className="h-[18px] w-[18px] shrink-0" />
                  </span>
                  <span>ارتباط با داروساز</span>
                </button>
              </div>

              {/* Frosted Child Profile Pill + Universal Quick Search Pill */}
              <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--mano-primary-border)]/60 pt-3.5 dark:border-white/15">
                <button
                  type="button"
                  onClick={() => navigate(FEATURES['my-child'].route)}
                  data-testid="home-child-profile-btn"
                  className="flex min-h-[50px] w-full min-w-0 flex-1 items-center gap-3 rounded-full border border-[var(--mano-glass-border)] bg-[var(--mano-glass-strong)] px-3.5 py-2 text-right text-[var(--mano-family-hero-ink)] shadow-[var(--mano-shadow-glass)] backdrop-blur-md transition-all hover:bg-[var(--mano-surface)] dark:border-white/15 dark:bg-white/10 dark:text-[var(--mano-family-hero-ink)] md:w-auto md:min-w-[260px]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--mano-primary-soft)]/85 p-1.5 dark:bg-white/15">
                    <img
                      src="/assets/images/mano-orbit-transparent.png"
                      alt=""
                      className="h-6 w-6 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold text-[var(--mano-family-hero-ink)]">
                      {privateCareEnabled
                        ? 'ورود به حساب خانواده و ایجاد پرونده'
                        : profileHasDetails
                          ? `پرونده کودک — ${childProfile.aliasFa}`
                          : 'ایجاد پرونده کودک من'}
                    </span>
                    <span data-testid="home-child-age" className="mt-0.5 block text-xs text-[var(--mano-family-hero-muted)]">
                      {privateCareEnabled
                        ? 'ثبت و مرور فرزندان در حساب مستقل مراقبت'
                        : `${ageLabel}${childProfile.weightKgText.trim() ? ` · ${toPersianDigits(childProfile.weightKgText.trim())} کیلوگرم` : ''}`}
                    </span>
                  </span>
                  {!privateCareEnabled && g6pdShieldEnabled ? (
                    <span
                      data-testid="home-child-g6pd-indicator"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--mano-danger-ink)]"
                    >
                      <Shield aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--mano-danger)]" />
                      <span>فاویسم</span>
                    </span>
                  ) : null}
                  <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-family-hero-muted)]" />
                </button>

                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  data-testid="home-search-btn"
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full border border-[var(--mano-glass-border)] bg-[var(--mano-glass-bg)] px-4 text-xs font-bold text-[var(--mano-family-hero-ink)] shadow-[var(--mano-shadow-glass)] backdrop-blur-md transition-all hover:bg-[var(--mano-surface)] dark:border-white/20 dark:bg-white/10 dark:text-[var(--mano-family-hero-ink)] sm:w-auto"
                >
                  <Search aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-[var(--mano-primary)] dark:text-[var(--mano-hero-halo)]" />
                  <span>جست‌وجوی سریع</span>
                </button>
              </div>
            </div>

            {/* Floating MANO Mascot on Desktop */}
            <div className="relative hidden items-center justify-center md:col-span-5 md:flex">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-60 w-60 rounded-full bg-gradient-to-br from-[var(--mano-hero-glow)]/40 via-[var(--mano-hero-halo)]/24 to-transparent blur-2xl"
              />
              <div className="relative z-10 flex h-40 w-40 max-w-full items-center justify-center rounded-full border border-white/40 bg-white/25 p-2 shadow-[var(--mano-shadow-focal)] backdrop-blur-md dark:border-white/15 dark:bg-white/5 lg:h-48 lg:w-48">
                <img
                  src="/assets/images/mano-orbit-transparent.png"
                  alt="دستیار دیجیتال سلامت کودک مانو کید"
                  className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(8,37,41,0.38)]"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </section>

        {privateCareEnabled && (
          <nav aria-label="ورود مستقل مانوکید" className="grid gap-2 sm:grid-cols-2">
            <button type="button" className="mano-btn-primary min-h-11 rounded-xl" onClick={()=>navigate({name:'my-child',loginEntry:'family'})}>ورود خانواده</button>
            <button type="button" className="mano-btn-outline min-h-11 rounded-xl" onClick={()=>navigate({name:'ask-pharmacist',loginEntry:'professional'})}>ورود داروساز / پزشک</button>
          </nav>
        )}
        {privateCareEnabled && (
          <button
            type="button"
            onClick={() => navigate({ name: 'care-cards' })}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-4 text-xs font-bold text-[var(--mano-gold-ink)] hover:border-[var(--mano-gold)]"
          >
            <span>ادامهٔ مراقبت داروخانه (کارت مراقبت)</span>
            <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>
        )}

        {/* Unified Connected Workspace Sheet (Hairline-divided, zero box-in-box nesting) */}
        <div className="mano-sheet">
          {!privateCareEnabled && <HomeActiveSafetyDigestCard embedded />}

          {/* Bold Pharmacist Connection Spotlight */}
          <section
            aria-labelledby="home-pharmacist-heading"
            data-testid="home-pharmacist-spotlight"
            className="mano-sheet-section mano-sheet-band-lavender min-w-0"
          >
            <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-[var(--mano-plum-border)]/45 bg-[var(--mano-plum)] text-[var(--mano-on-plum)] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_-3px_rgba(91,69,139,0.35)]">
                  <ManoFeatureGlyph iconKey="NotebookPen" className="h-[22px] w-[22px] shrink-0" />
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 id="home-pharmacist-heading" className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
                      ارتباط و مشاوره با دکتر داروساز
                    </h2>
                    <span className="rounded-full border border-[var(--mano-plum-border)] bg-[var(--mano-surface)]/85 px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-plum-ink)]">
                      آماده‌سازی پرسش دارویی
                    </span>
                  </div>
                  <p className="text-xs leading-6 text-[var(--mano-muted)]">
                    پرسش درباره دوز شربت، تداخل دارویی، فاویسم یا مکمل کودک را منظم ثبت کنید تا در گفتگو با دکتر داروساز مرور شود.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate(FEATURES['ask-pharmacist'].route)}
                data-testid="home-pharmacist-spotlight-btn"
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--mano-plum)] px-5 py-2.5 text-xs font-extrabold text-[var(--mano-on-plum)] shadow-[var(--mano-shadow-elevated)] transition-all hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mano-plum)] sm:text-sm"
              >
                <span>شروع ارتباط با داروساز</span>
                <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </section>

          <section aria-label="پیگیری و واکسیناسیون" className="mano-sheet-section mano-sheet-band-sage min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] ${HARMONIC_FAMILIES.lagoon.iconTileClass}`}>
                  <ManoFeatureGlyph iconKey="Syringe" className="h-[18px] w-[18px] shrink-0" />
                </span>
                <h2 className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">پیگیری مراقبت و واکسیناسیون کودک</h2>
              </div>
              <span className="rounded-full bg-[var(--mano-surface)]/80 px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-primary)] dark:bg-[var(--mano-primary-soft)]">
                برنامه کشوری واکسن
              </span>
            </div>
            {!privateCareEnabled && (
              <button
                type="button"
                onClick={() => navigate({ name: 'vaccines' })}
                className="group flex min-h-[46px] w-full min-w-0 items-center justify-between gap-3 rounded-[14px] bg-[var(--mano-surface)]/80 px-3.5 py-2 text-right transition-colors hover:bg-[var(--mano-surface)]"
              >
                <span data-testid="home-vaccine-next-summary" className="min-w-0 text-xs font-semibold leading-6 text-[var(--mano-ink)] [overflow-wrap:anywhere]">
                  {vaccineBirthDateEpochMs == null
                    ? 'تاریخ تولد کودک را برای زمان‌بندی واکسن‌ها ثبت کنید.'
                    : vaccineSummary.nextUpcoming?.definition.titleFa
                      ? `موعد بعدی: ${vaccineSummary.nextUpcoming.definition.titleFa}`
                      : 'در جدول فعلی نوبت آینده‌ای نمایش داده نمی‌شود.'}
                </span>
                <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)] transition-transform group-hover:-translate-x-0.5" />
              </button>
            )}
            {privateCareEnabled && (
              <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[44px] text-right text-xs font-bold text-[var(--mano-primary)]">
                مشاهده سوابق ثبت‌شده واکسن در حساب خانواده
              </button>
            )}
            <p data-testid="home-follow-up-safety" className="text-xs leading-6 text-[var(--mano-muted)]">
              در صورت بروز علائم خطر فوراً به اورژانس مراجعه کنید؛ برای تداوم یا تشدید علائم با پزشک مشورت کنید.
            </p>
          </section>

          {/* 2. Connected Daily Tools + Fever Timeline Split */}
          <div className="mano-editorial-open !border-t-0 !py-0 grid grid-cols-1 items-stretch divide-y divide-[var(--mano-hairline)] lg:grid-cols-12 lg:divide-x lg:divide-x-reverse lg:divide-y-0">
            <section aria-labelledby="home-daily-tools-heading" className="mano-sheet-section min-w-0 space-y-4 lg:col-span-7">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold tracking-wide text-[var(--mano-primary)]">دسترسی سریع</p>
                  <h2 id="home-daily-tools-heading" className="font-display-fa mt-0.5 text-lg font-bold text-[var(--mano-ink)]">
                    ابزارهای کلیدی مراقبت
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--mano-band-sage)] px-3.5 text-xs font-bold text-[var(--mano-primary)] transition-colors hover:bg-[var(--mano-primary-soft)]"
                >
                  <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span>جست‌وجو</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {PRACTICAL_TOOL_IDS.map(renderFeature)}
              </div>

              <div className="pt-1" data-testid="home-more-tools-panel">
                <details
                  data-testid="home-more-tools-disclosure"
                  className="mano-disclosure group min-w-0 border-t border-[var(--mano-hairline)] pt-1.5"
                >
                  <summary
                    data-testid="home-more-tools-toggle"
                    className="flex min-h-[48px] w-full min-w-0 cursor-pointer list-none items-center justify-between gap-2 rounded-[14px] px-2 py-2 text-xs font-bold leading-[1.4] text-[var(--mano-ink)] transition-colors hover:bg-[var(--mano-surface-soft)]/70 hover:text-[var(--mano-primary)]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="min-w-0 [overflow-wrap:anywhere]">سایر ابزارها و راهنماها</span>
                      <span className="rounded-full bg-[var(--mano-band-sage)] px-2 py-0.5 text-[11px] font-bold text-[var(--mano-primary)]">
                        {toPersianDigits(remainingToolCount)}
                      </span>
                    </span>
                    <ChevronDown aria-hidden="true" className="mano-disclosure-chevron h-4 w-4 shrink-0 text-[var(--mano-muted)]" />
                  </summary>
                  <div className="space-y-3 border-t border-[var(--mano-hairline)] pb-1 pt-3">
                    {GUIDE_GROUPS.map((group) => (
                      <div key={group.id} data-testid={`home-guide-group-${group.id}`} className="space-y-1.5">
                        <p className="px-0.5 text-[11px] font-bold text-[var(--mano-muted)]">{group.titleFa}</p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {group.featureIds.map(renderFeature)}
                        </div>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            </section>

            <div className="min-w-0 bg-[var(--mano-surface-soft)]/35 lg:col-span-5">
              <FeverDoseTimelineCard compact embedded />
            </div>
          </div>

          {/* 3. Compact Emergency & Clinic Visit Strip */}
          <section
            aria-labelledby="home-records-heading"
            className="mano-sheet-section mano-sheet-band-coral min-w-0 space-y-4"
          >
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="home-records-heading" className="font-display-fa text-base font-bold text-[var(--mano-ink)]">
                  اورژانس و گزارش ویزیت
                </h2>
                <p className="mt-1 text-xs leading-6 text-[var(--mano-danger-ink)]">
                  تب ۳۸ درجه در نوزاد زیر ۳ ماه یا علائم شدید (تنگی نفس، بی‌حالی شدید، تشنج): مراجعه فوری به اورژانس.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mano-danger-soft)] px-2.5 py-1 text-xs font-bold text-[var(--mano-danger)]">
                <ShieldAlert aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>آماده در شرایط فوری</span>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setEmergencyOpen(true)}
                data-testid="open-offline-emergency-btn"
                aria-haspopup="dialog"
                className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-full bg-[var(--mano-danger-solid)] px-4 py-2.5 text-right text-xs font-bold text-[var(--mano-on-danger)] transition-colors hover:bg-[var(--mano-danger-solid-hover)]"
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
                className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-full bg-[var(--mano-surface)]/90 px-4 py-2.5 text-right text-xs font-bold text-[var(--mano-primary)] transition-colors hover:bg-[var(--mano-surface)]"
              >
                <span>راهنمای مراقبت غیردارویی تب در خانه</span>
                <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
              </button>
            </div>

            <details className="mano-disclosure group min-w-0 border-t border-[var(--mano-hairline)] pt-2">
              <summary className="flex min-h-[48px] w-full min-w-0 cursor-pointer list-none items-center justify-between gap-2 px-1 py-2 text-xs font-bold leading-[1.4] text-[var(--mano-ink)] transition-colors hover:text-[var(--mano-primary)]">
                <span className="flex min-w-0 items-center gap-2">
                  <ClipboardList aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">باز کردن کارت آماده تحویل به داروخانه و مطب (چاپ / PDF)</span>
                </span>
                <ChevronDown aria-hidden="true" className="mano-disclosure-chevron h-4 w-4 shrink-0 text-[var(--mano-muted)]" />
              </summary>
              <div className="pt-3">
                <PharmacyClinicSummaryCard compact embedded />
              </div>
            </details>
          </section>

          {/* 4. Supplements & Hygiene Clean Divided List */}
          <section
            aria-labelledby="home-supplements-heading"
            data-testid="home-supplements-card"
            className="mano-sheet-section mano-sheet-band-warm min-w-0 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] ${HARMONIC_FAMILIES.honey.iconTileClass}`}>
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

            <div className="grid grid-cols-1 gap-x-6 divide-y divide-[var(--mano-hairline)] sm:grid-cols-2">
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
                  className="mano-subrow group flex min-h-[60px] min-w-0 items-center gap-3 px-2 py-2.5 text-right"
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

      </div>

      <NonDrugFeverCareSheet open={comfortSheetOpen} onClose={() => setComfortSheetOpen(false)} />
      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
};
