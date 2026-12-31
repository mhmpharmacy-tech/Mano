import { useId, useState } from 'react';
import { DisclosureSection } from './DisclosureSection.tsx';
import { PublicProductPhotos } from './PublicProductPhotos.tsx';
import { ATLAS_CATEGORIES, type AtlasCategory } from '../domain/atlasBrowseTaxonomy.ts';

/** Local galleries can only browse the shelves allowed by their host page. */
export function ScopedPackageGallery({ title, categories }: {
  title: string;
  categories: readonly [AtlasCategory, ...AtlasCategory[]];
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<AtlasCategory>(categories[0]);
  const active = categories.includes(selected) ? selected : categories[0];
  const galleryId = useId();
  return <DisclosureSection titleFa={title} subtitleFa="مرور بسته‌بندی همین بخش"
    density="compact" tone="sage" summaryTestId="scoped-photos-open" open={open} onOpenChange={setOpen}>
    {open && <div className="min-w-0 space-y-2" data-testid="scoped-package-gallery">
      {categories.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label="دسته‌های تصاویر همین بخش">
        {categories.map(category => <button key={category} type="button" aria-controls={galleryId}
          aria-pressed={category === active} onClick={() => setSelected(category)}
          className="mano-btn-outline min-h-[44px] aria-pressed:ring-2 aria-pressed:ring-[var(--mano-primary)]">
          {ATLAS_CATEGORIES[category]}
        </button>)}
      </div>}
      <div id={galleryId}><PublicProductPhotos key={active} category={active} /></div>
    </div>}
  </DisclosureSection>;
}
