import { atlasDisplayableIdentificationReference } from '../domain/atlasResidualReference.ts';
import { ImageOff, Check } from 'lucide-react';
import { useId, useMemo, useRef, useState, type Ref } from 'react';
import { normalizedPackshotPath } from '../domain/normalizedPackshotPath.ts';
import { compareAtlasIdentities } from '../domain/atlasComparison.ts';
import { atlasProductPhotoState, ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE, publicAtlasProducts, searchPublicAtlasProducts, type AtlasProduct as Product } from '../domain/publicAtlasProduct.ts';
const productByKey = new Map(publicAtlasProducts.filter(p => !p.packageIdentificationOnly).map(p => [p.key, p]));
const PICKER_PAGE_SIZE = 12;

function focusComparisonTarget(target: HTMLElement | null) {
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'center', behavior: 'instant' });
}

function ProductPicker({ label, value, onChange, excluded, group, searchRef, resultsJump }: {
  label: string;
  value: string;
  onChange: (key: string) => void;
  excluded: string;
  group?: string;
  searchRef: Ref<HTMLInputElement>;
  resultsJump?: { controls: string; show: () => void };
}) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [expansion, setExpansion] = useState<{ group?: string; limit: number }>({ limit: PICKER_PAGE_SIZE });
  const results = useMemo(() => searchPublicAtlasProducts(query, group).filter(p => !p.packageIdentificationOnly && p.key !== excluded), [query, group, excluded]);
  const limit = expansion.group === group ? expansion.limit : PICKER_PAGE_SIZE;
  const visible = results.slice(0, limit);
  const selected = productByKey.get(value);
  const retainedOutsideSearch = selected && !results.some(p => p.key === selected.key);
  return <div className="min-w-0 space-y-2">
    <label htmlFor={id} className="block font-bold text-sm">{label}</label>
    <input id={id} ref={searchRef} type="search" dir="auto" value={query} onChange={e => { setQuery(e.target.value); setExpansion({ group, limit: PICKER_PAGE_SIZE }); }} placeholder="نام، برند یا غلظت" className="min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3" />
    <div role="group" aria-label={label + ' — انتخاب تصویری'} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {visible.map(p => <ProductChoice key={p.key} product={p} selected={p.key===value} onSelect={()=>onChange(p.key)} />)}
    </div>
    {selected && !visible.some(p=>p.key===selected.key) && <ProductChoice product={selected} selected onSelect={()=>onChange(selected.key)} />}
    {selected && <button type="button" onClick={()=>onChange('')} className="mano-btn-outline min-h-[44px] text-sm">پاک‌کردن انتخاب</button>}
    {resultsJump && <button type="button" aria-controls={resultsJump.controls} onClick={resultsJump.show} className="mano-btn-primary min-h-[44px] w-full text-sm">مشاهده نتیجهٔ مقایسه</button>}
    <p role="status" className="text-xs leading-6 text-[var(--mano-muted)]">
      {results.length === 0 ? 'محصولی با این جست‌وجو پیدا نشد.' :
        results.length > visible.length ? `${visible.length.toLocaleString('fa-IR')} از ${results.length.toLocaleString('fa-IR')} نتیجه` :
          `${results.length.toLocaleString('fa-IR')} نتیجه`}
    </p>
    {results.length > visible.length && <button type="button" onClick={() => setExpansion({ group, limit: limit + PICKER_PAGE_SIZE })} className="mano-btn-outline min-h-[44px]">نمایش گزینه‌های بیشتر</button>}
    {retainedOutsideSearch && <p className="text-xs leading-6">انتخاب فعلی حفظ شده و جزو نتایج این جست‌وجو نیست.</p>}
    {selected && <>
      <div className="min-w-0 rounded-xl bg-[var(--mano-surface-soft)] p-2.5 text-sm leading-6" data-testid="atlas-compare-selected-identity">
        <p className="text-xs font-bold text-[var(--mano-muted)]">انتخاب فعلی</p>
        <ProductName product={selected}/>
        {selected.reportedIdentity?.strength && <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-xs">
          <span className="text-[var(--mano-muted)]">غلظت ثبت‌شده:</span>
          <bdi dir="auto" className="min-w-0 max-w-full font-bold [overflow-wrap:anywhere]">{selected.reportedIdentity.strength}</bdi>
        </p>}
      </div>
      <SelectedPackage key={selected.key} product={selected}/>
    </>}
  </div>;
}

