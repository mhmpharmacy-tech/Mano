import { PackageSelection, usePackageSelection } from '../components/AtlasQuickCompare.tsx';
import { Search, Package, Scale } from 'lucide-react';
import { ManoPageHeader } from '../components/ManoPageHeader.tsx';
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
  const selection = usePackageSelection();
  const listRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState('search');
  const goToAtlasStep = (step: 'search'|'categories'|'compare') => {
    const target = step==='compare' ? compareRef.current
      : listRef.current?.querySelector<HTMLElement>(step==='search' ? 'input[type="search"]' : '[data-testid="atlas-quick-categories"]');
    if (!target) return;
    setActiveStep(step);
    if (step==='categories') {
      const disclosure = target.closest('details');
      if (disclosure) disclosure.open = true;
    }
    if (step==='compare') {
      const disclosure=target.querySelector('details');
      if (disclosure) disclosure.open=true;
    }
    const focusTarget=step==='compare' ? target.querySelector<HTMLElement>('summary')
      : step==='categories' ? target.querySelector<HTMLElement>('button') : target;
    focusTarget?.focus({preventScroll:true});
    target.scrollIntoView({block:'start',behavior:'instant'});
  };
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
  return <div ref={listRef} dir="rtl" className="mano-reference-route mano-flow-page min-w-0 space-y-4" data-testid="product-atlas-screen">
    <ManoPageHeader
      density="compact"
      accentTone="emerald"
      eyebrowFa="شناخت بسته‌بندی"
      titleFa="اطلس بسته‌بندی و محصولات دارویی مانو"
      descriptionFa="برای شناخت ظاهر بسته. انتخاب دارو، جایگزینی و تعیین دوز نیازمند بررسی با داروساز است."
      withMascot
      testId="atlas-catalog-hero"
      onBackHome={() => navigate({ name: 'home' })}
    />
    <nav aria-label="مسیر دسترسی به محصولات" className="mano-reference-atlas-steps grid grid-cols-3 gap-2">
      {([
        ['search','جست‌وجوی محصول','نام، غلظت یا برند'],
        ['categories','دسته‌بندی تصویری','مرور گروه‌های محصول'],
        ['compare','مقایسه بسته‌ها','تطبیق کنارهم بسته‌ها'],
      ] as const).map(([step,title,hint],index)=><button key={step} aria-current={activeStep === step ? 'step' : undefined} type="button" onClick={()=>goToAtlasStep(step)}
        className={'min-h-[48px] min-w-0 rounded-xl border p-2 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] '+[
          'border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] text-[var(--mano-ink)]',
          'border-[var(--mano-info-border)] bg-[var(--mano-info-soft)] text-[var(--mano-info-ink)]',
          'border-[var(--mano-plum-border)] bg-[var(--mano-plum-soft)] text-[var(--mano-plum-ink)]',
        ][index]}>
        <span className="orbit-step-icon" aria-hidden="true">
          {step === 'search' ? <Search/> : step === 'categories' ? <Package/> : <Scale/>}
        </span>
        <span className="block text-sm font-bold">{(index+1).toLocaleString('fa-IR')}. {title}{step === 'compare' && selection.selected.length > 0 && ` (${selection.selected.length.toLocaleString('fa-IR')})`}</span>
        <span className="block text-xs leading-5 text-[var(--mano-muted)]">{hint}</span>
      </button>)}
    </nav>
    <PackageSelection.Provider value={{...selection, open: () => goToAtlasStep('compare')}}>
    <AtlasBrowseSession.Provider value={{snapshot, remember}}>
      <PublicProductPhotos atlasMode afterSearch={<LensLabelLookup />} />
    </AtlasBrowseSession.Provider>
    <div ref={compareRef} className="scroll-mt-4"><AtlasCompare initialCategory={snapshot?.filter} /></div>
    </PackageSelection.Provider>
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

