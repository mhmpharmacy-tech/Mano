import { AtlasQuickCompare } from './AtlasQuickCompare.tsx';
import { orbitPackageKeys } from './OrbitShelf.tsx';
import { OrbitIndex } from './OrbitIndex.tsx';
import { isOwnerCatalogVisible } from '../domain/unifiedProductReview.ts';
import { atlasOwnerPackageEntry } from '../domain/atlasOwnerPackageIntake.ts';
import { correctedPackageVisualFor } from '../domain/correctedPackageVisuals.ts';
import { publicPackshotCopy, packshotNotice, isReconstructedPackshot, normalizedPackshotPath, recoverPackshotImage } from '../domain/normalizedPackshotPath.ts';
import { atlasResidualReference, atlasResidualSearchNotice, atlasDisplayableIdentificationReference, atlasOwnerGalleryReference } from '../domain/atlasResidualReference.ts';
import { useCallback, useMemo, useContext, useEffect, useId, useState, type ReactNode } from 'react';
import { atlasDeviceBrowseGuides, atlasDeviceGuideSearch } from '../domain/atlasDeviceGuideSearch.ts';
import { routeToHash } from '../navigation/routes.ts';
import { AtlasBrowseSession } from './atlasBrowseSession.ts';
import { AtlasCategoryBrowser } from './AtlasCategoryBrowser.tsx';
import { atlasProductPhotoState, ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE, atlasSearchableName, atlasVisibleProductName, findActiveAtlasProduct, isExactNanLfSearch, isRetiredAtlasPackageSearch, publicAtlasProducts, searchPublicAtlasProducts } from '../domain/publicAtlasProduct.ts';
import { ATLAS_CATEGORIES, atlasLeafCategory, atlasSelectedShelf, atlasScopeIncludes, countAtlasCategories, type AtlasCategory } from '../domain/atlasBrowseTaxonomy.ts';
import photos from '../data/catalog-review/published-product-photos.json';
import { approvedFamilyBrowseVisuals as displayedRepresentatives } from '../domain/familyVisualRegistry.ts';
import orsBox from '../data/catalog-review/ors-guide-example.json' with { type: 'json' };
type FamilyRepresentative = (typeof displayedRepresentatives)[number];
import { createPackageSearchMatcher, matchesPackageSearch } from '../domain/packagePhotoSearch.ts';
import catalog from '../data/clinical-rules/unified-product-review.json';

type GalleryIdentity = { active?: string | null; form?: string | null; strength?: string | null };
type CatalogIdentityRow = { key: string; group: string; name?: string; sourceCategory?: string | null; drugGroup?: string | null; reportedIdentity?: GalleryIdentity | null };
const catalogByKey = new Map((catalog.items as CatalogIdentityRow[]).map(item => [item.key, item]));
const SUBCATEGORIES: Record<string, Record<string, string>> = {
  medicine: { analgesic: 'تب و درد', antihistamine: 'آنتی‌هیستامین', antibiotic: 'آنتی‌بیوتیک', gastrointestinal: 'گوارش', oral_antifungal: 'ضد قارچ خوراکی', nasal: 'بینی', respiratory: 'تنفسی', ophthalmic: 'چشمی', otic: 'گوشی', dermatologic: 'پوستی', antiparasitic: 'ضد انگل', antiviral: 'ضد ویروس', other: 'سایر / دسته‌بندی نشده' },
  supplement: { multivitamin: 'مولتی‌ویتامین', iron: 'آهن', zinc: 'روی', vitamin_ad: 'ویتامین A و D', probiotics: 'پروبیوتیک', omega3: 'امگا ۳', calcium_growth: 'کلسیم و استخوان', amino_acid: 'آمینو اسیدها', sleep: 'ملاتونین و خواب', other: 'سایر / دسته‌بندی نشده' },
};
function subcategoryFor(key: string, category?: string): string {
  const intake = atlasOwnerPackageEntry(key);
  if (category && category !== 'medicine' && category !== 'supplement') {
    // Display recorded commercial form only, without clinical or indication inference.
    const form = findActiveAtlasProduct(key)?.reportedIdentity?.form ?? intake?.form;
    return form?.trim() ? 'form:' + form.trim() : 'other';
  }
  if (intake && category && SUBCATEGORIES[category]?.[intake.subcategory]) return intake.subcategory;
  const item = catalogByKey.get(key);
  if (!item) return 'other';
  if (category === 'medicine') return item.drugGroup && SUBCATEGORIES.medicine[item.drugGroup] ? item.drugGroup : 'other';
  if (category !== 'supplement') return 'other';
  if (item.sourceCategory && item.sourceCategory !== 'supplement' && SUBCATEGORIES.supplement[item.sourceCategory]) return item.sourceCategory;
  // Navigation only, from recorded composition; not an indication or clinical recommendation.
  const active = item.reportedIdentity?.active ?? '';
  if (/پروبیوتیک|سین‌بیوتیک|Lactobacillus|Lacticaseibacillus|Bifidobacterium|Saccharomyces/i.test(active)) return 'probiotics';
  if (/امگا|DHA|EPA/i.test(active)) return 'omega3';
  if (/آرژینین|لیزین|لایزین/.test(active)) return 'amino_acid';
  if (/مولتی.?ویتامین/.test(active)) return 'multivitamin';
  if (/آهن/.test(active) || (!active && /قطره آهن/.test(item.name ?? ''))) return 'iron';
  if (/کلسیم/.test(active)) return 'calcium_growth';
  if (/روی|زینک/.test(active)) return 'zinc';
  if (/ویتامین [AD]/i.test(active)) return 'vitamin_ad';
  if (/ملاتونین/.test(active)) return 'sleep';
  return 'other';
}
const identityByKey = new Map((catalog.items as CatalogIdentityRow[]).filter(item => item.group === 'medicine').map(item => [item.key, item.reportedIdentity]));
type GalleryPhoto = { productKey: string; name: string; category: string; representedProductKeys?: string[] };
function galleryTitle(photo: GalleryPhoto): string {
  const identity = identityByKey.get(photo.productKey);
  if (photo.category !== 'medicine' || !identity?.active || !identity.form) return photo.name;
  const strengths = [...new Set([photo.productKey, ...(photo.representedProductKeys ?? [])].map(key => identityByKey.get(key)).filter(i => i && i.active === identity.active && i.form === identity.form).map(i => i?.strength).filter(Boolean))];
  return [identity.active, identity.form, strengths.join(' / ')].filter(Boolean).join(' — ');
}


