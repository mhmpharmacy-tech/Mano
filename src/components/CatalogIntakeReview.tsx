import { useEffect, useState } from 'react';
import { ApprovedPackagePhoto } from './ApprovedPackagePhoto.tsx';
import { CatalogCategoryIcon } from './CatalogCategoryIcon.tsx';
import raw from '../data/catalog-review/pediatric-products.json?raw';
import candidateRaw from '../data/catalog-review/photo-candidates.json?raw';
import { searchIntakeCatalog, type IntakeCategory } from '../domain/catalogIntakeReview.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

const catalog = JSON.parse(raw) as { schemaVersion: number; status: string; categories: IntakeCategory[] };
type PhotoCandidate = { category: string; id: string; sha256: string };
const candidateRegistry = JSON.parse(candidateRaw) as { schemaVersion: number; status: string; candidates: PhotoCandidate[] };
type ReviewStatus = 'unreviewed' | 'matched' | 'mismatch' | 'needs_review';
type PhotoReviewDecision = {
  status: ReviewStatus;
  nameConfirmed: boolean;
  detailConfirmed: boolean;
  note: string;
  reviewedAt: string | null;
};
type PhotoReviewDraft = Record<string, PhotoReviewDecision>;
const REVIEW_STORAGE_KEY = 'mano.catalog.photo-review.v2';
const emptyDecision: PhotoReviewDecision = {
  status: 'unreviewed', nameConfirmed: false, detailConfirmed: false, note: '', reviewedAt: null,
};

function isReviewDecision(value: unknown): value is PhotoReviewDecision {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return ['unreviewed', 'matched', 'mismatch', 'needs_review'].includes(String(item.status))
    && typeof item.nameConfirmed === 'boolean'
    && typeof item.detailConfirmed === 'boolean'
    && typeof item.note === 'string'
    && item.note.length <= 240
    && (item.reviewedAt === null || typeof item.reviewedAt === 'string');
}

function readReviewDraft(): PhotoReviewDraft {
  if (typeof window === 'undefined') return {};
  try {
    const rawDraft = window.localStorage.getItem(REVIEW_STORAGE_KEY);
    if (!rawDraft) return {};
    const parsed = JSON.parse(rawDraft) as { schemaVersion?: number; status?: string; decisions?: Record<string, unknown> };
    if (parsed.schemaVersion !== 1 || parsed.status !== 'draft_only' || !parsed.decisions || typeof parsed.decisions !== 'object') return {};
    return Object.fromEntries(Object.entries(parsed.decisions).filter((entry): entry is [string, PhotoReviewDecision] => isReviewDecision(entry[1])));
  } catch {
    return {};
  }
}

