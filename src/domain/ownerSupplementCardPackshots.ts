import registry from '../data/catalog-review/owner-supplement-card-packshots.json';

const allowed = new Map([
  ['var_food_pediasure_complete', new Set(['pediasure-complete-vanilla-900'])],
  ['var_multi_adzir', new Set(['adz-30'])],
  ['var_food_gainup_pediatric', new Set(['gainup-banana-300','gainup-vanilla-300','gainup-strawberry-300','gainup-biscuit-300','gainup-chocolate-300'])],
]);
const digest = /^[a-f0-9]{64}$/;

/** Local photo annotations only: never used for search, Care, dosing or product equivalence. */
export function ownerSupplementCardPackshotsFor(variantId: string) {
  const ids = allowed.get(variantId);
  if (!ids || registry.schemaVersion !== 1 || registry.scope !== 'supplement_card_visual_reference_only') return [];
  const rows = registry.entries.filter(row => row.variantId === variantId);
  const scope = variantId === 'var_food_pediasure_complete' ? 'foreign_package_reference'
    : variantId === 'var_multi_adzir' ? 'single_package' : 'family_flavor_reference';
  if (rows.length !== ids.size || new Set(rows.map(row => row.id)).size !== ids.size ||
      rows.filter(row => row.primary).length !== 1 ||
      rows.some(row => !ids.has(row.id) || row.scope !== scope || row.clinicalApprovalGranted !== false ||
        row.labelTextVerified !== false || row.source !== 'owner_provided' || !row.name.trim() ||
        !digest.test(row.originalSha256) || !digest.test(row.sha256) ||
        row.path !== `/assets/images/supplement-card-packshots/${row.sha256}.webp`)) return [];
  return rows;
}
