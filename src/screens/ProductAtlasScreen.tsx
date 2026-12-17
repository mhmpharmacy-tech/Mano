import { AtlasProductDetail } from '../components/AtlasProductDetail.tsx';
import { AtlasCompare } from '../components/AtlasCompare.tsx';
import { LensLabelLookup } from '../components/LensLabelLookup.tsx';
import { PublicProductPhotos } from '../components/PublicProductPhotos.tsx';
import { useMano } from '../state/ManoStore.tsx';

export function ProductAtlasScreen({productKey}:{productKey?:string} = {}) {
  const { navigate } = useMano();
  if(productKey) return <AtlasProductDetail key={productKey} productKey={productKey}/>;
  return <div dir="rtl" className="mano-flow-page min-w-0 space-y-4" data-testid="product-atlas-screen">
    <button type="button" onClick={() => navigate({ name: 'home' })} className="mano-btn-outline min-h-[44px]">بازگشت به خانه</button>
    <header className="space-y-2 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-surface)] p-5">
      <p className="text-xs font-bold text-[var(--mano-primary)]" lang="en" dir="ltr">MANO ATLAS</p>
      <h1 className="font-display-fa text-xl font-extrabold">چه محصولی را می‌خواهید بشناسید؟</h1>
      <p className="text-sm leading-7">نام فارسی یا انگلیسی، برند یا غلظت را جست‌وجو کنید و بسته‌بندی را با محصول خود مقایسه کنید.</p>
      <p className="text-xs leading-6 text-[var(--mano-muted)]">این اطلس برای شناسایی ظاهر است؛ انتخاب دارو، جایگزینی و تعیین دوز نیازمند بررسی مشخصات واقعی و نظر داروساز است.</p>
    </header>
    <LensLabelLookup />
    <AtlasCompare />
    <PublicProductPhotos atlasMode />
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
