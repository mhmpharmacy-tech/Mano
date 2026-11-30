import React, { useRef } from 'react';
import { PhoneCall, ShieldAlert, Stethoscope, Calculator } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { formatTempC } from '../domain/feverDoseTimelineEngine.ts';
import { resolveClinicalAge } from '../domain/clinicalAge.ts';
import { AccessibleDialog } from './AccessibleDialog.tsx';

export const HighFeverUrgentAlertDialog: React.FC = () => {
  const { activeHighFeverAlert, dismissHighFeverAlert, childProfile, vaccineBirthDateEpochMs, navigate } = useMano();
  const titleRef = useRef<HTMLHeadingElement>(null);

  if (!activeHighFeverAlert) return null;

  const age = resolveClinicalAge(childProfile, vaccineBirthDateEpochMs);
  const ageUnconfirmed = age.status !== 'known';
  const isYoungInfant = age.status === 'known' && age.ageMonths! < 3;

  return (
    <AccessibleDialog
      id="mano-urgent-fever-dialog"
      role="alertdialog"
      label="هشدار دمای بالا ثبت شد"
      describedBy="mano-urgent-fever-description"
      initialFocusRef={titleRef}
      fallbackFocusId="mano-main-content"
      onClose={dismissHighFeverAlert}
      closeOnEscape={false}
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B1C]/75 p-4 backdrop-blur-sm"
      panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-[18px] border border-[#EABAC0] bg-[#FFFFFF] p-5 shadow-2xl outline-none dark:border-[#72443B] dark:bg-[#172728] sm:p-6"
    >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FDECEE] text-[#B93838] dark:bg-[#4A1D22] dark:text-[#F28B95]">
              <ShieldAlert className="h-6 w-6" />
            </span>
            <div>
              <h2 ref={titleRef} tabIndex={-1} className="text-base font-extrabold text-[#B93838] outline-none dark:text-[#F28B95]">
                ثبت دمای بالا ({formatTempC(activeHighFeverAlert.tempCelsius)})
              </h2>
              <p className="text-xs text-[#52675D] dark:text-[#B2C2BC]">
                پایش هوشیاری، تنفس و آبرسانی کودک در اولویت است
              </p>
            </div>
          </div>
        </div>

        <div id="mano-urgent-fever-description" className="mt-4 space-y-3 rounded-2xl bg-[#FDECEE] p-4 text-sm leading-6 text-[#6B1D1D] dark:bg-[#4A1D22] dark:text-[#FDECEE]">
          {isYoungInfant ? (
            <p className="font-bold">
              هشدار اورژانس نوزاد زیر ۳ ماه: هر تب ۳۸٫۰ درجه یا بالاتر در نوزاد زیر ۳ ماه نیازمند معاینه فوری حضوری در اورژانس است. بدون نظر پزشک هیچ دارویی ندهید.
            </p>
          ) : ageUnconfirmed ? (
            <p className="font-bold">سن کودک تأیید نشده یا با تاریخ تولد ناسازگار است. تب ۳۸ درجه یا بیشتر می‌تواند در شیرخوار زیر ۳ ماه نیازمند ارزیابی فوری باشد؛ برای معاینه حضوری با پزشک یا اورژانس تماس بگیرید و خودسرانه دارو ندهید.</p>
          ) : (
            <p>
              این عدد تب همراه با حال عمومی کودک مهم است. اگر کودک دچار تنگی نفس، کبودی لب‌ها، تشنج، بی‌حالی شدید یا راش محونشونده است، فوراً با اورژانس ۱۱۵ تماس بگیرید یا مراجعه حضوری داشته باشید.
            </p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <a
            href="tel:115"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#B93838] px-4 text-sm font-bold text-white hover:bg-[#9A2B2B]"
          >
            <PhoneCall className="h-4 w-4" />
            <span>تماس با اورژانس ۱۱۵</span>
          </a>

          <button
            type="button"
            onClick={() => {
              dismissHighFeverAlert();
              navigate({ name: 'symptoms', initialFlowId: 'fever' });
            }}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#426B59] px-4 text-sm font-bold text-[#426B59] hover:bg-[#DCE8DF] dark:border-[#A7E1DF] dark:text-[#A7E1DF] dark:hover:bg-[#1F3436]"
          >
            <Stethoscope className="h-4 w-4" />
            <span>بررسی علائم خطر تب</span>
          </button>

          {!isYoungInfant && !ageUnconfirmed ? (
            <button
              type="button"
              onClick={() => {
                dismissHighFeverAlert();
                navigate({ name: 'fever-dose' });
              }}
              className="sm:col-span-2 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#426B59] px-4 text-sm font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
            >
              <Calculator className="h-4 w-4" />
              <span>نمایش آموزشی حجم دارو</span>
            </button>
          ) : null}
        </div>
        <button
          type="button"
          onClick={dismissHighFeverAlert}
          className="mt-3 min-h-[44px] w-full rounded-xl border border-[#E3DFD3] px-4 text-sm font-bold text-[#52675D] hover:bg-[#EDF4EF] dark:border-[#2A4244] dark:text-[#B2C2BC] dark:hover:bg-[#1F3436]"
        >
          متوجه شدم
        </button>
    </AccessibleDialog>
  );
};
