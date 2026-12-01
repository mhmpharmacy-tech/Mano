import { useState } from 'react';
import { ApprovedPackagePhoto } from './ApprovedPackagePhoto.tsx';
import { CatalogCategoryIcon } from './CatalogCategoryIcon.tsx';
import raw from '../data/catalog-review/pediatric-products.json?raw';
import { filterIntakeProducts, type IntakeProduct } from '../domain/catalogIntakeReview.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

type Category = { id: string; titleFa: string; products: IntakeProduct[] };
const catalog = JSON.parse(raw) as { schemaVersion: number; status: string; categories: Category[] };

export function CatalogIntakeReview() {
  const [categoryId, setCategoryId] = useState(catalog.categories[0].id);
  const [query, setQuery] = useState('');
  const category = catalog.categories.find(c => c.id === categoryId) ?? catalog.categories[0];
  const items = filterIntakeProducts(category.products, query);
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {catalog.categories.map(c => (
              <button key={c.id} type="button" aria-pressed={c.id === category.id}
                data-testid={`intake-category-${c.id}`}
                onClick={() => { setCategoryId(c.id); setQuery(''); }}
                className={`flex min-h-[56px] min-w-0 items-center gap-[8px] rounded-[12px] border px-[10px] py-[8px] text-start text-xs leading-5 font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C58] dark:focus-visible:outline-[#66DFD1] ${c.id === category.id ? 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#192F34] dark:text-[#66DFD1]' : 'border-[#E5E0D5] bg-white text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'}`}>
                <CatalogCategoryIcon categoryId={c.id} />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <span className="block">{c.titleFa}</span>
                  <span className="block font-normal">{toPersianDigits(c.products.length)} محصول</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        <label className="block text-xs font-bold">جستجو در {category.titleFa}
          <input className="mt-2 block min-h-[44px] w-full rounded-[14px] border border-[#E5E0D5] bg-white px-3 text-sm font-normal dark:border-[#264148] dark:bg-[#192F34]" value={query} onChange={e => setQuery(e.target.value)} placeholder="نام محصول" data-testid="intake-search" />
        </label>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display-fa text-sm font-extrabold">{category.titleFa}</h3>
          <p aria-live="polite" className="text-xs text-[#476260] dark:text-[#A4BEB9]">{toPersianDigits(items.length)} از {toPersianDigits(category.products.length)}</p>
        </div>
        {items.length === 0 ? <p className="text-xs text-[#476260] dark:text-[#A4BEB9]">محصولی با این جستجو یافت نشد.</p> : (
          <ul className="divide-y divide-[#E5E0D5] rounded-[14px] border border-[#E5E0D5] dark:divide-[#264148] dark:border-[#264148]">
            {items.map(p => <li key={p.id} className="flex items-center gap-3 px-3 py-3 text-xs font-semibold leading-6" data-testid={`intake-product-${p.id}`}>
              <ApprovedPackagePhoto category={category.id} productId={p.id} name={p.nameFa} />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{p.nameFa}</span>
            </li>)}
          </ul>
        )}
      </div>
    </details>
  );
}