function PhotoDecisionControls({
  productId, decision, onChange,
}: {
  productId: string;
  decision: PhotoReviewDecision;
  onChange: (next: PhotoReviewDecision) => void;
}) {
  const update = (patch: Partial<PhotoReviewDecision>) => {
    const next = { ...decision, ...patch };
    if (decision.status === 'matched' && (patch.nameConfirmed === false || patch.detailConfirmed === false)) {
      next.status = 'needs_review';
      next.reviewedAt = new Date().toISOString();
    }
    onChange(next);
  };
  const setStatus = (status: Exclude<ReviewStatus, 'unreviewed'>) => {
    onChange({ ...decision, status, reviewedAt: new Date().toISOString() });
  };
  const statusLabel = decision.status === 'matched'
    ? 'تطبیق ظاهری ثبت شده'
    : decision.status === 'mismatch'
      ? 'تصویر نامنطبق'
      : decision.status === 'needs_review'
        ? 'نیازمند بررسی بیشتر'
        : 'هنوز بررسی نشده';

  return (
    <div className="space-y-2 rounded-[12px] border border-[#E5E0D5] bg-[#FBF9F4]/70 p-3 dark:border-[#264148] dark:bg-[#192F34]/70" data-testid={'photo-review-controls-' + productId}>
      <p className="text-[11px] font-bold text-[#476260] dark:text-[#A4BEB9]">بازبینی ظاهری — فقط با مشاهده برچسب محصول</p>
      <label className="flex min-h-[36px] items-center gap-2 text-xs leading-5">
        <input type="checkbox" checked={decision.nameConfirmed} onChange={e => update({ nameConfirmed: e.target.checked })} data-testid={'photo-review-check-name-' + productId} className="h-4 w-4 accent-[#0F5C58]" />
        نام محصول و برند روی تصویر با رکورد مطابقت دارد
      </label>
      <label className="flex min-h-[36px] items-center gap-2 text-xs leading-5">
        <input type="checkbox" checked={decision.detailConfirmed} onChange={e => update({ detailConfirmed: e.target.checked })} data-testid={'photo-review-check-detail-' + productId} className="h-4 w-4 accent-[#0F5C58]" />
        شکل، غلظت یا مشخصه تعیین‌کننده فرآورده قابل تطبیق است
      </label>
      <label className="block text-xs font-semibold">
        یادداشت بازبین (اختیاری)
        <textarea value={decision.note} maxLength={240} rows={2} onChange={e => update({ note: e.target.value })} data-testid={'photo-review-note-' + productId} placeholder="مثلاً غلظت روی تصویر خوانا نیست" className="mt-1 block w-full resize-y rounded-[10px] border border-[#E5E0D5] bg-white p-2 text-xs font-normal dark:border-[#264148] dark:bg-[#122226]" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!decision.nameConfirmed || !decision.detailConfirmed} onClick={() => setStatus('matched')} data-testid={'photo-review-match-' + productId} className="min-h-[40px] rounded-[10px] border border-[#BCE2DC] bg-[#E1F3F0] px-3 text-xs font-bold text-[#0F5C58] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#265553] dark:bg-[#143232] dark:text-[#66DFD1]">ثبت تطبیق ظاهری</button>
        <button type="button" onClick={() => setStatus('mismatch')} data-testid={'photo-review-mismatch-' + productId} className="min-h-[40px] rounded-[10px] border border-[#F2C9BE] bg-[#FCECE7] px-3 text-xs font-bold text-[#B84231] dark:border-[#6B3934] dark:bg-[#3A201E] dark:text-[#F49586]">عدم تطبیق</button>
        <button type="button" onClick={() => setStatus('needs_review')} data-testid={'photo-review-needs-review-' + productId} className="min-h-[40px] rounded-[10px] border border-[#EAD19E] bg-[#FBF1DC] px-3 text-xs font-bold text-[#74450A] dark:border-[#5C4624] dark:bg-[#332714] dark:text-[#F0C674]">نیاز به بررسی</button>
      </div>
      <p role="status" data-testid={'photo-review-status-' + productId} className="text-[11px] font-bold text-[#476260] dark:text-[#A4BEB9]">{statusLabel}</p>
      {decision.status === 'matched' && <p className="text-[11px] leading-5 text-[#74450A] dark:text-[#F0C674]">این فقط تطبیق ظاهریِ ثبت‌شده است؛ تأیید نهایی محصول یا مجوز انتشار نیست.</p>}
    </div>
  );
}

