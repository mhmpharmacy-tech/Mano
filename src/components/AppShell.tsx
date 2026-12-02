import React, { useState } from 'react';
import {
  AlertOctagon,
  ExternalLink,
  LayoutGrid,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useMano, type AppRoute } from '../state/ManoStore.tsx';
import { FEATURES, FEATURE_GROUPS } from '../navigation/featureCatalog.ts';
import { ManoFeatureGlyph } from './ManoFeatureGlyph.tsx';
import { getFeatureTheme, HARMONIC_FAMILIES } from './featureTheme.ts';
import { AccessibleDialog } from './AccessibleDialog.tsx';
import { GlobalSearchModal } from './GlobalSearchModal.tsx';
import { HighFeverUrgentAlertDialog } from './HighFeverUrgentAlertDialog.tsx';
import { ManoOnboardingOverlay } from './ManoOnboardingOverlay.tsx';
import { OfflineEmergencyModal } from './OfflineEmergencyModal.tsx';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route, navigate, theme, toggleTheme, searchOpen, setSearchOpen, toasts,
    persistenceIssue, onboardingSeen, activeHighFeverAlert,
  } = useMano();
  const [hubOpen, setHubOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [previewNoticeDismissed, setPreviewNoticeDismissed] = useState(false);
  const hubVisible = hubOpen && onboardingSeen && !searchOpen && !activeHighFeverAlert;

  // Native focus scrolling can leave controls behind sticky/fixed chrome,
  // particularly in Firefox when text is enlarged. Use actual viewport
  // geometry rather than assuming a fixed header or navigation height.
  const headerRef = React.useRef<HTMLElement>(null);
  const mainRef = React.useRef<HTMLElement>(null);
  const mobileNavRef = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    let frame = 0;
    let remainingChecks = 0;
    const root = document.documentElement;
    const previousTop = root.style.scrollPaddingTop;
    const previousBottom = root.style.scrollPaddingBottom;
    const observedMain = mainRef.current;
    const previousMainPadding = observedMain?.style.paddingBottom ?? '';
    const updateChromeInsets = () => {
      const header = headerRef.current;
      const nav = mobileNavRef.current;
      const top = header?.getBoundingClientRect().height ?? 0;
      const bottom = nav && nav.getClientRects().length ? nav.getBoundingClientRect().height : 0;
      root.style.scrollPaddingTop = `${Math.ceil(top) + 8}px`;
      root.style.scrollPaddingBottom = `${Math.ceil(bottom) + 8}px`;
      if (mainRef.current) mainRef.current.style.paddingBottom = `${Math.ceil(bottom) + 32}px`;
    };
    updateChromeInsets();
    const observer = new ResizeObserver(updateChromeInsets);
    if (headerRef.current) observer.observe(headerRef.current);
    if (mobileNavRef.current) observer.observe(mobileNavRef.current);
    window.addEventListener('resize', updateChromeInsets);
    const revealFocusedControl = () => {
      const main = mainRef.current;
      const focused = document.activeElement;
      if (!(focused instanceof HTMLElement) || !main || focused === main ||
          !main.contains(focused)) return;
      updateChromeInsets();

      // Native scrolling and sticky layout may settle on different frames.
      // Read the actual rectangles after updating the scroll insets.
      const rect = focused.getBoundingClientRect();
      const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 0;
      const nav = mobileNavRef.current;
      const navTop = nav && nav.getClientRects().length
        ? nav.getBoundingClientRect().top : window.innerHeight;
      const top = Math.max(0, headerBottom) + 7;
      const bottom = Math.min(window.innerHeight, navTop) - 7;
      if (bottom <= top || !rect.height) return;

      let delta = 0;
      if (rect.height > bottom - top || rect.top < top) delta = rect.top - top;
      else if (rect.bottom > bottom) delta = rect.bottom - bottom;
      if (Math.abs(delta) >= 1) {
        const scrollingElement = document.scrollingElement;
        if (scrollingElement) {
          scrollingElement.scrollTo({ top: scrollingElement.scrollTop + delta, behavior: 'instant' });
        }
      }
    };
    // Correct immediately (including on keyup, after native Tab scrolling),
    // then check a bounded number of frames for delayed layout/font changes.
    // Do not install a scroll listener that would fight a user's manual scroll.
    const settleFocus = () => {
      revealFocusedControl();
      if (--remainingChecks > 0) frame = requestAnimationFrame(settleFocus);
    };
    const scheduleReveal = () => {
      cancelAnimationFrame(frame);
      revealFocusedControl();
      remainingChecks = 3;
      frame = requestAnimationFrame(settleFocus);
    };
    const onTabUp = (event: KeyboardEvent) => {
      if (event.key === 'Tab') scheduleReveal();
    };
    document.addEventListener('focusin', scheduleReveal, true);
    document.addEventListener('keyup', onTabUp, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', updateChromeInsets);
      root.style.scrollPaddingTop = previousTop;
      root.style.scrollPaddingBottom = previousBottom;
      if (observedMain) observedMain.style.paddingBottom = previousMainPadding;
      document.removeEventListener('focusin', scheduleReveal, true);
      document.removeEventListener('keyup', onTabUp, true);
    };
  }, []);

  const isNavActive = (name: AppRoute['name']) => route.name === name;

  const navLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 rounded-[12px] px-3.5 py-2 text-sm font-semibold transition-all ${
      active
        ? 'border border-[#BCE2DC] bg-[#E1F3F0] text-[#0F5C58] shadow-xs dark:border-[#265553] dark:bg-[#143232] dark:text-[#66DFD1]'
        : 'border border-transparent text-[#476260] hover:bg-[#F1F7F5] hover:text-[#122B2A] dark:text-[#A4BEB9] dark:hover:bg-[#192F34]/80 dark:hover:text-[#F6F4EE]'
    }`;

  return (
    <div className="min-h-screen bg-transparent text-[#122B2A] dark:text-[#F6F4EE]">
      <a
        href="#mano-main-content"
        data-testid="skip-to-main-link"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('mano-main-content')?.focus();
        }}
        className="sr-only right-4 top-3 z-[60] rounded-[14px] bg-[#0F5C58] text-sm font-bold text-white focus:not-sr-only focus:fixed focus:px-4 focus:py-3 dark:bg-[#66DFD1] dark:text-[#0B1618]"
      >
        رفتن به محتوای اصلی
      </a>

      {/* Editorial Top Header Bar */}
      <header ref={headerRef} className="sticky top-0 z-30 border-b border-[#E5E0D5] bg-[#FBF9F4]/95 backdrop-blur-md dark:border-[#264148] dark:bg-[#0B1618]/95">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
          {/* Brand Lockup: Framed MANO Mascot + Readex Pro Wordmark */}
          <button
            type="button"
            onClick={() => navigate({ name: 'home' })}
            className="inline-flex min-h-[44px] min-w-0 max-w-full items-center gap-2.5 rounded-[14px] py-1 text-[#0F5C58] dark:text-[#66DFD1]"
          >
            <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center">
              <img
                src="/assets/images/mano-orbit-transparent.png"
                alt=""
                className="h-full w-full shrink-0 object-contain"
                referrerPolicy="no-referrer"
              />
            </span>
            <span className="font-display-fa text-xl font-bold tracking-tight text-[#0F5C58] dark:text-[#F6F4EE]">مانو کید</span>
          </button>

          {/* Desktop Quick Nav Links */}
          <nav aria-label="ناوبری اصلی" className="hidden min-w-0 flex-wrap items-center justify-center gap-1 lg:flex">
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

          {/* End Actions: Solid Emerald-Teal "ابزارها و پرونده" Pill + Iris-Tinted Profile Button */}
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setHubOpen(true)}
              data-testid="open-hub-drawer-btn"
              aria-haspopup="dialog"
              aria-expanded={Boolean(hubVisible)}
              aria-controls={hubVisible ? 'mano-tools-dialog' : undefined}
              className="inline-flex min-h-[44px] min-w-0 max-w-full items-center gap-2 rounded-[14px] bg-[#0F5C58] px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#0B4643] dark:bg-[#66DFD1] dark:text-[#0B1618] dark:hover:bg-[#4CC9B8]"
            >
              <LayoutGrid aria-hidden="true" className="h-[16px] w-[16px] shrink-0" />
              <span className="min-w-0 break-words">ابزارها و پرونده</span>
            </button>

            <button
              type="button"
              onClick={() => navigate({ name: 'my-child' })}
              data-testid="header-profile-btn"
              aria-label="پرونده کودک"
              className="hidden h-11 w-11 items-center justify-center rounded-full border border-[#D5CBEA] bg-[#EFEBF8] text-[#5B458B] transition-colors hover:bg-[#E4DCF4] sm:inline-flex dark:border-[#4B3F6E] dark:bg-[#27213B] dark:text-[#C4B3F0]"
            >
              <User className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Dismissible Warm Honey-Amber Educational Preview Banner */}
      {!previewNoticeDismissed ? (
        <div
          data-testid="preview-notice-banner"
          className="border-b border-[#EAD19E] bg-[#FBF1DC] px-4 py-2 text-[#6B410B] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F8E3B8]"
          role="note"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex-1 text-center text-xs font-medium leading-5">
              <span>پیش‌نمایش داخلی و آموزشی؛ برای تصمیم درمانی یا اطلاعات واقعی بیمار استفاده نشود. </span>
              <details className="inline-block">
                <summary className="cursor-pointer font-bold underline underline-offset-4">درباره این پیش‌نمایش</summary>
                <p className="mx-auto max-w-2xl pt-1 text-[11px] leading-5 opacity-90">
                  اطلاعات نمونه در مرورگر همین دستگاه ذخیره می‌شود. این ابزار آموزشی جایگزین معاینه پزشک یا اورژانس نیست.
                </p>
              </details>
            </div>
            <button
              type="button"
              onClick={() => setPreviewNoticeDismissed(true)}
              data-testid="dismiss-preview-banner-btn"
              aria-label="بستن پیام آموزشی"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#6B410B] transition-colors hover:bg-[#EAD19E]/60 dark:text-[#F8E3B8] dark:hover:bg-[#5C4624]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {persistenceIssue ? (
        <div role="alert" className="border-b border-[#F2C9BE] bg-[#FCECE7] px-4 py-3 text-center text-xs leading-6 text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">
          {persistenceIssue}
        </div>
      ) : null}

      {/* Main Content Container */}
      <main ref={mainRef} id="mano-main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-24 pt-5 outline-none sm:px-6 md:pb-12">{children}</main>

      {/* Mobile Bottom Tab Bar — 5 Curated Tabs with Harmonic Active Pills */}
      <nav
        ref={mobileNavRef}
        aria-label="ناوبری موبایل"
        className="fixed bottom-0 left-0 right-0 z-30 rounded-t-[20px] border-t border-[#E5E0D5] bg-[#FFFFFF]/96 px-1.5 shadow-[0_-4px_20px_rgba(18,43,42,0.06)] backdrop-blur-md dark:border-[#264148] dark:bg-[#122226]/96 dark:shadow-[0_-4px_20px_rgba(0,0,0,0.38)] md:hidden"
      >
        <div className="grid h-16 grid-cols-5 gap-1 py-1.5">
          {[
            { label: 'خانه', route: { name: 'home' } as AppRoute, active: isNavActive('home'), iconKey: 'Home' as const, family: HARMONIC_FAMILIES.emerald },
            { label: 'علائم', route: { name: 'symptoms' } as AppRoute, active: isNavActive('symptoms'), iconKey: 'Stethoscope' as const, family: HARMONIC_FAMILIES.coral },
            { label: 'تب‌بر', route: { name: 'fever-dose' } as AppRoute, active: isNavActive('fever-dose'), iconKey: 'Calculator' as const, family: HARMONIC_FAMILIES.emerald },
            { label: 'رشد', route: { name: 'growth' } as AppRoute, active: isNavActive('growth'), iconKey: 'Scale' as const, family: HARMONIC_FAMILIES.olive },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => navigate(tab.route)}
              aria-current={tab.active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-[14px] text-[10px] font-bold transition-colors ${
                tab.active
                  ? tab.family.activeTabClass
                  : 'border border-transparent text-[#476260] dark:text-[#A4BEB9]'
              }`}
            >
              <ManoFeatureGlyph iconKey={tab.iconKey} className="h-[22px] w-[22px]" />
              <span>{tab.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setHubOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={Boolean(hubVisible)}
            aria-controls={hubVisible ? 'mano-tools-dialog' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-[14px] text-[10px] font-bold transition-colors ${
              hubVisible
                ? HARMONIC_FAMILIES.iris.activeTabClass
                : 'border border-transparent text-[#476260] dark:text-[#A4BEB9]'
            }`}
          >
            <ManoFeatureGlyph iconKey="GridView" className="h-[19px] w-[19px]" />
            <span>همه</span>
          </button>
        </div>
      </nav>

      {/* Slide-Over Hub Drawer with Curated 6-Family Harmonic Icon Tiles */}
      {hubVisible ? (
        <AccessibleDialog
          id="mano-tools-dialog"
          label="فهرست کامل بخش‌های مانو کید"
          describedBy="mano-tools-description"
          onClose={() => setHubOpen(false)}
          closeOnBackdrop
          backdropClassName="fixed inset-0 z-50 flex justify-end bg-[#0B1618]/72 backdrop-blur-sm"
          panelClassName="flex h-full w-full max-w-md flex-col border-r border-[#E5E0D5] bg-[#FFFFFF] outline-none dark:border-[#264148] dark:bg-[#122226]"
        >
            <div className="flex items-center justify-between border-b border-[#E5E0D5] px-5 py-4 dark:border-[#264148]">
              <div>
                <h2 className="font-display-fa text-base font-bold text-[#122B2A] dark:text-[#F6F4EE]">
                  ابزارها و پرونده
                </h2>
                <p id="mano-tools-description" className="mt-1 text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">ابزارهای آموزشی و ثبت‌های همین دستگاه</p>
              </div>
              <button
                type="button"
                onClick={() => setHubOpen(false)}
                aria-label="بستن منو"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] text-[#476260] hover:bg-[#F1F7F5] dark:text-[#A4BEB9] dark:hover:bg-[#192F34]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center gap-2 border-b border-[#E5E0D5] px-5 py-3 dark:border-[#264148]">
              <button
                type="button"
                onClick={() => {
                  setHubOpen(false);
                  setSearchOpen(true);
                }}
                data-testid="drawer-search-btn"
                className="flex min-h-[48px] flex-1 items-center gap-2 rounded-[14px] border border-[#E5E0D5] bg-[#F1F7F5] px-3 text-xs font-bold text-[#122B2A] transition-colors hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE] dark:hover:border-[#66DFD1]"
              >
                <Search className="h-4 w-4 text-[#0F5C58] dark:text-[#66DFD1]" />
                <span>جست‌وجوی مطالب</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                data-testid="theme-toggle-btn"
                aria-label={theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تیره'}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[14px] border border-[#E5E0D5] bg-[#F1F7F5] px-3.5 text-xs font-bold text-[#122B2A] transition-colors hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE] dark:hover:border-[#66DFD1]"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-[#F0C674]" /> : <Moon className="h-4 w-4 text-[#0F5C58]" />}
                <span>{theme === 'dark' ? 'حالت روشن' : 'حالت تیره'}</span>
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
              <button
                type="button"
                onClick={() => {
                  setHubOpen(false);
                  setEmergencyOpen(true);
                }}
                data-testid="drawer-emergency-btn"
                className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[16px] border border-[#D5A49B] bg-[#FFF9F5] px-4 py-2.5 text-xs font-bold text-[#8F382E] transition-colors hover:bg-[#FCECE7] dark:border-[#88504A] dark:bg-[#302523] dark:text-[#F8B5AA]"
              >
                <span className="flex items-center gap-2">
                  <AlertOctagon aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>راهنمای علائم خطر و تماس ۱۱۵</span>
                </span>
              </button>

              {FEATURE_GROUPS.map((group) => (
                <section key={group.id} aria-labelledby={`mano-tools-group-${group.id}`}>
                  <h3 id={`mano-tools-group-${group.id}`} className="mb-2 text-xs font-bold text-[#476260] dark:text-[#A4BEB9]">{group.titleFa}</h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.featureIds.map((id) => {
                    const dest = FEATURES[id];
                    const family = getFeatureTheme(id);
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
                    className={`group flex min-h-[48px] items-start gap-2.5 rounded-[16px] p-3 text-right transition-colors hover:bg-[#E1F3F0]/60 dark:hover:bg-[#192F34] ${family.cardHoverClass}`}
                  >
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${family.iconTileClass}`}>
                      <ManoFeatureGlyph iconKey={dest.iconKey} className="h-[20px] w-[20px]" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#122B2A] dark:text-[#F6F4EE]">{dest.labelFa}</div>
                      <div className="mt-0.5 text-[11px] leading-5 text-[#476260] dark:text-[#A4BEB9]">{dest.descriptionFa}</div>
                    </div>
                  </button>
                    );
                  })}
                  </div>
                </section>
              ))}

              <section aria-labelledby="mano-pharmacist-portal-heading" className="border-t border-[#E5E0D5] pt-4 dark:border-[#264148]">
                <h3 id="mano-pharmacist-portal-heading" className="mb-2 text-xs font-bold text-[#5B458B] dark:text-[#C4B3F0]">
                  ورود جداگانه کادر داروخانه
                </h3>
                <a
                  href="/pharmacist/"
                  data-testid="open-pharmacist-portal-link"
                  className="flex items-center justify-between gap-3 rounded-[18px] border border-[#D5CBEA] bg-[#EFEBF8]/80 p-3.5 text-right transition-colors hover:border-[#5B458B] dark:border-[#4B3F6E] dark:bg-[#27213B]/75 dark:hover:border-[#C4B3F0]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#5B458B] text-white dark:bg-[#C4B3F0] dark:text-[#1D1631]">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
                        پرتال اختصاصی داروسازان
                      </div>
                      <div className="mt-0.5 text-[11px] leading-5 text-[#476260] dark:text-[#A4BEB9]">
                        میز مجزا با احراز هویت سرور و چک‌لیست ایمنی داروساز
                      </div>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#5B458B] dark:text-[#C4B3F0]" />
                </a>
              </section>
            </div>
        </AccessibleDialog>
      ) : null}

      {/* Modals & Non-blocking Toast Host */}
      <ManoOnboardingOverlay />
      <GlobalSearchModal />
      <HighFeverUrgentAlertDialog />
      <OfflineEmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />

      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 left-4 right-4 z-50 flex flex-col items-center gap-2 md:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto max-w-md rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-lg ${
              t.tone === 'danger'
                ? 'border-[#F2C9BE] bg-[#FCECE7] text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]'
                : t.tone === 'success'
                  ? 'border-[#C4E0C7] bg-[#E7F3E8] text-[#266B45] dark:border-[#2B5C41] dark:bg-[#173224] dark:text-[#7ED4A3]'
                  : 'border-[#E5E0D5] bg-white text-[#122B2A] dark:border-[#264148] dark:bg-[#122226] dark:text-[#F6F4EE]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
};
