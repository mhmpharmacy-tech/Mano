import { useState } from 'react';
import { Droplets, Milk, Pill, Thermometer, Wind } from 'lucide-react';
import { ATLAS_CATEGORIES, ATLAS_CATEGORY_SHELVES, atlasShelfForScope, atlasShelfToken } from '../domain/atlasBrowseTaxonomy.ts';

const shelfIcons: Record<string, typeof Pill> = {
  'medicine-supplements': Pill,
  'feeding-growth': Milk,
  'skin-hygiene': Droplets,
  'care-devices': Thermometer,
  'cough-colic': Wind,
};

type Props = {
  selected: string;
  counts: Map<string, number>;
  mappedCounts: Map<string, number>;
  previews: Map<string, string>;
  onSelect: (category: string) => void;
};

function CategoryPreview({ path }: { path?: string }) {
  const [failed, setFailed] = useState(false);
  return <span className="atlas-category-preview mb-1 flex items-center justify-center overflow-hidden rounded-lg bg-white">
    {path && !failed ? <img src={path} alt="" loading="lazy" decoding="async" width={1600} height={1600}
      onError={() => setFailed(true)} className="h-full w-full object-contain"/> :
      <span className="px-1 text-center text-xs text-[var(--mano-muted)]">نمونه تصویری موجود نیست</span>}
  </span>;
}

// The default shelf is a preview only, not a selected filter.
export function AtlasCategoryBrowser({ selected, counts, mappedCounts, previews, onSelect }: Props) {
  const activeShelf = atlasShelfForScope(selected);
  const shelf = activeShelf ?? ATLAS_CATEGORY_SHELVES[0];
  return (
    <section dir="rtl" aria-label="مرور تصویری دسته‌ها" data-testid="atlas-quick-categories" className="space-y-3 rounded-2xl border border-[var(--mano-border)] bg-[var(--mano-surface)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[var(--mano-ink)]">دسته‌بندی تصویری</h2>
        <button type="button" aria-pressed={!selected} onClick={() => onSelect('')} className="mano-btn-outline min-h-[44px] aria-pressed:ring-2 aria-pressed:ring-[var(--mano-primary)]">همه محصولات</button>
      </div>
      <div role="group" aria-label="گروه‌های اصلی" className="flex flex-wrap gap-2">
        {ATLAS_CATEGORY_SHELVES.map(item => {
          const Icon = shelfIcons[item.id];
          return <button key={item.id} type="button" aria-pressed={activeShelf?.id === item.id}
            onClick={() => onSelect(atlasShelfToken(item.id))}
            className="atlas-shelf-button min-h-[44px] rounded-xl border border-[var(--mano-border)] px-3 text-sm font-bold text-[var(--mano-ink)] aria-pressed:border-[var(--mano-primary)] aria-pressed:bg-[var(--mano-primary-soft)] focus-visible:outline-2 focus-visible:outline-[var(--mano-primary)]">
            <span className="orbit-symbol text-[var(--mano-primary)]" aria-hidden="true">{Icon && <Icon size={20}/>}</span>
            <span className="text-start">{item.label}
              <small aria-hidden="true" className="block font-normal text-[var(--mano-muted)]">{item.examples}</small>
            </span>
          </button>;
        })}
      </div>
      <div role="group" aria-label={shelf.label} className="atlas-leaf-grid grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 lg:grid-cols-4">
        {shelf.categories.map(id => (
          <button key={id} type="button" data-atlas-leaf={id} aria-pressed={selected === id} onClick={() => onSelect(id)}
            className="atlas-leaf-button min-w-0 min-h-[44px] rounded-xl border border-[var(--mano-border)] p-2 text-start text-[var(--mano-ink)] aria-pressed:border-[var(--mano-primary)] aria-pressed:bg-[var(--mano-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mano-primary)]">
            <CategoryPreview key={previews.get(id) ?? id} path={previews.get(id)}/>
            <span className="block break-words text-sm font-bold">{ATLAS_CATEGORIES[id]}</span>
            <span className="block text-xs text-[var(--mano-muted)]">{(counts.get(id) ?? 0).toLocaleString('fa-IR')} محصول</span>
            <span className="block text-xs text-[var(--mano-muted)]">{(mappedCounts.get(id) ?? 0).toLocaleString('fa-IR')} دارای مرجع تصویری</span>
          </button>
        ))}
      </div>
      <p className="text-xs leading-6 text-[var(--mano-muted)]">تعداد محصولات و محصولات دارای مرجع جداگانه است؛ وجود مرجع به معنی عکس دقیق بسته یا تأیید بالینی نیست.</p>
    </section>
  );
}
