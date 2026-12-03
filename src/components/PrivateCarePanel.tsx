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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--mano-success-border)]/75 bg-gradient-to-l from-[var(--mano-primary-soft)]/80 via-[var(--mano-bg)] to-[var(--mano-surface)] p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display-fa text-xl font-extrabold text-[var(--mano-ink)]">
              {titles[surface]}
            </h1>
            <p className="mt-0.5 text-xs leading-6 text-[var(--mano-muted)]">
              در این مسیر فقط حساب مستقل استفاده می‌شود؛ اطلاعات محلی و حساب گوگل جدا هستند.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[14px] border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3.5 text-xs font-bold text-[var(--mano-ink)] transition-colors hover:border-[var(--mano-primary)]"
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
            className="rounded-[20px] border border-[var(--mano-border)] bg-[var(--mano-surface)] p-5 text-center text-sm text-[var(--mano-muted)]"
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
