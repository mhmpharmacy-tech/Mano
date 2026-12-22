import guide from '../data/catalog-review/medicine-text-guide-scope.json';
import { isOwnerCatalogVisible, type UnifiedProduct } from './unifiedProductReview.ts';

// This snapshot selects existing records. It does not establish clinical or visual approval.
export const medicineTextGuideGroups = guide.groups;
const keys = new Set(guide.groups.flatMap(group => group.memberKeys));

export function medicineTextGuideScope(rows: readonly UnifiedProduct[]): UnifiedProduct[] {
 return rows.filter(p => keys.has(p.key) && isOwnerCatalogVisible(p.key) && (p.group === 'medicine' || p.group === 'cough'));
}
