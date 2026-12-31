import { OrbitShelf } from '../components/OrbitShelf.tsx';
import { MessageCircle, MessagesSquare } from 'lucide-react';
import { privateCareEnabled } from '../components/PrivateCarePanel.tsx';
import React, { useState } from 'react';
import {
  ArrowLeft, BookOpen, ScanLine, Syringe, ChartLine, Pill,
  ChevronLeft,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { initialAgeMonthsFromProfile } from '../domain/liquidDoseVisualizerEngine.ts';
import { loadG6pdShieldEnabled } from '../domain/g6pdActiveShield.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';
import { FEATURES } from '../navigation/featureCatalog.ts';
import { ManoFeatureGlyph } from '../components/ManoFeatureGlyph.tsx';
import { HomeActiveSafetyDigestCard } from '../components/HomeActiveSafetyDigestCard.tsx';
import { NonDrugFeverCareSheet } from '../components/NonDrugFeverCareSheet.tsx';
import { OfflineEmergencyModal } from '../components/OfflineEmergencyModal.tsx';


const HOME_ROLE_CARD = 'mano-entry-card flex min-h-[72px] w-full min-w-0 items-center gap-[12px] rounded-2xl border px-[16px] py-[12px] text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]';
const HOME_ROLE_ICON = 'mano-entry-decoration flex size-[40px] shrink-0 items-center justify-center rounded-xl';

export const HomeScreen: React.FC = () => {
  const { navigate, setSearchOpen, childProfile, vaccineBirthDateEpochMs } = useMano();
  const g6pdShieldEnabled = loadG6pdShieldEnabled();
  const knownAgeMonths = initialAgeMonthsFromProfile(childProfile, vaccineBirthDateEpochMs);
  const ageLabel = knownAgeMonths === null ? 'سن کودک ثبت نشده است' : `${toPersianDigits(knownAgeMonths)} ماه`;
  const profileHasDetails = knownAgeMonths !== null || Boolean(childProfile.weightKgText.trim()) || Boolean(childProfile.allergiesFa.trim());
  const [comfortSheetOpen, setComfortSheetOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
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

      {!privateCareEnabled && <HomeActiveSafetyDigestCard urgentOnly />}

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
              {([
                { id: 'skin', label: 'پوست و پوشک', icon: 'Shield' },
                { id: 'devices', label: 'راهنمای تجهیزات', icon: 'Thermometer' },
              ] as const).map(item => (
                <button key={item.id} type="button" onClick={() => navigate(FEATURES[item.id].route)}
                  data-testid={'home-quick-' + item.id}
                  className="flex min-h-[54px] min-w-0 items-center justify-center gap-2.5 rounded-[18px] border border-[var(--mano-glass-border)] bg-[var(--mano-glass-strong)] px-3 py-3.5 text-xs font-bold text-[var(--mano-family-hero-ink)] transition-colors hover:bg-[var(--mano-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] sm:text-sm">
                  <ManoFeatureGlyph iconKey={item.icon} className="h-[18px] w-[18px] shrink-0" />
                  <span className="min-w-0 break-words text-center leading-5">{item.label}</span>
                </button>
              ))}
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
              <div className="flex min-w-0 flex-wrap items-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEmergencyOpen(true)}
                  data-testid="hero-quick-emergency-btn"
                  aria-haspopup="dialog"
                  className="group inline-flex min-h-[44px] min-w-0 max-w-full flex-wrap items-center justify-center gap-[6px] rounded-full border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-[12px] py-[8px] text-[13px] font-bold leading-[20px] tracking-normal text-[var(--mano-danger-ink)] shadow-[var(--mano-shadow-card)] transition-all duration-300 ease-[var(--mano-ease-spring)] hover:-translate-y-0.5 hover:bg-[var(--mano-danger-solid)] hover:text-[var(--mano-on-danger)] active:scale-[0.98] sm:px-4 sm:text-[13.5px]"
                >
                  <ShieldAlert aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 break-words text-center">راهنمای اورژانس</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(FEATURES['ask-pharmacist'].route)}
                  data-testid="hero-quick-pharmacist-btn"
                  className="group inline-flex min-h-[44px] min-w-0 max-w-full flex-wrap items-center justify-center gap-[6px] rounded-full border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] px-[12px] py-[8px] text-[13px] font-semibold leading-[20px] tracking-normal text-[var(--mano-plum-ink)] shadow-[var(--mano-shadow-card)] transition-all duration-300 ease-[var(--mano-ease-spring)] hover:-translate-y-0.5 hover:bg-[var(--mano-plum)] hover:text-[var(--mano-on-plum)] active:scale-[0.98] sm:w-auto sm:text-[13.5px]"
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
              {item.tone==='amber' ? <OrbitShelf />
              : item.tone==='rose' ? <img src="/assets/orbit/fever.webp" alt=""/>
              : item.tone==='teal' ? <img src="/assets/orbit/care.webp" alt=""/>
              : <><MessagesSquare className="orbit-mobile"/><MessageCircle className="orbit-mobile"/><span className="orbit-wide orbit-dialogue"><span>پرسش از داروساز مانو کید</span><span>سلام، برای بررسی تداخل داروها چه اطلاعاتی لازم است؟</span></span></>}
            </span>
            <span className="min-w-0"><strong>{item.title}</strong><small>{item.detail}</small></span>
            <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
          </button>
        ))}
      </section>

      <nav className="orbit-wide orbit-links" aria-label="دسترسی سریع به مراقبت">
        <button type="button" aria-haspopup="dialog" onClick={()=>setEmergencyOpen(true)}><ShieldAlert aria-hidden="true"/>راهنمای اورژانس و علائم هشدار</button>
        <button type="button" onClick={()=>navigate({name:'syrup-scanner'})}><ScanLine aria-hidden="true"/>اسکنر شربت و دارو</button>
        <button type="button" onClick={()=>navigate({name:'vaccines'})}><Syringe aria-hidden="true"/>جدول واکسیناسیون</button>
        <button type="button" onClick={()=>navigate({name:'medicines'})}><Pill aria-hidden="true"/>راهنمای داروها</button>
        <button type="button" onClick={()=>navigate({name:'growth'})}><ChartLine aria-hidden="true"/>نمودار پایش رشد</button>
        <button type="button" onClick={()=>navigate({name:'product-atlas'})}><BookOpen aria-hidden="true"/>اطلس محصولات کودک</button>
      </nav>

      <section aria-label="علائم هشدار و نیاز به مراجعهٔ فوری به پزشک" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] p-3 text-xs leading-6 text-[var(--mano-danger-ink)]">
        <p data-testid="home-follow-up-safety" className="min-w-0 flex-1 basis-56">
          در صورت بروز علائم خطر فوراً به اورژانس مراجعه کنید؛ برای تداوم یا تشدید علائم با پزشک مشورت کنید.
          تب ۳۸ درجه در نوزاد زیر ۳ ماه یا علائم شدید (تنگی نفس، بی‌حالی شدید، تشنج): مراجعه فوری به اورژانس.
        </p>
        <button type="button" onClick={() => setEmergencyOpen(true)} data-testid="open-offline-emergency-btn"
          aria-haspopup="dialog" className="mano-btn-outline min-h-[44px]">راهنمای علائم هشدار</button>
        <button type="button" onClick={() => setComfortSheetOpen(true)} data-testid="home-fever-comfort-btn"
          aria-haspopup="dialog" className="mano-btn-outline min-h-[44px]">مراقبت غیردارویی تب</button>
      </section>

      <NonDrugFeverCareSheet open={comfortSheetOpen} onClose={() => setComfortSheetOpen(false)} />
      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
};
