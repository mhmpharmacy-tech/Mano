import React from 'react';
import {
  ArrowLeft,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
import { ManoFeatureGlyph } from '../components/ManoFeatureGlyph.tsx';
import { SeverityAlert } from '../components/SeverityAlert.tsx';
import { OnlineConsultationPanel } from '../components/OnlineConsultationPanel.tsx';
import { PrivateCarePanel, privateCareEnabled } from '../components/PrivateCarePanel.tsx';

export const PharmacistPortalScreen: React.FC = () => {
  const { navigate, returnToFamilyWorkspace } = useMano();

  return (
    <div className="mano-sheet" data-testid="pharmacist-portal-screen">
      <ManoPageHeader
        variant="sheet"
        accentTone="lavender"
        eyebrowFa="میز کار کلینیکی داروسازان"
        titleFa="پرتال اختصاصی داروسازان مانو"
        descriptionFa="فضای کاری مستقل برای کادر داروخانه؛ دسترسی سریع به کارت‌های مراقبت، مرجع دارویی کودکان، اسکنر غلظت و صف بررسی غیرفوری."
        className="mano-page-intro"
        onBackHome={returnToFamilyWorkspace}
        backLabelFa="بازگشت به فضای خانواده"
      />

      {/* Clinical Boundary & Emergency Escalation Reminder */}
      <section id="pharmacist-authorized-desk" tabIndex={-1} aria-label="میز کار و ورود داروساز" data-testid="pharmacist-authorized-desk" className="mano-sheet-section min-w-0 space-y-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]">
        <SeverityAlert
          severity="danger"
          title="مرز ایمنی و ارجاع فوری"
          body="پرتال داروسازان صرفاً برای بررسی و مشاوره غیرفوری دارویی است. در مشاهده علائم خطر (تب نوزاد زیر ۳ ماه، تنگی نفس، بی‌حالی شدید یا تشنج)، ارجاع فوری به نزدیک‌ترین مرکز اورژانس الزامی است."
        />

        {privateCareEnabled ? (
          <React.Suspense
            fallback={
              <p role="status" className="py-6 text-center text-sm text-[var(--mano-muted)]">
                در حال آماده‌سازی میز کار داروساز…
              </p>
            }
          >
            <PrivateCarePanel surface="desk" />
          </React.Suspense>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 rounded-[20px] border border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)]/55 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-plum)] text-[var(--mano-on-plum)]">
                  <ShieldAlert aria-hidden="true" className="h-5 w-5 shrink-0" />
                </span>
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-[var(--mano-ink)]">
                    ورود سرورمحور کادر داروخانه به سامانه پاسخ‌گویی
                  </div>
                  <p className="text-xs leading-6 text-[var(--mano-muted)]">
                    دسترسی به صندوق پرسش‌های خانواده‌ها و چک‌لیست ایمنی داروساز تنها پس از تایید هویت داروساز در سرور انجام می‌شود.
                  </p>
                </div>
              </div>
              <a
                href="/pharmacist/"
                data-testid="pharmacist-portal-external-link"
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--mano-plum)] px-5 py-2.5 text-xs font-extrabold text-[var(--mano-on-plum)] shadow-[var(--mano-shadow-card)] transition-opacity hover:opacity-95"
              >
                <span>ورود به میز آنلاین داروساز</span>
                <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" />
              </a>
            </div>

            <OnlineConsultationPanel />
          </div>
        )}
      </section>

      {/* Clinical Plum Portal Banner & Role-Focused Quick Desk Cards */}
      <section
        aria-labelledby="pharmacist-portal-desk-heading"
        data-testid="pharmacist-portal-banner"
        className="mano-sheet-section mano-sheet-band-lavender space-y-5"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border border-[var(--mano-plum-border)] bg-[var(--mano-plum)] text-[var(--mano-on-plum)] shadow-[var(--mano-shadow-elevated)]">
              <ShieldCheck aria-hidden="true" className="h-6 w-6 shrink-0" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="pharmacist-portal-desk-heading"
                  className="font-display-fa text-base font-extrabold text-[var(--mano-ink)]"
                >
                  محیط کاری جدا از فضای خانواده
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--mano-plum-border)] bg-[var(--mano-surface)]/85 px-2.5 py-0.5 text-[11px] font-bold text-[var(--mano-plum-ink)]">
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-[var(--mano-plum)]" />
                  <span>دسترسی پرونده با احراز هویت</span>
                </span>
              </div>
              <p className="text-xs leading-6 text-[var(--mano-muted)]">
                ابزارهای مرجع و بررسی بسته در کنار میز کار داروخانه؛ دسترسی به پرونده‌ها و صدور کارت تابع احراز هویت و مجوز سرور است.
              </p>
            </div>
          </div>

        </div>

        {/* Pharmacist desk tools */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              if (!privateCareEnabled) { navigate({ name: 'care-cards' }); return; }
              const desk = document.getElementById('pharmacist-authorized-desk');
              desk?.focus();
              desk?.scrollIntoView({ block: 'start' });
            }}
            data-testid="pharmacist-quick-care-cards"
            className="group flex min-h-[84px] min-w-0 items-start gap-3 rounded-[18px] border border-[var(--mano-plum-border)]/75 bg-[var(--mano-surface)]/90 p-3.5 text-right shadow-[var(--mano-shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[var(--mano-plum)]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-plum-soft)] text-[var(--mano-plum)]">
              <ManoFeatureGlyph iconKey="FileText" className="h-5 w-5 shrink-0" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-display-fa text-xs font-extrabold text-[var(--mano-ink)] group-hover:text-[var(--mano-plum)]">
                {privateCareEnabled ? 'صدور و بررسی کارت مراقبت' : 'خلاصه‌های محلی مراقبت'}
              </div>
              <p className="mt-1 break-words text-xs leading-6 text-[var(--mano-muted)]">
                {privateCareEnabled ? 'بازگشت به صف پرونده‌های حساب مستقل؛ صدور فقط پس از احراز هویت' : 'ساخت خلاصه ثبت‌شده در دستگاه؛ نه دستور تأییدشده داروساز'}
              </p>
            </div>
            <ArrowLeft aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-plum)]" />
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'medicines' })}
            data-testid="pharmacist-quick-medicines"
            className="group flex min-h-[84px] min-w-0 items-start gap-3 rounded-[18px] border border-[var(--mano-plum-border)]/75 bg-[var(--mano-surface)]/90 p-3.5 text-right shadow-[var(--mano-shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[var(--mano-plum)]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
              <ManoFeatureGlyph iconKey="Pill" className="h-5 w-5 shrink-0" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-display-fa text-xs font-extrabold text-[var(--mano-ink)] group-hover:text-[var(--mano-plum)]">
                مرجع دارویی و تداخلات
              </div>
              <p className="mt-1 break-words text-xs leading-6 text-[var(--mano-muted)]">
                بررسی غلظت‌های رایج ایران، هشدار فاویسم و تداخل‌های مهم کودکان
              </p>
            </div>
            <ArrowLeft aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-plum)]" />
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'syrup-scanner' })}
            data-testid="pharmacist-quick-scanner"
            className="group flex min-h-[84px] min-w-0 items-start gap-3 rounded-[18px] border border-[var(--mano-plum-border)]/75 bg-[var(--mano-surface)]/90 p-3.5 text-right shadow-[var(--mano-shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[var(--mano-plum)]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]">
              <ManoFeatureGlyph iconKey="ScanLine" className="h-5 w-5 shrink-0" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-display-fa text-xs font-extrabold text-[var(--mano-ink)] group-hover:text-[var(--mano-plum)]">
                اسکنر تطبیق غلظت شربت
              </div>
              <p className="mt-1 break-words text-xs leading-6 text-[var(--mano-muted)]">
                کنترل سریع برچسب بطری و تطبیق غلظت میلی‌گرم بر میلی‌لیتر
              </p>
            </div>
            <ArrowLeft aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[var(--mano-muted)] transition-transform group-hover:-translate-x-0.5 group-hover:text-[var(--mano-plum)]" />
          </button>
          <button type="button" onClick={() => navigate({ name: 'product-atlas' })} data-testid="pharmacist-quick-atlas"
            className="group flex min-h-[84px] min-w-0 items-start gap-3 rounded-[18px] border border-[var(--mano-plum-border)] bg-[var(--mano-surface)] p-3.5 text-start shadow-[var(--mano-shadow-card)] transition-colors hover:border-[var(--mano-plum)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]">
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]"><ManoFeatureGlyph iconKey="Pill" className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><span className="block text-xs font-extrabold text-[var(--mano-ink)]">اطلس و مقایسه بسته‌ها</span><span className="mt-1 block break-words text-xs leading-6 text-[var(--mano-muted)]">جست‌وجوی فرآورده و بررسی مشخصات ثبت‌شده</span></span>
            <ArrowLeft aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[var(--mano-muted)]" />
          </button>
        </div>
      </section>

    </div>
  );
};