const atlasCategoryCounts = countAtlasCategories(publicAtlasProducts);
const atlasPhotoStateByKey = new Map(publicAtlasProducts.map(product => [product.key, atlasProductPhotoState(product.key)]));
const atlasPhotoState = (key: string) => atlasPhotoStateByKey.get(key) ?? atlasProductPhotoState(key);
const mappedProducts = publicAtlasProducts.filter(product => atlasPhotoState(product.key).kind === 'available');
const atlasMappedCounts = countAtlasCategories(mappedProducts);
// Use a single canonical active product mapping for category previews, including
// the identification-only equipment catalogue. Never use a different-strength
// or explicitly conflicting visual as the category sample.
const categoryPreviews = new Map<string, string>();
for (const product of mappedProducts) {
  if (categoryPreviews.has(product.group)) continue;
  const state = atlasPhotoState(product.key);
  if (state.kind !== 'available') continue;
  const visual = state.entry.visual;
  if (state.entry.representative || visual.identityConflictReferenceOnly || visual.regionalPhotographicReference ||
      visual.ownerVisualApproved === false || visual.productKey !== product.key) continue;
  categoryPreviews.set(product.group, normalizedPackshotPath(visual.path, visual.sha256));
}
// This already-published guide image is an identification sample, not a verified ORS SKU.
if (!categoryPreviews.has('oral_rehydration')) categoryPreviews.set('oral_rehydration', orsBox.path);

function categorySubgroups(category: string | undefined): Record<string, string> | undefined {
  if (!category) return undefined;
  if (SUBCATEGORIES[category]) return SUBCATEGORIES[category];
  const forms = [...new Set(publicAtlasProducts.filter(p => p.group === category).map(p => subcategoryFor(p.key, category)))];
  const entries = forms.filter(f => f.startsWith('form:')).sort((a,b) => a.localeCompare(b,'fa'));
  if (!entries.length) return undefined;
  const options: Record<string, string> = {};
  for (const form of entries) options[form] = form.slice(5);
  if (forms.includes('other')) options.other = 'نوع ثبت نشده';
  return options;
}
function atlasSearchText(photo: GalleryPhoto, extras: string[] = []): string {
  return [atlasSearchableName(photo.productKey, photo.name), atlasSearchableName(photo.productKey, galleryTitle(photo)), photo.productKey.replace(/[:_0-9-]/g, ' '), ...extras].join(' ');
}
type GalleryProps = { category: AtlasCategory; atlasMode?: false; afterSearch?: never }
  | { atlasMode: true; category?: never; afterSearch?: ReactNode };

// Count image units, not individual brands. A missing per-product link does not
// imply a missing package reference for its active/form/strength group.
const unitKey = (p: (typeof publicAtlasProducts)[number]) => {
  const identity = p.reportedIdentity;
  const fields = [identity?.active, identity?.form, identity?.strength];
  return p.group === 'medicine' && p.key.startsWith('family:') && fields.every(v => typeof v === 'string' && v.trim()) ? JSON.stringify(fields) : p.key;
};

