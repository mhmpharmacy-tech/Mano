import { useState } from 'react';
import raw from '../data/catalog-review/pediatric-products.json?raw';
import {
  classifyIntakeFormula,
  filterIntakeProducts,
  FORMULA_SUB_FILTERS,
  type FormulaSubFilter,
  type IntakeProduct,
} from '../domain/catalogIntakeReview.ts';
import {
  formulaSubFilterFromAgeMonths,
  formatChildAgeLabelFa,
} from '../domain/supplementAgeContext.ts';
import { toPersianDigits } from '../domain/persianNormalizer.ts';

type Category = { id: string; titleFa: string; products: IntakeProduct[] };
const catalog = JSON.parse(raw) as { schemaVersion: number; status: string; categories: Category[] };

export function CatalogIntakeReview({
  childAgeMonths = null,
  childAliasFa = '',
}: {
  childAgeMonths?: number | null;
  childAliasFa?: string;
} = {}) {
  const [categoryId, setCategoryId] = useState(catalog.categories[0].id);
  const [query, setQuery] = useState('');
  const [formulaFilter, setFormulaFilter] = useState<FormulaSubFilter>('ALL');
  const category = catalog.categories.find((c) => c.id === categoryId) ?? catalog.categories[0];
  const isFormulaCategory = category.id === 'infant_formula';
  const activeFormulaFilter: FormulaSubFilter = isFormulaCategory ? formulaFilter : 'ALL';
  const recommendedFormulaFilter = formulaSubFilterFromAgeMonths(childAgeMonths);
  const items = filterIntakeProducts(category.products, query, activeFormulaFilter);
  const totalProducts = catalog.categories.reduce((acc, c) => acc + c.products.length, 0);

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
        </div>

        <div className="space-y-2" role="group" aria-label="دسته‌بندی محصولات کودک">
          <h3 className="font-display-fa text-xs font-extrabold">دسته‌بندی محصولات</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {catalog.categories.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={c.id === category.id}
                data-testid={`intake-category-${c.id}`}
                onClick={() => {
                  setCategoryId(c.id);
                  setQuery('');
                  setFormulaFilter('ALL');
                }}
                className={`min-h-[48px] rounded-[12px] border px-2.5 py-2 text-start text-xs leading-5 font-bold ${
                  c.id === category.id
                    ? 'border-[#0F5C58] bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1] dark:bg-[#192F34] dark:text-[#66DFD1]'
                    : 'border-[#E5E0D5] bg-white text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
                }`}
              >
                <span className="block">{c.titleFa}</span>
                <span className="block font-normal">{toPersianDigits(c.products.length)} محصول</span>
              </button>
            ))}
          </div>
        </div>

        {isFormulaCategory ? (
          <div className="space-y-2" role="group" aria-label="تفکیک شیرخشک بر اساس سن و کاربرد بالینی">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display-fa text-xs font-extrabold text-[#0F5C58] dark:text-[#66DFD1]">
                تفکیک سنی و کاربرد بالینی شیرخشک (جهت بازبینی)
              </h3>
              {recommendedFormulaFilter ? (
                <button
                  type="button"
                  data-testid="intake-formula-match-child-btn"
                  onClick={() => setFormulaFilter(activeFormulaFilter === recommendedFormulaFilter ? 'ALL' : recommendedFormulaFilter)}
                  className={`min-h-[36px] rounded-full border px-3 py-1 text-[11px] font-extrabold transition-colors ${
                    activeFormulaFilter === recommendedFormulaFilter
                      ? 'border-[#0F5C58] bg-[#0F5C58] text-white dark:border-[#66DFD1] dark:bg-[#66DFD1] dark:text-[#0B1618]'
                      : 'border-[#0F5C58]/40 bg-[#E1F3F0] text-[#0F5C58] dark:border-[#66DFD1]/40 dark:bg-[#192F34] dark:text-[#66DFD1]'
                  }`}
                >
                  متناسب با سن {childAliasFa || 'کودک'} ({formatChildAgeLabelFa(childAgeMonths)})
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {FORMULA_SUB_FILTERS.map((opt) => {
                const count =
                  opt.id === 'ALL'
                    ? category.products.length
                    : filterIntakeProducts(category.products, '', opt.id).length;
                const active = activeFormulaFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`intake-formula-filter-${opt.id}`}
                    onClick={() => setFormulaFilter(opt.id)}
                    className={`min-h-[40px] rounded-[12px] border px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'border-[#945B10] bg-[#FBF1DC] text-[#74450A] dark:border-[#F0C674] dark:bg-[#332714] dark:text-[#F0C674]'
                        : 'border-[#E5E0D5] bg-[#FBF9F4] text-[#476260] dark:border-[#264148] dark:bg-[#192F34] dark:text-[#A4BEB9]'
                    }`}
                  >
                    {opt.labelFa} ({toPersianDigits(count)})
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <label className="block text-xs font-bold">
          جستجو در {category.titleFa}
          <input
            className="mt-2 block min-h-[44px] w-full rounded-[14px] border border-[#E5E0D5] bg-white px-3 text-sm font-normal dark:border-[#264148] dark:bg-[#192F34]"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="نام محصول"
            data-testid="intake-search"
          />
        </label>

        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display-fa text-sm font-extrabold">{category.titleFa}</h3>
          <p aria-live="polite" className="text-xs text-[#476260] dark:text-[#A4BEB9]">
            {toPersianDigits(items.length)} از {toPersianDigits(category.products.length)}
          </p>
        </div>

        {items.length === 0 ? (
          <p className="text-xs text-[#476260] dark:text-[#A4BEB9]">محصولی با این جستجو یافت نشد.</p>
        ) : (
          <ul className="divide-y divide-[#E5E0D5] rounded-[14px] border border-[#E5E0D5] dark:divide-[#264148] dark:border-[#264148]">
            {items.map((p) => {
              const badge = isFormulaCategory ? classifyIntakeFormula(p).badgeFa : null;
              return (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-xs font-semibold leading-6"
                  data-testid={`intake-product-${p.id}`}
                >
                  <span>{p.nameFa}</span>
                  {badge ? (
                    <span className="rounded-full bg-[#FBF1DC] px-2.5 py-0.5 text-[11px] font-bold text-[#74450A] dark:bg-[#332714] dark:text-[#F0C674]">
                      {badge}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </details>
  );
}
