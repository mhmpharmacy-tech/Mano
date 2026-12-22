import guide from '../data/catalog-review/nonmedicine-text-guide-scope.json';
import { isOwnerCatalogVisible, type UnifiedProduct } from './unifiedProductReview.ts';

// Select canonical records only; private archive decisions do not authorize runtime images.
export const nonMedicineTextGuideKeys = guide.productKeys.filter(isOwnerCatalogVisible);
const keys = new Set(nonMedicineTextGuideKeys);
const groups = new Set(['supplement', 'appetite_growth', 'skin_care', 'formula', 'special_formula', 'food', 'special_nutrition']);

export function nonMedicineTextGuideScope(rows: readonly UnifiedProduct[]): UnifiedProduct[] {
  return rows.filter(p => keys.has(p.key) && isOwnerCatalogVisible(p.key) && groups.has(p.group));
}
