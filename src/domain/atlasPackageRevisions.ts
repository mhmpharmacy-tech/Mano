import revisions from '../data/catalog-review/atlas-package-revisions.json';

export function atlasPackageRevisionsFor(productKey: string) {
  if (revisions.schemaVersion !== 1) return [];
  return revisions.items.filter(row => row.displayEnabled !== false && row.productKey === productKey &&
    row.productKey === 'pack:simorgh-mct-oil-120' &&
    row.path === '/assets/images/products/mano-intake-simorgh-mct-oil-120-green.webp' &&
    row.sha256 === 'bb1e4fa13016931304c6170c3b750920e81b693999c99fcfc9696625ee5bc31d' &&
    row.ownerVisualAuthorized === true && row.labelTextVerified === false && row.clinicalApprovalGranted === false);
}
