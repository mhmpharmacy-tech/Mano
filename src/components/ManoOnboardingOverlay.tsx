import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Info } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { AccessibleDialog } from './AccessibleDialog.tsx';

const SLIDES = [
  {
    titleFa: 'خوش آمدید به مانو کید',
    subtitleFa: 'همراه علمی و آرام شما برای مراقبت روزانه کودک، بررسی علائم هشدار و ایمنی مصرف دارو.',
    image: '/assets/images/mano-orbit-transparent.png',
    bulletsFa: [
      'مانو کید ابزار آموزشی و کمک‌مراقبتی است و جایگزین ویزیت پزشک یا اورژانس ۱۱۵ نیست.',
      'می‌توانید این آشنایی را رد کنید و مستقیم وارد بخش‌های مراقبت شوید.',
    ],
  },
  {
    titleFa: 'ابزارهای یکپارچه سلامت و دارو',
    subtitleFa: 'غربالگری علائم، راهنمای دوز آموزشی، پایش رشد WHO، تقویم واکسن و برچسب‌خوان دارو همیشه در دسترس شماست.',
    image: '/assets/images/mano-orbit-transparent.png',
    bulletsFa: [
      'تمام بررسی‌های ایمنی دارو، تداخل‌ها و هشدارهای سنی به‌صورت قطعی و آفلاین کار می‌کنند.',
      'پیش از مصرف هر دارو، غلظت و دستور نهایی را با برچسب بسته و نظر پزشک یا داروساز تطبیق دهید.',
    ],
  },
  {
    titleFa: 'حریم خصوصی و ذخیره امن روی دستگاه',
    subtitleFa: 'سوابق کودک به‌صورت محلی روی دستگاه شما می‌ماند و تنها با انتخاب شما پشتیبان‌گیری یا همگام‌سازی می‌شود.',
    image: '/assets/images/mano-orbit-transparent.png',
    bulletsFa: [
      'امکان تهیه فایل پشتیبان رمزنگاری‌شده و پاک‌سازی کامل داده‌های محلی در هر زمان فراهم است.',
      'در دستگاه مشترک، پس از پایان کار سوابق حساس را پاک‌سازی کنید.',
    ],
  },
];

export const ManoOnboardingOverlay: React.FC = () => {
  const { onboardingSeen, completeOnboarding, activeHighFeverAlert } = useMano();
  const [step, setStep] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    titleRef.current?.focus();
  }, [step, onboardingSeen, activeHighFeverAlert]);

  if (onboardingSeen || activeHighFeverAlert) return null;

  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  return (
    <AccessibleDialog
      id="mano-onboarding-dialog"
      label="آشنایی با مانو کید"
      describedBy="mano-onboarding-description"
      initialFocusRef={titleRef}
      fallbackFocusId="mano-main-content"
      onClose={completeOnboarding}
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[var(--mano-overlay)]/72 p-4 backdrop-blur-sm"
      panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-[18px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 shadow-[var(--mano-shadow-elevated)] outline-none sm:p-6"
    >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[var(--mano-surface)] pb-2">
          <span aria-live="polite" className="text-xs font-semibold text-[var(--mano-muted)]">
            آشنایی اختیاری · گام {(step + 1).toLocaleString('fa-IR')} از {SLIDES.length.toLocaleString('fa-IR')}
          </span>
          <button
            type="button"
            onClick={completeOnboarding}
            data-testid="onboarding-skip-btn"
            className="min-h-[44px] shrink-0 rounded-xl border border-[var(--mano-border)] px-3 text-xs font-bold text-[var(--mano-primary)] hover:bg-[var(--mano-surface-soft)]"
          >
            رد کردن
          </button>
        </div>

        <div className="mt-3 flex flex-col items-center text-center">
          <div className="flex h-36 w-36 items-center justify-center">
            <img
              src={slide.image}
              alt=""
              className="h-full w-full object-contain drop-shadow-[0_8px_18px_rgba(0,0,0,0.28)]"
              referrerPolicy="no-referrer"
            />
          </div>

          <h2 ref={titleRef} tabIndex={-1} className="font-display-fa mt-4 text-xl font-bold text-[var(--mano-ink)] outline-none">
            {slide.titleFa}
          </h2>
          <p id="mano-onboarding-description" className="mt-2 text-sm leading-6 text-[var(--mano-muted)]">{slide.subtitleFa}</p>

          <ul className="mt-4 w-full space-y-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-4 text-right text-sm text-[var(--mano-ink)]">
            {slide.bulletsFa.map((b, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <Info aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[var(--mano-primary)]" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {SLIDES.map((_, i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all ${
                  i === step
                    ? 'w-6 bg-[var(--mano-primary)]'
                    : 'w-2 bg-[var(--mano-border)]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="min-h-[44px] rounded-xl border border-[var(--mano-border)] px-4 text-sm font-semibold text-[var(--mano-ink)] hover:bg-[var(--mano-surface-soft)]"
              >
                قبلی
              </button>
            ) : null}

            {isLast ? (
              <button
                type="button"
                onClick={completeOnboarding}
                data-testid="onboarding-finish-btn"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-5 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
              >
                <Check className="h-4 w-4" />
                <span>ورود به برنامه</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                data-testid="onboarding-next-btn"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--mano-primary)] px-5 text-sm font-bold text-[var(--mano-on-primary)] hover:bg-[var(--mano-primary-hover)]"
              >
                <span>ادامه</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
    </AccessibleDialog>
  );
};
