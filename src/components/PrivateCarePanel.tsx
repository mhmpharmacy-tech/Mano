import React from 'react';
import { useMano } from '../state/ManoStore.tsx';

export type CareSurface = 'profile' | 'desk' | 'cards';
export const privateCareEnabled = import.meta.env.VITE_MANO_PRIVATE_CARE === 'true';
const Account = React.lazy(() => import('../screens/IndependentAccount.tsx').then(m => ({ default: m.IndependentAccount })));

export function PrivateCarePanel({ surface }: { surface: CareSurface }) {
  return privateCareEnabled ? <Account surface={surface} /> : null;
}

// Separate the independent account from local forms and Firebase account UI.
export function PrivateCareScreen({ surface }: { surface: CareSurface }) {
  const { navigate } = useMano();
  const titles = { profile: 'پرونده کودک', desk: 'ارتباط با داروساز', cards: 'کارت مراقبت' };
  const testIds = { profile: 'my-child-screen', desk: 'ask-pharmacist-screen', cards: 'care-cards-screen' };
  return <div className="space-y-4" data-testid={testIds[surface]}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-extrabold">{titles[surface]}</h1>
      <button type="button" className="min-h-11 rounded-xl border px-3 text-sm" onClick={() => navigate({name:'home'})}>بازگشت به خانه</button>
    </div>
    <p className="text-sm">در این مسیر فقط حساب مستقل استفاده می‌شود؛ اطلاعات محلی و حساب گوگل جدا هستند.</p>
    {surface === 'desk' && <p role="note" className="text-sm">در موارد فوری به اورژانس ۱۱۵ مراجعه کنید؛ این مسیر برای پرسش غیرفوری است.</p>}
    <React.Suspense fallback={<p role="status">در حال آماده‌سازی حساب…</p>}><PrivateCarePanel surface={surface}/></React.Suspense>
  </div>;
}