function ProductName({ product }: { product: Product }) {
  const { name, reportedIdentity } = product;
  const strength = reportedIdentity?.strength;
  const at = strength ? name.indexOf(strength) : -1;
  return <bdi dir="auto" className="block min-w-0 [overflow-wrap:anywhere]">{strength && at >= 0 ? <>
    {name.slice(0, at)}<bdi dir="auto" className="inline-block max-w-full [overflow-wrap:anywhere]">{strength}</bdi>{name.slice(at + strength.length)}
  </> : name}</bdi>;
}

function ProductChoice({product,selected,onSelect}:{product:Product;selected:boolean;onSelect:()=>void}) {
  const photo = atlasProductPhotoState(product.key);
  const [failed,setFailed] = useState(false);
  const entry = photo.kind==='available' ? photo.entry : undefined;
  const identification = !entry ? atlasDisplayableIdentificationReference(product.key) : undefined;
  return <button type="button" data-atlas-choice={product.key} aria-pressed={selected} onClick={onSelect}
    className={'min-w-0 rounded-xl border p-2 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] '+(selected?'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] ring-2 ring-[var(--mano-primary)]':'border-[var(--mano-border)] bg-[var(--mano-surface)]')}>
    {(entry || identification) && !failed ? <img src={normalizedPackshotPath(entry?.visual.path ?? identification!.path)} decoding="async" loading="lazy" onError={()=>setFailed(true)} alt="" className="aspect-square w-full rounded-lg bg-white object-contain"/> :
      <span className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-lg bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]"><ImageOff aria-hidden="true" className="h-6 w-6"/><span className="text-xs">تصویر موجود نیست</span></span>}
    <span className="mt-2 block text-xs font-bold leading-6"><ProductName product={product}/></span>
    {product.reportedIdentity?.strength && <span className="block break-words text-xs" dir="auto">{product.reportedIdentity.strength}</span>}
    {identification && <span className="mt-1 block text-xs font-bold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">{identification.warning}</span>}
    {entry?.representative && <span className="block text-xs font-bold">{entry.familyIdentityReference ? "نماینده از بستهٔ مرجع: " + entry.visual.sourceName : "تصویر نماینده"}</span>}
    {selected && <span className="mt-1 flex items-center gap-1 text-xs font-bold text-[var(--mano-primary)]"><Check aria-hidden="true" className="h-4 w-4"/>انتخاب شده</span>}
  </button>;
}

