import { ATLAS_CATEGORIES, ATLAS_CATEGORY_SHELVES } from '../domain/atlasBrowseTaxonomy.ts';

type Props = {
  selected: string;
  counts: Map<string, number>;
  previews: Map<string, string>;
  onSelect: (category: string) => void;
};

// Category previews are existing catalog references, never generated package labels.
export function AtlasCategoryBrowser({ selected, counts, previews, onSelect }: Props) {
  const shelf = ATLAS_CATEGORY_SHELVES.find(item => item.categories.includes(selected))
    ?? ATLAS_CATEGORY_SHELVES[0];
  return (
    <section dir="rtl" aria-label="مرور تصویری دسته‌ها" data-testid="atlas-quick-categories" className="space-y-3 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[var(--mano-ink)]">دسته‌بندی تصویری</h2>
        <button type="button" aria-pressed={!selected} onClick={() => onSelect('')} className="mano-btn-outline min-h-[44px] aria-pressed:ring-2 aria-pressed:ring-[var(--mano-primary)]">همه محصولات</button>
      </div>
      <div role="group" aria-label="گروه‌های اصلی" className="flex flex-wrap gap-2">
        {ATLAS_CATEGORY_SHELVES.map(item => (
          <button key={item.id} type="button" aria-pressed={shelf.id === item.id}
            onClick={() => {
              if (item.categories.includes(selected)) return;
              const first = item.categories.find(id => (counts.get(id) ?? 0) > 0);
              onSelect(first ?? item.categories[0]);
            }}
            className="min-h-[44px] rounded-xl border border-[var(--mano-border)] px-3 text-sm font-bold text-[var(--mano-ink)] aria-pressed:border-[var(--mano-primary)] aria-pressed:bg-[var(--mano-primary-soft)] focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)]">
            <span className="orbit-symbol" aria-hidden="true">{({"medicine-supplements":"💊","feeding-growth":"🍼","skin-hygiene":"🧼","care-devices":"🌡️","cough-colic":"🫁"} as Record<string,string>)[item.id]}</span>
            <span className="text-start">{item.label}
              <small aria-hidden="true" className="block font-normal text-[var(--mano-muted)]">{item.examples}</small>
            </span>
          </button>
        ))}
      </div>
      <div role="group" aria-label={shelf.label} className="grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 lg:grid-cols-4">
        {shelf.categories.map(id => (
          <button key={id} type="button" aria-pressed={selected === id} onClick={() => onSelect(id)}
            className="min-w-0 rounded-xl border border-[var(--mano-border)] p-2 text-start text-[var(--mano-ink)] aria-pressed:border-[var(--mano-primary)] aria-pressed:bg-[var(--mano-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]">
            <span className="mb-1 flex h-16 items-center justify-center overflow-hidden rounded-lg bg-white">
              {previews.has(id) ? <img src={previews.get(id)} alt="" loading="eager" decoding="async" className="h-full w-full object-contain" /> :
                <svg viewBox="0 0 48 48" className="h-9 w-9 text-[var(--mano-primary)]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="7" y="9" width="15" height="13" rx="3"/><rect x="26" y="9" width="15" height="13" rx="3"/><rect x="7" y="26" width="15" height="13" rx="3"/><rect x="26" y="26" width="15" height="13" rx="3"/>
                </svg>}
            </span>
            <span className="block break-words text-sm font-bold">{ATLAS_CATEGORIES[id]}</span>
            <span className="block text-xs text-[var(--mano-muted)]">{(counts.get(id) ?? 0).toLocaleString('fa-IR')} محصول</span>
          </button>
        ))}
      </div>
      <p className="text-xs leading-6 text-[var(--mano-muted)]">تصاویر نمونه برای مرور دسته‌ها هستند. مشخصات بسته انتخابی را در صفحه محصول بررسی کنید.</p>
    </section>
  );
}
