import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Info } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { AccessibleDialog } from './AccessibleDialog.tsx';

const SLIDES = [
  {
    titleFa: 'آشنایی با مانو کید',
    subtitleFa: 'پیش‌نمایشی آموزشی برای مرور موضوعات مراقبت کودک و آشنایی با ابزارها.',
    image: '/assets/images/mano_pose_welcome.png',
    bulletsFa: [
      'این نسخه برای تصمیم درمانی یا ثبت اطلاعات واقعی بیمار نیست.',
      'می‌توانید این آشنایی را رد کنید و مستقیم به بخش‌ها بروید.',
    ],
  },
  {
    titleFa: 'ابزارها را با اطلاعات نمونه بشناسید',
    subtitleFa: 'راهنماهای علائم، ثبت‌های روزانه، رشد، واکسن و برچسب دارو را مرور کنید.',
    image: '/assets/images/mano_pose_explain.png',
    bulletsFa: [
      'محدودیت‌های ابزارها و هشدارهای ورودی را هنگام مرور در نظر بگیرید.',
      'تحلیل آنلاین تصویر و پاسخ هوش مصنوعی در این پیش‌نمایش در دسترس نیست.',
    ],
  },
  {
    titleFa: 'اطلاعات نمونه در همین مرورگر می‌ماند',
    subtitleFa: 'مانو کید جایگزین معاینه حضوری پزشک یا تماس با اورژانس ۱۱۵ نیست.',
    image: '/assets/images/mano_pose_caution.png',
    bulletsFa: [
      'ذخیره‌سازی این نسخه در مرورگر دستگاه است؛ حساب کاربری یا پروندهٔ درمانی نیست.',
      'در دستگاه مشترک، اطلاعات واقعی بیمار ثبت نکنید.',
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
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B1C]/70 p-4 backdrop-blur-sm"
      panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-[18px] border border-[#E3DFD3] bg-[#FFFFFF] p-5 shadow-2xl outline-none dark:border-[#2A4244] dark:bg-[#172728] sm:p-6"
    >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-white pb-2 dark:bg-[#172728]">
          <span aria-live="polite" className="text-xs font-semibold text-[#52675D] dark:text-[#B2C2BC]">
            آشنایی اختیاری · گام {(step + 1).toLocaleString('fa-IR')} از {SLIDES.length.toLocaleString('fa-IR')}
          </span>
          <button
            type="button"
            onClick={completeOnboarding}
            data-testid="onboarding-skip-btn"
            className="min-h-[44px] shrink-0 rounded-xl border border-[#E3DFD3] px-3 text-xs font-bold text-[#426B59] hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:text-[#A7E1DF] dark:hover:bg-[#1F3436]"
          >
            رد کردن
          </button>
        </div>

        <div className="mt-3 flex flex-col items-center text-center">
          <div className="flex h-36 w-36 items-center justify-center rounded-[18px] bg-[#DCE8DF] p-3 dark:bg-[#1F3436]">
            <img
              src={slide.image}
              alt=""
              className="h-full w-full object-contain"
              referrerPolicy="no-referrer"
            />
          </div>

          <h2 ref={titleRef} tabIndex={-1} className="mt-4 text-xl font-extrabold text-[#243D35] outline-none dark:text-[#F8F7F2]">
            {slide.titleFa}
          </h2>
          <p id="mano-onboarding-description" className="mt-2 text-sm leading-6 text-[#52675D] dark:text-[#B2C2BC]">{slide.subtitleFa}</p>

          <ul className="mt-4 w-full space-y-2 rounded-2xl bg-[#EDF4EF] p-4 text-right text-sm text-[#243D35] dark:bg-[#1F3436] dark:text-[#F8F7F2]">
            {slide.bulletsFa.map((b, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <Info aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-[#426B59] dark:text-[#A7E1DF]" />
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
                    ? 'w-6 bg-[#426B59] dark:bg-[#A7E1DF]'
                    : 'w-2 bg-[#E3DFD3] dark:bg-[#2A4244]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="min-h-[44px] rounded-xl border border-[#E3DFD3] px-4 text-sm font-semibold text-[#243D35] hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:text-[#F8F7F2] dark:hover:bg-[#1F3436]"
              >
                قبلی
              </button>
            ) : null}

            {isLast ? (
              <button
                type="button"
                onClick={completeOnboarding}
                data-testid="onboarding-finish-btn"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#426B59] px-5 text-sm font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
              >
                <Check className="h-4 w-4" />
                <span>ورود به برنامه</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                data-testid="onboarding-next-btn"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#426B59] px-5 text-sm font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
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
