import raw from '../data/catalog-review/category-icons.json?raw';

const spec = JSON.parse(raw) as { schemaVersion: number; viewBox: number; strokeWidth: number; icons: Record<string, string[]> };

export function CatalogCategoryIcon({ categoryId }: { categoryId: string }) {
  const paths = spec.schemaVersion === 1 ? spec.icons[categoryId] : undefined;
  if (!paths) return null;
  return (
    <svg aria-hidden="true" focusable="false" className="h-[20px] w-[20px] shrink-0" viewBox={`0 0 ${spec.viewBox} ${spec.viewBox}`} fill="none" stroke="currentColor" strokeWidth={spec.strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {paths.map(path => <path key={path} d={path} />)}
    </svg>
  );
}
