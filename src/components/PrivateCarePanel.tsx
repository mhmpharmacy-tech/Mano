import React from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useMano } from '../state/ManoStore.tsx';
import { SeverityAlert } from './SeverityAlert.tsx';

export type CareSurface = 'profile' | 'desk' | 'cards';
export const privateCareEnabled = import.meta.env.VITE_MANO_PRIVATE_CARE === 'true';
const Account = React.lazy(() => import('../screens/IndependentAccount.tsx').then((m) => ({ default: m.IndependentAccount })));

export function PrivateCarePanel({ surface }: { surface: CareSurface }) {
  return privateCareEnabled ? <Account surface={surface} /> : null;
}

// Separate the independent account from local forms and Firebase account UI.
export function PrivateCareScreen({ surface }: { surface: CareSurface }) {
  const { navigate } = useMano();
  const titles = { profile: 'پرونده کودک', desk: 'ارتباط با داروساز', cards: 'کارت مراقبت' };
  const testIds = { profile: 'my-child-screen', desk: 'ask-pharmacist-screen', cards: 'care-cards-screen' };
  return (
    <div className="space-y-5" data-testid={testIds[surface]}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#C4E0C7]/75 bg-gradient-to-l from-[#E1F3F0]/80 via-[#FBF9F4] to-white p-4 shadow-xs dark:border-[#264148] dark:from-[#192F34] dark:via-[#122226] dark:to-[#122226]">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#E1F3F0] text-[#0F5C58] dark:bg-[#192F34] dark:text-[#66DFD1]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display-fa text-xl font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">
              {titles[surface]}
            </h1>
            <p className="mt-0.5 text-xs leading-6 text-[#476260] dark:text-[#A4BEB9]">
              در این مسیر فقط حساب مستقل استفاده می‌شود؛ اطلاعات محلی و حساب گوگل جدا هستند.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border border-[#E5E0D5] bg-white px-3.5 text-xs font-bold text-[#122B2A] transition-colors hover:border-[#0F5C58] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#F6F4EE]"
          onClick={() => navigate({ name: 'home' })}
        >
          <ArrowRight className="h-4 w-4" />
          <span>بازگشت به خانه</span>
        </button>
      </div>

      {surface === 'desk' ? (
        <SeverityAlert
          severity="danger"
          title="تذکر فوری ایمنی"
          body="در موارد فوری به اورژانس ۱۱۵ مراجعه کنید؛ این مسیر فقط برای پرسش غیرفوری است."
        />
      ) : null}

      <React.Suspense
        fallback={
          <p
            role="status"
            className="rounded-[20px] border border-[#E5E0D5] bg-white p-5 text-center text-sm text-[#476260] dark:border-[#264148] dark:bg-[#122226] dark:text-[#A4BEB9]"
          >
            در حال آماده‌سازی حساب…
          </p>
        }
      >
        <PrivateCarePanel surface={surface} />
      </React.Suspense>
    </div>
  );
}
