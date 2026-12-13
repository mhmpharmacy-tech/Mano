import publishedPhotos from '../data/catalog-review/published-product-photos.json';

export type PublishedPackageVisual = {
  productKey: string;
  name: string;
  path: string;
  sha256: string;
  visualKind: 'manufacturer_visual' | 'reference_reconstruction' | 'package_reference' | 'photographic_reference';
  publicationAuthorizedOn: string;
  clinicalApprovalGranted: false;
};

const captions: Record<PublishedPackageVisual['visualKind'], string> = {
  manufacturer_visual: 'تصویر رسمی سازنده',
  reference_reconstruction: 'بازسازی تصویری بسته',
  package_reference: 'مرجع تصویری بسته',
  photographic_reference: 'عکس بسته‌بندی',
};

// Publication authorizes this exact visual only. It never grants label or clinical approval.
export function createPublishedPackageVisualLookup(registry: unknown) {
  const index = new Map<string, PublishedPackageVisual>();
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  if (registry && typeof registry === 'object' && 'schemaVersion' in registry && registry.schemaVersion === 1 &&
      'publicationScope' in registry && registry.publicationScope === 'package_visual_only' &&
      'entries' in registry && Array.isArray(registry.entries)) {
    for (const entry of registry.entries) {
      if (!entry || typeof entry !== 'object' || typeof entry.productKey !== 'string') continue;
      if (seen.has(entry.productKey)) duplicates.add(entry.productKey);
      seen.add(entry.productKey);
      if (typeof entry.name !== 'string' || !entry.name.trim() ||
          typeof entry.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(entry.sha256) ||
          typeof entry.path !== 'string' ||
          !new RegExp('^/assets/images/published-products/' + entry.sha256 + '\\.(webp|jpg|png)$').test(entry.path) ||
          !Object.hasOwn(captions, entry.visualKind) || entry.clinicalApprovalGranted !== false ||
          typeof entry.publicationAuthorizedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.publicationAuthorizedOn)) continue;
      index.set(entry.productKey, entry as PublishedPackageVisual);
    }
  }
  return (origin: 'base' | 'family', productId: string): PublishedPackageVisual | undefined => {
    const key = origin + ':' + productId;
    return duplicates.has(key) ? undefined : index.get(key);
  };
}

export function publishedPackageVisualCaption(visual: PublishedPackageVisual): string {
  return captions[visual.visualKind];
}


export const publishedPackageVisualFor = createPublishedPackageVisualLookup(publishedPhotos);
