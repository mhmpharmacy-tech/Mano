import { useState } from 'react';
import raw from '../data/catalog-review/pediatric-products.json?raw';

type Product = { id: string; nameFa: string };
type Category = { id: string; titleFa: string; products: Product[] };
const catalog = JSON.parse(raw) as { status: string; categories: Category[] };

export function CatalogIntakeReview() {
  const [categoryId, setCategoryId] = useState(catalog.categories[0].id);
  const [query, setQuery] = useState('');
  const category = catalog.categories.find(c => c.id === categoryId) ?? catalog.categories[0];
  const items = category.products.filter(p => (p.nameFa + ' ' + p.id).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  if (catalog.status !== 'unverified_intake') return null;
  return (
    <details data-testid="catalog-intake-review" className="rounded-[20px] border border-amber-300 bg-white p-4 text-sm dark:bg-[#122226]">
      <summary className="cursor-pointer font-bold">کاتالوگ ورودی — در انتظار اعتبارسنجی</summary>
      <div className="mt-3 space-y-3">
        <p role="note">صرفاً فهرست بازبینی؛ نام و هویت فرآورده، دوز، تصویر و ادعاها هنوز تأیید نشده‌اند. برای انتخاب یا تجویز استفاده نشود.</p>
        <label className="block">دسته‌بندی
          <select className="mt-1 block w-full rounded-lg border p-2" value={categoryId} onChange={e => setCategoryId(e.target.value)}>
            {catalog.categories.map(c => <option key={c.id} value={c.id}>{c.titleFa} ({c.products.length})</option>)}
          </select>
        </label>
        <label className="block">جستجو در دسته
          <input className="mt-1 block w-full rounded-lg border p-2" value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        <p aria-live="polite">{items.length} مورد در انتظار بررسی</p>
        <ul className="divide-y divide-gray-200">{items.map(p => <li key={p.id} className="py-2">{p.nameFa}</li>)}</ul>
      </div>
    </details>
  );
}
