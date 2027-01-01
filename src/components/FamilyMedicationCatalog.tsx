import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeftRight, ImageOff, Search, X } from 'lucide-react';
import { atlasProductPhotoState, searchPublicAtlasProducts, type AtlasProduct } from '../domain/publicAtlasProduct.ts';
import { ATLAS_CATEGORIES } from '../domain/atlasBrowseTaxonomy.ts';
import { normalizedPackshotPath, recoverPackshotImage, isReconstructedPackshot } from '../domain/normalizedPackshotPath.ts';
import { compareAtlasField, MAX_ATLAS_COMPARE_PRODUCTS, toggleAtlasSelection } from '../domain/atlasComparison.ts';
import { usePackageSelection } from './AtlasQuickCompare.tsx';
import { CriteriaPicker, productCriteria } from './ProductCriteria.tsx';
import { ATLAS_IDENTITY_FIELDS } from '../domain/atlasComparison.ts';

export const MEDICINE_CATALOG_GROUPS = ['medicine', 'cough', 'colic_support', 'oral_rehydration'] as const;
export const SUPPLEMENT_CATALOG_GROUPS = ['supplement', 'appetite_growth'] as const;
const PAGE_SIZE = 24;

function CatalogImage({ product }: { product: AtlasProduct }) {
  const state = atlasProductPhotoState(product.key);
  const [failed, setFailed] = useState(false);
  if (state.kind !== 'available' || failed) return <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl bg-[var(--mano-surface-soft)] text-xs text-[var(--mano-muted)]"><ImageOff aria-hidden="true" className="size-6"/>تصویر موجود نیست</div>;
  const { entry } = state;
  const visual = entry.visual;
  const reconstructed = visual.visualKind === 'reference_reconstruction' || isReconstructedPackshot(normalizedPackshotPath(visual.path, visual.sha256));
  return <div className="space-y-1">
    <div className="aspect-square overflow-hidden rounded-xl bg-white">
      <img src={normalizedPackshotPath(visual.path, visual.sha256)} alt="" loading="lazy" decoding="async"
        className="h-full w-full object-contain" onError={event => {
          if (!recoverPackshotImage(event.currentTarget, visual.path, visual.sha256)) setFailed(true);
        }}/>
    </div>
    {(entry.representative || visual.identityConflictReferenceOnly || visual.ownerVisualApproved === false || reconstructed || visual.imageOrigin === 'manufacturer_pack_render') &&
      <p className="text-center text-xs font-semibold text-[var(--mano-muted)]">{entry.representative ? 'تصویر نماینده' : visual.ownerVisualApproved === false ? 'نیازمند بازبینی تصویر' : reconstructed ? 'بازسازی تصویری' : visual.imageOrigin === 'manufacturer_pack_render' ? 'طرح سازنده' : 'تصویر نیازمند تطبیق'}</p>}
  </div>;
}

