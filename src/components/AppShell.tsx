import React, { useState } from 'react';
import {
  Calculator,
  Home,
  LayoutGrid,
  Moon,
  Scale,
  Search,
  Stethoscope,
  Sun,
  X,
} from 'lucide-react';
import { useMano, type AppRoute } from '../state/ManoStore.tsx';
import { FEATURES, FEATURE_GROUPS } from '../navigation/featureCatalog.ts';
import { FEATURE_ICONS } from './featureIcons.ts';
import { AccessibleDialog } from './AccessibleDialog.tsx';
import { GlobalSearchModal } from './GlobalSearchModal.tsx';
import { HighFeverUrgentAlertDialog } from './HighFeverUrgentAlertDialog.tsx';
import { ManoOnboardingOverlay } from './ManoOnboardingOverlay.tsx';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route, navigate, theme, toggleTheme, searchOpen, setSearchOpen, toasts,
    persistenceIssue, onboardingSeen, activeHighFeverAlert,
  } = useMano();
  const [hubOpen, setHubOpen] = useState(false);
  const hubVisible = hubOpen && onboardingSeen && !searchOpen && !activeHighFeverAlert;

  // Native focus scrolling can leave controls behind sticky/fixed chrome,
  // particularly in Firefox when text is enlarged. Use actual viewport
  // geometry rather than assuming a fixed header or navigation height.
  const headerRef = React.useRef<HTMLElement>(null);
  const mainRef = React.useRef<HTMLElement>(null);
  const mobileNavRef = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    let frame = 0;
    const revealFocusedControl = () => {
      const main = mainRef.current;
      const focused = document.activeElement;
      if (!(focused instanceof HTMLElement) || !main || focused === main ||
          !main.contains(focused) || !focused.matches(':focus-visible')) return;

      const rect = focused.getBoundingClientRect();
      const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 0;
      const nav = mobileNavRef.current;
      const navTop = nav && nav.getClientRects().length
        ? nav.getBoundingClientRect().top : window.innerHeight;
      const top = Math.max(0, headerBottom) + 7;
      const bottom = Math.min(window.innerHeight, navTop) - 7;
      if (bottom <= top || !rect.height) return;

      // For an exceptionally tall control, expose its start instead of
      // oscillating between two edges that cannot both fit on screen.
      let delta = 0;
      if (rect.height > bottom - top || rect.top < top) delta = rect.top - top;
      else if (rect.bottom > bottom) delta = rect.bottom - bottom;
      if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: 'instant' });
    };
    const scheduleReveal = () => {
      cancelAnimationFrame(frame);
      revealFocusedControl();
      // Some engines perform their native focus scroll after focusin.
      frame = requestAnimationFrame(revealFocusedControl);
    };
    const onTabUp = (event: KeyboardEvent) => {
      if (event.key === 'Tab') scheduleReveal();
    };
    document.addEventListener('focusin', scheduleReveal);
    document.addEventListener('keyup', onTabUp);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('focusin', scheduleReveal);
      document.removeEventListener('keyup', onTabUp);
    };
  }, []);

  const isNavActive = (name: AppRoute['name']) => route.name === name;

  const navLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 rounded-[12px] px-2.5 py-1.5 text-sm font-semibold transition-colors ${
      active
        ? 'bg-[#DCE8DF] text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]'
        : 'text-[#52675D] hover:bg-[#EDF4EF] hover:text-[#243D35] dark:text-[#B2C2BC] dark:hover:bg-[#1F3436]/70 dark:hover:text-[#F8F7F2]'
    }`;

  return (
    <div className="min-h-screen bg-transparent text-[#243D35] dark:text-[#F8F7F2]">
      <a
        href="#mano-main-content"
        data-testid="skip-to-main-link"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('mano-main-content')?.focus();
        }}
        className="sr-only right-4 top-3 z-[60] rounded-[14px] bg-[#426B59] text-sm font-bold text-white focus:not-sr-only focus:fixed focus:px-4 focus:py-3 dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
      >
        رفتن به محتوای اصلی
      </a>
      {/* Strict 3-Zone Top Header Bar */}
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-[#E3DFD3] bg-[#F8F7F2]/92 backdrop-blur-md dark:border-[#2A4244] dark:bg-[#0F1B1C]/92">
        <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          {/* Zone 1: Single-line Brand Title with synchronized crest mark */}
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-[14px] py-1 text-[#426B59] dark:text-[#A7E1DF]"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#426B59]/20 bg-[#DCE8DF] text-xs font-black text-[#426B59] dark:border-[#A7E1DF]/25 dark:bg-[#1F3436] dark:text-[#A7E1DF]"
            >
              م
            </span>
            <span className="font-display-fa text-xl tracking-tight">مانو کید</span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links (Desktop) */}
          <nav aria-label="ناوبری اصلی" className="hidden flex-wrap items-center justify-center gap-x-2 gap-y-2 md:flex">
            <button type="button" onClick={() => navigate({ name: 'home' })} aria-current={isNavActive('home') ? 'page' : undefined} className={navLinkClass(isNavActive('home'))}>
              خانه
            </button>
            <button type="button" onClick={() => navigate({ name: 'symptoms' })} aria-current={isNavActive('symptoms') ? 'page' : undefined} className={navLinkClass(isNavActive('symptoms'))}>
              بررسی علائم
            </button>
            <button type="button" onClick={() => navigate({ name: 'fever-dose' })} aria-current={isNavActive('fever-dose') ? 'page' : undefined} className={navLinkClass(isNavActive('fever-dose'))}>
              محاسبه‌گر تب
            </button>
            <button type="button" onClick={() => navigate({ name: 'vaccines' })} aria-current={isNavActive('vaccines') ? 'page' : undefined} className={navLinkClass(isNavActive('vaccines'))}>
              واکسیناسیون
            </button>
            <button type="button" onClick={() => navigate({ name: 'medicines' })} aria-current={isNavActive('medicines') || isNavActive('medicine-detail') ? 'page' : undefined} className={navLinkClass(isNavActive('medicines') || isNavActive('medicine-detail'))}>
              دارو و راهنما
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setHubOpen(true)}
              data-testid="open-hub-drawer-btn"
              aria-haspopup="dialog"
              aria-expanded={Boolean(hubVisible)}
              aria-controls={hubVisible ? 'mano-tools-dialog' : undefined}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-[14px] bg-[#426B59] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
            >
              <LayoutGrid className="h-4 w-4" />
              <span>ابزارها و پرونده</span>
            </button>
          </div>
        </div>
      </header>

      <div className="border-b border-[#E3DFD3] bg-[#FDF5E6] px-4 py-2 text-center text-[11px] leading-5 text-[#243D35] dark:border-[#2A4244] dark:bg-[#332917] dark:text-[#F8F7F2]" role="note">
        <p>پیش‌نمایش آموزشی؛ برای تصمیم درمانی یا اطلاعات واقعی بیمار استفاده نشود.</p>
        <details className="mx-auto max-w-3xl">
          <summary className="cursor-pointer font-semibold underline underline-offset-4">درباره این پیش‌نمایش</summary>
          <p className="pt-1">اطلاعات نمونه در مرورگر همین دستگاه ذخیره می‌شود. پاسخ هوش مصنوعی و تحلیل آنلاین تصویر فعال نیستند؛ ابزارهای محلی قابل مرورند.</p>
        </details>
      </div>
      {persistenceIssue ? (
        <div role="alert" className="border-b border-[#EABAC0] bg-[#FDECEE] px-4 py-3 text-center text-xs leading-6 text-[#B93838]">
          {persistenceIssue}
        </div>
      ) : null}

      {/* Main Content Container */}
      <main ref={mainRef} id="mano-main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-24 pt-5 outline-none sm:px-6 md:pb-12">{children}</main>

      {/* Mobile Bottom Tab Bar (5 tabs, rounded 22px dock matching Android bottom bar) */}
      <nav
        ref={mobileNavRef}
        aria-label="ناوبری موبایل"
        className="fixed bottom-0 left-0 right-0 z-30 rounded-t-[22px] border-t border-[#E3DFD3] bg-[#FFFFFF]/95 px-1.5 shadow-[0_-4px_20px_rgba(36,61,53,0.06)] backdrop-blur-md dark:border-[#2A4244] dark:bg-[#172728]/95 dark:shadow-[0_-4px_20px_rgba(0,0,0,0.32)] md:hidden"
      >
        <div className="grid h-14 grid-cols-5 gap-1 py-1">
          {[
            { label: 'خانه', route: { name: 'home' } as AppRoute, active: isNavActive('home'), Icon: Home },
            { label: 'علائم', route: { name: 'symptoms' } as AppRoute, active: isNavActive('symptoms'), Icon: Stethoscope },
            { label: 'تب‌بر', route: { name: 'fever-dose' } as AppRoute, active: isNavActive('fever-dose'), Icon: Calculator },
            { label: 'رشد', route: { name: 'growth' } as AppRoute, active: isNavActive('growth'), Icon: Scale },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => navigate(tab.route)}
              aria-current={tab.active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-[14px] text-[10px] font-bold transition-colors ${
                tab.active
                  ? 'bg-[#DCE8DF] text-[#426B59] dark:bg-[#1F3436] dark:text-[#A7E1DF]'
                  : 'text-[#52675D] dark:text-[#B2C2BC]'
              }`}
            >
              <tab.Icon className="h-[18px] w-[18px]" />
              <span>{tab.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setHubOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={Boolean(hubVisible)}
            aria-controls={hubVisible ? 'mano-tools-dialog' : undefined}
            className="flex flex-col items-center justify-center gap-0.5 rounded-[14px] text-[10px] font-bold text-[#52675D] dark:text-[#B2C2BC]"
          >
            <LayoutGrid className="h-[18px] w-[18px]" />
            <span>همه</span>
          </button>
        </div>
      </nav>

      {/* Slide-Over Hub Drawer */}
      {hubVisible ? (
        <AccessibleDialog
          id="mano-tools-dialog"
          label="فهرست کامل بخش‌های مانو کید"
          describedBy="mano-tools-description"
          onClose={() => setHubOpen(false)}
          closeOnBackdrop
          backdropClassName="fixed inset-0 z-50 flex justify-end bg-[#0F1B1C]/70 backdrop-blur-sm"
          panelClassName="flex h-full w-full max-w-md flex-col border-r border-[#E3DFD3] bg-[#FFFFFF] outline-none dark:border-[#2A4244] dark:bg-[#172728]"
        >
            <div className="flex items-center justify-between border-b border-[#E3DFD3] px-5 py-4 dark:border-[#2A4244]">
              <div>
                <h2 className="text-base font-extrabold text-[#243D35] dark:text-[#F8F7F2]">
                  ابزارها و پرونده
                </h2>
                <p id="mano-tools-description" className="mt-1 text-xs leading-5 text-[#52675D] dark:text-[#B2C2BC]">ابزارهای آموزشی و ثبت‌های همین دستگاه</p>
              </div>
              <button
                type="button"
                onClick={() => setHubOpen(false)}
                aria-label="بستن منو"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] text-[#52675D] hover:bg-[#EDF4EF] dark:hover:bg-[#1F3436]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center gap-2 border-b border-[#E3DFD3] px-5 py-3 dark:border-[#2A4244]">
              <button
                type="button"
                onClick={() => {
                  setHubOpen(false);
                  setSearchOpen(true);
                }}
                data-testid="drawer-search-btn"
                className="flex min-h-[48px] flex-1 items-center gap-2 rounded-[14px] border border-[#E3DFD3] bg-[#EDF4EF] px-3 text-xs font-bold text-[#243D35] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#F8F7F2]"
              >
                <Search className="h-4 w-4 text-[#426B59] dark:text-[#A7E1DF]" />
                <span>جست‌وجوی مطالب</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                data-testid="theme-toggle-btn"
                aria-label={theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[14px] border border-[#E3DFD3] bg-[#EDF4EF] px-3.5 text-xs font-bold text-[#243D35] dark:border-[#2A4244] dark:bg-[#1F3436] dark:text-[#F8F7F2]"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-[#E0C997]" /> : <Moon className="h-4 w-4 text-[#426B59]" />}
                <span>{theme === 'dark' ? 'حالت روشن' : 'حالت تیره'}</span>
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
              {FEATURE_GROUPS.map((group) => (
                <section key={group.id} aria-labelledby={`mano-tools-group-${group.id}`}>
                  <h3 id={`mano-tools-group-${group.id}`} className="mb-2 text-xs font-bold text-[#52675D] dark:text-[#B2C2BC]">{group.titleFa}</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.featureIds.map((id) => {
                    const dest = FEATURES[id];
                    const Icon = FEATURE_ICONS[dest.iconKey];
                    return (
                  <button
                    key={id}
                    type="button"
                    data-testid={`hub-destination-${id}`}
                    aria-current={isNavActive(dest.route.name) ? 'page' : undefined}
                    onClick={() => {
                      setHubOpen(false);
                      navigate(dest.route);
                    }}
                    className="flex items-start gap-2.5 rounded-[18px] border border-[#E3DFD3] bg-[#F8F7F2]/60 p-3 text-right hover:border-[#426B59] hover:bg-[#DCE8DF]/50 dark:border-[#2A4244] dark:bg-[#1F3436]/60 dark:hover:border-[#A7E1DF]"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#DCE8DF]/75 text-[#426B59] dark:bg-[#172728] dark:text-[#A7E1DF]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#243D35] dark:text-[#F8F7F2]">{dest.labelFa}</div>
                      <div className="mt-0.5 text-[11px] leading-5 text-[#52675D] dark:text-[#B2C2BC]">{dest.descriptionFa}</div>
                    </div>
                  </button>
                    );
                  })}
                  </div>
                </section>
              ))}
            </div>
        </AccessibleDialog>
      ) : null}

      {/* Modals & Non-blocking Toast Host */}
      <ManoOnboardingOverlay />
      <GlobalSearchModal />
      <HighFeverUrgentAlertDialog />

      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 left-4 right-4 z-50 flex flex-col items-center gap-2 md:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto max-w-md rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-lg ${
              t.tone === 'danger'
                ? 'border-[#EABAC0] bg-[#FDECEE] text-[#B93838] dark:border-[#72443B] dark:bg-[#4A1D22] dark:text-[#F28B95]'
                : t.tone === 'success'
                  ? 'border-[#BEDAC9] bg-[#EDF4EF] text-[#426B59] dark:border-[#366852] dark:bg-[#1C382B] dark:text-[#84C4A8]'
                  : 'border-[#E3DFD3] bg-white text-[#243D35] dark:border-[#2A4244] dark:bg-[#172728] dark:text-[#F8F7F2]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
};
