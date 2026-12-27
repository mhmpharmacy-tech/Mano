import photos from '../data/catalog-review/published-product-photos.json';
import { isOwnerCatalogVisible } from '../domain/unifiedProductReview.ts';
import { normalizedPackshotPath } from '../domain/normalizedPackshotPath.ts';
import { MessageCircle, MessagesSquare } from 'lucide-react';
import { privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  ChevronLeft,
  Layers,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { initialAgeMonthsFromProfile } from '../domain/liquidDoseVisualizerEngine.ts';
import { loadG6pdShieldEnabled } from '../domain/g6pdActiveShield.ts';
import { useSafetyClock } from '../hooks/useSafetyClock.ts';
import { HomeActiveSafetyDigestCard } from '../components/HomeActiveSafetyDigestCard.tsx';
import { FeverDoseTimelineCard } from '../components/FeverDoseTimelineCard.tsx';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { FEATURES, FEATURE_GROUPS, type FeatureId } from '../navigation/featureCatalog.ts';
import { RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS } from '../data/supplementsHygiene.ts';
import { ManoSupplementGlyph, SUPPLEMENT_3D_ICON_PATHS } from '../components/ManoSupplementGlyph.tsx';
import { ManoFeatureGlyph } from '../components/ManoFeatureGlyph.tsx';
import { getFeatureTheme, HARMONIC_FAMILIES } from '../components/featureTheme.ts';
import { AccessibleDialog } from '../components/AccessibleDialog.tsx';
import { NonDrugFeverCareSheet } from '../components/NonDrugFeverCareSheet.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';
import { OrbitCareHeroTrustStrip } from '../components/OrbitCareDashboardSections.tsx';

const shelfKeys = new Set(['base:alhavi-adokid','base:alhavi-neo-zinc','variant:var_iron_liposofer_forte','variant:var_multi_vivakids_drops']);
const shelfPhotos = photos.entries.filter(p=>shelfKeys.has(p.productKey) && isOwnerCatalogVisible(p.productKey));

// Curated 6 high-frequency daily essentials (Hero already groups symptom, fever, nutrition and pharmacist entry).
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
  'nutrition',
  'growth',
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

const HOME_ROLE_CARD = 'mano-entry-card flex min-h-[72px] w-full min-w-0 items-center gap-[12px] rounded-2xl border px-[16px] py-[12px] text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]';
const HOME_ROLE_ICON = 'mano-entry-decoration flex size-[40px] shrink-0 items-center justify-center rounded-xl';

type ToolboxSheetKey = 'core' | 'supplements' | 'more';

export const HomeScreen: React.FC = () => {
  const { navigate, setSearchOpen, childProfile, vaccineBirthDateEpochMs, vaccineSummary } = useMano();
  useSafetyClock();
  const g6pdShieldEnabled = loadG6pdShieldEnabled();
  const knownAgeMonths = initialAgeMonthsFromProfile(childProfile, vaccineBirthDateEpochMs);
  const ageLabel = knownAgeMonths === null ? 'سن کودک ثبت نشده است' : `${toPersianDigits(knownAgeMonths)} ماه`;
  const profileHasDetails = knownAgeMonths !== null || Boolean(childProfile.weightKgText.trim()) || Boolean(childProfile.allergiesFa.trim());
  const [railGroup, setRailGroup] = useState<string | null>(null);
  const [comfortSheetOpen, setComfortSheetOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [activeSheet, setActiveSheet] = useState<ToolboxSheetKey | null>(null);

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
        onClick={() => {
          setActiveSheet(null);
          navigate(feature.route);
        }}
        title={feature.descriptionFa}
        aria-label={`${feature.labelFa} — ${feature.descriptionFa}`}
        data-testid={`home-tool-${id}`}
        className="group flex min-h-[96px] w-full min-w-0 flex-col items-start justify-between gap-2 rounded-[18px] border border-[var(--mano-border)]/80 bg-[var(--mano-surface)]/92 p-3.5 text-right shadow-[0_2px_8px_-4px_rgba(12,48,46,0.12)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--mano-primary-border)] hover:bg-[var(--mano-primary-soft)]/30 hover:shadow-[var(--mano-shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mano-primary)]"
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
        <div className="w-full min-w-0 space-y-0.5">
          <span className="font-display-fa block w-full min-w-0 text-sm font-extrabold leading-[1.4] text-[var(--mano-ink)] [overflow-wrap:anywhere] group-hover:text-[var(--mano-primary)]">
            {feature.labelFa}
          </span>
          <span className="block w-full min-w-0 break-words text-xs leading-[1.5] text-[var(--mano-muted)]">
            {feature.descriptionFa}
          </span>
        </div>
      </button>
    );
  };

  const renderHeroRail = (ids: readonly string[], side: string) => (
    <nav aria-label={side === 'start' ? 'دسته‌های آغاز' : 'دسته‌های پایان'} className="grid min-w-0 grid-cols-2 gap-2 xl:grid-cols-1 xl:content-center">
      {FEATURE_GROUPS.filter(group => ids.includes(group.id)).map(group => {
        const icons = { care: 'Stethoscope', tracking: 'ClipboardList', learn: 'BookOpen', profile: 'Baby' } as const;
        return (
          <button key={group.id} type="button" aria-haspopup="dialog" onClick={() => setRailGroup(group.id)}
            data-testid={'home-hero-category-' + group.id}
            className="flex min-h-[72px] min-w-0 items-center gap-2 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-2.5 text-start text-[var(--mano-ink)] shadow-[var(--mano-shadow-card)] hover:bg-[var(--mano-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]"><ManoFeatureGlyph iconKey={icons[group.id]} className="size-6" /></span>
            <span className="min-w-0 flex-1 text-sm font-extrabold leading-6">{group.titleFa}</span>
            <ChevronLeft aria-hidden="true" className="size-4 shrink-0 text-[var(--mano-muted)]" />
          </button>
        );
      })}
    </nav>
  );
  const selectedRailGroup = FEATURE_GROUPS.find(group => group.id === railGroup);

  return (
    <div
      className="mano-flow-page min-w-0 space-y-5 [overflow-wrap:anywhere] sm:space-y-8"
      data-testid="home-screen"
    >
      <section aria-label="مسیر ورود به مانوکید" data-testid="home-role-entry" className="space-y-3">
        {privateCareEnabled && (
          <button
            type="button"
            data-testid="home-continue-care"
            aria-label="ادامهٔ مراقبت داروخانه (کارت مراقبت)"
            aria-describedby="home-continue-care-description"
            onClick={() => navigate({ name: 'care-cards' })}
            className="flex min-h-[64px] w-full min-w-0 items-center gap-3 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] px-4 py-3 text-start text-[var(--mano-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mano-primary)]"
          >
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--mano-surface)]">
              <ManoFeatureGlyph iconKey="NotebookPen" className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-extrabold leading-6">ادامهٔ مراقبت داروخانه (کارت مراقبت)</span>
              <span id="home-continue-care-description" className="block text-xs leading-6 text-[var(--mano-muted)]">مشاهده دستور داروساز، پیام‌ها و ثبت پیگیری کودک</span>
            </span>
            <ArrowLeft aria-hidden="true" className="h-5 w-5 shrink-0" />
          </button>
        )}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-2.5">
          <button
            type="button"
            data-testid="home-family-entry"
            aria-labelledby="home-family-title"
            aria-describedby="home-family-description"
            onClick={() => navigate(privateCareEnabled ? { name: 'my-child', loginEntry: 'family' } : { name: 'my-child' })}
            className={HOME_ROLE_CARD + ' border-[var(--mano-primary)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]'}
          >
            <span aria-hidden="true" className={HOME_ROLE_ICON + ' bg-white/15'}><ManoFeatureGlyph iconKey="Baby" className="size-[20px]" /></span>
            <span className="min-w-0 flex-1">
              <span id="home-family-title" className="block text-sm font-extrabold leading-[1.4]">{privateCareEnabled ? 'ورود خانواده' : 'فضای خانواده'}</span>
              <span id="home-family-description" className="block text-xs leading-[1.4]">{privateCareEnabled ? 'ورود به حساب مراقبت و پروندهٔ کودک' : 'پروندهٔ محلی کودک روی همین دستگاه'}</span>
            </span>
            <ArrowLeft aria-hidden="true" className="mano-entry-decoration size-[20px] shrink-0" />
          </button>
          <button
            type="button"
            data-testid="home-pharmacist-entry"
            aria-labelledby="home-pharmacist-title"
            aria-describedby="home-pharmacist-description"
            onClick={() => navigate(privateCareEnabled ? { name: 'ask-pharmacist', loginEntry: 'professional' } : { name: 'pharmacist-portal' })}
            className={HOME_ROLE_CARD + ' border-[var(--mano-plum-border)] bg-[var(--mano-surface)] text-[var(--mano-plum-ink)] hover:bg-[var(--mano-plum-soft)]'}
          >
            <span aria-hidden="true" className={HOME_ROLE_ICON + ' bg-[var(--mano-plum-soft)]'}><ManoFeatureGlyph iconKey="NotebookPen" className="size-[20px]" /></span>
            <span className="min-w-0 flex-1">
              <span id="home-pharmacist-title" className="block text-sm font-extrabold leading-[1.4]">{privateCareEnabled ? 'ورود داروساز' : 'راهنمای پرتال داروسازان'}</span>
              <span id="home-pharmacist-description" className="block text-xs leading-[1.4] text-[var(--mano-muted)]">{privateCareEnabled ? 'ورود به میز کار مستقل داروخانه' : 'مسیر آشنایی با ابزارهای داروساز'}</span>
            </span>
            <ArrowLeft aria-hidden="true" className="mano-entry-decoration size-[20px] shrink-0" />
          </button>
        </div>
        {!privateCareEnabled && (
          <p className="text-xs leading-6 text-[var(--mano-muted)]">در این نسخه، ابزارهای آموزشی در دسترس‌اند؛ حساب مستقل مراقبت فعال نیست.</p>
        )}
      </section>

      {/* 1. Luminous Soft-Glass Hero Sanctuary — Product Introduction & Quick Actions */}
      <section
        aria-labelledby="home-heading"
        data-testid="home-hero-banner" data-reference-hero
        className="relative isolate overflow-hidden rounded-[28px] border border-[var(--mano-glass-border)] bg-gradient-to-br from-[var(--mano-family-hero-start)] via-[var(--mano-family-hero-mid)] to-[var(--mano-family-hero-end)] p-5 text-[var(--mano-family-hero-ink)] shadow-[var(--mano-shadow-focal),var(--mano-glass-rim)] sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[var(--mano-hero-glow)]/14 via-transparent to-[var(--mano-hero-halo)]/14 dark:from-[var(--mano-hero-glow)]/18 dark:via-transparent dark:to-[var(--mano-hero-halo)]/12"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[var(--mano-hero-glow)]/20 blur-3xl dark:bg-[var(--mano-hero-glow)]/24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-1/4 h-60 w-60 rounded-full bg-[var(--mano-hero-halo)]/20 blur-3xl dark:bg-[var(--mano-hero-halo)]/16"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/40 via-white/10 to-transparent dark:from-white/[0.08] dark:via-white/[0.02] dark:to-transparent"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-4 md:grid-cols-12 md:gap-7">
          <div className="min-w-0 space-y-3 md:col-span-7 md:space-y-3.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0 sm:gap-y-2">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--mano-primary-border)] bg-white/80 px-3 py-1 text-xs font-bold text-[var(--mano-primary)] backdrop-blur-md dark:border-white/20 dark:bg-white/10 dark:text-[var(--mano-family-hero-muted)]">
                <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)] dark:text-[var(--mano-hero-halo)]" />
                <span>راهنمای خانواده و داروساز</span>
              </span>
              <a
                href="#/product-atlas"
                data-testid="home-atlas-shortcut"
                className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] px-3 text-xs font-extrabold text-[var(--mano-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"
              >
                <span aria-hidden="true"><ManoFeatureGlyph iconKey="Pill" className="h-4 w-4 shrink-0" /></span>
                <span>اطلس محصولات</span>
              </a>
            </div>

            <div className="flex min-w-0 items-center gap-3">
              <h1
                id="home-heading"
                className="font-display-fa min-w-0 flex-1 text-balance text-xl font-extrabold leading-[1.48] tracking-normal text-[var(--mano-family-hero-ink)] sm:text-3xl sm:leading-[1.42] lg:text-[1.95rem] lg:leading-[1.38]"
              >
                <span className="orbit-mobile">مانو کید، همراه مراقبت دارویی کودک</span>
                <span className="orbit-wide">مانو کید؛ مراقبت هوشمند دارویی کودک</span>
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

            {/* Start by family need, not a medication name */}
            <div className="mano-stagger-grid grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(FEATURES.symptoms.route)}
                data-testid="home-cta-symptoms"
                className="group flex min-h-[54px] min-w-0 items-center justify-center gap-2.5 rounded-[18px] bg-[var(--mano-primary)] px-3.5 py-3.5 text-xs font-bold text-[var(--mano-on-primary)] shadow-[var(--mano-shadow-elevated)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--mano-primary-hover)] sm:px-4 sm:text-sm"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-white/16">
                  <ManoFeatureGlyph iconKey="Stethoscope" className="h-[18px] w-[18px] shrink-0" />
                </span>
                <span className="min-w-0 break-words text-center leading-5">علائم و بیماری‌ها</span>
              </button>

              <button
                type="button"
                onClick={() => navigate({ name: 'faq', guide: 'fever' })}
                data-testid="home-cta-fever-guide"
                className="group flex min-h-[54px] min-w-0 items-center justify-center gap-2.5 rounded-[18px] border border-[var(--mano-glass-border)] bg-[var(--mano-glass-strong)] px-3.5 py-3.5 text-xs font-bold text-[var(--mano-family-hero-ink)] shadow-[var(--mano-shadow-glass)] backdrop-blur-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--mano-surface)] dark:border-white/20 dark:bg-white/12 dark:hover:bg-white/18 sm:px-4 sm:text-sm"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)] dark:bg-white/15 dark:text-[var(--mano-hero-glow)]">
                  <ManoFeatureGlyph iconKey="Thermometer" className="h-[18px] w-[18px] shrink-0" />
                </span>
                <span className="min-w-0 break-words text-center leading-5">تب و درد</span>
              </button>


              <button
                type="button"
                onClick={() => navigate({ name: 'faq', guide: 'nutrition' })}
                data-testid="home-cta-nutrition-guide"
                className="flex min-h-[54px] min-w-0 items-center justify-center gap-2.5 rounded-[18px] border border-[var(--mano-glass-border)] bg-[var(--mano-glass-strong)] px-3 py-3.5 text-xs font-bold text-[var(--mano-family-hero-ink)] transition-colors hover:bg-[var(--mano-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] sm:text-sm"
              >
                <ManoFeatureGlyph iconKey="Utensils" className="h-[18px] w-[18px] shrink-0" />
                <span className="min-w-0 break-words text-center leading-5">رشد، تغذیه و مکمل</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(FEATURES['ask-pharmacist'].route)}
                data-testid="home-tool-ask-pharmacist"
                className="group flex min-h-[54px] min-w-0 items-center justify-center gap-2.5 rounded-[18px] border border-[var(--mano-plum)] bg-[var(--mano-plum)] px-4 py-3.5 text-xs font-extrabold text-[var(--mano-on-plum)] shadow-[var(--mano-shadow-elevated)] transition-all duration-150 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mano-plum)] sm:text-sm"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-white/18">
                  <ManoFeatureGlyph iconKey="NotebookPen" className="h-[18px] w-[18px] shrink-0" />
                </span>
                <span className="min-w-0 break-words text-center leading-5">پرسش غیرفوری از داروساز</span>
              </button>
            </div>

            <div className="hero-text relative overflow-hidden space-y-3 rounded-[22px] border border-white/70 bg-gradient-to-br from-white/75 via-white/55 to-[var(--mano-glass-tint-sage)] p-3.5 antialiased shadow-[var(--mano-shadow-glass),var(--mano-glass-rim)] backdrop-blur-xl sm:p-6 dark:border-white/15 dark:from-white/[0.12] dark:via-white/[0.07] dark:to-white/[0.03]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-l from-transparent via-white/85 to-transparent dark:via-white/30"
              />
              <p className="max-w-xl pe-1 text-[14px] font-medium leading-[1.92] tracking-normal text-[var(--mano-family-hero-ink)]/95 sm:text-[15.5px] sm:leading-[1.9]">
                مراقبت آرام‌تر کودک با اطلاعات روشن و ثبت‌های منظم؛ از علائم و مراقبت امروز تا رشد و تغذیه، در کنار پزشک و داروساز.
              </p>
              <div className="grid grid-cols-1 gap-2.5 pt-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => setEmergencyOpen(true)}
                  data-testid="hero-quick-emergency-btn"
                  aria-haspopup="dialog"
                  className="group inline-flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-full border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-3.5 py-2.5 text-[13px] font-bold leading-5 tracking-normal text-[var(--mano-danger-ink)] shadow-[var(--mano-shadow-card)] transition-all duration-300 ease-[var(--mano-ease-spring)] hover:-translate-y-0.5 hover:bg-[var(--mano-danger-solid)] hover:text-[var(--mano-on-danger)] active:scale-[0.98] sm:px-4 sm:text-[13.5px]"
                >
                  <ShieldAlert aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 break-words text-center">راهنمای اورژانس</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(FEATURES['ask-pharmacist'].route)}
                  data-testid="hero-quick-pharmacist-btn"
                  className="group inline-flex min-h-[44px] min-w-0 items-center justify-center gap-2 rounded-full border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] px-4 py-2.5 text-[13px] font-semibold leading-5 tracking-normal text-[var(--mano-plum-ink)] shadow-[var(--mano-shadow-card)] transition-all duration-300 ease-[var(--mano-ease-spring)] hover:-translate-y-0.5 hover:bg-[var(--mano-plum)] hover:text-[var(--mano-on-plum)] active:scale-[0.98] sm:w-auto sm:text-[13.5px]"
                >
                  <ManoFeatureGlyph iconKey="NotebookPen" className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 break-words text-center">تنظیم پرسش دارویی</span>
                  <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 ease-[var(--mano-ease-spring)] group-hover:-translate-x-0.5" />
                </button>
              </div>
            </div>

            <p className="orbit-wide orbit-intro">محاسبه حجم دارو، بررسی علائم و راهنمای مکمل‌های کودک در کنار پزشک و داروساز</p>
            <div className="flex flex-wrap items-center gap-3 border-t border-[var(--mano-primary-border)]/60 pt-4 dark:border-white/15">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                data-testid="home-search-btn" data-reference-search
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-full border border-[var(--mano-glass-border)] bg-[var(--mano-glass-strong)] px-5 py-2.5 text-xs font-bold text-[var(--mano-family-hero-ink)] shadow-[var(--mano-shadow-glass)] backdrop-blur-md transition-all hover:bg-[var(--mano-surface)] dark:border-white/20 dark:bg-white/10 dark:text-[var(--mano-family-hero-ink)] sm:w-auto"
              >
                <Search aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-[var(--mano-primary)] dark:text-[var(--mano-hero-halo)]" />
                <span>جست‌وجوی سریع علائم، دارو، مکمل یا بیماری کودک…</span>
              </button>
            </div>
            <div className="orbit-wide orbit-topics">
              <button type="button" onClick={()=>navigate({name:'fever-dose'})}>💊 دوز تب‌بر</button>
              <button type="button" onClick={()=>navigate({name:'supplements-hygiene'})}>☀️ ویتامین D3</button>
              <button type="button" onClick={()=>navigate({name:'symptoms'})}>🌡️ بررسی تب</button>
              <button type="button" onClick={()=>navigate({name:'product-atlas'})}>🧴 اطلس دارو</button>
              <button type="button" onClick={()=>navigate({name:'vaccines'})}>📅 تقویم واکسن</button>
            </div>
          </div>

          {/* Floating MANO Mascot on Desktop */}
          <div className="relative hidden items-center justify-center md:col-span-5 md:flex">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-60 w-60 rounded-full bg-gradient-to-br from-[var(--mano-hero-glow)]/40 via-[var(--mano-hero-halo)]/24 to-transparent blur-2xl"
            />
            <div className="mano-reference-mascot relative z-10 flex h-40 w-40 max-w-full items-center justify-center rounded-full border border-white/40 bg-white/25 p-2 shadow-[var(--mano-shadow-focal)] backdrop-blur-md dark:border-white/15 dark:bg-white/5 lg:h-48 lg:w-48">
              <picture className="contents">
                <source media="(min-width: 75rem) and (prefers-color-scheme: light)" srcSet="/assets/orbit/companion.webp"/>
              <img
                src="/assets/images/mano-orbit-transparent.png"
                alt="دستیار دیجیتال سلامت کودک مانو کید"
                className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(8,37,41,0.38)]"
                referrerPolicy="no-referrer"
              />
              </picture>
            </div>
          </div>
        </div>
      </section>
      <div className="orbit-profile-strip">
            <div className="orbit-wide orbit-child-intro"><b>پرونده کودک من</b><small>ثبت سن و وزن برای بررسی دارو، رشد و واکسن</small></div>
            <div className="orbit-wide orbit-shortcuts">
              <button type="button" onClick={()=>navigate({name:'my-child'})}>مشخصات کودک</button>
              <button type="button" onClick={()=>navigate({name:'growth'})}>پایش رشد</button>
              <button type="button" onClick={()=>navigate({name:'vaccines'})}>واکسن بعدی</button>
            </div>
            <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigate(FEATURES['my-child'].route)}
                  data-testid="home-child-profile-btn"
                  className="flex min-h-[50px] w-full min-w-0 flex-1 items-center gap-3 rounded-full border border-[var(--mano-glass-border)] bg-[var(--mano-glass-strong)] px-3.5 py-2 text-right text-[var(--mano-family-hero-ink)] shadow-[var(--mano-shadow-glass)] backdrop-blur-md transition-all hover:bg-[var(--mano-surface)] dark:border-white/15 dark:bg-white/10 dark:text-[var(--mano-family-hero-ink)] md:w-auto md:min-w-[260px]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--mano-primary-soft)]/85 p-1.5 dark:bg-white/15">
                    <ManoFeatureGlyph iconKey="Baby" className="h-6 w-6 text-[var(--mano-primary)]" />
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

            </div>
      </div>
      {selectedRailGroup && (
        <AccessibleDialog id="home-hero-category-dialog" label={selectedRailGroup.titleFa}
          onClose={() => setRailGroup(null)} closeOnBackdrop
          backdropClassName="fixed inset-0 z-50 flex items-end justify-center bg-[var(--mano-overlay)]/65 sm:items-center sm:p-4"
          panelClassName="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-[var(--mano-surface)] p-5 shadow-[var(--mano-shadow-focal)] sm:rounded-3xl">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-display-fa text-lg font-extrabold">{selectedRailGroup.titleFa}</h2>
            <button type="button" onClick={() => setRailGroup(null)} aria-label="بستن" className="mano-btn-outline min-h-[44px] min-w-[44px]"><X className="size-5" /></button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">{selectedRailGroup.featureIds.map(id => (
            <div key={id} onClick={() => setRailGroup(null)}>{renderFeature(id)}</div>
          ))}</div>
        </AccessibleDialog>
      )}

      <section aria-label="مسیرهای اصلی مراقبت" className="mano-reference-home-tiles" data-testid="reference-care-tiles">
        {([
          { id: 'fever-dose', title: 'محاسبه‌گر دوز دارو و تب‌بر', detail: 'حجم دارو، ثبت دما و مرور نوبت‌های ثبت‌شده', icon: 'Thermometer', tone: 'rose' },
          { id: 'product-atlas', title: 'قفسه مکمل‌های کودکان', detail: 'جست‌وجو و مقایسه بر اساس نام، بسته و غلظت', icon: 'Pill', tone: 'amber' },
          { id: 'symptoms', title: 'بررسی علائم و راهنمای مراقبت', detail: 'نشانه‌های خطر و قدم بعدی برای خانواده', icon: 'Stethoscope', tone: 'teal' },
          { id: 'ask-pharmacist', title: 'گفت‌وگو با داروساز', detail: 'پرسش غیرفوری دربارهٔ مصرف و تداخل‌ها', icon: 'NotebookPen', tone: 'violet' },
        ] as const).map(item => (
          <button key={item.id} type="button" className="mano-reference-tile" data-tone={item.tone}
            data-testid={'reference-care-' + item.id} onClick={() => navigate({ name: item.id })}>
            <span className="orbit-tile-art" aria-hidden="true">
              {item.tone==='amber' ? <span className="orbit-shelf">{shelfPhotos.map(photo=>
                <img key={photo.productKey} src={normalizedPackshotPath(photo.path,photo.sha256)} alt=""/>)}</span>
              : item.tone==='rose' ? <img src="/assets/orbit/fever.webp" alt=""/>
              : item.tone==='teal' ? <img src="/assets/orbit/care.webp" alt=""/>
              : <><MessagesSquare className="orbit-mobile"/><MessageCircle className="orbit-mobile"/><span className="orbit-wide orbit-dialogue"><span>پرسش از داروساز مانو کید</span><span>سلام، برای بررسی تداخل داروها چه اطلاعاتی لازم است؟</span></span></>}
            </span>
            <span className="min-w-0"><strong>{item.title}</strong><small>{item.detail}</small></span>
            <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
          </button>
        ))}
      </section>
      <nav className="orbit-wide orbit-links" aria-label="میان‌برهای مراقبت">
        <button type="button" onClick={()=>setEmergencyOpen(true)}>⚠ راهنمای اورژانس و علائم هشدار</button>
        {(['syrup-scanner','vaccines','medicines','growth','product-atlas'] as const).map((name,i)=>
          <button type="button" key={name} onClick={()=>navigate({name})}>
            {['اسکنر شربت و دارو','جدول واکسیناسیون','راهنمای داروها','نمودار پایش رشد','اطلس محصولات کودک'][i]}
          </button>)}
      </nav>
      <div className="grid gap-2 lg:grid-cols-2">
        <div className="order-2 xl:order-1">{renderHeroRail(['care', 'tracking'], 'start')}</div>
        <div className="order-3">{renderHeroRail(['learn', 'profile'], 'end')}</div>
      </div>
      <div className="orbit-secondary">
            <OrbitCareHeroTrustStrip />


      </div>

      {/* Product discovery follows the primary care actions; keep its direct entry. */}
      <button type="button" data-testid="home-product-atlas" onClick={() => navigate({ name: 'product-atlas' })} className="flex min-h-[64px] w-full items-center justify-between gap-[8px] rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-[12px] text-right focus-visible:outline-2 focus-visible:outline-offset-2">
        <span className="flex min-w-0 flex-1 items-center gap-[8px]"><span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[14px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]"><ManoFeatureGlyph iconKey="Pill" className="h-[24px] w-[24px]" /></span><span data-testid="home-atlas-copy" className="min-w-0 flex-1"><span className="block font-extrabold text-[var(--mano-primary)]">اطلس محصولات مانو</span><span className="block text-xs leading-6 text-[var(--mano-muted)]">شناخت بسته‌بندی دارو، مکمل و شیر خشک</span></span></span>
        <ArrowLeft aria-hidden="true" className="h-[20px] w-[20px] shrink-0" />
      </button>

      {/* Unified Connected Workspace Sheet — Product Discovery, Quick Tools & Supplements */}
      <div className="mano-sheet">
        {!privateCareEnabled && <HomeActiveSafetyDigestCard embedded />}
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

        {!privateCareEnabled && <FeverDoseTimelineCard compact embedded />}
        {/* Bold Pharmacist Connection Spotlight */}
        <section
          aria-labelledby="home-pharmacist-heading"
          data-testid="home-pharmacist-spotlight"
          className="mano-sheet-section mano-sheet-band-lavender min-w-0"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-[var(--mano-plum-border)]/45 bg-[var(--mano-plum)] text-[var(--mano-on-plum)] shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_-3px_rgba(91,69,139,0.35)]">
                <ManoFeatureGlyph iconKey="NotebookPen" className="h-[22px] w-[22px] shrink-0" />
              </span>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="home-pharmacist-heading" className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
                    پرسش دارویی و مشاوره غیرفوری
                  </h2>
                  <span className="rounded-full border border-[var(--mano-plum-border)] bg-[var(--mano-surface)]/85 px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-plum-ink)]">
                    آماده‌سازی پرسش دارویی
                  </span>
                </div>
                <p className="text-xs leading-6 text-[var(--mano-muted)]">
                  پرسش دارویی کودک را برای گفت‌وگو با داروساز آماده کنید. ارسال آنلاین به فعال‌بودن حساب و داروخانه پذیرنده بستگی دارد؛ برای علائم خطر منتظر پاسخ نمانید.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(FEATURES['ask-pharmacist'].route)}
              data-testid="home-pharmacist-spotlight-btn"
              className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2.5 rounded-full bg-[var(--mano-plum)] px-5 py-3 text-xs font-extrabold text-[var(--mano-on-plum)] shadow-[var(--mano-shadow-elevated)] transition-all hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mano-plum)] sm:text-sm"
            >
              <span>آماده‌سازی پرسش دارویی</span>
              <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </section>

        {/* 2 & 3. Sleek Closed-by-Default Apothecary Toolbox Category Bars (Dedicated Slide-Up Sheet on Tap) */}
        <div className="mano-editorial-open !border-t-0 !py-0">
          <section
            aria-labelledby="home-daily-tools-heading"
            data-testid="home-apothecary-toolbox"
            className="mano-sheet-section min-w-0 space-y-4 !px-[16px] sm:!px-6"
          >
            {/* Compact Cabinet Frame */}
            <div className="mano-toolbox-cabinet relative overflow-hidden rounded-[26px] border border-[var(--mano-primary-border)]/75 bg-gradient-to-b from-[var(--mano-band-sage)]/65 via-[var(--mano-surface)] to-[var(--mano-surface-soft)]/70 p-[14px] shadow-[var(--mano-shadow-elevated)] sm:p-5">
              {/* Tactile Cabinet Lid Clasp */}
              <div aria-hidden="true" className="mx-auto mb-3 flex items-center justify-center">
                <span className="h-1.5 w-12 rounded-full bg-[var(--mano-primary-border)]/90 shadow-inner" />
              </div>

              {/* Compact Cabinet Header Row */}
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 pb-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] border border-[var(--mano-primary-border)] bg-[var(--mano-primary)] text-[var(--mano-on-primary)] shadow-[var(--mano-shadow-card)]">
                    <Layers aria-hidden="true" className="h-5 w-5 shrink-0" />
                  </span>
                  <div className="min-w-0">
                    <h2 id="home-daily-tools-heading" className="font-display-fa text-base font-extrabold text-[var(--mano-ink)] sm:text-lg">
                      جعبه ابزار مراقبت مانو
                    </h2>
                    <p className="text-[11px] leading-5 text-[var(--mano-muted)]">
                      دسته موردنظر را انتخاب کنید تا پنجره کشویی اختصاصی باز شود
                    </p>
                  </div>
                </div>

                <button type="button" data-testid="home-open-toolbox" aria-haspopup="dialog"
                  onClick={() => setActiveSheet('core')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--mano-primary)] px-4 text-xs font-bold text-[var(--mano-on-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]">
                  باز کردن ابزارهای کلیدی
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] px-4 py-2 text-xs font-bold text-[var(--mano-primary)] shadow-[var(--mano-shadow-card)] transition-colors hover:bg-[var(--mano-primary-soft)]"
                >
                  <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span>جست‌وجو</span>
                </button>
              </div>

              {/* 3 Sleek Horizontal Closed-by-Default Category Bars with Self-Explanatory Previews */}
              <div className="space-y-2.5">
                {/* BAR 01: Core Care Tools */}
                <button
                  type="button"
                  data-testid="home-drawer-core-toggle"
                  aria-haspopup="dialog"
                  aria-expanded={activeSheet === 'core'}
                  onClick={() => setActiveSheet('core')}
                  className={`mano-toolbox-trigger group flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[20px] border px-3.5 py-2.5 text-right shadow-[var(--mano-shadow-card)] transition-all duration-300 ease-[var(--mano-ease-spring)] hover:-translate-y-0.5 active:scale-[0.985] ${
                    activeSheet === 'core'
                      ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)]/40'
                      : 'border-[var(--mano-primary-border)]/75 bg-[var(--mano-surface)]/92 hover:border-[var(--mano-primary)] hover:bg-[var(--mano-primary-soft)]/25'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
                      <ManoFeatureGlyph iconKey="Stethoscope" className="h-5 w-5 shrink-0" />
                      <span className="absolute -right-1 -top-1 rounded-md bg-[var(--mano-primary)] px-1.5 py-0.5 font-display-fa text-[11px] font-black leading-none text-[var(--mano-on-primary)]">
                        ۰۱
                      </span>
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)] group-hover:text-[var(--mano-primary)]">
                          ابزارهای کلیدی مراقبت
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {['اسکنر شربت', 'بانک دارو', 'برنامه درمان', 'واکسن'].map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--mano-muted)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full border border-[var(--mano-primary-border)] bg-[var(--mano-band-sage)] px-2.5 py-1 text-[11px] font-bold text-[var(--mano-primary)]">
                      {toPersianDigits(PRACTICAL_TOOL_IDS.length)} ابزار
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)] text-[var(--mano-primary)] transition-transform duration-300 ease-[var(--mano-ease-spring)] group-hover:-translate-x-1">
                      <ChevronLeft
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[var(--mano-ease-spring)] ${activeSheet === 'core' ? '-rotate-90' : ''}`}
                      />
                    </span>
                  </div>
                </button>

                {/* BAR 02: Supplements & Hygiene Shelf (with live 5 miniature Soft-3D bottle preview stack!) */}
                <button
                  type="button"
                  data-testid="home-drawer-supplements-toggle"
                  aria-haspopup="dialog"
                  aria-expanded={activeSheet === 'supplements'}
                  onClick={() => setActiveSheet('supplements')}
                  className={`mano-toolbox-trigger group flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[20px] border px-3.5 py-2.5 text-right shadow-[var(--mano-shadow-card)] transition-all duration-300 ease-[var(--mano-ease-spring)] hover:-translate-y-0.5 active:scale-[0.985] ${
                    activeSheet === 'supplements'
                      ? 'border-[var(--mano-gold)] bg-[var(--mano-gold-soft)]/45'
                      : 'border-[var(--mano-gold-border)]/80 bg-[var(--mano-surface)]/92 hover:border-[var(--mano-gold)] hover:bg-[var(--mano-gold-soft)]/30'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${HARMONIC_FAMILIES.honey.iconTileClass}`}>
                      <ManoFeatureGlyph iconKey="Droplets" className="h-5 w-5 shrink-0" />
                      <span className="absolute -right-1 -top-1 rounded-md bg-[var(--mano-gold)] px-1.5 py-0.5 font-display-fa text-[11px] font-black leading-none text-white">
                        ۰۲
                      </span>
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)] group-hover:text-[var(--mano-gold-ink)]">
                          قفسه مکمل‌ها و بهداشت کودک
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2" data-testid="toolbox-chip-supplements">
                        {/* Miniature 3D Bottle Avatar Stack */}
                        <span aria-hidden="true" className="flex items-center -space-x-2 space-x-reverse">
                          {SUPPLEMENT_HIGHLIGHTS.map((item) => (
                            <img
                              key={item.id}
                              src={SUPPLEMENT_3D_ICON_PATHS[item.id]}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-6 w-6 rounded-[8px] border border-[var(--mano-surface)] object-cover shadow-sm"
                            />
                          ))}
                        </span>
                        <span className="text-[11px] font-medium text-[var(--mano-muted)]">
                          ویتامین D3 · آهن · زینک · پروبیوتیک · امگا-۳
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--mano-gold-ink)]">
                      {toPersianDigits(SUPPLEMENT_HIGHLIGHTS.length)} مکمل
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)] text-[var(--mano-gold-ink)] transition-transform duration-300 ease-[var(--mano-ease-spring)] group-hover:-translate-x-1">
                      <ChevronLeft
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[var(--mano-ease-spring)] ${activeSheet === 'supplements' ? '-rotate-90' : ''}`}
                      />
                    </span>
                  </div>
                </button>

                {/* BAR 03: Extended Guides & Specialist Tools */}
                <button
                  type="button"
                  data-testid="home-more-tools-toggle"
                  aria-haspopup="dialog"
                  aria-expanded={activeSheet === 'more'}
                  onClick={() => setActiveSheet('more')}
                  className={`mano-toolbox-trigger group flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[20px] border px-3.5 py-2.5 text-right shadow-[var(--mano-shadow-card)] transition-all duration-300 ease-[var(--mano-ease-spring)] hover:-translate-y-0.5 active:scale-[0.985] ${
                    activeSheet === 'more'
                      ? 'border-[var(--mano-plum)] bg-[var(--mano-plum-soft)]/40'
                      : 'border-[var(--mano-plum-border)]/75 bg-[var(--mano-surface)]/92 hover:border-[var(--mano-plum)] hover:bg-[var(--mano-plum-soft)]/25'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]">
                      <ManoFeatureGlyph iconKey="Scale" className="h-5 w-5 shrink-0" />
                      <span className="absolute -right-1 -top-1 rounded-md bg-[var(--mano-plum)] px-1.5 py-0.5 font-display-fa text-[11px] font-black leading-none text-[var(--mano-on-plum)]">
                        ۰۳
                      </span>
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display-fa text-sm font-extrabold text-[var(--mano-ink)] group-hover:text-[var(--mano-plum)]">
                          سایر ابزارها و راهنماهای تخصصی
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {['رشد کودک', 'تغذیه', 'اطلس پوست', 'ابزار خانگی', 'مقالات'].map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--mano-muted)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--mano-plum-ink)]">
                      {toPersianDigits(remainingToolCount)} بخش
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--mano-hairline)] bg-[var(--mano-surface-soft)] text-[var(--mano-plum)] transition-transform duration-300 ease-[var(--mano-ease-spring)] group-hover:-translate-x-1">
                      <ChevronLeft
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[var(--mano-ease-spring)] ${activeSheet === 'more' ? '-rotate-90' : ''}`}
                      />
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* 4. General warning-sign and urgent-care guide */}
        <section
          aria-labelledby="home-records-heading"
          className="mano-sheet-section mano-sheet-band-coral min-w-0 space-y-4"
        >
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="home-records-heading" className="font-display-fa text-base font-bold text-[var(--mano-ink)]">
                علائم هشدار و نیاز به مراجعهٔ فوری به پزشک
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

          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setEmergencyOpen(true)}
              data-testid="open-offline-emergency-btn"
              aria-haspopup="dialog"
              className="flex min-h-[52px] min-w-0 w-full items-center justify-between gap-2 rounded-full bg-[var(--mano-danger-solid)] px-5 py-3 text-right text-xs font-bold text-[var(--mano-on-danger)] transition-colors hover:bg-[var(--mano-danger-solid-hover)]"
            >
              <span className="flex min-w-0 items-center gap-2">
                <AlertOctagon aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span className="min-w-0 whitespace-normal leading-snug">راهنمای علائم هشدار</span>
              </span>
              <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setComfortSheetOpen(true)}
              data-testid="home-fever-comfort-btn"
              className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-full bg-[var(--mano-surface)]/90 px-5 py-3 text-right text-xs font-bold text-[var(--mano-primary)] transition-colors hover:bg-[var(--mano-surface)]"
            >
              <span>راهنمای مراقبت غیردارویی تب در خانه</span>
              <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </section>
      </div>

      {/* Dedicated Slide-Up Bottom Sheet Drawer for Selected Toolbox Category */}
      {activeSheet ? (
        <AccessibleDialog
          id={`mano-toolbox-sheet-${activeSheet}`}
          label={
            activeSheet === 'core'
              ? 'کشوی ابزارهای کلیدی مراقبت'
              : activeSheet === 'supplements'
                ? 'کشوی قفسه مکمل‌ها و بهداشت کودک'
                : 'کشوی سایر ابزارها و راهنماهای تخصصی'
          }
          onClose={() => setActiveSheet(null)}
          closeOnBackdrop
          backdropClassName="mano-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-[var(--mano-overlay)]/65 backdrop-blur-sm sm:items-center sm:p-4"
          panelClassName="mano-sheet-slide-up flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-[var(--mano-glass-edge)] bg-[var(--mano-surface)] shadow-[var(--mano-shadow-focal)] outline-none sm:rounded-[28px]"
        >
          {/* Sheet Grabber & Category Header */}
          <div className="border-b border-[var(--mano-hairline)] bg-[var(--mano-surface)] px-5 pb-4 pt-3">
            <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[var(--mano-border)]" />
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] font-display-fa text-sm font-black ${
                    activeSheet === 'core'
                      ? 'bg-[var(--mano-primary)] text-[var(--mano-on-primary)]'
                      : activeSheet === 'supplements'
                        ? 'bg-[var(--mano-gold)] text-white'
                        : 'bg-[var(--mano-plum)] text-[var(--mano-on-plum)]'
                  }`}
                >
                  {activeSheet === 'core' ? '۰۱' : activeSheet === 'supplements' ? '۰۲' : '۰۳'}
                </span>
                <div className="min-w-0">
                  <h3 className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]">
                    {activeSheet === 'core'
                      ? 'کشوی ابزارهای کلیدی مراقبت'
                      : activeSheet === 'supplements'
                        ? 'کشوی قفسه مکمل‌ها و بهداشت کودک'
                        : 'کشوی سایر ابزارها و راهنماهای تخصصی'}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--mano-muted)]">
                    {activeSheet === 'core'
                      ? 'اسکنر شربت، بانک دارو، برنامه درمان، واکسیناسیون و پرسش‌های متداول'
                      : activeSheet === 'supplements'
                        ? 'انتخاب مکمل‌های پرمصرف کودک با آیکون‌های سه‌بعدی و راهنمای سن مصرف'
                        : 'رشد کودک، تغذیه، اطلس پوست، ابزارهای خانگی و کتابخانه مقالات'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                data-testid="toolbox-sheet-close-btn"
                aria-label="بستن پنجره کشویی"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] text-[var(--mano-muted)] transition-colors hover:text-[var(--mano-ink)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Sheet Content */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
            {activeSheet === 'core' ? (
              <div className="mano-stagger-grid grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {PRACTICAL_TOOL_IDS.map(renderFeature)}
              </div>
            ) : activeSheet === 'supplements' ? (
              <div data-testid="home-supplements-card" className="space-y-4">
                <div className="mano-stagger-grid grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {SUPPLEMENT_HIGHLIGHTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`home-supplement-${item.id}`}
                      onClick={() => {
                        setActiveSheet(null);
                        navigate({
                          name: 'supplements-hygiene',
                          initialTab: 'supplements',
                          initialGuideId: SUPPLEMENT_HIGHLIGHT_GUIDE_IDS[item.id],
                        });
                      }}
                      className="group flex min-h-[78px] min-w-0 items-center gap-3.5 rounded-[20px] border border-[var(--mano-gold-border)]/75 bg-[var(--mano-surface-soft)]/55 px-3.5 py-3 text-right shadow-[var(--mano-shadow-card)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--mano-gold)] hover:bg-[var(--mano-gold-soft)]/30"
                    >
                      <ManoSupplementGlyph productId={item.id} />
                      <div className="min-w-0 flex-1">
                        <div className="break-words text-xs font-extrabold leading-[1.45] text-[var(--mano-ink)] group-hover:text-[var(--mano-gold-ink)]">
                          {item.categoryTagFa}
                        </div>
                        <div className="mt-0.5 break-words text-[11px] leading-[1.5] text-[var(--mano-muted)]">
                          {item.ageHintFa}
                        </div>
                      </div>
                      <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-gold-ink)]" />
                    </button>
                  ))}
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSheet(null);
                      navigate({ name: 'supplements-hygiene' });
                    }}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] px-5 py-2.5 text-xs font-extrabold text-[var(--mano-gold-ink)] transition-colors hover:border-[var(--mano-gold)] dark:text-[var(--mano-gold)]"
                  >
                    <span>مشاهده کامل قفسه مکمل و بهداشت</span>
                    <ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              </div>
            ) : (
              <div data-testid="home-more-tools-panel" className="space-y-4">
                {GUIDE_GROUPS.map((group) => (
                  <div key={group.id} data-testid={`home-guide-group-${group.id}`} className="space-y-2">
                    <p className="px-0.5 text-[11px] font-extrabold text-[var(--mano-muted)]">{group.titleFa}</p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {group.featureIds.map(renderFeature)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </AccessibleDialog>
      ) : null}

      <NonDrugFeverCareSheet open={comfortSheetOpen} onClose={() => setComfortSheetOpen(false)} />
      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
};
