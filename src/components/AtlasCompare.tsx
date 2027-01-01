import { familyGuidanceRows } from './FamilyProductFacts.tsx';
import { CriteriaPicker, CriteriaValues } from './ProductCriteria.tsx';
import { comparisonName, reviewedComparisonIdentity } from '../domain/atlasComparison.ts';
import packReviews from '../data/clinical-rules/catalog-owner-confirmed-packs.json';
import { useContext } from 'react';
import { PackageSelection, usePackageSelection } from './AtlasQuickCompare.tsx';
import { atlasDisplayableIdentificationReference } from '../domain/atlasResidualReference.ts';
import { ImageOff, Check, Scale, Layers3, Package, FlaskConical, Shapes, Ruler, Factory, X, Info } from 'lucide-react';
import { memo, useCallback, useId, useMemo, useRef, useState, type Ref } from 'react';
import { publicPackshotCopy, normalizedPackshotPath, recoverPackshotImage } from '../domain/normalizedPackshotPath.ts';
import { atlasComparisonTip, compareAtlasField, MAX_ATLAS_COMPARE_PRODUCTS, summarizeAtlasComparison, toggleAtlasSelection } from '../domain/atlasComparison.ts';
import { ATLAS_CATEGORIES } from '../domain/atlasBrowseTaxonomy.ts';
import { atlasProductPhotoState, ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE, publicAtlasProducts, searchPublicAtlasProducts, type AtlasProduct as Product } from '../domain/publicAtlasProduct.ts';
const productByKey = new Map(publicAtlasProducts.filter(p => !p.packageIdentificationOnly).map(p => [p.key, p]));
const PICKER_PAGE_SIZE = 12;
const fieldIcons = { active: FlaskConical, form: Shapes, strength: Ruler, pack: Package, manufacturer: Factory };

function focusComparisonTarget(target: HTMLElement | null) {
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'center', behavior: 'instant' });
}

function ProductPicker({ selected, onToggle, group, searchRef }: {
  selected: readonly Product[];
  onToggle: (product: Product) => void;
  group?: string;
  searchRef: Ref<HTMLInputElement>;
}) {
  const id = useId();
  const [search, setSearch] = useState({ group, query: '', limit: PICKER_PAGE_SIZE });
  const query = search.group === group ? search.query : '';
  const limit = search.group === group ? search.limit : PICKER_PAGE_SIZE;
  const results = useMemo(() => searchPublicAtlasProducts(query, group).filter(p => !p.packageIdentificationOnly), [query, group]);
  const visible = results.slice(0, limit);
  const atLimit = selected.length >= MAX_ATLAS_COMPARE_PRODUCTS;
  return <div className="min-w-0 space-y-2">
    <label htmlFor={id} className="block text-sm font-bold">جست‌وجوی محصول برای مقایسه</label>
    <input id={id} ref={searchRef} type="search" dir="auto" value={query}
      onChange={e => setSearch({ group, query: e.target.value, limit: PICKER_PAGE_SIZE })}
      placeholder="نام، برند یا غلظت" className="min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3" />
    {query && <button type="button" onClick={() => {
      setSearch({ group, query: '', limit: PICKER_PAGE_SIZE });
      document.getElementById(id)?.focus();
    }} className="mano-btn-outline min-h-[44px] text-sm">پاک‌کردن جست‌وجو</button>}
    <p role="status" className="text-xs leading-6 text-[var(--mano-muted)]">
      {results.length ? `${visible.length.toLocaleString('fa-IR')} از ${results.length.toLocaleString('fa-IR')} نتیجه` : 'محصولی با این جست‌وجو پیدا نشد.'}
      {atLimit && ' · برای افزودن محصول دیگر، یکی از چهار انتخاب را بردارید.'}
    </p>
    <div role="group" aria-label="انتخاب تصویری محصولات" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {visible.map(product => {
        const picked = selected.some(item => item.key === product.key);
        return <ProductChoice key={product.key} product={product} selected={picked}
          disabled={atLimit && !picked} onSelect={onToggle} />;
      })}
    </div>
    {results.length > visible.length && <button type="button" onClick={() => setSearch({ group, query, limit: limit + PICKER_PAGE_SIZE })}
      className="mano-btn-outline min-h-[44px]">نمایش گزینه‌های بیشتر</button>}
  </div>;
}

function ProductName({ product }: { product: Product }) {
  const { reportedIdentity } = product;
  const name = comparisonName(product, packReviews.entries);
  const strength = reportedIdentity?.strength;
  const at = strength ? name.indexOf(strength) : -1;
  return <bdi dir="auto" className="block min-w-0 [overflow-wrap:anywhere]">{strength && at >= 0 ? <>
    {name.slice(0, at)}<bdi dir="auto" className="inline-block max-w-full [overflow-wrap:anywhere]">{strength}</bdi>{name.slice(at + strength.length)}
  </> : name}</bdi>;
}

