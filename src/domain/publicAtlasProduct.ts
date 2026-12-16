import published from '../data/catalog-review/published-product-photos.json';
import representatives from '../data/catalog-review/family-representative-visuals.json';
import catalog from '../data/clinical-rules/unified-product-review.json';
import scope from '../data/clinical-rules/owner-catalog-scope-v71.json';
import type { AtlasIdentity } from './atlasComparison.ts';

type Visual = { productKey: string; name: string; path: string; category: string; visualKind?: string; displayScope?: string; sourceName?: string; limitation?: string; otherBrandNames?: string[] };
type Product = { key: string; name: string; reportedIdentity?: AtlasIdentity | null };
const excluded = new Set<string>(scope.excludedKeys);
const products = new Map((catalog.items as Product[]).map(p=>[p.key,p]));
const photos = new Map<string, { visual: Visual; representative: boolean }>();
for (const visual of published.entries as Visual[]) {
  if (!excluded.has(visual.productKey)) photos.set(visual.productKey,{visual,representative:false});
}
for (const visual of representatives.entries as Visual[]) {
  if (visual.displayScope !== 'general_reference' && !excluded.has(visual.productKey) && !photos.has(visual.productKey)) photos.set(visual.productKey,{visual,representative:true});
}
export function findPublicAtlasProduct(key: string) {
  const visual = photos.get(key);
  if (!visual) return undefined;
  const product = products.get(key);
  return {...visual, product, key};
}
export function atlasQuestionDraft(topic?: string): string {
  if (!topic?.startsWith('atlas:')) return '';
  const entry = findPublicAtlasProduct(topic.slice(6));
  if (!entry) return '';
  const name = entry.product?.name ?? entry.visual.name;
  return ('پرسش درباره محصول اطلس: '+name+'\nغلظت و شکل روی بسته واقعی: \nپرسش من: ').slice(0,350);
}
