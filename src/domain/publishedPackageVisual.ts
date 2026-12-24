import { correctedPackageVisualFor } from './correctedPackageVisuals.ts';
import publishedPhotos from '../data/catalog-review/published-product-photos.json';

export type PublishedPackageVisual = {
  productKey: string;
  name: string;
  path: string;
  sha256: string;
  visualKind: 'manufacturer_visual' | 'reference_reconstruction' | 'package_reference' | 'photographic_reference';
  publicationAuthorizedOn: string;
  clinicalApprovalGranted: false;
  labelTextVerified?: false;
  identityConflictReferenceOnly?: true;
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
      // A conflict reference cannot become an ordinary image or be substituted across strengths.
      const conflictPins: Record<string,string> = {"base:osteo-quinone-syrup":"95d46fc004f948c75e0fb0aec7258dcd567c56d35174322dc9c2ed40c29c0660","base:sanostol-omega3":"da63a21e4722038e360116088de6d4d5461a1d1fded0550286a212c7ae665812","base:eurhovital-omega3-zinc-kids":"53484a787a598c365d0f377bf6f26729bd875226e740e4395566dda37f1d65ac"};
      const pinned = Object.hasOwn(conflictPins, entry.productKey);
      if (pinned && (entry.sha256 !== conflictPins[entry.productKey] || entry.identityConflictReferenceOnly !== true || entry.labelTextVerified !== false || entry.visualKind !== 'photographic_reference')) continue;
      if (!pinned && entry.identityConflictReferenceOnly === true) continue;
      index.set(entry.productKey, entry as PublishedPackageVisual);
    }
  }
  return (origin: 'base' | 'family', productId: string): PublishedPackageVisual | undefined => {
    const key = origin + ':' + productId;
    return duplicates.has(key) ? undefined : index.get(key);
  };
}

export function publishedPackageVisualCaption(visual: PublishedPackageVisual): string {
  if (visual.productKey === 'family:salbutamol-jaber-mdi-200' && visual.labelTextVerified === false) return 'مرجع تصویری بسته · اصالت تصویر و متن برچسب تأیید نشده';
  if (visual.identityConflictReferenceOnly === true) return 'مرجع ظاهر بسته · فرمول و غلظت تأیید نشده';
  return visual.visualKind === 'reference_reconstruction' && visual.labelTextVerified === false
    ? 'بازسازی تصویری بسته · متن برچسب معتبر نیست'
    : visual.productKey === 'base:irox-sweet-sleep-shampoo' && visual.labelTextVerified === false
      ? 'عکس بسته‌بندی · وزن و متن برچسب تأیید نشده'
      : captions[visual.visualKind];
}


const exactPublishedPackageVisualFor = createPublishedPackageVisualLookup(publishedPhotos);

// The catalog lists these two 200 mL Kharazmi Calcicare records as reciprocal
// duplicate candidates. V122 confirms the identical package-reference bytes.
// This is a visual-only alias, not an IRC match, dose or formulation equivalence.
// Never generalize this rule to other products or different hashes.
export function publishedPackageVisualFor(origin: 'base' | 'family', productId: string): PublishedPackageVisual | undefined {
  const corrected = correctedPackageVisualFor(origin + ':' + productId);
  if (corrected) return corrected;
  const exact = exactPublishedPackageVisualFor(origin, productId);
  if (exact) return exact;
  // Exact V122 references already authorized in the published variant registry.
  // The pins are package recognition only, not clinical identity equivalence.
  const key = origin + ':' + productId;
  const pin = key === 'base:pharmanutra-sideral-gocce'
    ? { productKey: 'variant:var_iron_sideral', sha256: 'f00d3c3c9b9d05c64fbbac251f0950f7562ca7abbdbf926e99916bce946ea324', path: '/assets/images/products/sideral-gocce.webp' }
    : key === 'family:vivakids-multivitamin-drops-30'
      ? { productKey: 'variant:var_multi_vivakids_drops', sha256: '5dc41541e508ce6a2947080f27ec7673e67e3cf39d1102326489ada001ca6070', path: '/assets/images/products/vivakids-multivitamin-drops-30.webp' }
      : key === 'family:dayonix-irofix-syrup-150'
        // Saba Pharmacy lists this exact Phoenix front pack as Dayonix Irofix syrup 150 mL:
        // https://sabads.com/product/dayonix-pharma-irofix-syrup-150ml/
        // Visual recognition only; no claim that current or historical formulas are equivalent.
        ? { productKey: 'variant:var_iron_irofix_syrup', sha256: 'b3ef359b7c016d757a543b97723871e80945249ab01ad633f0edd098afaecd19', path: '/assets/images/products/irofix-syrup-150.webp' }
        : undefined;
  if (pin) {
    if (publishedPhotos.entries.some(entry => entry.productKey === key)) return undefined;
    const matches = publishedPhotos.entries.filter(entry => entry.productKey === pin.productKey);
    if (matches.length !== 1) return undefined;
    const visual = matches[0];
    if (visual.sha256 !== pin.sha256 || visual.path !== pin.path ||
        visual.visualKind !== 'photographic_reference' || visual.clinicalApprovalGranted !== false ||
        visual.publicationAuthorizedOn !== '2026-12-13' || !visual.name.trim()) return undefined;
    if (visual.labelTextVerified !== undefined && visual.labelTextVerified !== false) return undefined;
    return {
      productKey: visual.productKey, name: visual.name, path: visual.path, sha256: visual.sha256,
      visualKind: 'photographic_reference', publicationAuthorizedOn: visual.publicationAuthorizedOn,
      clinicalApprovalGranted: false,
      ...(visual.labelTextVerified === false ? { labelTextVerified: false as const } : {}),
    };
  }
  if (origin !== 'base' || productId !== 'kharazmi-calcicare') return undefined;
  if (publishedPhotos.entries.some(entry => entry.productKey === 'base:kharazmi-calcicare')) return undefined;
  const reference = exactPublishedPackageVisualFor('family', 'kharazmi-calcicare-200');
  if (reference?.sha256 !== '60b0e1e7d693207c98b17fae23107ed664632bc9f81193f0fee28a6fd77d025d' ||
      reference.visualKind !== 'package_reference') return undefined;
  return reference;
}
