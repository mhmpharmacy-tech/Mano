import React from 'react';
import {
  Activity,
  AlertOctagon,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  Flag,
  FolderHeart,
  LayoutGrid,
  MessageCircleHeart,
  Pill,
  Plus,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Wind,
  Zap,
} from 'lucide-react';
import type { AppRoute } from '../navigation/routes.ts';
import type { FeatureIconKey } from '../navigation/featureCatalog.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { ManoFeatureGlyph } from './ManoFeatureGlyph.tsx';
import { HARMONIC_FAMILIES, type HarmonicFamilyKey } from './featureTheme.ts';

export interface OrbitCareSidebarProps {
  childAliasFa: string;
  ageLabel: string;
  weightKgText: string;
  hasProfileDetails: boolean;
  privateCareEnabled: boolean;
  g6pdShieldEnabled?: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenSearch: () => void;
}

/**
 * Desktop RTL-Right Child Profile & Quick-Navigation Sidebar inspired by MANO Orbit Care Plus.
 * Placed at the RTL start (right edge) on xl+ viewports to preserve natural Persian eye-scan flow.
 */
export const OrbitCareSidebarCard: React.FC<OrbitCareSidebarProps> = ({
  childAliasFa,
  ageLabel,
  weightKgText,
  hasProfileDetails,
  privateCareEnabled,
  g6pdShieldEnabled = false,
  onNavigate,
  onOpenSearch,
}) => {
  const navItems: Array<{
    id: string;
    labelFa: string;
    active?: boolean;
    iconKey: FeatureIconKey;
    familyKey: HarmonicFamilyKey;
    onClick: () => void;
  }> = [
    {
      id: 'summary',
      labelFa: 'خلاصه مراقبت',
      active: true,
      iconKey: 'Home',
      familyKey: 'emerald',
      onClick: () => onNavigate({ name: 'home' }),
    },
    {
      id: 'visits',
      labelFa: privateCareEnabled ? 'کارت مراقبت و ویزیت' : 'برنامه و ویزیت‌ها',
      iconKey: privateCareEnabled ? 'FileText' : 'ClipboardList',
      familyKey: privateCareEnabled ? 'honey' : 'emerald',
      onClick: () => onNavigate(privateCareEnabled ? { name: 'care-cards' } : { name: 'treatment-plan' }),
    },
    {
      id: 'medicines',
      labelFa: 'داروها و مکمل‌ها',
      iconKey: 'Pill',
      familyKey: 'lagoon',
      onClick: () => onNavigate({ name: 'medicines' }),
    },
    {
      id: 'labs',
      labelFa: 'آزمایش‌ها و نتایج',
      iconKey: 'ClipboardList',
      familyKey: 'lagoon',
      onClick: () => onNavigate({ name: 'labs' }),
    },
    {
      id: 'growth',
      labelFa: 'رشد و تغذیه',
      iconKey: 'Scale',
      familyKey: 'olive',
      onClick: () => onNavigate({ name: 'growth' }),
    },
    {
      id: 'pharmacist',
      labelFa: 'مشاوره با دکتر داروساز',
      iconKey: 'NotebookPen',
      familyKey: 'iris',
      onClick: () => onNavigate({ name: 'ask-pharmacist' }),
    },
    {
      id: 'settings',
      labelFa: 'پرونده و تنظیمات',
      iconKey: 'Baby',
      familyKey: 'iris',
      onClick: () => onNavigate({ name: 'my-child' }),
    },
  ];

  return (
    <aside
      aria-label="پرونده‌های کودک و دسترسی سریع"
      data-testid="orbit-care-sidebar"
      className="mano-sheet sticky top-24 hidden xl:block"
    >
      <div className="mano-sheet-band-sage px-4 py-4">
        <div className="flex items-center justify-between gap-2 pb-3">
          <span className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">پرونده کودک</span>
          <FolderHeart aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--mano-primary)]" />
        </div>

        {/* Active Child Profile Row */}
        <button
          type="button"
          onClick={() => onNavigate({ name: 'my-child' })}
          data-testid="orbit-sidebar-child-card"
          className="flex min-h-[60px] w-full items-center gap-3 rounded-[16px] bg-[var(--mano-surface)]/80 px-3 py-2.5 text-right transition-colors hover:bg-[var(--mano-surface)]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-primary)] text-[var(--mano-on-primary)]">
            <Sparkles aria-hidden="true" className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-display-fa block truncate text-sm font-bold text-[var(--mano-ink)]">
              {privateCareEnabled ? 'حساب خانواده' : hasProfileDetails ? (childAliasFa.trim() || 'کودک من') : 'ثبت مشخصات کودک'}
            </span>
            <span className="mt-0.5 block truncate text-xs font-medium text-[var(--mano-muted)]">
              {privateCareEnabled ? 'ایجاد و مرور پرونده در حساب مستقل' : `${ageLabel}${weightKgText.trim() ? ` · ${toPersianDigits(weightKgText.trim())} کیلو` : ''}`}
            </span>
            {!privateCareEnabled && g6pdShieldEnabled ? (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--mano-danger-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--mano-danger-ink)]">
                <ShieldAlert aria-hidden="true" className="h-3 w-3 shrink-0 text-[var(--mano-danger)]" />
                <span>سپر فاویسم فعال</span>
              </span>
            ) : null}
          </span>
          <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ name: 'my-child' })}
          data-testid="orbit-sidebar-edit-child"
          className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--mano-surface)]/75 px-3 py-1.5 text-xs font-bold text-[var(--mano-primary)] transition-colors hover:bg-[var(--mano-surface)]"
        >
          <Plus aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>{privateCareEnabled ? 'ورود یا ایجاد پرونده کودک' : 'ویرایش پرونده کودک'}</span>
        </button>
      </div>

      {/* Section Navigation */}
      <nav aria-label="بخش‌های پنل مراقبت" className="mano-list-divided p-2">
        {navItems.map((item) => {
          const isPharmacist = item.id === 'pharmacist';
          const family = HARMONIC_FAMILIES[item.familyKey];
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              data-testid={`orbit-sidebar-nav-${item.id}`}
              className={`group flex min-h-[44px] w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-right text-xs transition-colors ${
                item.active
                  ? 'bg-[var(--mano-primary-soft)]/80 font-bold text-[var(--mano-primary)]'
                  : isPharmacist
                    ? 'my-1 border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] font-extrabold text-[var(--mano-plum-ink)] hover:bg-[var(--mano-plum-soft-hover)]'
                    : 'font-bold text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)] hover:text-[var(--mano-ink)]'
              }`}
            >
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${family.iconTileClass}`}>
                <ManoFeatureGlyph iconKey={item.iconKey} className="h-[16px] w-[16px] shrink-0" />
              </span>
              <span className="flex-1 truncate">{item.labelFa}</span>
              {item.active ? (
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--mano-primary)]" aria-hidden="true" />
              ) : isPharmacist ? (
                <span className="rounded-full bg-[var(--mano-plum)] px-2 py-0.5 text-[10px] font-bold text-[var(--mano-on-plum)]">
                  ارتباط
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="p-2.5">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-xs font-bold text-[var(--mano-muted)] transition-colors hover:bg-[var(--mano-surface-soft)] hover:text-[var(--mano-primary)]"
        >
          <span>جست‌وجوی سریع دارو و علائم</span>
          <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </aside>
  );
};

/**
 * 3-Pill Clinical Trust Strip inside the Hero Banner (from Orbit Care Plus mockup).
 */
export const OrbitCareHeroTrustStrip: React.FC = () => (
  <div
    data-testid="orbit-hero-trust-strip"
    className="inline-flex max-w-full flex-wrap items-center gap-y-1.5 rounded-full border border-[var(--mano-glass-border)] bg-[var(--mano-glass-bg)] px-3.5 py-2 text-xs font-bold text-[var(--mano-family-hero-ink)] shadow-[var(--mano-shadow-glass)] backdrop-blur-md dark:border-white/15 dark:bg-white/10"
  >
    <span className="inline-flex items-center gap-1.5 pl-2.5">
      <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)] dark:text-[var(--mano-hero-halo)]" />
      <span>ایمنی مصرف</span>
    </span>
    <span aria-hidden="true" className="hidden h-3.5 w-px bg-[var(--mano-border)] sm:inline-block dark:bg-white/25" />
    <span className="inline-flex items-center gap-1.5 px-2.5">
      <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)] dark:text-[var(--mano-hero-halo)]" />
      <span>برپایه منابع معتبر</span>
    </span>
    <span aria-hidden="true" className="hidden h-3.5 w-px bg-[var(--mano-border)] sm:inline-block dark:bg-white/25" />
    <span className="inline-flex items-center gap-1.5 pr-2.5">
      <Zap aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)] dark:text-[var(--mano-hero-halo)]" />
      <span>پاسخ سریع و مستند</span>
    </span>
  </div>
);

export interface OrbitCareFiveActionCardsProps {
  onNavigate: (route: AppRoute) => void;
}

/**
 * 5-Card Orbit Care Plus Core Action Strip.
 * Features the signature deep-emerald hero action card #1 + 4 soft clinical cards with RTL left-pointing circular arrows.
 */
export const OrbitCareFiveActionCards: React.FC<OrbitCareFiveActionCardsProps> = ({ onNavigate }) => {
  const cards: Array<{
    id: string;
    titleFa: string;
    subtitleFa: string;
    featured?: boolean;
    icon: React.ReactNode;
    iconBgClass: string;
    route: AppRoute;
  }> = [
    {
      id: 'pharmacist',
      titleFa: 'مشاوره با داروساز',
      subtitleFa: 'آماده‌سازی و پیگیری پرسش دارویی',
      featured: true,
      icon: <MessageCircleHeart aria-hidden="true" className="h-[22px] w-[22px] shrink-0 text-[var(--mano-on-primary)]" />,
      iconBgClass: 'bg-white/18',
      route: { name: 'ask-pharmacist' },
    },
    {
      id: 'syrup-scanner',
      titleFa: 'اسکن برچسب دارو',
      subtitleFa: 'تطبیق غلظت بطری پیش از مصرف',
      icon: <ScanLine aria-hidden="true" className="h-[22px] w-[22px] shrink-0 text-[var(--mano-primary)]" />,
      iconBgClass: 'bg-[var(--mano-surface)]/85 dark:bg-[var(--mano-primary-soft)]',
      route: { name: 'syrup-scanner' },
    },
    {
      id: 'medicines',
      titleFa: 'راهنمای دارویی',
      subtitleFa: 'دوزینگ، هشدارها و سوسپانسیون',
      icon: <BookOpen aria-hidden="true" className="h-[22px] w-[22px] shrink-0 text-[var(--mano-info)]" />,
      iconBgClass: 'bg-[var(--mano-surface)]/85 dark:bg-[var(--mano-info-soft)]',
      route: { name: 'medicines' },
    },
    {
      id: 'interactions',
      titleFa: 'تداخلات و فاویسم',
      subtitleFa: 'هم‌پوشانی، کمد خانگی و G6PD',
      icon: <Pill aria-hidden="true" className="h-[22px] w-[22px] shrink-0 text-[var(--mano-success)]" />,
      iconBgClass: 'bg-[var(--mano-surface)]/85 dark:bg-[var(--mano-success-soft)]',
      route: { name: 'medicines' },
    },
    {
      id: 'reminders',
      titleFa: 'پیگیری و یادآوری',
      subtitleFa: 'مصرف، ارزیابی و ادامه مراقبت',
      icon: <CalendarClock aria-hidden="true" className="h-[22px] w-[22px] shrink-0 text-[var(--mano-primary)]" />,
      iconBgClass: 'bg-[var(--mano-surface)]/85 dark:bg-[var(--mano-soft-sage)]',
      route: { name: 'treatment-plan' },
    },
  ];

  const organicTileBg = [
    '',
    'bg-[var(--mano-band-sage)] hover:bg-[var(--mano-primary-soft)]',
    'bg-[var(--mano-info-soft)]/70 hover:bg-[var(--mano-info-soft)]',
    'bg-[var(--mano-success-soft)]/70 hover:bg-[var(--mano-success-soft)]',
    'bg-[var(--mano-band-warm)] hover:bg-[var(--mano-gold-soft)]',
  ];

  return (
    <section aria-label="اقدام‌های اصلی مراقبت" data-testid="orbit-five-action-strip" className="space-y-3">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-0.5">
        <h2 className="font-display-fa text-base font-bold text-[var(--mano-ink)]">اقدام‌های کلیدی و فوری</h2>
        <span className="text-xs font-medium text-[var(--mano-muted)]">دسترسی سریع به خدمات اصلی</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card, index) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onNavigate(card.route)}
            data-testid={`orbit-action-card-${card.id}`}
            className={`group relative flex min-w-0 min-h-[144px] flex-col items-center justify-between rounded-[22px] p-4 text-center transition-all duration-150 focus-visible:ring-2 focus-visible:ring-[var(--mano-primary)] ${
              index === 0 ? 'col-span-2 sm:col-span-1' : ''
            } ${
              card.featured
                ? 'bg-gradient-to-br from-[var(--mano-primary)] to-[var(--mano-primary-hover)] text-[var(--mano-on-primary)] shadow-[var(--mano-shadow-focal)] hover:opacity-95'
                : `${organicTileBg[index]} text-[var(--mano-ink)]`
            }`}
          >
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${card.iconBgClass}`}>
              {card.icon}
            </span>
            <span className="mt-2.5 block min-w-0 max-w-full space-y-1 [overflow-wrap:anywhere]">
              <span className={`font-display-fa block text-sm font-bold leading-snug ${card.featured ? 'text-[var(--mano-on-primary)]' : 'text-[var(--mano-ink)]'}`}>
                {card.titleFa}
              </span>
              <span className={`block text-xs leading-5 ${card.featured ? 'opacity-92' : 'text-[var(--mano-muted)]'}`}>
                {card.subtitleFa}
              </span>
            </span>
            <span
              className={`mt-2.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform group-hover:-translate-x-0.5 ${
                card.featured
                  ? 'bg-[var(--mano-surface)] text-[var(--mano-primary)]'
                  : 'bg-[var(--mano-surface)]/80 text-[var(--mano-primary)]'
              }`}
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

export interface OrbitCareThreeStatusCardsProps {
  completedTodaySlots: number;
  totalDailySlots: number;
  nextVaccineTitleFa: string | null;
  hasVaccineBirthDate: boolean;
  onOpenEmergency: () => void;
  onNavigate: (route: AppRoute) => void;
}

/**
 * 3-Card Orbit Care Plus Status Row:
 * 1) نکات ایمنی امروز (+ 1-tap emergency 115 trigger)
 * 2) وضعیت مراقبت و پایش دوره (Corrected 4-step Persian stepper: روز ۱ ← روز ۲ ← روز ۳ ← روز ۵)
 * 3) آخرین توصیه و پیگیری (Live treatment/vaccine summary + جزئیات link)
 */
export const OrbitCareThreeStatusCards: React.FC<OrbitCareThreeStatusCardsProps> = ({
  completedTodaySlots,
  totalDailySlots,
  nextVaccineTitleFa,
  hasVaccineBirthDate,
  onOpenEmergency,
  onNavigate,
}) => {
  // Determine active stage in the 4-step care journey (0..3) based on real logged slots
  const activeStepIndex =
    totalDailySlots === 0
      ? 0
      : completedTodaySlots === 0
        ? 1
        : completedTodaySlots < totalDailySlots
          ? 2
          : 3;

  const steps = [
    { labelFa: 'شروع', dayFa: 'روز ۱' },
    { labelFa: 'ارزیابی', dayFa: 'روز ۲' },
    { labelFa: 'ادامه', dayFa: 'روز ۳' },
    { labelFa: 'پایان دوره', dayFa: 'روز ۵' },
  ];

  return (
    <section aria-label="پایش و نکات امروز" data-testid="orbit-three-status-row" className="mano-band-sage overflow-hidden p-4 sm:p-6">
      <div className="mb-4 flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h2 className="font-display-fa text-base font-bold text-[var(--mano-ink)]">وضعیت پایش امروز و هشدارهای فوری</h2>
        <span className="text-xs font-medium text-[var(--mano-muted)]">مرور یکپارچه وضعیت درمان و ایمنی</span>
      </div>
      <div className="grid grid-cols-1 divide-y divide-[var(--mano-hairline)] lg:grid-cols-3 lg:divide-x lg:divide-x-reverse lg:divide-y-0">
        {/* Column 1: هشدارهای فوری و ایمنی */}
        <div
          data-testid="orbit-safety-tips-card"
          className="flex min-w-0 flex-col justify-between pb-5 lg:pb-0 lg:pl-5"
        >
          <div className="space-y-3">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--mano-danger-soft)] text-[var(--mano-danger)]">
                  <ShieldAlert aria-hidden="true" className="h-5 w-5 shrink-0" />
                </span>
                <h3 className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">هشدارهای فوری و ایمنی</h3>
              </div>
              <span className="rounded-full bg-[var(--mano-danger-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--mano-danger)]">
                اولویت فوری
              </span>
            </div>

            <ul className="space-y-2 border-r-2 border-[var(--mano-danger)]/60 pr-3 text-xs leading-6 text-[var(--mano-ink)]">
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--mano-danger)]" aria-hidden="true" />
                <span>در تب ۳۸ درجه نوزاد زیر ۳ ماه یا تنگی نفس، بی‌حالی و تشنج معطل نکنید</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--mano-danger)]" aria-hidden="true" />
                <span>دوز دارو را فقط با وزن کودک و سرنگ مدرج (میلی‌لیتر) بررسی کنید</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--mano-danger)]" aria-hidden="true" />
                <span>پیش از مصرف هر دارو، هم‌پوشانی مواد مؤثره و سپر فاویسم را چک کنید</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={onOpenEmergency}
            data-testid="orbit-safety-emergency-btn"
            className="mt-4 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-full bg-[var(--mano-danger-soft)] px-3.5 py-2 text-xs font-bold text-[var(--mano-danger-ink)] transition-colors hover:bg-[var(--mano-danger-soft-hover)]"
          >
            <span className="flex items-center gap-2">
              <AlertOctagon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
              <span>علائم خطر و تماس فوری ۱۱۵</span>
            </span>
            <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>
        </div>

        {/* Column 2: وضعیت مراقبت (Corrected 4-step Persian progress timeline) */}
        <div
          data-testid="orbit-care-status-card"
          className="flex min-w-0 flex-col justify-between py-5 lg:px-5 lg:py-0"
        >
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--mano-surface)]/85 text-[var(--mano-primary)] dark:bg-[var(--mano-primary-soft)]">
                <Activity aria-hidden="true" className="h-5 w-5 shrink-0" />
              </span>
              <h3 className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">وضعیت مراقبت</h3>
            </div>
            <span className="rounded-full bg-[var(--mano-surface)]/85 px-2.5 py-0.5 text-xs font-bold text-[var(--mano-primary)] dark:bg-[var(--mano-primary-soft)]">
              {totalDailySlots > 0
                ? `${toPersianDigits(completedTodaySlots)} از ${toPersianDigits(totalDailySlots)} نوبت`
                : 'آماده شروع'}
            </span>
          </div>

          {/* 4-Step RTL Care Stepper */}
          <div className="my-5 px-1">
            <div className="relative grid grid-cols-4 gap-1">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[12%] right-[12%] top-[15px] h-[2px] border-t-2 border-dashed border-[var(--mano-primary-border)]"
              />
              {steps.map((step, idx) => {
                const isDone = idx < activeStepIndex;
                const isCurrent = idx === activeStepIndex;
                return (
                  <div key={step.labelFa} className="relative z-10 flex min-w-0 flex-col items-center text-center [overflow-wrap:anywhere]">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors ${
                        isCurrent
                          ? 'border-[var(--mano-primary)] bg-[var(--mano-primary)] text-white'
                          : isDone
                            ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]'
                            : 'border-[var(--mano-border)] bg-[var(--mano-surface)] text-[var(--mano-muted)]'
                      }`}
                    >
                      {idx === 0 && !isCurrent && !isDone ? (
                        <Flag aria-hidden="true" className="h-4 w-4 shrink-0" />
                      ) : isCurrent || isDone ? (
                        <Check aria-hidden="true" className="h-4 w-4 shrink-0" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-[var(--mano-border)]" />
                      )}
                    </span>
                    <span
                      className={`mt-2 text-xs font-bold ${
                        isCurrent ? 'text-[var(--mano-primary)]' : 'text-[var(--mano-ink)]'
                      }`}
                    >
                      {step.labelFa}
                    </span>
                    <span className="mt-0.5 text-xs font-medium text-[var(--mano-muted)]">
                      {step.dayFa}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ name: 'treatment-plan' })}
            className="inline-flex min-h-[44px] items-center justify-end gap-1 text-xs font-bold text-[var(--mano-primary)] hover:underline"
          >
            <span>مدیریت برنامه مراقبت</span>
            <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>
        </div>

        {/* Column 3: آخرین توصیه و پیگیری */}
        <div
          data-testid="orbit-latest-guidance-card"
          className="flex min-w-0 flex-col justify-between pt-5 lg:pr-5 lg:pt-0"
        >
          <div className="space-y-3">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-[var(--mano-surface)]/85 text-[var(--mano-primary)] dark:bg-[var(--mano-primary-soft)]">
                  <MessageCircleHeart aria-hidden="true" className="h-5 w-5 shrink-0" />
                </span>
                <h3 className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">آخرین پیگیری و توصیه</h3>
              </div>
            </div>

            <div className="space-y-1.5 border-r-2 border-[var(--mano-primary)]/50 pr-3">
              <div className="flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
                <div className="min-w-0 space-y-1 text-right [overflow-wrap:anywhere]">
                  <p className="text-xs font-extrabold text-[var(--mano-ink)]">
                    {totalDailySlots > 0
                      ? `ادامه مصرف منظم (${toPersianDigits(completedTodaySlots)} از ${toPersianDigits(totalDailySlots)} نوبت امروز)`
                      : 'برنامه مراقبت خانگی آماده ثبت است'}
                  </p>
                  <p data-testid="home-vaccine-next-summary" className="text-xs leading-5 text-[var(--mano-muted)] [overflow-wrap:anywhere]">
                    {!hasVaccineBirthDate
                      ? 'تاریخ تولد کودک را برای زمان‌بندی واکسن‌ها ثبت کنید.'
                      : nextVaccineTitleFa
                        ? `موعد بعدی: ${nextVaccineTitleFa}`
                        : 'در جدول فعلی نوبت آینده‌ای نمایش داده نمی‌شود.'}
                  </p>
                  <p data-testid="home-follow-up-safety" className="text-xs leading-5 text-[var(--mano-muted)]">
                    در صورت بروز علائم خطر فوراً به اورژانس مراجعه کنید؛ برای تداوم یا تشدید علائم با پزشک مشورت کنید.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ name: 'treatment-plan' })}
            data-testid="orbit-latest-guidance-details-btn"
            className="mt-4 inline-flex min-h-[44px] items-center justify-end gap-1 text-xs font-bold text-[var(--mano-primary)] hover:underline"
          >
            <span>مشاهده جزئیات</span>
            <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );
};

export interface OrbitCareTopicCategoryBarProps {
  onNavigate: (route: AppRoute) => void;
}

/**
 * Bottom 7-Topic Quick-Category Pill Bar (Horizontally scrollable on mobile, 7-column evenly spaced on desktop).
 */
export const OrbitCareTopicCategoryBar: React.FC<OrbitCareTopicCategoryBarProps> = ({ onNavigate }) => {
  const topics: Array<{
    id: string;
    labelFa: string;
    icon: React.ReactNode;
    route: AppRoute;
  }> = [
    {
      id: 'meds-supplements',
      labelFa: 'داروها و مکمل‌ها',
      icon: <ManoFeatureGlyph iconKey="Droplets" className="h-5 w-5" />,
      route: { name: 'supplements-hygiene' },
    },
    {
      id: 'gi-ors',
      labelFa: 'گوارش و ORS',
      icon: <Stethoscope aria-hidden="true" className="h-5 w-5" />,
      route: { name: 'symptoms', initialFlowId: 'diarrhea_vomiting' },
    },
    {
      id: 'respiratory',
      labelFa: 'سرفه و تنفس',
      icon: <Wind aria-hidden="true" className="h-5 w-5" />,
      route: { name: 'symptoms', initialFlowId: 'cough' },
    },
    {
      id: 'vaccines',
      labelFa: 'ایمنی و واکسن',
      icon: <ManoFeatureGlyph iconKey="Syringe" className="h-5 w-5" />,
      route: { name: 'vaccines' },
    },
    {
      id: 'nutrition-growth',
      labelFa: 'تغذیه و رشد',
      icon: <ManoFeatureGlyph iconKey="Scale" className="h-5 w-5" />,
      route: { name: 'growth' },
    },
    {
      id: 'skin-allergy',
      labelFa: 'پوست و حساسیت',
      icon: <ManoFeatureGlyph iconKey="Shield" className="h-5 w-5" />,
      route: { name: 'skin' },
    },
    {
      id: 'more-topics',
      labelFa: 'سایر موضوعات',
      icon: <LayoutGrid aria-hidden="true" className="h-5 w-5" />,
      route: { name: 'topics' },
    },
  ];

  return (
    <section
      aria-label="دسته‌بندی سریع موضوعات مراقبت کودک"
      data-testid="orbit-topic-category-bar"
      className="space-y-2.5"
    >
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display-fa text-xs font-bold text-[var(--mano-muted)]">دسترسی موضوعی سریع</h2>
        <span className="text-[11px] font-medium text-[var(--mano-muted)] sm:hidden">برای مشاهده بیشتر بکشید</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible lg:pb-0">
        {topics.map((topic) => (
          <button
            key={topic.id}
            type="button"
            onClick={() => onNavigate(topic.route)}
            data-testid={`orbit-topic-pill-${topic.id}`}
            className="mano-glass-card group flex min-h-[82px] min-w-[108px] shrink-0 flex-col items-center justify-center gap-2 px-2.5 py-2.5 text-center hover:-translate-y-0.5 lg:min-w-0"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mano-band-sage)] text-[var(--mano-primary)] transition-transform duration-150 group-hover:scale-105 group-hover:bg-[var(--mano-primary)] group-hover:text-[var(--mano-on-primary)]">
              {topic.icon}
            </span>
            <span className="text-xs font-bold leading-snug text-[var(--mano-ink)] group-hover:text-[var(--mano-primary)]">
              {topic.labelFa}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