export function FamilyMedicationCatalog({ groups }: { groups: readonly string[] }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [compareOpen, setCompareOpen] = useState(false);
  const [criterion, setCriterion] = useState(0);
  const selection = usePackageSelection();
  const compareRef = useRef<HTMLDivElement>(null);
  const { selected, setSelected, setCategory } = selection;
  const results = useMemo(() => (group ? [group] : groups).flatMap(g => searchPublicAtlasProducts(query, g)), [query, group, groups]);
  const toggle = (product: AtlasProduct) => {
    if (selected.length && selected[0].group !== product.group) return;
    setCategory(product.group);
    setSelected(previous => toggleAtlasSelection(previous, product, product.group));
  };
  const openCompare = () => {
    setCompareOpen(true);
    requestAnimationFrame(() => compareRef.current?.scrollIntoView({ block: 'start' }));
  };
  const criterionLabels = Array.from(new Set(selected.flatMap(p => productCriteria(p.key, criterion).map(([label]) => label))));
  const comparisonRows = selected.length >= 2 ? [
    ...ATLAS_IDENTITY_FIELDS.map(field => ({
      label: field.label,
      values: selected.map(p => p.reportedIdentity?.[field.key] || (field.key === 'manufacturer' ? p.company : field.key === 'pack' ? p.pack : null) || 'ثبت نشده'),
    })),
    ...criterionLabels.map(label => ({
      label: 'بررسی · ' + label,
      values: selected.map(p => productCriteria(p.key, criterion).find(([name]) => name === label)?.[1] || 'برای این بسته تأیید نشده'),
    })),
  ] : [];
  return <section dir="rtl" className="space-y-4" aria-label="فهرست محصولات" data-testid="family-medication-catalog">
    <div className="space-y-3 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 sm:p-4">
      <label className="block text-sm font-bold" htmlFor="family-catalog-search">جست‌وجوی محصول</label>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute right-3 top-3.5 size-5 text-[var(--mano-muted)]"/>
        <input id="family-catalog-search" type="search" value={query} onChange={e => { setQuery(e.target.value); setLimit(PAGE_SIZE); }}
          placeholder="نام دارو، برند یا غلظت" className="min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] pr-11 pl-3 text-sm"/>
      </div>
      <div role="group" aria-label="دسته محصول" className="flex gap-2 overflow-x-auto pb-1">
        {['', ...groups].map(g => <button key={g} type="button" aria-pressed={group === g}
          onClick={() => { setGroup(g); setLimit(PAGE_SIZE); }}
          className={'min-h-[44px] shrink-0 rounded-xl border px-3 text-sm font-bold ' + (group === g ? 'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] text-[var(--mano-primary)]' : 'border-[var(--mano-border)] text-[var(--mano-muted)]')}>
          {g ? ATLAS_CATEGORIES[g] ?? g : 'همه'}
        </button>)}
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-display-fa text-lg font-extrabold">محصولات</h2>
      <p role="status" className="text-xs text-[var(--mano-muted)]">{results.length.toLocaleString('fa-IR')} نتیجه</p>
    </div>
    {!results.length && <div className="space-y-2 rounded-xl border border-[var(--mano-border)] p-4"><p>محصولی پیدا نشد.</p>
      <button type="button" className="mano-btn-outline min-h-[44px]" onClick={() => { setQuery(''); setGroup(''); setLimit(PAGE_SIZE); }}>پاک‌کردن فیلترها</button></div>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
      {results.slice(0, limit).map(product => {
        const picked = selected.some(p => p.key === product.key);
        const mismatch = selected.length > 0 && selected[0].group !== product.group;
        const disabled = mismatch || (!picked && selected.length >= MAX_ATLAS_COMPARE_PRODUCTS);
        const identity = product.reportedIdentity;
        return <article key={product.key} className="flex min-w-0 flex-col gap-2 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-2.5 sm:p-3">
          <CatalogImage product={product}/>
          <h3 className="break-words text-sm font-extrabold leading-6">{product.name}</h3>
          <p className="break-words text-xs leading-6 text-[var(--mano-muted)]">{[identity?.active, identity?.form, identity?.strength].filter(Boolean).join(' · ') || 'ترکیب و غلظت نیازمند بررسی است'}</p>
          <p className="text-xs text-[var(--mano-muted)]">{identity?.manufacturer || product.company || 'سازنده ثبت نشده'}</p>
          <div className="mt-auto space-y-2">
            <a href={'#/product-atlas/' + encodeURIComponent(product.key)} className="mano-btn-primary flex min-h-[44px] items-center justify-center text-center text-xs">اطلاعات محصول</a>
            {!product.packageIdentificationOnly && <button type="button" aria-pressed={picked} disabled={disabled}
              onClick={() => toggle(product)} className="mano-btn-outline flex min-h-[44px] w-full items-center justify-center gap-1.5 text-xs disabled:opacity-50">
              <ArrowLeftRight aria-hidden="true" className="size-4"/>{picked ? 'حذف از مقایسه' : mismatch ? 'گروه متفاوت' : disabled ? 'مقایسه تکمیل است' : 'افزودن به مقایسه'}
            </button>}
          </div>
        </article>;
      })}
    </div>
    {results.length > limit && <button type="button" className="mano-btn-outline min-h-[44px] w-full" onClick={() => setLimit(n => n + PAGE_SIZE)}>نمایش محصولات بیشتر</button>}
    {selected.length > 0 && <div className="space-y-2 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-3">
      <p role="status" className="text-sm font-bold">{selected.length.toLocaleString('fa-IR')} محصول برای مقایسه انتخاب شده</p>
      <div className="flex flex-wrap gap-2">{selected.map(p => <button key={p.key} type="button" onClick={() => setSelected(prev => prev.filter(item => item.key !== p.key))}
        className="mano-btn-outline min-h-[44px] max-w-full whitespace-normal text-xs"><X aria-hidden="true" className="size-4 shrink-0"/>{p.name}</button>)}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={selected.length < 2} onClick={openCompare} className="mano-btn-primary min-h-[44px] disabled:opacity-50">مشاهده مقایسه</button>
        <button type="button" onClick={() => { setSelected([]); setCategory(''); setCompareOpen(false); }} className="mano-btn-outline min-h-[44px]">پاک‌کردن</button>
      </div>
    </div>}
    {compareOpen && selected.length >= 2 && <div ref={compareRef} className="scroll-mt-4 space-y-3 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display-fa text-lg font-extrabold">مقایسه مشخصات محصولات</h2>
        <button type="button" className="mano-btn-outline min-h-[44px]" onClick={() => setCompareOpen(false)}>بستن مقایسه</button>
      </div>
      <p className="text-sm leading-7 text-[var(--mano-muted)]">معیارها در هر ردیف یکسان‌اند. تفاوت مشخصات به معنی امکان جایگزینی نیست. اطلاعات نامشخص را با داروساز بررسی کنید.</p>
      {new Set(selected.map(p => p.reportedIdentity?.active).filter(Boolean)).size > 1 &&
        <p className="rounded-xl bg-[var(--mano-gold-soft)] p-3 text-sm font-bold text-[var(--mano-gold-ink)]">ترکیب ثبت‌شده محصولات متفاوت است. برای بررسی جایگزینی با داروساز مشورت کنید.</p>}
      <CriteriaPicker value={criterion} onChange={setCriterion}/>
      <div className="overflow-x-auto" tabIndex={0} aria-label="جدول مقایسه محصولات">
        <table className="w-full border-collapse text-start text-sm">
          <thead><tr><th scope="col" className="min-w-28 border border-[var(--mano-border)] p-2 text-start">معیار</th>
            {selected.map(p => <th key={p.key} scope="col" className="min-w-44 border border-[var(--mano-border)] bg-[var(--mano-primary-soft)] p-3 text-start">{p.name}</th>)}
          </tr></thead>
          <tbody>{comparisonRows.map(row => <tr key={row.label}>
            <th scope="row" className="border border-[var(--mano-border)] bg-[var(--mano-surface-soft)] p-2 text-start">{row.label}
              {row.values.some(value => compareAtlasField(row.values[0], value) === 'different_text') &&
                <span className="mt-1 block text-xs font-bold text-[var(--mano-primary)]">تفاوت متنی</span>}
            </th>
            {row.values.map((value, index) => <td key={selected[index].key} className="border border-[var(--mano-border)] p-3 align-top leading-7" dir="auto">{value}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </div>}
  </section>;
}

export function CatalogToolsDisclosure({ title, description, children }: {
  title: string; description: string; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return <details className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3"
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary role="button" aria-expanded={open} className="min-h-[48px] cursor-pointer py-2">
      <span className="font-bold">{title}</span>
      <span className="block text-xs text-[var(--mano-muted)]">{description}</span>
    </summary>
    {open && <div className="space-y-4 pt-3">{children}</div>}
  </details>;
}
