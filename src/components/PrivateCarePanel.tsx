import React from 'react';

export type CareSurface = 'profile' | 'desk' | 'cards';
export const privateCareEnabled = import.meta.env.VITE_MANO_PRIVATE_CARE === 'true';
const Account = React.lazy(() => import('../screens/IndependentAccount.tsx').then(m => ({ default: m.IndependentAccount })));

export function PrivateCarePanel({ surface }: { surface: CareSurface }) {
  return privateCareEnabled ? <Account surface={surface} /> : null;
}