const ProductChoice = memo(function ProductChoice({ product, selected, disabled, onSelect }: {
  product: Product; selected: boolean; disabled: boolean; onSelect: (product: Product) => void;
}) {
  const photo = atlasProductPhotoState(product.key);
  const [failed,setFailed] = useState(false);
  const entry = photo.kind==='available' ? photo.entry : undefined;
  const identification = !entry ? atlasDisplayableIdentificationReference(product.key) : undefined;
  return <button type="button" data-atlas-choice={product.key} aria-pressed={selected} disabled={disabled} onClick={() => onSelect(product)}
    className={'min-w-0 rounded-xl border p-2 text-start disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)] '+(selected?'border-[var(--mano-primary)] bg-[var(--mano-primary-soft)] ring-2 ring-[var(--mano-primary)]':'border-[var(--mano-border)] bg-[var(--mano-surface)]')}>
    {(entry || identification) && !failed ? <img src={normalizedPackshotPath(entry?.visual.path ?? identification!.path)} decoding="async" loading="lazy" fetchPriority={selected ? 'auto' : 'low'} onError={event => {
      if (!recoverPackshotImage(event.currentTarget, entry?.visual.path ?? identification!.path, entry?.visual.sha256)) setFailed(true);
    }} alt="" className="aspect-square w-full rounded-lg bg-white object-contain"/> :
      <span className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-lg bg-[var(--mano-surface-soft)] text-[var(--mano-muted)]"><ImageOff aria-hidden="true" className="h-6 w-6"/><span className="text-xs">تصویر موجود نیست</span></span>}
    <span className="mt-2 block text-xs font-bold leading-6"><ProductName product={product}/></span>
    {product.reportedIdentity?.strength && <span className="block break-words text-xs" dir="auto">{product.reportedIdentity.strength}</span>}
    {identification && <span className="mt-1 block text-xs font-bold text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">{identification.warning}</span>}
    {entry?.representative && <span className="block text-xs font-bold">{entry.familyIdentityReference ? "نماینده از بستهٔ مرجع: " + publicPackshotCopy(comparisonName({key: entry.visual.sourceProductKey ?? '', name: entry.visual.sourceName ?? ''}, packReviews.entries)) : "تصویر نماینده"}</span>}
    {selected && <span className="mt-1 flex items-center gap-1 text-xs font-bold text-[var(--mano-primary)]"><Check aria-hidden="true" className="h-4 w-4"/>انتخاب شده</span>}
  </button>;
});

function SelectedPackage({ product }: { product: Product }) {
  const photo = atlasProductPhotoState(product.key);
  const [failed, setFailed] = useState(false);
  const identification=photo.kind!=='available'?atlasDisplayableIdentificationReference(product.key):undefined;
  if (identification) return <div className="space-y-2 rounded-xl border border-[var(--mano-gold-border)] bg-[var(--mano-gold-soft)] p-2 text-[var(--mano-gold-ink)] dark:text-[var(--mano-gold)]">
    {failed ? <p className="text-xs">تصویر در دسترس نیست</p> : <img src={normalizedPackshotPath(identification.path)} decoding="async" loading="lazy" alt={identification.title} className="h-32 w-full rounded-lg bg-white object-contain" onError={event => {
      if (!recoverPackshotImage(event.currentTarget, identification.path)) setFailed(true);
    }}/>}
    <p className="text-xs font-bold">{identification.title}</p><p className="text-xs leading-6">{identification.warning}</p>
  </div>;
  if (photo.kind === 'different-strength') return <p data-testid="atlas-compare-strength-photo-hold" className="text-xs">{ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE}</p>;
  if (photo.kind !== 'available') return <p className="text-xs">مرجع تصویری عمومی ثبت نشده؛ مشخصات متنی قابل بررسی است.</p>;
  const { entry } = photo;
  return <div className="rounded-xl border border-[var(--mano-border)] p-2">
    {!failed && <img src={normalizedPackshotPath(entry.visual.path)} decoding="async" onError={event => {
      if (!recoverPackshotImage(event.currentTarget, entry.visual.path, entry.visual.sha256)) setFailed(true);
    }} alt={'مرجع ظاهر بسته: ' + publicPackshotCopy(entry.visual.name)} loading="lazy" className="h-32 w-full rounded-lg bg-white object-contain"/>}
    {failed && <p className="text-xs">تصویر در دسترس نیست</p>}
    <p className="mt-1 text-xs leading-6">{entry.familyIdentityReference ? 'نماینده از بستهٔ مرجع: ' + publicPackshotCopy(comparisonName({key: entry.visual.sourceProductKey ?? '', name: entry.visual.sourceName ?? ''}, packReviews.entries)) + '؛ عکس دقیق این محصول نیست.' : entry.visual.identityConflictReferenceOnly ? 'مرجع ظاهر بسته؛ فرمول و غلظت تأیید نشده' : entry.representative ? 'تصویر نماینده؛ ممکن است با محصول انتخابی متفاوت باشد.' : 'متن برچسب تأیید نشده است.'}</p>
  </div>;
}

const availableGroups = Array.from(new Set(Array.from(productByKey.values(), product => product.group)));
const groupTitle = (group: string) => ATLAS_CATEGORIES[group] ?? group;

export function AtlasCompare({ initialCategory }: { initialCategory?: string } = {}) {
  const [criterion, setCriterion] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const local = usePackageSelection();
  const {category, setCategory, selected, setSelected} = useContext(PackageSelection) ?? local;
  const [revision, resetSearch] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const categoryId = useId();
  const resultId = useId();
  const group = category || selected[0]?.group;
  const toggleProduct = useCallback((product: Product) => {
    setSelected(previous => toggleAtlasSelection(previous, product, group));
  }, [setSelected, group]);
  const fields = useMemo(() => summarizeAtlasComparison(selected.map(product => reviewedComparisonIdentity(product, packReviews.entries))), [selected]);
  const differences = fields.filter(field => field.differs);
  const incomplete = fields.filter(field => field.incomplete);
  const reset = () => { setExpanded(false); setCriterion(0); setSelected([]); resetSearch(n => n + 1); };
  return <details className="mano-card rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-4"
    data-testid="atlas-comparison" onToggle={event => {
      if (!event.currentTarget.open) return;
      if (!hasOpened && !selected.length && initialCategory && availableGroups.includes(initialCategory)) setCategory(initialCategory);
      setHasOpened(true);
    }}>
    <summary className="min-h-[44px] cursor-pointer rounded-lg font-extrabold text-[var(--mano-primary)] focus-visible:outline-2"><span className="inline-flex flex-wrap items-center gap-2"><span className="flex size-9 items-center justify-center rounded-xl bg-[var(--mano-primary-soft)]"><Scale aria-hidden="true" className="size-5"/></span>مقایسهٔ کارت‌محور محصولات{selected.length > 0 && <span className="rounded-full bg-[var(--mano-primary-soft)] px-2 py-1 text-xs">{selected.length.toLocaleString('fa-IR')} محصول انتخاب شده</span>}</span></summary>
    {hasOpened && <div className="space-y-4">
      <p className="text-sm leading-6" data-testid="atlas-compare-category-hint">از یک دسته، دو تا چهار محصول انتخاب کنید. معیارهای اصلی ماده مؤثره، شکل، غلظت، بسته و شرکت هستند. جزئیات مصرف و نگهداری در هر کارت باز می‌شود. یکسان بودن متن به معنی معادل‌بودن یا مجوز جایگزینی نیست.</p>
      <div className="space-y-1">
        <label htmlFor={categoryId} className="flex items-center gap-2 text-sm font-bold"><Layers3 aria-hidden="true" className="size-4 text-[var(--mano-primary)]"/>دستهٔ مقایسه</label>
        <select id={categoryId} value={group ?? ''} onChange={e => { setCategory(e.target.value); reset(); }}
          className="min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3">
          <option value="">همهٔ دسته‌ها برای انتخاب اول</option>
          {availableGroups.map(value => <option key={value} value={value}>{groupTitle(value)}</option>)}
        </select>
        <p className="text-xs text-[var(--mano-muted)]">تغییر دسته، انتخاب‌های فعلی را پاک می‌کند.</p>
      </div>
      {selected.length > 0 && <div className="space-y-2 rounded-2xl bg-[var(--mano-primary-soft)] p-3">
        <p role="status" className="text-sm font-bold">{selected.length.toLocaleString('fa-IR')} از ۴ محصول انتخاب شده</p>
        <div className="flex flex-wrap gap-2">
          {selected.map(product => <button key={product.key} type="button" aria-label={'برداشتن ' + comparisonName(product, packReviews.entries)}
            onClick={() => { setSelected(previous => previous.filter(item => item.key !== product.key)); focusComparisonTarget(searchRef.current); }}
            className="mano-btn-outline min-h-[44px] max-w-full whitespace-normal px-3 text-start text-xs">
            <X aria-hidden="true" className="inline size-4 shrink-0"/><bdi dir="auto" className="[overflow-wrap:anywhere]">{comparisonName(product, packReviews.entries)}</bdi>
          </button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          {selected.length >= 2 && <button type="button" aria-controls={resultId} onClick={() => focusComparisonTarget(resultHeadingRef.current)}
            className="mano-btn-primary min-h-[44px] text-sm">مشاهده نتیجهٔ مقایسه</button>}
          <button type="button" onClick={reset} className="mano-btn-outline min-h-[44px] text-sm">پاک‌کردن انتخاب‌ها</button>
        </div>
      </div>}
      {selected.length >= 2 && <section id={resultId} aria-labelledby={resultId + '-heading'}
        data-testid="atlas-difference-first-results" className="space-y-3">
        <h2 id={resultId + '-heading'} ref={resultHeadingRef} tabIndex={-1}
          className="rounded-sm text-base font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2">نتیجهٔ مقایسه</h2>
        <div className="rounded-xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-3 text-sm leading-6">
          <p className="flex items-start gap-2 font-bold"><Info aria-hidden="true" className="mt-1 size-4 shrink-0"/>{differences.length ? 'تفاوت‌های ثبت‌شده: ' + differences.map(field => field.label).join('، ') : 'در داده‌های موجود تفاوتی ثبت نشده؛ این به معنی معادل‌بودن نیست.'}</p>
          {incomplete.length > 0 && <p>دادهٔ ناکافی: {incomplete.map(field => field.label).join('، ')}</p>}
        </div>
        <CriteriaPicker value={criterion} onChange={setCriterion}/>
        <p className="text-xs leading-6">تفاوت‌های بالا مربوط به مشخصات بسته است. معیار انتخابی را در هر کارت بخوانید؛ غلظت بالاتر به معنی اثر بهتر نیست.</p>
        <button type="button" className="mano-btn-outline min-h-11 text-sm" aria-pressed={expanded}
          onClick={() => setExpanded(value => !value)}>
          {expanded ? 'فقط تفاوت‌ها و داده‌های ناقص' : 'نمایش همه مشخصات'}
        </button>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" data-testid="atlas-compare-differences">
          {selected.map((product, index) => <article key={product.key} data-testid="atlas-compare-card"
            className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 shadow-sm">
            <h3 className="text-sm font-extrabold" data-testid="atlas-compare-selected-identity"><ProductName product={product}/></h3>
            <SelectedPackage product={product}/>
            <CriteriaValues productKey={product.key} index={criterion}/>
            <dl className="space-y-1.5 text-sm">
              {[...differences, ...fields.filter(field => !field.differs && (expanded || field.incomplete || !differences.length))].map(field => {
                const value = field.values[index];
                const FieldIcon = fieldIcons[field.key];
                return <div key={field.key} className="rounded-xl bg-[var(--mano-surface-soft)] px-3 py-2">
                  <dt className="flex items-center gap-2 text-xs font-bold text-[var(--mano-muted)]"><FieldIcon aria-hidden="true" className="size-4 shrink-0 text-[var(--mano-primary)]"/>{field.label}{field.differs && <span className="text-[var(--mano-primary)]">متفاوت</span>}</dt>
                  <dd className="font-bold [overflow-wrap:anywhere]" dir="auto">{compareAtlasField(value, value) === 'unknown' ? 'نامشخص' : value}</dd>
                </div>;
              })}
            </dl>
            <details className="rounded-xl border border-[var(--mano-border)] p-2">
              <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-bold">مصرف، ایمنی و نگهداری</summary>
              <dl className="space-y-2">
                {familyGuidanceRows(product.key).map(row => <div key={row.label} className="rounded-lg bg-[var(--mano-surface-soft)] p-2">
                  <dt className="text-xs font-bold text-[var(--mano-muted)]">{row.label}</dt>
                  <dd className="text-sm leading-6">{row.value}</dd>
                </div>)}
                {!familyGuidanceRows(product.key).length && <p className="text-xs">اطلاعات اختصاصی کافی ثبت نشده است.</p>}
              </dl>
            </details>
            <div className="mt-auto rounded-xl border-s-4 border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] px-3 py-2 text-xs leading-6">
              <p className="flex items-center gap-2 font-bold"><Info aria-hidden="true" className="size-4 shrink-0"/>قبل از انتخاب</p><p>{atlasComparisonTip(product.group, product.reportedIdentity ?? {})}</p>
            </div>
          </article>)}
        </div>
        <button type="button" onClick={() => focusComparisonTarget(searchRef.current)}
          className="mano-btn-outline min-h-[44px] text-sm">بازگشت به جست‌وجو</button>
      </section>}
      <ProductPicker key={revision} selected={selected} group={group} searchRef={searchRef}
        onToggle={toggleProduct}/>
    </div>}
  </details>;
}