function SelectedPackage({ product }: { product: Product }) {
  const photo = atlasProductPhotoState(product.key);
  const [failed, setFailed] = useState(false);
  const identification=photo.kind!=='available'?atlasDisplayableIdentificationReference(product.key):undefined;
  if (identification) return <div className="space-y-2 rounded-xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-2 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
    <img src={normalizedPackshotPath(identification.path)} decoding="async" loading="lazy" alt={identification.title} className="h-32 w-full rounded-lg bg-white object-contain"/>
    <p className="text-xs font-bold">{identification.title}</p><p className="text-xs leading-6">{identification.warning}</p>
  </div>;
  if (photo.kind === 'different-strength') return <p data-testid="atlas-compare-strength-photo-hold" className="text-xs">{ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE}</p>;
  if (photo.kind !== 'available') return <p className="text-xs">مرجع تصویری عمومی ثبت نشده؛ مشخصات متنی قابل بررسی است.</p>;
  const { entry } = photo;
  return <div className="rounded-xl border border-[var(--mano-border)] p-2">
    {!failed && <img src={normalizedPackshotPath(entry.visual.path)} decoding="async" onError={() => setFailed(true)} alt={'مرجع ظاهر بسته: ' + entry.visual.name} loading="lazy" className="h-32 w-full rounded-lg bg-white object-contain"/>}
    {failed && <p className="text-xs">تصویر در دسترس نیست</p>}
    <p className="mt-1 text-xs leading-6">{entry.familyIdentityReference ? 'نماینده از بستهٔ مرجع: ' + entry.visual.sourceName + '؛ عکس دقیق این محصول نیست.' : entry.visual.identityConflictReferenceOnly ? 'مرجع ظاهر بسته؛ فرمول و غلظت تأیید نشده' : entry.representative ? 'تصویر نماینده؛ ممکن است با محصول انتخابی متفاوت باشد.' : 'مرجع ظاهری؛ متن برچسب تأیید نشده است.'}</p>
  </div>;
}

