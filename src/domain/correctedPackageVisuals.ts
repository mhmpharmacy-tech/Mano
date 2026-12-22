import corrections from '../data/catalog-review/20261222-image-corrections.json';

// The correction registry is deliberately limited to reviewed package photographs.
// These records never grant label verification or clinical approval.
export function correctedPackageVisualFor(key: string) {
  if (corrections.schemaVersion !== 1 || corrections.scope !== 'corrected_package_visual_only' ||
      !['family:nystatin-emad','base:alhavi-vitokid','pack:velotyl-kharazmi-15','pack:picodrop-nona-30'].includes(key)) return undefined;
  const matches = corrections.entries.filter(row => row.productKey === key);
  if (matches.length !== 1) return undefined;
  const row = matches[0];
  if (!/^[a-f0-9]{64}$/.test(row.sha256) || (row.path !== '/assets/images/published-products/' + row.sha256 + '.webp' &&
      !(key === 'pack:picodrop-nona-30' && row.sha256 === '923c698df48ea8eab8f9fed73e46ef02923ce920e37393abe818567fd95b2804' && row.path === '/assets/images/family-representatives/' + row.sha256 + '.webp')) ||
      row.visualReviewed !== true || row.clinicalApprovalGranted !== false || row.labelTextVerified !== false ||
      row.origin !== 'retailer_photographic_reference') return undefined;
  return {productKey:row.productKey, name:row.name, path:row.path, sha256:row.sha256,
    visualKind:'photographic_reference' as const, publicationAuthorizedOn:'2026-12-22',
    clinicalApprovalGranted:false as const, labelTextVerified:false as const};
}
