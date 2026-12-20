import { atlasProductPhotoState, publicAtlasProducts } from '../src/domain/publicAtlasProduct.ts';

// Registry coverage only. A browser or asset-byte check is still required for delivery.
const groups = new Map<string, { exactReference: number; representative: number; missing: number; differentStrength: number }>();
const missing: string[] = [];
for (const product of publicAtlasProducts) {
  const counts = groups.get(product.group) ?? { exactReference: 0, representative: 0, missing: 0, differentStrength: 0 };
  const state = atlasProductPhotoState(product.key);
  if (state.kind === 'available') {
    if (state.entry.representative || state.entry.visual.identityConflictReferenceOnly) counts.representative++;
    else counts.exactReference++;
  } else {
    if (state.kind === 'different-strength') counts.differentStrength++;
    else counts.missing++;
    missing.push(product.key);
  }
  groups.set(product.group, counts);
}
console.log(JSON.stringify({
  scope: 'active_public_atlas_registry_metadata_only',
  total: publicAtlasProducts.length,
  byGroup: Object.fromEntries(groups),
  ...(process.argv.includes('--missing') ? { unresolvedKeys: missing } : {}),
}, null, 2));