export function AtlasCompare() {
  const [hasOpened, setHasOpened] = useState(false);
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [resetRevision, setResetRevision] = useState(0);
  const firstSearchRef = useRef<HTMLInputElement>(null);
  const secondSearchRef = useRef<HTMLInputElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultId = useId();
  const a = productByKey.get(first);
  const b = productByKey.get(second);
  const acceptedSelection = (key: string, other: Product | undefined) => {
    if (!key) return true;
    const candidate = productByKey.get(key);
    return !!candidate && (!other || (candidate.key !== other.key && candidate.group === other.group));
  };
  const resultsJump = a && b && a.group === b.group ? { controls: resultId, show: () => focusComparisonTarget(resultHeadingRef.current) } : undefined;
  const rows = a && b && a.group === b.group ? compareAtlasIdentities(a.reportedIdentity ?? {}, b.reportedIdentity ?? {}) : [];
  const differences = rows.filter(row => row.status === 'different_text');
  const unknown = rows.filter(row => row.status === 'unknown');
  const same = rows.filter(row => row.status === 'same_text');
  return <details className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4" data-testid="atlas-comparison" onToggle={event=>{if(event.currentTarget.open)setHasOpened(true);}}>
    <summary className="min-h-[44px] cursor-pointer font-bold text-[var(--mano-primary)]">مقایسه مشخصات دو محصول</summary>
    {hasOpened && <>
    <p className="mb-3 text-xs leading-6">فقط برای شناخت تفاوت مشخصات ثبت‌شده؛ داده‌ها ممکن است تأیید نشده باشند. یکسان بودن متن، معادل‌بودن یا مجوز جایگزینی نیست.</p>
    <p className="mb-3 text-sm font-bold" data-testid="atlas-compare-category-hint">دو محصول از یک دسته انتخاب کنید. با انتخاب یکی، فهرست مقابل به همان دسته محدود می‌شود.</p>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <ProductPicker key={`first:${resetRevision}`} label="محصول اول" searchRef={firstSearchRef} resultsJump={resultsJump} value={first} group={b?.group} onChange={key=>{if(acceptedSelection(key,b))setFirst(key);}} excluded={second}/>
      <ProductPicker key={`second:${resetRevision}`} label="محصول دوم" searchRef={secondSearchRef} resultsJump={resultsJump} value={second} group={a?.group} onChange={key=>{if(acceptedSelection(key,a))setSecond(key);}} excluded={first}/>
    </div>
    {a && b && a.group === b.group && <section id={resultId} className="mt-4 space-y-3" aria-labelledby={resultId + '-heading'} data-testid="atlas-difference-first-results">
      <h2 id={resultId + '-heading'} ref={resultHeadingRef} tabIndex={-1} className="rounded-sm text-base font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2">نتیجهٔ مقایسه</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 rounded-xl bg-[var(--mano-primary-soft)] p-3 text-sm font-bold" aria-label="محصولات مورد مقایسه">
        <p className="min-w-0"><span className="block text-xs text-[var(--mano-muted)]">محصول اول</span><ProductName product={a}/></p>
        <p className="min-w-0"><span className="block text-xs text-[var(--mano-muted)]">محصول دوم</span><ProductName product={b}/></p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => focusComparisonTarget(firstSearchRef.current)} className="mano-btn-outline min-h-[44px] text-sm">تغییر محصول اول</button>
        <button type="button" onClick={() => focusComparisonTarget(secondSearchRef.current)} className="mano-btn-outline min-h-[44px] text-sm">تغییر محصول دوم</button>
      </div>
      <p className="rounded-xl border border-[var(--mano-border)] p-2.5 text-sm font-bold" role="status">
        {differences.length.toLocaleString('fa-IR')} تفاوت ثبت‌شده · {unknown.length.toLocaleString('fa-IR')} مورد با اطلاعات ناکافی
      </p>
      <section className="space-y-2" aria-label="تفاوت‌های ثبت‌شده" data-testid="atlas-compare-differences">
        <h3 className="text-sm font-extrabold">تفاوت‌ها</h3>
        {differences.length ? differences.map(row => <ComparisonRow key={row.key} row={row}/>) :
          <p className="text-sm leading-6">در اطلاعات ثبت‌شده تفاوتی دیده نشد؛ این به معنی معادل‌بودن نیست.</p>}
      </section>
      {unknown.length>0&&<section className="space-y-2" aria-label="اطلاعات ناکافی" data-testid="atlas-compare-unknown">
        <h3 className="text-sm font-extrabold">اطلاعات ناکافی</h3>
        {unknown.map(row => <ComparisonRow key={row.key} row={row}/>)}
      </section>}
      {same.length>0&&<details key={first+':'+second} className="rounded-xl border border-[var(--mano-border)]" data-testid="atlas-compare-same-text">
        <summary className="min-h-[44px] cursor-pointer p-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2">متن یکسان ({same.length.toLocaleString('fa-IR')}) · نه تأیید معادل‌بودن</summary>
        <div className="space-y-2 p-2">{same.map(row => <ComparisonRow key={row.key} row={row}/>)}</div>
      </details>}
      <p className="text-xs leading-6">برای مصرف، غلظت و شکل واقعی روی بسته را با دستور داروساز بررسی کنید.</p>
    </section>}
    <button type="button" onClick={() => {setFirst(''); setSecond(''); setResetRevision(n=>n+1);}} className="mano-btn-outline mt-3 min-h-[44px]">پاک‌کردن انتخاب‌ها</button>
    </>}
  </details>;
}

function ComparisonRow({row}:{row:ReturnType<typeof compareAtlasIdentities>[number]}) {
  return <article className={'min-w-0 rounded-xl border p-3 '+(row.status==='different_text'?'border-[var(--mano-danger-border)] bg-[var(--mano-danger-soft)]':'border-[var(--mano-border)]')} data-field={row.key}>
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <h4 className="font-bold">{row.label}</h4>
      <span className="text-xs font-bold">{row.status === 'different_text' ? 'متفاوت؛ بررسی شود' : row.status === 'same_text' ? 'متن یکسان؛ تأیید نشده' : 'اطلاعات کافی نیست'}</span>
    </div>
    <div className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
      <div className="min-w-0"><span className="block text-xs text-[var(--mano-muted)]">محصول اول</span><p className="break-words [overflow-wrap:anywhere]" dir="auto">{row.left || 'نامشخص'}</p></div>
      <div className="min-w-0"><span className="block text-xs text-[var(--mano-muted)]">محصول دوم</span><p className="break-words [overflow-wrap:anywhere]" dir="auto">{row.right || 'نامشخص'}</p></div>
    </div>
  </article>;
}

