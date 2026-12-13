import { useId, useState } from 'react';
import photos from '../data/catalog-review/published-product-photos.json';

// This explicit publication list is separate from candidate and clinical registries.
export function PublicProductPhotos({ category }: { category?: string }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const searchId = useId();
  const rows = photos.entries.filter(p => (!category || p.category === category) &&
    p.name.toLocaleLowerCase('fa').includes(query.trim().toLocaleLowerCase('fa')));
  return <section className="mano-sheet-section space-y-3" aria-label="تصاویر محصولات" data-testid="published-product-photos">
    <h2 className="font-display-fa text-base font-bold">تصاویر بسته‌بندی محصولات</h2>
    <p className="text-xs leading-6 text-[var(--mano-muted)]">تصویر برای شناخت ظاهر بسته است؛ پیش از مصرف، نام، غلظت و دستور داروساز را روی بسته خود بررسی کنید.</p>
    <label htmlFor={searchId} className="block text-sm">جست‌وجوی تصویر محصول</label>
    <input id={searchId} type="search" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} className="min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3" />
    <p role="status" className="text-xs">{rows.length.toLocaleString('fa-IR')} تصویر</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {rows.slice(page * 24, (page + 1) * 24).map(p => <PublicPackagePhoto key={p.productKey} photo={p} />)}
    </div>
    {rows.length > 24 && <nav aria-label="صفحه‌های تصاویر محصولات" className="flex flex-wrap items-center gap-3 text-sm">
      <button type="button" disabled={page === 0} onClick={() => setPage(p => p - 1)} className="mano-btn-outline disabled:opacity-40">قبلی</button>
      <span>صفحه {(page + 1).toLocaleString('fa-IR')} از {Math.ceil(rows.length / 24).toLocaleString('fa-IR')}</span>
      <button type="button" disabled={(page + 1) * 24 >= rows.length} onClick={() => setPage(p => p + 1)} className="mano-btn-outline disabled:opacity-40">بعدی</button>
    </nav>}
  </section>;
}

function PublicPackagePhoto({ photo }: { photo: (typeof photos.entries)[number] }) {
  const [failed, setFailed] = useState(false);
  return <figure className="m-0 min-w-0 rounded-xl border border-[var(--mano-border)] bg-white p-3 text-[var(--mano-ink)]" data-product-key={photo.productKey}>
    {failed ? <p className="flex h-32 items-center justify-center text-xs">تصویر در دسترس نیست</p> :
      <a href={photo.path} target="_blank" rel="noopener noreferrer" aria-label={'بزرگ‌نمایی ' + photo.name} className="block rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)]">
        <img src={photo.path} alt={photo.name} width={200} height={160} loading="lazy" decoding="async" onError={() => setFailed(true)} className="h-32 w-full object-contain" />
      </a>}
    <figcaption className="mt-2 space-y-1 text-xs leading-5"><p>{photo.name}</p><p className="text-[var(--mano-muted)]">{photo.visualKind === 'manufacturer_visual' ? 'تصویر رسمی سازنده' : photo.visualKind === 'reference_reconstruction' ? 'بازسازی تصویری بسته' : photo.visualKind === 'package_reference' ? 'مرجع تصویری بسته' : 'عکس بسته‌بندی'}</p></figcaption>
  </figure>;
}
