import { useId, useState } from 'react';
import photos from '../data/catalog-review/published-product-photos.json';

// This explicit publication list is separate from candidate and clinical registries.
export function PublicProductPhotos({ category }: { category?: string }) {
  const [query, setQuery] = useState('');
  const searchId = useId();
  const rows = photos.entries.filter(p => (!category || p.category === category) &&
    p.name.toLocaleLowerCase('fa').includes(query.trim().toLocaleLowerCase('fa')));
  return <section className="mano-sheet-section space-y-3" aria-label="تصاویر محصولات" data-testid="published-product-photos">
    <h2 className="font-display-fa text-base font-bold">تصاویر بسته‌بندی محصولات</h2>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">تصویر برای شناخت ظاهر بسته است؛ پیش از مصرف، نام، غلظت و دستور داروساز را روی بسته خود بررسی کنید.</p>
    <label htmlFor={searchId} className="block text-sm">جست‌وجوی تصویر محصول</label>
    <input id={searchId} type="search" value={query} onChange={e => setQuery(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3" />
    <p role="status" className="text-xs">{rows.length.toLocaleString('fa-IR')} تصویر</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {rows.map(p => <PublicPackagePhoto key={p.productKey} photo={p} />)}
    </div>
  </section>;
}

function PublicPackagePhoto({ photo }: { photo: (typeof photos.entries)[number] }) {
  const [failed, setFailed] = useState(false);
  return <figure className="m-0 min-w-0 rounded-xl border border-[var(--mano-border)] bg-white p-3 text-[var(--mano-ink)]" data-product-key={photo.productKey}>
    {failed ? <p className="flex h-32 items-center justify-center text-xs">تصویر در دسترس نیست</p> :
      <a href={photo.path} target="_blank" rel="noopener noreferrer" aria-label={'بزرگ‌نمایی ' + photo.name} className="block rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)]">
        <img src={photo.path} alt={photo.name} width={200} height={160} loading="lazy" decoding="async" onError={() => setFailed(true)} className="h-32 w-full object-contain" />
      </a>}
    <figcaption className="mt-2 space-y-1 text-xs leading-5"><p>{photo.name}</p><p className="text-[var(--mano-muted)]">{photo.visualKind === 'manufacturer_visual' ? 'تصویر رسمی سازنده' : 'عکس بسته‌بندی'}</p></figcaption>
  </figure>;
}
