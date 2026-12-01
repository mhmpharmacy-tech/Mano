import { useState } from 'react';
import { ApprovedPackagePhoto } from './ApprovedPackagePhoto.tsx';
import { CatalogCategoryIcon } from './CatalogCategoryIcon.tsx';
import raw from '../data/catalog-review/pediatric-products.json?raw';
import { searchIntakeCatalog, type IntakeCategory } from '../domain/catalogIntakeReview.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

const catalog = JSON.parse(raw) as { schemaVersion: number; status: string; categories: IntakeCategory[] };

export function CatalogIntakeReview() {
  const [categoryId, setCategoryId] = useState('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(20);
  const category = catalog.categories.find(c => c.id === categoryId);
  const items = searchIntakeCatalog(catalog.categories, categoryId, query);
  const total = category ? category.products.length : 97;
  const selectCategory = (id: string) => { setCategoryId(id); setVisibleCount(20); };
  if (catalog.schemaVersion !== 1 || catalog.status !== 'unverified_intake') return null;
  return (
    <details dir="rtl" data-testid="catalog-intake-review" className="rounded-[20px] border border-[#E5E0D5] bg-white p-4 shadow-xs text-[#122B2A] dark:border-[#264148] dark:bg-[#122226] dark:text-[#F6F4EE]">
      <summary className="font-display-fa min-h-[44px] cursor-pointer text-sm font-extrabold">کاتالوگ محصولات کودک — بازبینی</summary>
      <div className="mt-3 space-y-4">
        <div className="rounded-[14px] border border-[#E5E0D5] bg-[#FBF9F4] p-3 text-xs leading-6 text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]">
          <p className="font-bold text-[#122B2A] dark:text-[#F6F4EE]">{toPersianDigits(97)} محصول در {toPersianDigits(10)} دسته مستقل</p>
          <p role="note">فقط برای بازبینی؛ نام و هویت فرآورده، دوز، تصویر و ادعاها هنوز تأیید نشده‌اند. برای انتخاب یا تجویز استفاده نشود.</p>
          <p>تصاویر دارای برچسب در حال بازبینی، صرفاً برای تطبیق بسته‌بندی هستند و تأیید نهایی ندارند.</p>
        </div>
        <div className="space-y-2" role="group" aria-label="دسته‌بندی محصولات کودک">
          <h3 className="font-display-fa text-xs font-extrabold">دسته‌بندی محصولات</h3>
          <button type="button" aria-pressed={categoryId === 'all'} data-testid="intake-category-all" onClick={() => selectCategory('all')}
            className="min-h-[44px] w-full rounded-[12px] border border-[#E5E0D5] px-3 py-2 text-start text-xs font-bold aria-pressed:border-[#0F5C58] aria-pressed:bg-[#E1F3F0] dark:border-[#264148] dark:aria-pressed:border-[#66DFD1] dark:aria-pressed:bg-[#192F34]">همه دسته‌ها ({toPersianDigits(97)})</button>
          <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-3">
            {catalog.categories.map(c => (
              <button key={c.id} type="button" aria-pressed={c.id === categoryId}
                data-testid={`intake-category-${c.id}`}
                onClick={() => selectCategory(c.id)}
                className={`flex min-h-[56px] min-w-0 items-center gap-[8px] rounded-[12px] border px-[10px] py-[8px] text-start text-xs leading-5 font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C58] dark:focus-visible:outline-[#66DFD1] ${c.id === categoryId ? 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#192F34] dark:text-[#66DFD1]' : 'border-[#E5E0D5] bg-white text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'}`}>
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
            {items.slice(0, visibleCount).map(p => <li key={p.id} className="flex items-center gap-3 px-3 py-3 text-xs font-semibold leading-6" data-testid={`intake-product-${p.id}`}>
              <ApprovedPackagePhoto category={p.categoryId} productId={p.id} name={p.nameFa} />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{p.nameFa}<span className="mt-1 block font-normal text-[#476260] dark:text-[#A4BEB9]">{p.categoryTitleFa}</span></span>
            </li>)}
          </ul>
          {visibleCount < items.length && <button type="button" data-testid="intake-more" className="min-h-[44px] w-full rounded-[12px] border border-[#E5E0D5] px-3 text-xs font-bold dark:border-[#264148]" onClick={() => setVisibleCount(n => n + 20)}>نمایش محصولات بیشتر ({toPersianDigits(Math.min(visibleCount, items.length))} از {toPersianDigits(items.length)})</button>}
          </> 
        )}
      </div>
    </details>
  );
}
