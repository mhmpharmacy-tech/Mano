import { clomazolDisplay } from './clomazolDisplay.ts';
import ownerVisual from '../data/catalog-review/owner-visual-reference-three.json';
import representatives from '../data/catalog-review/family-representative-visuals.json';
import formulaGallery from '../data/catalog-review/owner-formula-gallery.json';
import { isOwnerCatalogVisible } from './unifiedProductReview.ts';

// Replace the historical visual by product key, not by product-name similarity.
// Keep the original data and source archived; no clinical approval is inferred.
const historicalKeys = new Set(representatives.entries.map(row => row.productKey));
export const resolvedFamilyVisuals = [
  ...representatives.entries.map(row => ownerVisual.entries.find(approved => approved.productKey === row.productKey) ?? row),
  ...ownerVisual.entries.filter(row => !historicalKeys.has(row.productKey)),
  ...formulaGallery.entries,
];
export const approvedFamilyBrowseVisuals = resolvedFamilyVisuals.filter(row =>
  isOwnerCatalogVisible(row.productKey) && row.ownerVisualApproved === true).map(row => {
    const replacement = clomazolDisplay(row.productKey, row);
    return replacement ? {...row, ...replacement} : row;
  });
export const reviewOnlyFamilyVisualKeys = new Set(resolvedFamilyVisuals.filter(row =>
  isOwnerCatalogVisible(row.productKey) && row.ownerVisualApproved !== true).map(row => row.productKey));