export function CatalogIntakeReview() {
  const [categoryId, setCategoryId] = useState('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(20);
  const [decisions, setDecisions] = useState<PhotoReviewDraft>(readReviewDraft);
  const category = catalog.categories.find(c => c.id === categoryId);
  const items = searchIntakeCatalog(catalog.categories, categoryId, query);
  const totalProducts = catalog.categories.reduce((count, item) => count + item.products.length, 0);
  const total = category ? category.products.length : totalProducts;
  const selectCategory = (id: string) => { setCategoryId(id); setVisibleCount(20); };
  const candidates = candidateRegistry.schemaVersion === 1 && candidateRegistry.status === 'visual_review_only' ? candidateRegistry.candidates : [];
  const candidateByKey = new Map(candidates.map(candidate => [candidate.category + '/' + candidate.id, candidate]));
  const currentDecisions = candidates.map(candidate => decisions[candidate.category + '/' + candidate.id + '/' + candidate.sha256] ?? emptyDecision);
  const reviewedCount = currentDecisions.filter(decision => decision.status !== 'unreviewed').length;
  const matchedCount = currentDecisions.filter(decision => decision.status === 'matched').length;
  const mismatchCount = currentDecisions.filter(decision => decision.status === 'mismatch').length;
  const needsReviewCount = currentDecisions.filter(decision => decision.status === 'needs_review').length;
  const hasDraft = currentDecisions.some(decision => decision.status !== 'unreviewed' || decision.nameConfirmed || decision.detailConfirmed || decision.note.trim().length > 0);

  useEffect(() => {
    try {
      window.localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify({ schemaVersion: 1, status: 'draft_only', decisions }));
    } catch {
      // The export remains available even when local browser storage is unavailable.
    }
  }, [decisions]);

  const updateDecision = (key: string, next: PhotoReviewDecision) => {
    setDecisions(previous => ({ ...previous, [key]: next }));
  };

  const exportReviewDraft = () => {
    const report = {
      schemaVersion: 1,
      status: 'visual_review_draft_only',
      approvedForProduction: false,
      createdAt: new Date().toISOString(),
      reviewedCount,
      matchedCount,
      mismatchCount,
      needsReviewCount,
      decisions: candidates.map(candidate => {
        const key = candidate.category + '/' + candidate.id + '/' + candidate.sha256;
        const product = catalog.categories.find(item => item.id === candidate.category)?.products.find(item => item.id === candidate.id);
        const decision = decisions[key] ?? emptyDecision;
        return {
          category: candidate.category,
          productId: candidate.id,
          productNameFa: product?.nameFa ?? null,
          imageSha256: candidate.sha256,
          status: decision.status,
          checks: { nameAndBrand: decision.nameConfirmed, formOrStrength: decision.detailConfirmed },
          note: decision.note,
          reviewedAt: decision.reviewedAt,
        };
      }),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mano-package-photo-review-draft.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (catalog.schemaVersion !== 1 || catalog.status !== 'unverified_intake') return null;

  return (
    <details dir="rtl" data-testid="catalog-intake-review" className="rounded-[20px] border border-[#E5E0D5] bg-white p-4 shadow-xs text-[#122B2A] dark:border-[#264148] dark:bg-[#122226] dark:text-[#F6F4EE]">
      <summary className="font-display-fa min-h-[44px] cursor-pointer text-sm font-extrabold">کاتالوگ محصولات کودک — بازبینی</summary>
      <div className="mt-3 space-y-4">
        <div className="rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] p-3 text-xs leading-6 text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]">
          <p className="font-bold text-[#122B2A] dark:text-[#F6F4EE]">
            {toPersianDigits(totalProducts)} محصول در {toPersianDigits(catalog.categories.length)} دسته مستقل
          </p>
          <p role="note">فقط برای بازبینی؛ نام و هویت فرآورده، دوز، تصویر و ادعاها هنوز تأیید نشده‌اند. برای انتخاب یا تجویز استفاده نشود.</p>
          <p>تصاویر دارای برچسب در حال بازبینی، صرفاً برای تطبیق بسته‌بندی هستند و تأیید نهایی ندارند.</p>
        </div>
        {candidates.length > 0 && (
          <section data-testid="photo-review-progress" className="space-y-2 rounded-[14px] border border-[#BCE2DC] bg-[#F1F7F5] p-3 dark:border-[#265553] dark:bg-[#143232]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-[#122B2A] dark:text-[#F6F4EE]">ثبت بازبینی انسانی تصاویر</h3>
              <button type="button" disabled={!hasDraft} onClick={exportReviewDraft} data-testid="photo-review-export" className="min-h-[40px] rounded-[10px] bg-[#0F5C58] px-3 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#66DFD1] dark:text-[#0B1618]">خروجی پیش‌نویس بازبینی</button>
            </div>
            <p className="text-xs leading-5 text-[#476260] dark:text-[#A4BEB9]">تصمیم‌ها فقط در همین مرورگر ذخیره می‌شوند. خروجی زیر پیش‌نویس بازبینی است؛ فایل تأیید تصاویر تغییر نمی‌کند و هیچ تصویری منتشر نمی‌شود.</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-[#476260] dark:text-[#A4BEB9]">
              <span data-testid="photo-review-reviewed-count">بررسی‌شده: {toPersianDigits(reviewedCount)} از {toPersianDigits(candidates.length)}</span>
              <span>تطبیق ظاهری: {toPersianDigits(matchedCount)}</span>
              <span>نامنطبق: {toPersianDigits(mismatchCount)}</span>
              <span>نیازمند بررسی: {toPersianDigits(needsReviewCount)}</span>
            </div>
            <p className="text-[11px] leading-5 text-[#74450A] dark:text-[#F0C674]">تطبیق ظاهری به‌تنهایی تأیید اصالت، IRC/TTAC، ترکیب، غلظت یا مجوز انتشار محسوب نمی‌شود.</p>
          </section>
        )}
        <div className="space-y-2" role="group" aria-label="دسته‌بندی محصولات کودک">
          <h3 className="font-display-fa text-xs font-extrabold">دسته‌بندی محصولات</h3>
          <button type="button" aria-pressed={categoryId === 'all'} data-testid="intake-category-all" onClick={() => selectCategory('all')}
            className="min-h-[44px] w-full rounded-[12px] border border-[#E5E0D5] px-3 py-2 text-start text-xs font-bold aria-pressed:border-[#0F5C58] aria-pressed:bg-[#E1F3F0] dark:border-[#264148] dark:aria-pressed:border-[#66DFD1] dark:aria-pressed:bg-[#192F34]">همه دسته‌ها ({toPersianDigits(97)})</button>
          <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-3">
            {catalog.categories.map(c => (
              <button key={c.id} type="button" aria-pressed={c.id === categoryId}
                data-testid={'intake-category-' + c.id}
                onClick={() => selectCategory(c.id)}
                className={'flex min-h-[56px] min-w-0 items-center gap-[8px] rounded-[12px] border px-[10px] py-[8px] text-start text-xs leading-5 font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C58] dark:focus-visible:outline-[#66DFD1] ' + (c.id === categoryId ? 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#192F34] dark:text-[#66DFD1]' : 'border-[#E5E0D5] bg-white text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]')}>
                <CatalogCategoryIcon categoryId={c.id} />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <span className="block">{c.titleFa}</span>
                  <span className="block font-normal">{toPersianDigits(c.products.length)} محصول</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <label className="block text-xs font-bold">جستجو در {category?.titleFa ?? 'همه محصولات'}
          <input type="search" className="mt-2 block min-h-[44px] w-full rounded-[14px] border border-[#E5E0D5] bg-white px-3 text-sm font-normal dark:border-[#264148] dark:bg-[#192F34]" value={query} onChange={e => { setQuery(e.target.value); setVisibleCount(20); }} placeholder="نام محصول فارسی یا انگلیسی" data-testid="intake-search" />
        </label>
        {(query || category) && <button type="button" data-testid="intake-reset" className="min-h-[44px] rounded-[12px] px-3 text-xs font-bold text-[#0F5C58] dark:text-[#66DFD1]" onClick={() => { setQuery(''); selectCategory('all'); }}>پاک کردن جستجو و فیلتر</button>}
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display-fa text-sm font-extrabold">{category?.titleFa ?? 'همه محصولات'}</h3>
          <p aria-live="polite" className="text-xs text-[#476260] dark:text-[#A4BEB9]">{toPersianDigits(items.length)} از {toPersianDigits(total)}</p>
        </div>
        {items.length === 0 ? <p className="text-xs text-[#476260] dark:text-[#A4BEB9]">محصولی با این جستجو یافت نشد.</p> : (
          <><ul className="divide-y divide-[#E5E0D5] rounded-[14px] border border-[#E5E0D5] dark:divide-[#264148] dark:border-[#264148]">
            {items.slice(0, visibleCount).map(p => {
              const candidateLookupKey = p.categoryId + '/' + p.id;
              const candidate = candidateByKey.get(candidateLookupKey);
              const key = candidate ? candidateLookupKey + '/' + candidate.sha256 : candidateLookupKey;
              const decision = decisions[key] ?? emptyDecision;
              return (
                <li key={p.id} className="space-y-3 px-3 py-3 text-xs font-semibold leading-6" data-testid={'intake-product-' + p.id}>
                  <div className="flex items-center gap-3">
                    <ApprovedPackagePhoto category={p.categoryId} productId={p.id} name={p.nameFa} />
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{p.nameFa}<span className="mt-1 block font-normal text-[#476260] dark:text-[#A4BEB9]">{p.categoryTitleFa}</span></span>
                  </div>
                  {candidate && (
                    <PhotoDecisionControls
                      productId={p.id}
                      decision={decision}
                      onChange={next => updateDecision(key, next)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
          {visibleCount < items.length && <button type="button" data-testid="intake-more" className="min-h-[44px] w-full rounded-[12px] border border-[#E5E0D5] px-3 text-xs font-bold dark:border-[#264148]" onClick={() => setVisibleCount(n => n + 20)}>نمایش محصولات بیشتر ({toPersianDigits(Math.min(visibleCount, items.length))} از {toPersianDigits(items.length)})</button>}
          </>
        )}
      </div>
    </details>
  );
}
