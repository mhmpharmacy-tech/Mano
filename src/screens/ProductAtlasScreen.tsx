import { useLayoutEffect, useRef, useState } from 'react';
import { AtlasBrowseSession, type AtlasBrowseState } from '../components/atlasBrowseSession.ts';
import { AtlasProductDetail } from '../components/AtlasProductDetail.tsx';
import { AtlasCompare } from '../components/AtlasCompare.tsx';
import { LensLabelLookup } from '../components/LensLabelLookup.tsx';
import { PublicProductPhotos } from '../components/PublicProductPhotos.tsx';
import { useMano } from '../state/ManoStore.tsx';

export function ProductAtlasScreen({productKey}:{productKey?:string} = {}) {
  const { navigate } = useMano();
  const [snapshot, remember] = useState<AtlasBrowseState | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const previousProduct = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (productKey) {
      previousProduct.current = productKey;
      return;
    }
    const key = previousProduct.current;
    previousProduct.current = null;
    if (!key || !listRef.current) return;
    const links = Array.from(listRef.current.querySelectorAll<HTMLAnchorElement>('[data-atlas-product-link]'));
    const target = links.find(link => link.dataset.atlasProductLink === key && link.getClientRects().length > 0)
      ?? listRef.current.querySelector<HTMLInputElement>('input[type="search"]');
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [productKey]);
  if(productKey) return <AtlasProductDetail key={productKey} productKey={productKey}/>;
  return <div ref={listRef} dir="rtl" className="mano-flow-page min-w-0 space-y-4" data-testid="product-atlas-screen">
    <header className="space-y-2 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] px-3 py-2 sm:px-5 sm:py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display-fa text-lg font-extrabold sm:text-xl">اطلس بسته‌بندی مانو</h1>
        <button type="button" onClick={() => navigate({ name: 'home' })} className="mano-btn-outline min-h-[44px]">خانه</button>
      </div>
      <p className="text-xs leading-6 text-[var(--mano-muted)]">برای شناخت ظاهر بسته. انتخاب دارو، جایگزینی و تعیین دوز نیازمند بررسی با داروساز است.</p>
    </header>
    <AtlasBrowseSession.Provider value={{snapshot, remember}}>
      <PublicProductPhotos atlasMode afterSearch={<><LensLabelLookup /><AtlasCompare /></>} />
    </AtlasBrowseSession.Provider>
    <section className="space-y-2 rounded-2xl border border-[var(--mano-border)] p-4">
      <h2 className="font-bold">برای تطبیق با دستور مصرف نیاز به کمک دارید؟</h2>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => navigate({ name: 'care-cards' })} className="mano-btn-outline min-h-[44px]">مشاهده کارت مراقبت</button>
        <button type="button" onClick={() => navigate({ name: 'ask-pharmacist' })} className="mano-btn-primary min-h-[44px]">پرسش از داروساز</button>
      </div>
      <p className="text-xs leading-6 text-[var(--mano-muted)]">نام، شکل و غلظت روی بسته را هنگام پرسش وارد کنید. در این نسخه تطبیق خودکار انجام نمی‌شود.</p>
    </section>
  </div>;
}
