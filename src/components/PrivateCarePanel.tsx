import { MedicationUseEducation } from './MedicationUseEducation.tsx';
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
    <div className="mano-sheet min-w-0" data-testid={testIds[surface]}>
      <div className="mano-sheet-section mano-sheet-band-sage flex min-w-0 flex-wrap items-center justify-between gap-3" data-testid={surface === 'profile' ? 'private-profile-shell' : undefined}>
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0 break-words">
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
          className="mano-btn-outline min-h-[48px] rounded-full text-xs whitespace-normal"
          onClick={() => navigate({ name: 'home' })}
        >
          <ArrowRight className="h-4 w-4" />
          <span>بازگشت به خانه</span>
        </button>
      </div>

      {surface === 'desk' ? (
        <div className="mano-sheet-section">
          <SeverityAlert
            severity="danger"
            title="تذکر فوری ایمنی"
            body="در موارد فوری به اورژانس اطفال مراجعه کنید؛ این مسیر فقط برای پرسش غیرفوری است."
          />
        </div>
      ) : null}

      <React.Suspense
        fallback={
          <p
            role="status"
            className="mano-sheet-section text-center text-sm text-[var(--mano-muted)]"
          >
            در حال آماده‌سازی حساب…
          </p>
        }
      >
        <PrivateCarePanel surface={surface} />
      </React.Suspense>
      {surface === 'cards' && <div className="mano-sheet-section no-print">
        <details className="rounded-xl border border-[var(--mano-border)]" data-testid="care-general-education">
          <summary className="min-h-[48px] cursor-pointer p-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2">راهنمای عمومی مصرف دارو</summary>
          <MedicationUseEducation newTab />
        </details>
      </div>}
    </div>
  );
}
