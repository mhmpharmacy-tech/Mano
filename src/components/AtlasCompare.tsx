import { useId, useState } from 'react';
import catalog from '../data/clinical-rules/unified-product-review.json';
import published from '../data/catalog-review/published-product-photos.json';
import representatives from '../data/catalog-review/family-representative-visuals.json';
import { compareAtlasIdentities, type AtlasIdentity } from '../domain/atlasComparison.ts';
import { matchesPackageSearch } from '../domain/packagePhotoSearch.ts';

type Visual = { productKey: string; name: string; path: string; representedProductKeys?: string[]; displayScope?: string };
type Product = { key: string; name: string; reportedIdentity?: AtlasIdentity | null };
const photos = new Map<string, { photo: Visual; representative: boolean }>();
for (const photo of published.entries as Visual[]) {
  for (const key of [photo.productKey, ...(photo.representedProductKeys ?? [])]) {
    if (!photos.has(key) || key === photo.productKey) photos.set(key, { photo, representative: key !== photo.productKey });
  }
}
for (const photo of representatives.entries as Visual[]) {
  if (photo.displayScope === 'general_reference') continue;
  for (const key of [photo.productKey, ...(photo.representedProductKeys ?? [])]) {
    if (!photos.has(key)) photos.set(key, { photo, representative: true });
  }
}
const products = (catalog.items as Product[]).filter(p => photos.has(p.key));
const productByKey = new Map(products.map(p => [p.key, p]));

function ProductPicker({ label, value, onChange, excluded }: { label: string; value: string; onChange: (key: string) => void; excluded: string }) {
  const id = useId();
  const [query, setQuery] = useState('');
  const results = products.filter(p => p.key !== excluded && matchesPackageSearch(
    [p.name, p.key.replace(/[:_-]/g, ' ').replace(/\d+/g, ''), ...Object.values(p.reportedIdentity ?? {}).filter(Boolean)].join(' '), query,
  ));
  const visible = results.slice(0, 40);
  const selected = productByKey.get(value);
  return <div className="min-w-0 space-y-2">
    <label htmlFor={id} className="block font-bold text-sm">{label}</label>
    <input id={id} type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="نام، برند یا غلظت" className="min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3" />
    <select aria-label={label + ' — انتخاب محصول'} value={value} onChange={e => onChange(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-2 text-sm">
      <option value="">انتخاب کنید</option>
      {selected && !visible.some(p => p.key === selected.key) && <option value={selected.key}>{selected.name}</option>}
      {visible.map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
    </select>
    <p className="text-xs text-[var(--mano-muted)]">{results.length.toLocaleString('fa-IR')} نتیجه{results.length > 40 ? '؛ برای نتایج بیشتر عبارت دقیق‌تری وارد کنید.' : ''}</p>
    {selected && <SelectedPackage key={selected.key} product={selected}/>}
  </div>;
}

function SelectedPackage({ product }: { product: Product }) {
  const entry = photos.get(product.key);
  const [failed, setFailed] = useState(false);
  if (!entry) return null;
  return <div className="rounded-xl border border-[var(--mano-border)] p-2">
    {!failed && <img src={entry.photo.path} onError={() => setFailed(true)} alt={'مرجع ظاهر بسته: ' + entry.photo.name} loading="lazy" className="h-32 w-full rounded-lg bg-white object-contain"/>}
    {failed && <p className="text-xs">تصویر در دسترس نیست</p>}
    <p className="mt-1 text-xs leading-6">{entry.representative ? 'تصویر نماینده؛ ممکن است با محصول انتخابی متفاوت باشد.' : 'مرجع ظاهری؛ متن برچسب تأیید نشده است.'}</p>
  </div>;
}

export function AtlasCompare() {
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const a = productByKey.get(first);
  const b = productByKey.get(second);
  const rows = a && b ? compareAtlasIdentities(a.reportedIdentity ?? {}, b.reportedIdentity ?? {}) : [];
  return <details className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4" data-testid="atlas-comparison">
    <summary className="min-h-[44px] cursor-pointer font-bold text-[var(--mano-primary)]">مقایسه مشخصات دو محصول</summary>
    <p className="mb-3 text-xs leading-6">فقط برای شناخت تفاوت مشخصات ثبت‌شده؛ داده‌ها ممکن است تأیید نشده باشند. یکسان بودن متن، معادل‌بودن یا مجوز جایگزینی نیست.</p>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <ProductPicker label="محصول اول" value={first} onChange={setFirst} excluded={second}/>
      <ProductPicker label="محصول دوم" value={second} onChange={setSecond} excluded={first}/>
    </div>
    {a && b && <div className="mt-4 space-y-2" aria-live="polite">
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--mano-primary-soft)] p-3 text-sm font-bold" aria-label="محصولات مورد مقایسه">
        <p className="min-w-0 break-words"><span className="block text-xs text-[var(--mano-muted)]">محصول اول</span>{a.name}</p>
        <p className="min-w-0 break-words"><span className="block text-xs text-[var(--mano-muted)]">محصول دوم</span>{b.name}</p>
      </div>
      {rows.map(row => <div key={row.key} className={'rounded-xl border p-3 '+(row.status==='different_text'?'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]':'border-[var(--mano-border)]')}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-bold">{row.label}</span>
          <span className="text-xs font-bold">{row.status === 'different_text' ? 'متفاوت؛ بررسی شود' : row.status === 'same_text' ? 'متن یکسان؛ تأیید نشده' : 'اطلاعات کافی نیست'}</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
          <p className="min-w-0 break-words" dir="auto">{row.left || 'نامشخص'}</p>
          <p className="min-w-0 break-words" dir="auto">{row.right || 'نامشخص'}</p>
        </div>
      </div>)}
      <p className="text-xs leading-6">برای مصرف، غلظت و شکل واقعی روی بسته را با دستور داروساز بررسی کنید.</p>
    </div>}
    <button type="button" onClick={() => {setFirst(''); setSecond('');}} className="mano-btn-outline mt-3 min-h-[44px]">پاک‌کردن انتخاب‌ها</button>
  </details>;
}
