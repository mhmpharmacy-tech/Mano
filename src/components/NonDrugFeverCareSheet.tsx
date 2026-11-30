import React, { useRef } from 'react';
import { Droplets, ThermometerSun, X } from 'lucide-react';
import { SeverityAlert } from './SeverityAlert.tsx';
import { AccessibleDialog } from './AccessibleDialog.tsx';

interface NonDrugFeverCareSheetProps {
  open: boolean;
  onClose: () => void;
}

export const NonDrugFeverCareSheet: React.FC<NonDrugFeverCareSheetProps> = ({ open, onClose }) => {
  const titleRef = useRef<HTMLHeadingElement>(null);
  if (!open) return null;

  return (
    <AccessibleDialog
      id="mano-non-drug-fever-dialog"
      label="مراقبت‌های غیردارویی تب کودک"
      describedBy="mano-non-drug-fever-description"
      initialFocusRef={titleRef}
      onClose={onClose}
      closeOnBackdrop
      backdropClassName="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B1C]/70 p-4 backdrop-blur-sm"
      panelClassName="max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto overscroll-contain rounded-[18px] border border-[#E3DFD3] bg-[#FFFFFF] p-5 shadow-2xl outline-none dark:border-[#2A4244] dark:bg-[#172728] sm:p-6"
    >
        <p id="mano-non-drug-fever-description" className="sr-only">مرور روش‌های مراقبت و هشدارها. برای بستن، کلید Escape را بزنید.</p>
        <div className="flex items-center justify-between border-b border-[#E3DFD3] pb-3 dark:border-[#2A4244]">
          <div className="flex items-center gap-2.5">
            <ThermometerSun className="h-5 w-5 text-[#426B59] dark:text-[#A7E1DF]" />
            <h2 ref={titleRef} tabIndex={-1} className="text-base font-extrabold text-[#243D35] outline-none dark:text-[#F8F7F2]">
              مراقبت‌های غیردارویی تب کودک
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#52675D] hover:bg-[#EDF4EF] dark:text-[#B2C2BC] dark:hover:bg-[#1F3436]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-6 text-[#243D35] dark:text-[#F8F7F2]">
          <div className="rounded-2xl bg-[#EDF4EF] p-4 dark:bg-[#1F3436]">
            <h3 className="mb-2 flex items-center gap-2 font-bold text-[#426B59] dark:text-[#A7E1DF]">
              <Droplets className="h-4 w-4" />
              <span>کارهای ایمن و کمک‌کننده:</span>
            </h3>
            <ul className="list-disc space-y-1.5 pr-5">
              <li>کودک را یک لایه لباس نخی سبک بپوشانید؛ هرگز چند پتو روی کودک لرزدار نیندازید.</li>
              <li>مایعات مناسب سن (شیر مادر، شیرخشک، آب یا ORS در صورت نیاز) را جرعه‌جرعه و مکرر پیشنهاد دهید.</li>
              <li>دمای اتاق را معتدل و آرام نگه دارید و تعداد پوشک خیس یا ادرار کودک را زیر نظر بگیرید.</li>
              <li>اگر تن‌شویه ملایم انجام می‌دهید فقط با آب ولرم باشد و در صورت لرز یا بی‌قراری شدید کودک متوقف شود.</li>
            </ul>
          </div>

          <SeverityAlert
            severity="danger"
            title="روش‌های ممنوع و خطرناک"
            bullets={[
              'هرگز از الکل، سرکه یا آب یخ برای پاشویه استفاده نکنید (خطر مسمومیت پوستی/تنفسی و لرز شدید).',
              'هرگز آسپرین به کودک یا نوجوان ندهید (خطر سندرم ری).',
              'تب ۳۸ درجه یا بالاتر در نوزاد زیر ۳ ماه نیازمند معاینه فوری اورژانسی است، نه صرفاً مراقبت خانگی.',
            ]}
          />

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full rounded-xl bg-[#426B59] px-4 text-sm font-bold text-white hover:bg-[#335547] dark:bg-[#A7E1DF] dark:text-[#0F1B1C]"
          >
            متوجه شدم
          </button>
        </div>
    </AccessibleDialog>
  );
};