export function PublicProductPhotos({ category: fixedCategory, atlasMode = false, afterSearch }: GalleryProps) {
  const session = useContext(AtlasBrowseSession);
  const saved = session?.snapshot;
  const remember = session?.remember;
  const [filter, setFilter] = useState(saved?.filter ?? '');
  const scope = fixedCategory || filter;
  const category = atlasLeafCategory(scope);
  const selectedShelf = atlasSelectedShelf(scope);
  const scoped = Boolean(category || selectedShelf);
  const [query, setQuery] = useState(saved?.query ?? '');
  const [subCategory, setSubCategory] = useState(saved?.subCategory ?? '');
  const [showMissing, setShowMissing] = useState(saved?.showMissing ?? false);
  const subcategories = useMemo(() => categorySubgroups(category), [category]);
  const matchesSubcategory = useCallback((key: string) => !subcategories || !subCategory || subcategoryFor(key, category) === subCategory, [subcategories, subCategory, category]);
  const activeProducts = useMemo(() => searchPublicAtlasProducts(query, category).filter(p => atlasScopeIncludes(scope, p.group) && matchesSubcategory(p.key)), [query, category, scope, matchesSubcategory]);
  // Coverage depends on the selected shelf, not typing, pagination or compare picks.
  const coveredUnits = useMemo(() => {
    const allCategoryProducts = searchPublicAtlasProducts('', category).filter(p => atlasScopeIncludes(scope, p.group));
    return new Set(allCategoryProducts.filter(p => atlasPhotoState(p.key).kind==='available').map(unitKey));
  }, [category, scope]);
  const missingProducts = useMemo(() => {
    const missingUnits = new Map(activeProducts.filter(p => !coveredUnits.has(unitKey(p))).map(p => [unitKey(p), p]));
    return [...missingUnits.values()];
  }, [activeProducts, coveredUnits]);
  const [page, setPage] = useState(saved?.page ?? 0);
  const [layout, setLayout] = useState<'compact'|'grid'>(saved?.layout ?? 'compact');
  const compact = layout === 'compact';
  const pageSize = atlasMode ? 24 : 12;
  const galleryGrid = compact ? 'grid grid-cols-1 gap-2 lg:grid-cols-2' : 'grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3';
  const [catalogPage,setCatalogPage] = useState(saved?.catalogPage ?? 0);
  const [familyLimit,setFamilyLimit] = useState(saved?.familyLimit ?? 12);
  const [extraLimit,setExtraLimit] = useState(12);
  useEffect(() => {
    remember?.({ query, filter, subCategory, showMissing, page, layout, catalogPage, familyLimit });
  }, [remember, query, filter, subCategory, showMissing, page, layout, catalogPage, familyLimit]);
  const selectCategory = (value: string) => {
    setFilter(value); setSubCategory(''); setShowMissing(false); setPage(0); setCatalogPage(0); setFamilyLimit(12); setExtraLimit(12);
  };
  const selectSubcategory = (value: string) => {
    setSubCategory(value); setPage(0); setCatalogPage(0); setFamilyLimit(12); setExtraLimit(12); setShowMissing(false);
  };
  const searchId = useId();
  const activeSubcategoryLabel = subcategories?.[subCategory];
  const searchScope = [category ? ATLAS_CATEGORIES[category] : selectedShelf?.label ?? 'همهٔ دسته‌ها', activeSubcategoryLabel].filter(Boolean).join('، ');
  const focusSearch = () => document.getElementById(searchId)?.focus({ preventScroll: true });
  const catalogMatches = atlasMode ? activeProducts : [];
  const deviceGuide = atlasMode && catalogMatches.length === 0 ? atlasDeviceGuideSearch(query) : undefined;
  const catalogPageCount=Math.max(1,Math.ceil(catalogMatches.length/20));
  const activeCatalogPage=Math.min(catalogPage,catalogPageCount-1);
  const retiredQuery = isRetiredAtlasPackageSearch(query);
  const { rows, familyRows, generalRows } = useMemo(() => {
    const matchLabel = createPackageSearchMatcher(query);
    const exactNanLf = isExactNanLfSearch(query);
    const matchesRequestedProduct = (key: string, searchText: string) => exactNanLf
      ? key === 'family:nan-expertpro-lf'
      : matchLabel(searchText);
    const rows = retiredQuery ? [] : photos.entries.filter(p => isOwnerCatalogVisible(p.productKey) && atlasScopeIncludes(scope, p.category) && matchesSubcategory(p.productKey) &&
      (!query || matchesRequestedProduct(p.productKey, atlasSearchText(p)))).map(p => p.productKey === 'family:nan-expertpro-lf' ? {...p, name: atlasVisibleProductName(p.productKey,p.name)} : p);
    const matchingReferences = retiredQuery ? [] : displayedRepresentatives.filter(p => atlasScopeIncludes(scope, p.category) && matchesSubcategory(p.productKey) &&
      (!query || matchesRequestedProduct(p.productKey, atlasSearchText(p, [p.sourceName, ...('otherBrandNames' in p && Array.isArray(p.otherBrandNames) ? p.otherBrandNames : [])]))));
    // Do not duplicate an identical source image in the same family-facing shelf.
    // Source records remain intact for individual identification and review.
    const directHashes = new Set(rows.map(p => p.sha256));
    const familyRows = matchingReferences.filter(p => p.displayScope !== 'general_reference' && !directHashes.has(p.sha256));
    const generalRows = matchingReferences.filter(p => p.displayScope === 'general_reference');
    return { rows, familyRows, generalRows };
  }, [query, scope, matchesSubcategory, retiredQuery]);
  // Only promote records already visible in the public gallery.
  const packageExamples = atlasMode && !scoped && !subCategory && !query.trim() && page === 0
    ? orbitPackageKeys
        .flatMap(key => rows.filter(photo => photo.productKey === key && findActiveAtlasProduct(key)))
    : [];
  const visibleFamilyRows = familyRows.slice(0,familyLimit);
  const showAlfaminoRecall = (category === 'special_formula' || category === 'formula') && ((atlasMode && !query.trim()) || matchesPackageSearch('آلفامینو ۴۰۰ گرم', query) || matchesPackageSearch('Alfamino Nestlé 400g', query));
  const showTriamcinoloneRelatedForm = (!category || category === 'medicine') && (!subCategory || subCategory === 'dermatologic') && (matchesPackageSearch('تریامسینولون استوناید پماد تریلوتاپ سبحان دارو تریمیزان ایران دارو', query) || matchesPackageSearch('triamcinolone acetonide ointment Trilotop', query));
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const galleryCount = rows.length + familyRows.length + generalRows.length;
  // Some device/feeding/rehydration package references live only in the canonical
  // Atlas map. Render them in their own scoped visual grid, never as clinical products.
  const seenPaths = new Set([...rows, ...familyRows, ...generalRows].map(row => row.path));
  const extraVisuals = category && ['care_device','feeding_device','oral_rehydration'].includes(category)
    ? activeProducts.flatMap(product => {
        const state = atlasPhotoState(product.key);
        if (state.kind !== 'available') return [];
        const visual = state.entry.visual;
        if (visual.identityConflictReferenceOnly || visual.ownerVisualApproved === false || visual.regionalPhotographicReference ||
            visual.productKey !== product.key || seenPaths.has(visual.path)) return [];
        seenPaths.add(visual.path);
        return [{product, visual}];
      }) : [];
  // Feroglobin is already in the general-reference gallery. Add the archive
  // for Tamavir separately, without counting it as an exact package.
  const ownerArchiveVisuals = category && !retiredQuery ? activeProducts.flatMap(product => {
    const reference = atlasOwnerGalleryReference(product.key);
    return reference?.kind==='reviewed_alternate' ? [{product,reference}] : [];
  }) : [];
  const visualCount = galleryCount + extraVisuals.length + ownerArchiveVisuals.length;
  const noVisualResults = visualCount === 0 && !showAlfaminoRecall && !showTriamcinoloneRelatedForm;
  const careDeviceGuides = atlasDeviceBrowseGuides(category, query, galleryCount);
  const isIdentificationSearch = atlasMode && query.trim().length > 0;
  const showGroupedVisuals = !isIdentificationSearch && Boolean(category);
  const updateQuery = (value: string) => {
    setQuery(value); setPage(0); setCatalogPage(0); setFamilyLimit(12); setExtraLimit(12); setShowMissing(false);
  };
  const catalogResultPanel = (<details key={isIdentificationSearch ? 'typed-results' : selectedShelf ? selectedShelf.id : noVisualResults ? 'text-first' : 'visual-first'} open={isIdentificationSearch || Boolean(selectedShelf || (category && noVisualResults))} className="space-y-2 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3" aria-label="نتایج کاتالوگ" data-testid="atlas-catalog-results">
      <summary className="min-h-[44px] cursor-pointer font-bold leading-7 text-[var(--mano-primary)] focus-visible:outline-2 focus-visible:outline-offset-2">{isIdentificationSearch ? 'محصولات پیدا شده' : 'فهرست همه محصولات'} ({catalogMatches.length.toLocaleString('fa-IR')})</summary>
      <p className="text-xs leading-6">نتایج متنی و تصویری از کاتالوگ مرور محصولات؛ موجودی، برچسب و کاربرد بالینی تأیید نشده‌اند.</p>
      <ul className="space-y-2">{catalogMatches.slice(activeCatalogPage*20,(activeCatalogPage+1)*20).map(product=>{
        const photo=atlasPhotoState(product.key);
        const ownerReference=atlasOwnerGalleryReference(product.key);
        const residualNotice=atlasResidualSearchNotice(product.key);
        const identification=atlasResidualReference(product.key);
        const identificationPath=identification && ['regional_pack','adult_pack','same_form_strength_other_brand','recall_only','general_only','reviewed_alternate'].includes(identification.kind) ? identification.path : undefined;
        const entry=!residualNotice&&photo.kind==='available'?photo.entry:undefined;
        // An expanded browse list can show the same product's photo without a query.
        // Special identification references retain the existing search/detail rules.
        const browsePackshot = atlasMode && !query.trim() && entry && !entry.representative &&
          entry.visual.productKey === product.key && !entry.visual.identityConflictReferenceOnly &&
          !entry.visual.regionalPhotographicReference && entry.visual.imageOrigin !== 'manufacturer_pack_render'
          ? entry.visual.path : undefined;
        const thumbnail = ownerReference?.path ?? browsePackshot ?? ((isIdentificationSearch || product.packageIdentificationOnly) && entry && (entry.familyIdentityReference || entry.visual.regionalPhotographicReference || entry.visual.imageOrigin === 'manufacturer_pack_render' || !entry.representative) && !entry.visual.identityConflictReferenceOnly ? entry.visual.path : (isIdentificationSearch || product.packageIdentificationOnly) && identification && atlasDisplayableIdentificationReference(product.key) ? identificationPath : undefined);
        const photoStatus = ownerReference?.kind==='general_only'?'مرجع تصویری عمومی؛ توصیه مصرف کودک نیست.':ownerReference?.kind==='reviewed_alternate'?'مرجع آرشیوی کم‌وضوح تاماویر ۶۰؛ حجم بسته از تصویر تأیید نشده است.':entry?(entry.visual.ownerVisualApproved === false?'مرجع تصویری نیازمند بازبینی؛ عکس دقیق بسته تأیید نشده است.':entry.visual.imageOrigin==='manufacturer_pack_render'?'طرح دیجیتال بسته برند مرجع؛ بسته دقیق این محصول نیست.':entry.familyIdentityReference?'نماینده از بستهٔ مرجع: '+publicPackshotCopy(entry.visual.sourceName ?? '')+'؛ عکس دقیق این محصول نیست.':entry.representative?'تصویر نماینده؛ عکس دقیق این فرآورده نیست.':entry.visual.visualKind==='reference_reconstruction'||entry.visual.imageOrigin==='reference_artwork'?packshotNotice(normalizedPackshotPath(entry.visual.path,entry.visual.sha256)):null):photo.kind==='different-strength'?([ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE,residualNotice].filter(Boolean).join(' ')):residualNotice??'مرجع تصویری عمومی ثبت نشده است.';
        return <li key={product.key} data-atlas-result-category={product.group} className="min-w-0 break-words rounded-xl border border-[var(--mano-border)] p-3 text-sm">
          <div className={thumbnail ? 'flex flex-wrap items-start gap-3' : ''}>
          {thumbnail && <div className="w-14 shrink-0"><AtlasResultThumbnail key={thumbnail} path={thumbnail}/></div>}
          <div className={thumbnail ? 'min-w-0 flex-1 basis-[12rem] space-y-2' : 'min-w-0 space-y-2'}>
          <a data-testid="atlas-result-open" href={'#/product-atlas/'+encodeURIComponent(product.key)} className="font-bold text-[var(--mano-primary)] underline focus-visible:outline-2 focus-visible:outline-offset-2">{product.name}</a>
          {product.company && !product.name.includes(product.company) && <p className="text-xs text-[var(--mano-muted)]">سازنده: {product.company}</p>}
          {product.packageIdentificationOnly && <span className="text-xs">فقط شناسایی بسته</span>}{selectedShelf && <p className="text-xs text-[var(--mano-muted)]">{ATLAS_CATEGORIES[product.group] ?? product.group}</p>}
          <div className="flex flex-wrap gap-2 text-xs">
            {product.reportedIdentity?.strength&&<span data-testid="atlas-result-strength" className="min-w-0 max-w-full [overflow-wrap:anywhere] rounded-md bg-[var(--mano-primary-soft)] px-2 py-1 font-extrabold tabular-nums text-[var(--mano-primary)]" dir="auto">{product.reportedIdentity.strength}</span>}
            {product.reportedIdentity?.form&&<span className="break-words rounded-md border border-[var(--mano-border)] px-2 py-1">{product.reportedIdentity.form}</span>}
          </div>
          {thumbnail && isReconstructedPackshot(normalizedPackshotPath(thumbnail)) && packshotNotice(normalizedPackshotPath(thumbnail)) && !photoStatus?.includes(packshotNotice(normalizedPackshotPath(thumbnail)) ?? '') && <p className="text-xs">{packshotNotice(normalizedPackshotPath(thumbnail))}</p>}{photoStatus && <p className="text-xs" data-testid="atlas-result-photo-status">{photoStatus}</p>}{thumbnail && identificationPath && thumbnail===identificationPath && <p className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs font-semibold text-amber-950 dark:bg-amber-950 dark:text-amber-100">{identification?.warning}</p>}<AtlasDetailLink productKey={product.key}/>
          </div>
          </div>
        </li>;
      })}</ul>
      {catalogMatches.length===0&&<div className="space-y-1 text-sm"><p>محصول فعالی با این جست‌وجو پیدا نشد.</p>{deviceGuide ? <a data-testid="atlas-device-guide" className="mano-btn-outline inline-flex min-h-[44px] items-center px-3" href={routeToHash({ name: 'devices', initialGuideId: deviceGuide.id })}>{deviceGuide.labelFa}</a> : <p className="text-xs leading-6">املای نام یا عدد و واحد روی بسته را بررسی کنید. محصول دیگری به‌عنوان جایگزین نشان داده نمی‌شود.</p>}</div>}
      {catalogPageCount>1&&<nav aria-label="صفحات کاتالوگ محصولات" className="flex flex-wrap items-center gap-3 text-sm">
        <button type="button" disabled={activeCatalogPage===0} onClick={()=>setCatalogPage(activeCatalogPage-1)} className="mano-btn-outline min-h-[44px] disabled:opacity-40">قبلی</button>
        <span>صفحه {(activeCatalogPage+1).toLocaleString('fa-IR')} از {catalogPageCount.toLocaleString('fa-IR')}</span>
        <button type="button" disabled={activeCatalogPage+1>=catalogPageCount} onClick={()=>setCatalogPage(activeCatalogPage+1)} className="mano-btn-outline min-h-[44px] disabled:opacity-40">بعدی</button>
      </nav>}
    </details>);
  return <section className="mano-sheet-section space-y-3" dir="rtl" aria-label="تصاویر محصولات" data-testid="published-product-photos" data-photo-category={category}>
    <h2 className={atlasMode ? 'sr-only' : 'font-display-fa text-base font-bold'}>{atlasMode ? 'بسته‌تان را پیدا کنید' : 'تصاویر بسته‌بندی ' + ATLAS_CATEGORIES[category ?? '']}</h2>
    {!atlasMode && <p className="text-xs leading-6 text-[var(--mano-muted)]">تصویر برای شناخت ظاهر بسته است؛ پیش از مصرف، نام، غلظت و دستور داروساز را روی بسته خود بررسی کنید.</p>}
    <div className={atlasMode ? 'space-y-2 rounded-2xl border border-[var(--mano-primary-border)] bg-[var(--mano-primary-soft)] p-3 sm:p-4' : 'space-y-2'}>
      <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-2">
        <label htmlFor={searchId} className="block text-sm font-bold">{atlasMode?'جست‌وجوی محصول':'جست‌وجوی تصویر محصول'}</label>
        {query.length > 0 && <button type="button" className="min-h-[44px] px-2 text-xs font-bold text-[var(--mano-primary)] underline focus-visible:outline-2 focus-visible:outline-offset-2" onClick={() => { updateQuery(''); focusSearch(); }}>پاک‌کردن عبارت</button>}
      </div>
      <input id={searchId} type="search" dir="auto" value={query} onChange={e => updateQuery(e.target.value)}
        aria-describedby={atlasMode ? searchId+'-hint' : undefined}
        placeholder={atlasMode?'جست‌وجوی دارو یا مکمل، مثلاً قطره آهن یا شربت استامینوفن':'نام فارسی، انگلیسی، برند یا غلظت'}
        className="min-h-[48px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]" />
      {atlasMode && <p id={searchId+'-hint'} className="text-xs leading-6 text-[var(--mano-ink)]">نام یا غلظت روی بسته را بنویسید؛ عدد و واحد را با هم وارد کنید.</p>}
    </div>
    {retiredQuery && <p role="status" data-testid="atlas-retired-search" className="rounded-xl border border-[var(--mano-border)] p-3 text-sm leading-6">این محصول در فهرست فعال اطلس نیست. اطلس محصول دیگری را به‌عنوان جایگزین نشان نمی‌دهد.</p>}
    {atlasMode && <p role="status" aria-atomic="true" data-testid="atlas-search-status" className={isIdentificationSearch && !retiredQuery ? 'break-words text-xs leading-6' : 'sr-only'}>
      {isIdentificationSearch && !retiredQuery ? `${catalogMatches.length.toLocaleString('fa-IR')} نتیجه در ${searchScope}` : ''}
    </p>}
    {isIdentificationSearch && !retiredQuery && <>
      {(activeSubcategoryLabel || (scoped && !fixedCategory)) && <div className="flex flex-wrap gap-2">
        {activeSubcategoryLabel && <button type="button" className="mano-btn-outline min-h-[44px] max-w-full whitespace-normal text-start" onClick={() => { selectSubcategory(''); focusSearch(); }}>جست‌وجو در همهٔ زیرگروه‌های همین دسته</button>}
        {scoped && !fixedCategory && <button type="button" className="mano-btn-outline min-h-[44px] max-w-full whitespace-normal text-start" onClick={() => { selectCategory(''); focusSearch(); }}>جست‌وجو در همهٔ دسته‌ها</button>}
      </div>}
      <div id={atlasMode ? 'atlas-browse-results' : undefined} tabIndex={atlasMode ? -1 : undefined} className={atlasMode ? 'scroll-mt-4 focus:outline-none' : undefined}>{catalogResultPanel}</div>
    </>}
    {afterSearch}
    {atlasMode && !fixedCategory && <>
      <details open className="rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3" data-testid="atlas-category-disclosure">
        <summary className="min-h-[44px] cursor-pointer rounded-lg font-bold leading-7 text-[var(--mano-primary)] focus-visible:outline-2 focus-visible:outline-offset-2">دسته‌بندی محصولات{scoped ? ' · ' + searchScope : ''}</summary>
        <AtlasCategoryBrowser selected={filter} counts={atlasCategoryCounts} mappedCounts={atlasMappedCounts} previews={categoryPreviews} onSelect={value => { selectCategory(value); updateQuery(''); }} />
      </details>
      {packageExamples.length > 0 && <section className="orbit-pack-examples" aria-label="نمونه‌های بسته‌بندی">
        <h2 className="font-bold">شناخت بسته‌بندی محصولات کودک</h2>
        <div>{packageExamples.map(photo => (
          <div className="atlas-example-card" key={photo.productKey}>
          <a href={'#/product-atlas/'+encodeURIComponent(photo.productKey)}>
            <AtlasResultThumbnail path={correctedPackageVisualFor(photo.productKey)?.path ?? photo.path} eager/>
            <strong>{galleryTitle(photo)}</strong>
          </a>
          <AtlasQuickCompare productKey={photo.productKey}/>
          </div>
        ))}</div>
      </section>}
      <OrbitIndex search={term=>{selectCategory(''); updateQuery(term); document.getElementById(searchId)?.focus();}} />
      {<div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={!scoped && !subCategory} className="mano-btn-outline min-h-[44px] disabled:opacity-40" onClick={() => { selectCategory(''); focusSearch(); }}>پاک‌کردن فیلتر</button>
        {scoped && <p className="text-sm font-bold text-[var(--mano-ink)]">دسته انتخاب‌شده · {searchScope}</p>}
        {scoped && !retiredQuery && <a href="#atlas-browse-results" onClick={event => { event.preventDefault(); const results = document.getElementById('atlas-browse-results'); const list = results?.querySelector('details'); if (list) list.open = true; results?.focus(); results?.scrollIntoView({block:'start'}); }} className="mano-btn-outline inline-flex min-h-[44px] items-center">رفتن به نتایج</a>}
      </div>}
    </>}
    {subcategories && <div className="space-y-2" data-testid="atlas-subcategory-filters">
      <label className="block text-sm font-bold">زیرگروه {category === 'medicine' ? 'دارو' : category === 'supplement' ? 'مکمل' : category ? ATLAS_CATEGORIES[category] : ''}
        <select value={subCategory} onChange={e => selectSubcategory(e.target.value)} className="mt-1 block min-h-[44px] w-full rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] px-3">
          <option value="">همه زیرگروه‌ها</option>{Object.entries(subcategories).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
    </div>}
    {(subcategories || (atlasMode && scoped)) && <div className="space-y-2" data-testid="atlas-category-coverage">
      <p className="text-xs leading-6" aria-live={isIdentificationSearch ? undefined : 'polite'}>{activeProducts.length.toLocaleString('fa-IR')} محصول · {missingProducts.length.toLocaleString('fa-IR')} گروه بدون نگاشت مرجع در اطلس (مراجع عمومی جداگانه محاسبه نمی‌شوند)</p>
      {missingProducts.length > 0 && <><button type="button" className="mano-btn-outline min-h-[44px]" aria-expanded={showMissing} onClick={() => setShowMissing(v => !v)}>{showMissing ? 'بستن فهرست گروه‌ها' : 'مشاهده گروه‌های بدون نگاشت'}</button>
      {showMissing && <ul className="space-y-2 text-sm">{missingProducts.map(p => <li key={p.key} className="rounded-lg border border-[var(--mano-border)] p-2"><p>{p.name}</p><AtlasDetailLink productKey={p.key}/></li>)}</ul>}</>}
    </div>}
    {atlasMode && !isIdentificationSearch && <div id="atlas-browse-results" tabIndex={-1} className="scroll-mt-4 focus:outline-none">{catalogResultPanel}</div>}
    {atlasMode && !scoped && !isIdentificationSearch && <p data-testid="atlas-choose-category" className="rounded-xl border border-[var(--mano-border)] p-3 text-sm leading-6">برای دیدن عکس بسته‌ها یک دسته را انتخاب کنید، یا نام محصول روی بسته را جست‌وجو کنید.</p>}
    {atlasMode && selectedShelf && !isIdentificationSearch && <p className="text-xs leading-6">فهرست همه محصولات این گروه بالاست؛ برای مشاهده گالری تفکیک‌شده، یک زیرگروه تصویری را انتخاب کنید.</p>}
    {showGroupedVisuals && <>
    {atlasMode && <div role="group" aria-label="چیدمان نمایش محصولات" className="flex flex-wrap items-center gap-2" data-testid="atlas-layout-controls">
      <button type="button" aria-pressed={layout==='compact'} onClick={()=>setLayout('compact')} className={'mano-btn-outline min-h-[44px] '+(compact?'ring-2 ring-[var(--mano-primary)]':'')}>فهرست فشرده</button>
      <button type="button" aria-pressed={layout==='grid'} onClick={()=>setLayout('grid')} className={'mano-btn-outline min-h-[44px] '+(!compact?'ring-2 ring-[var(--mano-primary)]':'')}>شبکه تصویری</button>
    </div>}
    <p role="status" className="text-xs">{visualCount.toLocaleString('fa-IR')} رکورد تصویری</p>
    {ownerArchiveVisuals.length > 0 && <section className="space-y-2" aria-label="مراجع تصویری آرشیوی" data-testid="atlas-owner-archive-gallery">
      <h3 className="text-sm font-bold">مراجع تصویری آرشیوی</h3>
      <div className={galleryGrid}>{ownerArchiveVisuals.map(({product,reference}) => <figure key={product.key} data-photo-category={product.group}
        className={"m-0 min-w-0 rounded-xl border border-[var(--mano-border)] p-3 " + (compact ? "grid grid-cols-[96px_minmax(0,1fr)] items-start gap-3" : "")}>
        <AtlasResultThumbnail path={reference.path}/>
        <figcaption className="min-w-0 space-y-1 text-sm [overflow-wrap:anywhere]">
          <p className="font-bold">{product.name}</p>
          <p className="text-xs">{reference.title}</p>
          <p className="text-xs leading-6">{reference.warning}</p>
          <a className="inline-flex min-h-[44px] items-center font-semibold underline" href={'#/product-atlas/'+encodeURIComponent(product.key)}>جزئیات شناسایی بسته</a>
        </figcaption>
      </figure>)}</div>
    </section>}
    {!retiredQuery && (careDeviceGuides.length > 0 || noVisualResults) && (careDeviceGuides.length ? <section aria-label="راهنمای تجهیزات مراقبتی" className="space-y-2 rounded-xl border border-[var(--mano-border)] p-4 text-sm leading-6" data-testid="atlas-care-device-guides">
      <p>راهنمای تجهیزات مستقل از تصاویر شناسایی است. این راهنماها برای آموزش‌اند، نه تأیید یک مدل.</p>
      <div className="flex flex-wrap gap-2">{careDeviceGuides.map(guide => <a key={guide.id} href={routeToHash({ name: 'devices', initialGuideId: guide.id })} className="mano-btn-outline inline-flex min-h-[44px] max-w-full items-center whitespace-normal px-3">{guide.labelFa}</a>)}</div>
    </section> : <p className="rounded-xl border border-[var(--mano-border)] p-4 text-sm leading-6">{query.trim() ? 'تصویری با این عبارت پیدا نشد. نام یا برند دیگری را جست‌وجو کنید؛ نبود تصویر به معنی نبود محصول نیست.' : 'برای این دسته تصویری نمایش داده نمی‌شود؛ نبود تصویر به معنی نبود محصول نیست.'}</p>)}
    <div className={galleryGrid} data-testid="atlas-public-results" data-layout={compact?"compact":"grid"}>
      {rows.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map(p => <PublicPackagePhoto key={p.productKey} photo={p} atlasMode={atlasMode} compact={compact} />)}
    </div>
    {rows.length > pageSize && <nav aria-label="صفحه‌های تصاویر محصولات" className="flex flex-wrap items-center gap-3 text-sm">
      <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="mano-btn-outline min-h-[44px] disabled:opacity-40">قبلی</button>
      <span>صفحه {(currentPage + 1).toLocaleString('fa-IR')} از {pageCount.toLocaleString('fa-IR')}</span>
      <button type="button" disabled={currentPage + 1 >= pageCount} onClick={() => setPage(currentPage + 1)} className="mano-btn-outline min-h-[44px] disabled:opacity-40">بعدی</button>
    </nav>}
    {extraVisuals.length > 0 && <section className="space-y-2" data-testid="atlas-canonical-visuals" aria-label="مراجع تصویری شناسایی بسته">
      <h3 className="text-sm font-bold">تصاویر شناسایی بسته و وسیله</h3>
      <p className="text-xs leading-6">مرجع تصویری برای شناخت ظاهر است، نه تأیید مدل، برچسب یا کاربرد بالینی.</p>
      <div className={galleryGrid}>
        {extraVisuals.slice(0,extraLimit).map(({product,visual}) => <figure key={product.key} data-photo-category={product.group}
          className={"m-0 min-w-0 rounded-xl border border-[var(--mano-border)] p-3 " + (compact ? "grid grid-cols-[96px_minmax(0,1fr)] items-start gap-3" : "")}>
          <AtlasResultThumbnail path={visual.path}/>
          <figcaption className="min-w-0 space-y-1 [overflow-wrap:anywhere] text-sm">
            <p className="font-bold">{product.name}</p>
            <p className="text-xs">{publicPackshotCopy(visual.limitation ?? 'فقط برای شناسایی ظاهر بسته.')}</p>
            <AtlasDetailLink productKey={product.key}/>
          </figcaption>
        </figure>)}
      </div>
      {extraVisuals.length > extraLimit && <button type="button" className="mano-btn-outline min-h-[44px]" onClick={()=>setExtraLimit(v=>v+12)}>نمایش تصاویر بیشتر</button>}
    </section>}
    {category === 'oral_rehydration' && !retiredQuery && <section className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3">
      <h3 className="text-sm font-bold">نمونه آموزشی بسته ORS</h3>
      <div className="max-w-36"><AtlasResultThumbnail path={orsBox.path}/></div>
      <p className="text-xs leading-6">منبع تصویر کم‌وضوح است؛ نوشته‌ها یا غلظت بسته قابل استناد نیستند.</p>
    </section>}
    {familyRows.length > 0 && <section className="space-y-2 border-t border-[var(--mano-border)] pt-3" aria-label="تصاویر نماینده خانواده" data-testid="family-representative-gallery">
      <h3 className="font-bold text-sm">تصاویر نماینده خانواده محصول</h3>
      <p className="text-xs leading-6">این تصاویر مستقل از پرونده دارویی هستند؛ حجم، غلظت یا فرمول ممکن است متفاوت باشد. از تصویر برای تعیین دوز، انتخاب فرآورده یا جایگزینی استفاده نکنید.</p>
      <div className={galleryGrid}>
        {visibleFamilyRows.map(photo => <FamilyRepresentativePhoto key={photo.productKey} photo={photo} atlasMode={atlasMode} compact={compact}/>)}
      </div>
      {atlasMode && <p className="text-xs leading-6" role="status" data-testid="atlas-family-reference-count">{visibleFamilyRows.length.toLocaleString('fa-IR')} از {familyRows.length.toLocaleString('fa-IR')} تصویر نماینده</p>}
      {visibleFamilyRows.length < familyRows.length && <button type="button" data-testid="atlas-more-family-references" className="mano-btn-outline min-h-[44px]" onClick={()=>setFamilyLimit(n=>n+12)}>نمایش تصاویر نماینده بیشتر</button>}
    </section>}
    {generalRows.length > 0 && <section className="space-y-2 border-t border-[var(--mano-border)] pt-3" aria-label="مراجع تصویری عمومی" data-testid="general-reference-gallery">
      <h3 className="font-bold text-sm">مراجع تصویری عمومی خانواده</h3>
      <p className="text-xs leading-6">این بخش صرفاً برای شناخت بسته‌بندی است و توصیه مصرف کودک یا تأیید بالینی نیست.</p>
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3">{generalRows.map(photo => <FamilyRepresentativePhoto key={photo.productKey} photo={photo}/>)}</div>
    </section>}
    {showTriamcinoloneRelatedForm && <section className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3" aria-label="مرجع هم‌شکل و هم‌غلظت برند دیگر" data-testid="triamcinolone-related-form-reference">
      <h3 className="font-bold text-sm">تریامسینولون استوناید — پماد موضعی ۰٫۱٪</h3>
      <p className="text-sm font-medium">تصویر نماینده: پماد تریلوتاپ سبحان دارو ۰٫۱٪، ۱۵ گرم</p>
      <div className="rounded-lg bg-white p-2"><img src={normalizedPackshotPath('/assets/images/related-form-references/007ca249f76315547d4d3e9e3a51e73928106838bbcb7b1dea0861ee40948f86.webp')} alt="بسته پماد تریلوتاپ سبحان دارو ۰٫۱٪، ۱۵ گرم" loading="lazy" decoding="async" className="h-36 w-full object-contain sm:h-44"/></div>
      <p className="text-xs leading-6">عکس واقعی پماد هم‌شکل و هم‌غلظت برند دیگر است؛ عکس دقیق ایران دارو یا تریمیزان بهوزان نیست و مجوز جایگزینی یا تعیین مصرف نیست.</p>
      <p className="text-xs leading-6">برندهای پماد (فقط نام): تریامسینولون ایران دارو، تریمیزان بهوزان.</p>
    </section>}
    {showAlfaminoRecall && <section className="space-y-2 rounded-xl border border-[var(--mano-border)] p-3" aria-label="شناسایی بسته مشمول بررسی فراخوان" data-testid="alfamino-recall-identification">
      <h3 className="font-bold text-sm">آلفامینو ۴۰۰ گرم — شناسایی بسته برای بررسی فراخوان</h3>
      <p className="text-xs leading-6 font-medium">برخی سری‌های ساخت مشمول فراخوان هستند. پیش از عرضه یا مصرف، شماره سری ساخت و اطلاعیه جاری را بررسی کنید؛ سری‌های فراخوان‌شده را مصرف یا عرضه نکنید. تصویر به معنی تأیید ایمنی یا موجودی نیست.</p>
      <div className="rounded-lg bg-white p-2"><img src={normalizedPackshotPath('/assets/images/recall-identification/98949203c53868c78513516335ceaef4c15f526a511d40ba7fd845f1d0cd92ae.png')} alt="نمای منطقه‌ای قوطی آلفامینو برای شناسایی بسته" loading="lazy" decoding="async" className="h-36 w-full object-contain sm:h-44"/></div>
      <p className="text-xs leading-6">تصویر رسمی منطقه‌ای سازنده؛ تطابق دقیق بسته بازار ایران و سری ساخت تأیید نشده است.</p>
      <a className="text-sm underline" href="https://www.nestle-mena.com/en/media/pressreleases/allpressreleases/voluntary-recall-notice-limited-infant-formula-batches" target="_blank" rel="noopener noreferrer">اطلاعیه فراخوان نستله و فهرست سری‌های ساخت</a>
      <a className="block text-sm underline" href="https://www.nestle.ir/fa/media/pressreleases/allpressreleases/%D8%A8%DB%8C%D8%A7%D9%86%DB%8C%D9%87-%D8%AC%D8%AF%DB%8C%D8%AF-%D8%B4%D8%B1%DA%A9%D8%AA-%D9%86%D8%B3%D8%AA%D9%84%D9%87-%D8%A7%DB%8C%D8%B1%D8%A7%D9%86-0" target="_blank" rel="noopener noreferrer">بیانیه فارسی نستله ایران</a>
    </section>}
    </>}
  </section>;
}

function PublicPackagePhoto({ photo, atlasMode, compact=false }: { photo: (typeof photos.entries)[number]; atlasMode?:boolean; compact?:boolean }) {
  const [failed, setFailed] = useState(false);
  const latest = correctedPackageVisualFor(photo.productKey) ?? photo;
  const displayPath = normalizedPackshotPath(latest.path, latest.sha256);
  return <figure className={"m-0 min-w-0 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-[var(--mano-ink)] "+(compact?"grid grid-cols-[96px_minmax(0,1fr)] items-start gap-3":"")} data-product-key={photo.productKey} data-photo-category={photo.category}>
    {failed ? <p role="status" className="flex aspect-square w-full items-center justify-center rounded-lg border border-[var(--mano-border)] p-2 text-center text-xs leading-5">تصویر در دسترس نیست</p> :
      <a href={displayPath} target="_blank" rel="noopener noreferrer" aria-label={'بزرگ‌نمایی ' + galleryTitle(photo) + ' (پنجره جدید)'} className="block aspect-square w-full overflow-hidden rounded-lg bg-white p-2 focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)]">
        <img src={displayPath} alt={galleryTitle(photo)} width={1600} height={1600} loading="lazy" decoding="async" onError={event=>{if(!recoverPackshotImage(event.currentTarget,latest.path,latest.sha256))setFailed(true);}} className="block h-full w-full object-contain object-center" />
      </a>}
    <figcaption className={(compact?"min-w-0":"mt-2")+" space-y-1 text-sm leading-6"}>
      <p className="break-words font-medium">{galleryTitle(photo)}</p><p className="text-xs text-[var(--mano-muted)]">{ATLAS_CATEGORIES[photo.category] ?? photo.category}</p><PackageIdentity photo={photo}/>
      {(photo.visualKind === 'reference_reconstruction' || isReconstructedPackshot(displayPath)) && packshotNotice(displayPath) && <p className="text-[var(--mano-muted)]">{packshotNotice(displayPath)}</p>}
      {photo.productKey === 'family:salbutamol-jaber-mdi-200' && <p className="text-[var(--mano-muted)]">اصالت تصویر و متن برچسب تأیید نشده است.</p>}
    </figcaption>
    {atlasMode&&<div className={compact?"col-span-full":""}><AtlasDetailLink productKey={photo.productKey}/></div>}
  </figure>;
}

function FamilyRepresentativePhoto({photo,atlasMode,compact=false}: {photo: FamilyRepresentative; atlasMode?:boolean; compact?:boolean}) {
  const [failed,setFailed] = useState(false);
  return <figure className={"m-0 min-w-0 rounded-xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3 text-[var(--mano-ink)] "+(compact?"grid grid-cols-[96px_minmax(0,1fr)] items-start gap-3":"")} data-representative-key={photo.productKey} data-photo-category={photo.category}>
    <figcaption className={"min-w-0 space-y-1 text-sm leading-6 "+(compact?"col-start-2 row-start-1":"")}>
      <p className="font-bold break-words">{galleryTitle(photo)}</p><p className="text-xs text-[var(--mano-muted)]">{ATLAS_CATEGORIES[photo.category] ?? photo.category}</p><PackageIdentity photo={photo}/>
      <p className="text-xs">{photo.displayScope === "general_reference" ? "این تصویر توصیهٔ مصرف برای کودک نیست." : "تصویر نماینده خانواده؛ عکس دقیق فرآورده نیست."}</p>
      <p className="text-xs font-medium break-words">بستهٔ مرجع: {publicPackshotCopy(photo.sourceName)}</p>
      {'imageOrigin' in photo && photo.imageOrigin === 'manufacturer_pack_render' && <p className="text-xs font-bold">طرح بسته‌بندی تولیدکننده؛ متن برچسب تأیید نشده است.</p>}
      {'imageOrigin' in photo && photo.imageOrigin === 'reference_artwork' && <p className="text-xs font-bold">طرح مرجع بسته؛ متن برچسب قابل استناد نیست.</p>}
      <p className="text-xs">{publicPackshotCopy(photo.limitation)}</p>
      {photo.category === 'medicine' && <p className="text-xs">تصویر فقط برای شناخت ظاهر بسته است؛ متن برچسب و دوز را از تصویر تعیین نکنید.</p>}
    </figcaption>
    {failed ? <p role="status" className={"flex aspect-square w-full items-center justify-center rounded-lg border border-[var(--mano-border)] p-2 text-center text-xs leading-5 "+(compact?"col-start-1 row-start-1":"mt-2")}>تصویر در دسترس نیست</p> : <a href={normalizedPackshotPath(photo.path,photo.sha256)} target="_blank" rel="noopener noreferrer" aria-label={'بزرگ‌نمایی تصویر نماینده ' + galleryTitle(photo) + ' (پنجره جدید)'} className={"block aspect-square w-full overflow-hidden rounded-lg bg-white p-2 focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)] "+(compact?"col-start-1 row-start-1":"mt-2")}><img src={normalizedPackshotPath(photo.path,photo.sha256)} alt={'نمای بسته مرجع: '+galleryTitle(photo)} loading="lazy" decoding="async" onError={event=>{if(!recoverPackshotImage(event.currentTarget,photo.path,photo.sha256))setFailed(true);}} className="block h-full w-full object-contain object-center"/></a>}
    <p className={"mt-1 text-xs leading-6 "+(compact?"col-span-full":"")}>متن برچسب و اطلاعات بالینی تأیید نشده‌اند.</p>
    {'otherBrandNames' in photo && Array.isArray(photo.otherBrandNames) && photo.otherBrandNames.length > 0 && <p className={"mt-1 text-xs leading-6 "+(compact?"col-span-full":"")}>{photo.productKey === 'family:cephalexin-dana-125' ? 'غلظت‌های ۱۲۵ و ۲۵۰ mg/5 mL؛ سایر برندها (فقط متن): ' : photo.productKey === 'family:pulmicort-cobel-neb-05' ? 'غلظت دیگر (فقط متن، نه عکس بسته): ' : 'برندهای دیگر این شکل دارویی (فقط نام، نه تصویر بسته): '}{photo.otherBrandNames.map(publicPackshotCopy).join('، ')}</p>}
    {atlasMode&&<div className={compact?"col-span-full":""}><AtlasDetailLink productKey={photo.productKey}/></div>}
  </figure>;
}

function PackageIdentity({ photo }: { photo: GalleryPhoto }) {
  const identity = identityByKey.get(photo.productKey);
  if (photo.category !== 'medicine' || !identity?.strength) return null;
  return <div className="rounded-lg border border-[var(--mano-border)] p-2 text-xs leading-6">
    <p className="text-[var(--mano-muted)]">غلظت فرآورده اصلی در کاتالوگ (برچسب تأیید نشده) </p>
    <p className="break-words text-base font-extrabold tabular-nums text-[var(--mano-primary)]" dir="auto">{identity.strength}</p><p className="break-words">{photo.name}</p>
    {identity.form && <p>{identity.form}</p>}
    <p>غلظت بسته خود را بررسی کنید؛ تصویر ممکن است نماینده باشد.</p>
  </div>;
}

function AtlasResultThumbnail({path, eager = false}:{path:string; eager?:boolean}) {
  const [failed,setFailed] = useState(false);
  return <div aria-hidden="true" className="flex aspect-square items-center justify-center rounded-lg border border-[var(--mano-border)] bg-white p-1">
    {failed ? <span className="text-center text-[11px] text-[var(--mano-ink)]">عکس باز نشد</span> : <img alt="" src={normalizedPackshotPath(path)} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={event=>{if(!recoverPackshotImage(event.currentTarget,path))setFailed(true);}} className="h-full w-full object-contain"/>}
  </div>;
}

function AtlasDetailLink({productKey}:{productKey:string}){
  if(!findActiveAtlasProduct(productKey))return null;
  return <><a data-atlas-product-link={productKey} className="mt-2 inline-flex min-h-[44px] items-center text-sm font-bold text-[var(--mano-primary)] underline" href={'#/product-atlas/'+encodeURIComponent(productKey)}>مشخصات و پرسش از داروساز</a><AtlasQuickCompare productKey={productKey}/></>;
}

