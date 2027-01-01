import React, { useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Info,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useMano, type AppRoute } from '../state/ManoStore.tsx';
import { FEATURES, FEATURE_GROUPS } from '../navigation/featureCatalog.ts';
import { ManoFeatureGlyph } from './ManoFeatureGlyph.tsx';
import { ManoSupplementGlyph } from './ManoSupplementGlyph.tsx';
import { RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS } from '../data/supplementsHygiene.ts';
import { getFeatureTheme, HARMONIC_FAMILIES } from './featureTheme.ts';
import { AccessibleDialog } from './AccessibleDialog.tsx';
import { GlobalSearchModal } from './GlobalSearchModal.tsx';
import { HighFeverUrgentAlertDialog } from './HighFeverUrgentAlertDialog.tsx';
import { ManoOnboardingOverlay } from './ManoOnboardingOverlay.tsx';
import { OfflineEmergencyModal } from './OfflineEmergencyModal.tsx';
import { DayNightCapsule } from './DayNightCapsule.tsx';

const supplementGuides: Readonly<Record<string, string>> = {
  rec_vit_d3: 'supp_vit_ad_d3',
  rec_iron_drops: 'supp_iron',
  rec_zinc_multi: 'supp_zinc_multi',
  rec_probiotic: 'supp_probiotic',
  rec_omega3: 'supp_omega3',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route, navigate, workspaceRole, enterPharmacistWorkspace, returnToFamilyWorkspace,
    theme, toggleTheme, searchOpen, setSearchOpen, toasts,
    persistenceIssue, onboardingSeen, activeHighFeverAlert,
  } = useMano();
  const isPharmacistWorkspace = workspaceRole === 'pharmacist';
  const [hubOpen, setHubOpen] = useState(false);
  const [hubGroup, setHubGroup] = useState('all');
  const [toolsFlyoutLeft, setToolsFlyoutLeft] = useState<number | null>(null);
  const toolsTrigger = React.useRef<HTMLButtonElement>(null);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [previewNoticeDismissed, setPreviewNoticeDismissed] = useState(false);
  const hubVisible = hubOpen && onboardingSeen && !searchOpen && !activeHighFeverAlert;
  const toolsFlyoutVisible = toolsFlyoutLeft !== null && !hubOpen && onboardingSeen && !searchOpen && !activeHighFeverAlert;

  React.useEffect(() => {
    if (!toolsFlyoutVisible) return;
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.getElementById('mano-tools-flyout')?.contains(document.activeElement)) toolsTrigger.current?.focus();
      setToolsFlyoutLeft(null);
    };
    const dismissOnResize = () => setToolsFlyoutLeft(null);
    document.addEventListener('keydown', dismissOnEscape);
    window.addEventListener('resize', dismissOnResize);
    return () => {
      document.removeEventListener('keydown', dismissOnEscape);
      window.removeEventListener('resize', dismissOnResize);
    };
  }, [toolsFlyoutVisible]);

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
    `inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] ${
      active
        ? 'border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)]/95 text-[var(--mano-primary)]'
        : 'border border-transparent text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)] hover:text-[var(--mano-ink)]'
    }`;

  const pharmacistNavClass = (active: boolean) =>
    `inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-[13px] font-extrabold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-plum)] ${
      active
        ? 'border border-[var(--mano-plum)] bg-[var(--mano-plum)] text-[var(--mano-on-plum)] ring-2 ring-[var(--mano-plum-border)] shadow-[var(--mano-shadow-elevated)]'
        : 'border border-[var(--mano-plum)] bg-[var(--mano-plum)] text-[var(--mano-on-plum)] shadow-[var(--mano-shadow-card)] hover:opacity-95'
    }`;

  return (
    <div className="mano-reference-shell min-h-screen bg-transparent text-[var(--mano-ink)]" data-reference-workspace={isPharmacistWorkspace ? 'professional' : 'family'}>
      <a
        href="#mano-main-content"
        data-testid="skip-to-main-link"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('mano-main-content')?.focus();
        }}
        className="sr-only right-4 top-3 z-[60] rounded-[14px] bg-[var(--mano-primary)] text-sm font-bold text-[var(--mano-on-primary)] focus:not-sr-only focus:fixed focus:px-4 focus:py-3"
      >
        رفتن به محتوای اصلی
      </a>

      {/* Luminous Frosted Soft-Glass Top Header Bar — Dual Family / Pharmacist Workspace Identity */}
      <header
        ref={headerRef}
        data-workspace={workspaceRole} data-reference-nav
        className={`sticky top-0 z-30 border-b transition-colors duration-200 ${
          isPharmacistWorkspace
            ? 'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)]/92 backdrop-blur-xl'
            : 'mano-glass-bar'
        }`}
      >
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
          {/* Brand Lockup: Family Sanctuary vs. Clinical Pharmacist Portal */}
          {isPharmacistWorkspace ? (
            <button
              type="button"
              onClick={() => navigate({ name: 'pharmacist-portal' })}
              data-testid="header-pharmacist-brand"
              className="inline-flex min-h-[44px] min-w-0 max-w-full items-center gap-2.5 rounded-[14px] py-1 text-[var(--mano-plum-ink)]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-plum)] text-[var(--mano-on-plum)] shadow-[var(--mano-shadow-card)]">
                <ShieldCheck aria-hidden="true" className="h-5 w-5 shrink-0" />
              </span>
              <span className="flex min-w-0 flex-col text-right leading-tight">
                <span className="font-display-fa text-base font-extrabold tracking-tight text-[var(--mano-plum-ink)] sm:text-lg">
                  پرتال داروسازان
                </span>
                <span className="text-[11px] font-semibold text-[var(--mano-muted)]">
                  میز کار کلینیکی مانو
                </span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className="inline-flex min-h-[44px] min-w-0 max-w-full items-center gap-2.5 rounded-[14px] py-1 text-[var(--mano-primary)]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                <img
                  src="/assets/images/mano-orbit-transparent.png"
                  alt=""
                  className="h-9 w-9 shrink-0 object-contain"
                  referrerPolicy="no-referrer"
                />
              </span>
              <span className="font-display-fa text-lg font-bold tracking-tight text-[var(--mano-primary)] sm:text-xl dark:text-[var(--mano-ink)]">مانو کید</span>
            </button>
          )}

          {/* Role-Dedicated Desktop Navigation */}
          {isPharmacistWorkspace ? (
            <nav aria-label="ناوبری پرتال داروسازان" className="hidden min-w-0 flex-wrap items-center justify-center gap-1 lg:flex">
              <button
                type="button"
                onClick={() => navigate({ name: 'pharmacist-portal' })}
                aria-current={isNavActive('pharmacist-portal') ? 'page' : undefined}
                className={navLinkClass(isNavActive('pharmacist-portal'))}
              >
                <ManoFeatureGlyph iconKey="NotebookPen" className="h-[18px] w-[18px] shrink-0" />
                <span>میز کار داروساز</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'care-cards' })}
                aria-current={isNavActive('care-cards') ? 'page' : undefined}
                className={navLinkClass(isNavActive('care-cards'))}
              >
                <ManoFeatureGlyph iconKey="FileText" className="h-[18px] w-[18px] shrink-0" />
                <span>کارت مراقبت</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'medicines' })}
                aria-current={isNavActive('medicines') || isNavActive('medicine-detail') ? 'page' : undefined}
                className={navLinkClass(isNavActive('medicines') || isNavActive('medicine-detail'))}
              >
                <ManoFeatureGlyph iconKey="Pill" className="h-[18px] w-[18px] shrink-0" />
                <span>مرجع دارویی</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'syrup-scanner' })}
                aria-current={isNavActive('syrup-scanner') ? 'page' : undefined}
                className={navLinkClass(isNavActive('syrup-scanner'))}
              >
                <ManoFeatureGlyph iconKey="ScanLine" className="h-[18px] w-[18px] shrink-0" />
                <span>اسکنر شربت</span>
              </button>
            </nav>
          ) : (
            <nav aria-label="ناوبری اصلی" className="hidden min-w-0 flex-wrap items-center justify-center gap-1 lg:flex">
              <button type="button" onClick={() => navigate({ name: 'home' })} aria-current={isNavActive('home') ? 'page' : undefined} className={navLinkClass(isNavActive('home'))}>
                <ManoFeatureGlyph iconKey="Home" className="h-[18px] w-[18px] shrink-0" />
                <span>خانه</span>
              </button>
              <button type="button" onClick={() => navigate({ name: 'symptoms' })} aria-current={isNavActive('symptoms') ? 'page' : undefined} className={navLinkClass(isNavActive('symptoms'))}>
                <ManoFeatureGlyph iconKey="Stethoscope" className="h-[18px] w-[18px] shrink-0" />
                <span>بررسی علائم</span>
              </button>
              <button type="button" onClick={() => navigate({ name: 'fever-dose' })} aria-current={isNavActive('fever-dose') ? 'page' : undefined} className={navLinkClass(isNavActive('fever-dose'))}>
                <ManoFeatureGlyph iconKey="Calculator" className="h-[18px] w-[18px] shrink-0" />
                <span>تب‌بر و دوز</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'medicines' })}
                aria-current={isNavActive('medicines') || isNavActive('medicine-detail') || isNavActive('supplements-hygiene') ? 'page' : undefined}
                className={navLinkClass(isNavActive('medicines') || isNavActive('medicine-detail') || isNavActive('supplements-hygiene'))}
              >
                <ManoFeatureGlyph iconKey="Pill" className="h-[18px] w-[18px] shrink-0" />
                <span>دارو و مکمل</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'my-child' })}
                data-testid="nav-profile-desktop"
                aria-current={isNavActive('my-child') ? 'page' : undefined}
                className={navLinkClass(isNavActive('my-child'))}
              >
                <ManoFeatureGlyph iconKey="Baby" className="h-[18px] w-[18px] shrink-0" />
                <span>پروفایل کودک</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'ask-pharmacist' })}
                data-testid="header-pharmacist-btn"
                aria-current={isNavActive('ask-pharmacist') ? 'page' : undefined}
                className={pharmacistNavClass(isNavActive('ask-pharmacist'))}
              >
                <ManoFeatureGlyph iconKey="NotebookPen" className="h-[18px] w-[18px] shrink-0" />
                <span>مشاوره با داروساز</span>
              </button>
            </nav>
          )}

          {/* Compact End Actions: Role Switcher + Search + Day/Night + Hub */}
          <div className="flex min-w-0 max-w-full flex-wrap items-center justify-start gap-[6px]">
            {isPharmacistWorkspace ? (
              <button
                type="button"
                onClick={returnToFamilyWorkspace}
                data-testid="header-return-family-btn"
                aria-label="بازگشت به فضای خانواده"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--mano-plum)] bg-[var(--mano-surface)] px-3.5 text-xs font-extrabold text-[var(--mano-plum-ink)] shadow-[var(--mano-shadow-card)] transition-colors hover:bg-[var(--mano-surface-soft)]"
              >
                <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">بازگشت به خانواده</span>
                <span className="sr-only sm:hidden">خانواده</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={enterPharmacistWorkspace}
                data-testid="header-pharmacist-portal-btn"
                aria-label="ورود به پرتال اختصاصی داروسازان"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)]/85 px-3 text-xs font-extrabold text-[var(--mano-plum-ink)] transition-colors hover:border-[var(--mano-plum)] hover:bg-[var(--mano-plum-soft)]"
              >
                <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-plum)]" />
                <span className="hidden sm:inline">پرتال داروسازان</span>
                <span className="sr-only sm:hidden">داروسازان</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              data-testid="header-search-btn"
              aria-label="جست‌وجوی سریع (Ctrl+K)"
              className="inline-flex h-11 min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--mano-border)] bg-[var(--mano-surface)]/90 px-2.5 text-xs font-bold text-[var(--mano-muted)] transition-colors hover:border-[var(--mano-primary-border)] hover:text-[var(--mano-ink)] md:px-3"
            >
              <Search aria-hidden="true" className="h-[17px] w-[17px] shrink-0 text-[var(--mano-primary)]" />
              <span className="hidden xl:inline">جست‌وجو</span>
            </button>

            <DayNightCapsule theme={theme} onToggle={toggleTheme} />

            {!isPharmacistWorkspace ? (
              <div className="relative"
                onPointerEnter={event => {
                  if (event.pointerType !== 'mouse' || !window.matchMedia('(min-width: 64rem)').matches) return;
                  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
                  const viewportWidth = document.documentElement.clientWidth;
                  const panelWidth = Math.min(44 * rem, viewportWidth - 3 * rem);
                  const triggerLeft = event.currentTarget.getBoundingClientRect().left;
                  const left = Math.max(rem, Math.min(triggerLeft, viewportWidth - panelWidth - rem));
                  setToolsFlyoutLeft(left - triggerLeft);
                }}
                onPointerLeave={event => {
                  if (!event.currentTarget.querySelector('[data-testid="header-tools-flyout"]')?.contains(document.activeElement)) setToolsFlyoutLeft(null);
                }}
                onBlur={event => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setToolsFlyoutLeft(null);
                }}>
              <button
                ref={toolsTrigger}
                type="button"
                onClick={() => { setToolsFlyoutLeft(null); setHubGroup('all'); setHubOpen(true); }}
                data-testid="open-hub-drawer-btn"
                aria-haspopup="dialog"
                aria-expanded={Boolean(hubVisible || toolsFlyoutVisible)}
                aria-controls={hubVisible ? 'mano-tools-dialog' : toolsFlyoutVisible ? 'mano-tools-flyout' : undefined}
                className="inline-flex min-h-[44px] min-w-[44px] max-w-full shrink-0 items-center gap-[6px] rounded-full bg-[var(--mano-primary)] px-[12px] text-xs font-bold text-[var(--mano-on-primary)] transition-colors hover:bg-[var(--mano-primary-hover)]"
              >
                <ManoFeatureGlyph iconKey="GridView" className="h-[17px] w-[17px] shrink-0" />
                <span className="sr-only sm:not-sr-only">ابزارها</span>
              </button>
              {toolsFlyoutVisible && (
                <div id="mano-tools-flyout" data-testid="header-tools-flyout"
                  style={{ left: toolsFlyoutLeft ?? 0 }}
                  className="absolute top-full z-40 hidden w-[min(44rem,calc(100vw-3rem))] pt-2 lg:block">
                  <nav aria-label="دسته‌بندی ابزارهای مانو"
                    className="grid max-h-[min(64vh,36rem)] grid-cols-2 gap-4 overflow-y-auto rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4 shadow-[var(--mano-shadow-focal)] xl:grid-cols-4">
                    {FEATURE_GROUPS.map(group => (
                      <section key={group.id} aria-label={group.titleFa}>
                        <h2 className="mb-1 text-xs font-extrabold text-[var(--mano-primary)]">{group.titleFa}</h2>
                        {group.featureIds.map(id => (
                          <button key={id} type="button" data-testid={`header-tool-${id}`}
                            className="block min-h-[44px] w-full rounded-lg px-2 text-start text-xs font-bold leading-5 hover:bg-[var(--mano-primary-soft)] focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)]"
                            onClick={() => { setToolsFlyoutLeft(null); navigate(FEATURES[id].route); }}>
                            {FEATURES[id].labelFa}
                          </button>
                        ))}
                      </section>
                    ))}
                  </nav>
                </div>
              )}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Slim Dismissible Educational Safety Notice */}
      {!previewNoticeDismissed ? (
        <div
          data-testid="preview-notice-banner"
          className="border-b border-[var(--mano-banner-border)]/70 bg-[var(--mano-banner-bg)]/85 px-4 py-1 text-[var(--mano-banner-ink)]"
          role="note"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
            <p className="min-w-0 flex-1 whitespace-normal break-words text-center text-xs font-medium leading-5">
              مانو کید راهنمای آموزشی است؛ جایگزین معاینه پزشک یا نسخه رسمی نیست.
            </p>
            <button
              type="button"
              onClick={() => setPreviewNoticeDismissed(true)}
              data-testid="dismiss-preview-banner-btn"
              aria-label="بستن پیام آموزشی"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--mano-banner-ink)] transition-colors hover:bg-[var(--mano-banner-border)]/50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      {persistenceIssue ? (
        <div role="alert" className="border-b border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-4 py-3 text-center text-xs leading-6 text-[var(--mano-danger)]">
          {persistenceIssue}
        </div>
      ) : null}

      {/* Main Content Container */}
      <main ref={mainRef} id="mano-main-content" tabIndex={-1} className="mano-reference-main mx-auto max-w-6xl px-4 pb-12 pt-5 outline-none sm:px-6">{children}</main>

      {/* Calm Frosted Soft-Glass Site Footer */}
      <footer
        aria-label="پاورقی مانو کید"
        className="no-print border-t border-[var(--mano-glass-edge)] bg-[var(--mano-glass-bg)] pb-24 pt-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl md:pb-8"
      >
        <div className="mx-auto max-w-6xl space-y-5 px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <img
                src="/assets/images/mano-orbit-transparent.png"
                alt=""
                aria-hidden="true"
                className="h-9 w-9 shrink-0 object-contain"
                referrerPolicy="no-referrer"
              />
              <div>
                <div className="font-display-fa text-sm font-bold text-[var(--mano-ink)]">
                  مانو کید — همراه علمی و آرام مراقبت کودک
                </div>
                <p className="mt-0.5 text-xs leading-6 text-[var(--mano-muted)]">
                  اطلاعات آموزشی در کنار پزشک و داروساز؛ جایگزین معاینه حضوری یا نسخه رسمی نیست.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEmergencyOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-3.5 text-xs font-bold text-[var(--mano-danger-ink)] transition-colors hover:bg-[var(--mano-danger-soft-hover)]"
              >
                <AlertOctagon aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-danger)]" />
                <span>راهنمای علائم خطر</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ name: 'ask-pharmacist' })}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--mano-plum)] bg-[var(--mano-plum)] px-4 text-xs font-extrabold text-[var(--mano-on-plum)] shadow-[var(--mano-shadow-card)] transition-opacity hover:opacity-95"
              >
                <ManoFeatureGlyph iconKey="NotebookPen" className="h-[18px] w-[18px] shrink-0" />
                <span>ارتباط با داروساز</span>
              </button>
              <button
                type="button"
                onClick={enterPharmacistWorkspace}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)]/70 px-3.5 text-xs font-bold text-[var(--mano-plum-ink)] transition-colors hover:border-[var(--mano-plum)]"
              >
                <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-plum)]" />
                <span>پرتال داروسازان</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--mano-hairline)] pt-4 text-xs text-[var(--mano-muted)]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button type="button" onClick={() => navigate({ name: 'symptoms' })} className="min-h-[36px] font-semibold hover:text-[var(--mano-primary)]">بررسی علائم</button>
              <button type="button" onClick={() => navigate({ name: 'fever-dose' })} className="min-h-[36px] font-semibold hover:text-[var(--mano-primary)]">تب‌بر و دوز</button>
              <button type="button" onClick={() => navigate({ name: 'medicines' })} className="min-h-[36px] font-semibold hover:text-[var(--mano-primary)]">داروها</button>
              <button type="button" onClick={() => navigate({ name: 'supplements-hygiene' })} className="min-h-[36px] font-semibold hover:text-[var(--mano-primary)]">مکمل و بهداشت</button>
              <button type="button" onClick={() => navigate({ name: 'vaccines' })} className="min-h-[36px] font-semibold hover:text-[var(--mano-primary)]">واکسیناسیون</button>
              <button type="button" onClick={() => navigate({ name: 'ask-pharmacist' })} className="min-h-[36px] font-semibold hover:text-[var(--mano-plum)]">مشاوره داروساز</button>
              <button type="button" onClick={() => navigate({ name: 'my-child' })} className="min-h-[36px] font-semibold hover:text-[var(--mano-primary)]">پرونده کودک</button>
            </div>
            <span className="text-[11px]">حریم خصوصی: پروندهٔ محلی کودک در مرورگر همین دستگاه ذخیره می‌شود. وضعیت حساب مستقل و محل ذخیرهٔ سوابق را در بخش حساب بررسی کنید.</span>
          </div>
        </div>
      </footer>

      {/* Mobile Soft-Glass Bottom Tab Bar — Role-Dedicated Family vs. Pharmacist Tabs */}
      <nav
        ref={mobileNavRef}
        aria-label={isPharmacistWorkspace ? 'ناوبری موبایل پرتال داروسازان' : 'ناوبری موبایل'}
        className={`fixed bottom-0 left-0 right-0 z-30 rounded-t-[24px] border-t px-1.5 pb-[env(safe-area-inset-bottom)] shadow-[var(--mano-shadow-nav)] lg:hidden ${
          isPharmacistWorkspace
            ? 'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)]/95 backdrop-blur-xl'
            : 'mano-glass-bar'
        }`}
      >
        {isPharmacistWorkspace ? (
          <div className="grid min-h-[70px] grid-cols-5 gap-1 py-1.5" data-testid="mobile-nav-pharmacist">
            {[
              { label: 'میز کار', route: { name: 'pharmacist-portal' } as AppRoute, active: isNavActive('pharmacist-portal'), iconKey: 'NotebookPen' as const, family: HARMONIC_FAMILIES.iris },
              { label: 'کارت مراقبت', route: { name: 'care-cards' } as AppRoute, active: isNavActive('care-cards'), iconKey: 'FileText' as const, family: HARMONIC_FAMILIES.iris },
              { label: 'مرجع دارو', route: { name: 'medicines' } as AppRoute, active: isNavActive('medicines') || isNavActive('medicine-detail'), iconKey: 'Pill' as const, family: HARMONIC_FAMILIES.emerald },
              { label: 'اسکنر', route: { name: 'syrup-scanner' } as AppRoute, active: isNavActive('syrup-scanner'), iconKey: 'ScanLine' as const, family: HARMONIC_FAMILIES.lagoon },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => navigate(tab.route)}
                aria-current={tab.active ? 'page' : undefined}
                className={`relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[14px] text-xs font-bold transition-all duration-150 ${
                  tab.active
                    ? tab.family.activeTabClass
                    : 'border border-transparent text-[var(--mano-muted)] hover:text-[var(--mano-ink)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-[3px] rounded-full transition-all duration-150 ${
                    tab.active ? `w-5 ${tab.family.accentBarClass}` : 'w-0 bg-transparent'
                  }`}
                />
                <ManoFeatureGlyph iconKey={tab.iconKey} className={`h-[22px] w-[22px] transition-transform ${tab.active ? 'scale-[1.06]' : ''}`} />
                <span className="max-w-full [overflow-wrap:anywhere]">{tab.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={returnToFamilyWorkspace}
              data-testid="mobile-nav-return-family"
              className="relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[14px] border border-transparent text-xs font-bold text-[var(--mano-plum-ink)] transition-all duration-150 hover:bg-[var(--mano-surface)]/70"
            >
              <span aria-hidden="true" className="h-[3px] w-0 rounded-full bg-transparent" />
              <ManoFeatureGlyph iconKey="Home" className="h-[22px] w-[22px] shrink-0" />
              <span className="max-w-full [overflow-wrap:anywhere]">خانواده</span>
            </button>
          </div>
        ) : (
          <div className="grid min-h-[70px] grid-cols-5 gap-1 py-1.5" data-testid="mobile-nav-family">
            {[
              { label: 'خانه', route: { name: 'home' } as AppRoute, active: isNavActive('home'), iconKey: 'Home' as const, family: HARMONIC_FAMILIES.emerald },
              { label: 'علائم', route: { name: 'symptoms' } as AppRoute, active: isNavActive('symptoms'), iconKey: 'Stethoscope' as const, family: HARMONIC_FAMILIES.coral },
              { label: 'تب‌بر', route: { name: 'fever-dose' } as AppRoute, active: isNavActive('fever-dose'), iconKey: 'Calculator' as const, family: HARMONIC_FAMILIES.emerald },
              { label: 'پرونده', route: { name: 'my-child' } as AppRoute, active: isNavActive('my-child'), iconKey: 'Baby' as const, family: HARMONIC_FAMILIES.iris },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => navigate(tab.route)}
                aria-current={tab.active ? 'page' : undefined}
                className={`relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[14px] text-xs font-bold transition-all duration-150 ${
                  tab.active
                    ? tab.family.activeTabClass
                    : 'border border-transparent text-[var(--mano-muted)] hover:text-[var(--mano-ink)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-[3px] rounded-full transition-all duration-150 ${
                    tab.active ? `w-5 ${tab.family.accentBarClass}` : 'w-0 bg-transparent'
                  }`}
                />
                <ManoFeatureGlyph iconKey={tab.iconKey} className={`h-[22px] w-[22px] transition-transform ${tab.active ? 'scale-[1.06]' : ''}`} />
                <span className="max-w-full [overflow-wrap:anywhere]">{tab.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => { setHubGroup('all'); setHubOpen(true); }}
              aria-haspopup="dialog"
              aria-expanded={Boolean(hubVisible)}
              aria-controls={hubVisible ? 'mano-tools-dialog' : undefined}
              className={`relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[14px] text-xs font-bold transition-all duration-150 ${
                hubVisible
                  ? HARMONIC_FAMILIES.iris.activeTabClass
                  : 'border border-transparent text-[var(--mano-muted)] hover:text-[var(--mano-ink)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-[3px] rounded-full transition-all duration-150 ${
                  hubVisible ? `w-5 ${HARMONIC_FAMILIES.iris.accentBarClass}` : 'w-0 bg-transparent'
                }`}
              />
              <ManoFeatureGlyph iconKey="GridView" className={`h-[22px] w-[22px] shrink-0 transition-transform ${hubVisible ? 'scale-[1.06]' : ''}`} />
              <span className="max-w-full [overflow-wrap:anywhere]">همه</span>
            </button>
          </div>
        )}
      </nav>

      {/* Slide-Over Hub Drawer with Curated 6-Family Harmonic Icon Tiles */}
      {hubVisible ? (
        <AccessibleDialog
          id="mano-tools-dialog"
          label="فهرست کامل بخش‌های مانو کید"
          describedBy="mano-tools-description"
          onClose={() => setHubOpen(false)}
          closeOnBackdrop
          backdropClassName="fixed inset-0 z-50 flex justify-end bg-[var(--mano-overlay)]/65 backdrop-blur-md lg:items-center lg:justify-center lg:p-6"
          panelClassName="mano-reference-tools mano-drawer-enter flex h-full w-full max-w-md flex-col border-r border-[var(--mano-glass-edge)] bg-[var(--mano-glass-strong)] shadow-[var(--mano-shadow-focal)] backdrop-blur-2xl outline-none lg:h-[min(90vh,60rem)] lg:max-w-[88rem] lg:rounded-3xl lg:border"
        >
            <div className="flex items-center justify-between border-b border-[var(--mano-border)] px-5 py-4">
              <div>
                <h2 className="font-display-fa text-base font-bold text-[var(--mano-ink)]">
                  جعبه ابزار و پرونده کودک مانو کید
                </h2>
                <p id="mano-tools-description" className="mt-1 text-xs leading-5 text-[var(--mano-muted)]">دسترسی به ابزارهای آموزشی و ثبت‌های کودک در همین دستگاه</p>
              </div>
              <button
                type="button"
                onClick={() => setHubOpen(false)}
                aria-label="بستن منو"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] text-[var(--mano-muted)] hover:bg-[var(--mano-surface-soft)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center gap-2 border-b border-[var(--mano-border)] px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  setHubOpen(false);
                  setSearchOpen(true);
                }}
                data-testid="drawer-search-btn"
                className="flex min-h-[48px] flex-1 items-center gap-2 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3 text-xs font-bold text-[var(--mano-ink)] transition-colors hover:border-[var(--mano-primary)]"
              >
                <Search className="h-4 w-4 text-[var(--mano-primary)]" />
                <span>جست‌وجوی مطالب</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                data-testid="theme-toggle-btn"
                aria-label={theme === 'dark' ? 'تغییر به حالت روز' : 'تغییر به حالت شب کم‌نور'}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] px-3.5 text-xs font-bold text-[var(--mano-ink)] transition-colors hover:border-[var(--mano-primary)]"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-[var(--mano-gold)]" /> : <Moon className="h-4 w-4 text-[var(--mano-primary)]" />}
                <span>{theme === 'dark' ? 'حالت روز' : 'شب کم‌نور'}</span>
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
                className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[16px] border border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)] px-4 py-2.5 text-xs font-bold text-[var(--mano-danger-ink)] transition-colors hover:bg-[var(--mano-danger-soft-hover)]"
              >
                <span className="flex items-center gap-2">
                  <AlertOctagon aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>راهنمای علائم خطر</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => { setHubOpen(false); navigate({ name: 'product-atlas' }); }}
                data-testid="hub-product-atlas"
                className="flex min-h-[48px] w-full items-center gap-3 rounded-[16px] border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] px-4 py-2.5 text-start text-sm font-bold text-[var(--mano-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]"
              >
                <ManoFeatureGlyph iconKey="Pill" className="h-5 w-5 shrink-0" />
                <span>اطلس و مقایسه محصولات</span>
              </button>

              <div role="group" aria-label="دسته‌بندی ابزارها" className="mano-reference-filter-row">
                {[{ id: 'all', titleFa: 'همه ابزارها' }, ...FEATURE_GROUPS].map(group => (
                  <button type="button" key={group.id} aria-pressed={hubGroup === group.id}
                    data-testid={'tool-group-' + group.id} onClick={() => setHubGroup(group.id)}>{group.titleFa}</button>
                ))}
              </div>

              {(hubGroup === 'all' || hubGroup === 'care') && (
                <section aria-label="دسته‌های مکمل" data-testid="toolbar-supplement-guides">
                  <h3 className="mb-2 text-xs font-bold text-[var(--mano-muted)]">دسته‌های مکمل</h3>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                    {RECOMMENDED_SUPPLEMENTS_HYGIENE_PRODUCTS.filter(item => item.group === 'supplements' && supplementGuides[item.id]).map(item => (
                      <button key={item.id} type="button" data-testid={`toolbar-supplement-${item.id}`}
                        className="flex min-h-[48px] min-w-0 items-center gap-2 rounded-xl border border-[var(--mano-border)] px-2 py-2 text-start text-xs font-bold hover:bg-[var(--mano-primary-soft)] focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)]"
                        onClick={() => {
                          setHubOpen(false);
                          navigate({ name: 'supplements-hygiene', initialTab: 'supplements', initialGuideId: supplementGuides[item.id] });
                        }}>
                        <ManoSupplementGlyph productId={item.id} />
                        <span>{item.categoryTagFa}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {FEATURE_GROUPS.filter(group => hubGroup === 'all' || group.id === hubGroup).map((group) => (
                <section key={group.id} aria-labelledby={`mano-tools-group-${group.id}`}>
                  <h3 id={`mano-tools-group-${group.id}`} className="mb-2 text-xs font-bold text-[var(--mano-muted)]">{group.titleFa}</h3>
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
                    className={`group flex min-h-[48px] items-start gap-2.5 rounded-[16px] p-3 text-right transition-colors hover:bg-[var(--mano-primary-soft)]/60 dark:hover:bg-[var(--mano-surface-soft)] ${family.cardHoverClass}`}
                  >
                    <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] transition-colors ${family.iconTileClass}`}>
                      <ManoFeatureGlyph iconKey={dest.iconKey} className="h-5 w-5 shrink-0" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--mano-ink)]">{dest.labelFa}</div>
                      <div className="mt-0.5 text-xs leading-5 text-[var(--mano-muted)]">{dest.descriptionFa}</div>
                    </div>
                  </button>
                    );
                  })}
                  </div>
                </section>
              ))}

              <section aria-labelledby="mano-pharmacist-portal-heading" className="border-t border-[var(--mano-border)] pt-4">
                <h3 id="mano-pharmacist-portal-heading" className="mb-2 text-xs font-bold text-[var(--mano-plum)]">
                  ورود جداگانه کادر داروخانه
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setHubOpen(false);
                    enterPharmacistWorkspace();
                  }}
                  data-testid="open-pharmacist-portal-link"
                  className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)]/80 p-3.5 text-right transition-colors hover:border-[var(--mano-plum)]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-plum)] text-[var(--mano-on-plum)]">
                      <ShieldCheck className="h-5 w-5 shrink-0" />
                    </span>
                    <div>
                      <div className="text-xs font-extrabold text-[var(--mano-ink)]">
                        پرتال اختصاصی داروسازان
                      </div>
                      <div className="mt-0.5 text-xs leading-5 text-[var(--mano-muted)]">
                        میز مجزا با نوار ناوبری اختصاصی و احراز هویت سرور
                      </div>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[var(--mano-plum)]" />
                </button>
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
            className={`mano-screen-enter pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold shadow-[var(--mano-shadow-elevated)] backdrop-blur-md ${
              t.tone === 'danger'
                ? 'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]/95 text-[var(--mano-danger)]'
                : t.tone === 'success'
                  ? 'border-[var(--mano-success-border)] bg-[var(--mano-success-soft)]/95 text-[var(--mano-success)]'
                  : 'border-[var(--mano-border)] bg-[var(--mano-surface)]/95 text-[var(--mano-ink)]'
            }`}
          >
            {t.tone === 'danger' ? (
              <AlertOctagon aria-hidden="true" className="h-4 w-4 shrink-0" />
            ) : t.tone === 'success' ? (
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
            ) : (
              <Info aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
