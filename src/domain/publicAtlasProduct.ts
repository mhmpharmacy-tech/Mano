import published from '../data/catalog-review/published-product-photos.json';
import representatives from '../data/catalog-review/family-representative-visuals.json';
import catalog from '../data/clinical-rules/unified-product-review.json';
import scope from '../data/clinical-rules/owner-catalog-scope-v71.json';
import { publishedPackageVisualFor } from './publishedPackageVisual.ts';
import { createPackageSearchMatcher, normalizePackageSearch } from './packagePhotoSearch.ts';
import type { AtlasIdentity } from './atlasComparison.ts';

type Visual = { productKey: string; sourceProductKey?: string; name: string; path: string; category?: string; visualKind?: string; displayScope?: string; sourceName?: string; limitation?: string; otherBrandNames?: string[]; representedProductKeys?: string[]; clinicalApprovalGranted?: boolean; labelTextVerified?: boolean; identityConflictReferenceOnly?: boolean };
export type AtlasProduct = { key: string; name: string; group: string; company?: string | null; reportedIdentity?: AtlasIdentity | null };
type Entry = { visual: Visual; representative: boolean };
const excluded = new Set<string>(scope.excludedKeys);
const products = new Map((catalog.items as AtlasProduct[]).filter(p=>!excluded.has(p.key)).map(p=>[p.key,p]));
const photos = new Map<string, Entry>();
const directKeys = new Set(published.entries.map(v=>v.productKey));
// Mirrors the reviewed, explicit brand-alias allowlist in build-complete-image-queue.py.
// Never infer an image from a similar product name or strength.
const familyPins: Record<string,string> = {
  "family:betamethasone-behsa-oint-15": "family:betazone-caspian-oint-15",
  "family:albendazole-cipla-400": "family:alenda-sina-400",
  "family:kingazole-rayan-400": "family:alenda-sina-400",
  "family:clotrimazole-parsdaru-cream-15": "family:clotrimazole-tehranchemie-cream-15",
  "family:hydrocortisone-toliddaru-cream-15": "family:hydrocortisone-irandarou-cream-15",
  "family:dermid-pouber-cream-15": "family:hydrocortisone-irandarou-cream-15",
  "family:phenolglycerin-kimiagar-10": "family:phenolglycerin-hannan-10",
  "family:dimetin-toliddaru": "family:simethicone-amin",
  "family:dimetimax-shahrdaru": "family:simethicone-amin",
  "family:dicolic-kharazmi": "family:simethicone-amin",
  "family:dicolic-gut-kharazmi": "family:simethicone-amin",
  "family:salinal-sehat": "family:simethicone-amin",
  "family:acetaminophen-pharmachemi-rectal-325": "family:acetaminophen-pharmachemi-rectal-125",
  "family:acetaminophen-daroupakhsh-rectal-325": "family:acetaminophen-pharmachemi-rectal-125",
  "family:cephalexin-jaber-125": "family:cephalexin-dana-125",
  "family:cephalexin-jaber-250": "family:cephalexin-dana-125",
  "family:cephalexin-loghman-125": "family:cephalexin-dana-125",
  "family:cephalexin-loghman-250": "family:cephalexin-dana-125",
  "family:cephalexin-kowsar-125": "family:cephalexin-dana-125",
  "family:cephalexin-kowsar-250": "family:cephalexin-dana-125",
  "family:azithromycin-toliddaru": "family:zimexir-exir",
  "family:azithromycin-farabi": "family:zimexir-exir",
  "family:domperidone-nona-100": "family:domperidone-sinapishgam-120",
  "family:domperidone-ofogh-200": "family:domperidone-sinapishgam-120",
  "family:mebendazole-mehr-100": "family:mebendazole-nikan-100",
  "family:mebendazole-rouz-100": "family:mebendazole-nikan-100",
  "family:mebendazole-modava-100": "family:mebendazole-nikan-100",
  "family:seroflo-koushan-mdi-25-125": "family:catosin-plus-sina-mdi-25-125",
  "family:ondansetron-asa": "family:ondansetron-exir",
  "family:ondansetron-daroupakhsh": "family:ondansetron-exir",
  "family:pulmicort-cobel-neb-025": "family:pulmicort-cobel-neb-05",
  "family:loratadine-nixada-60": "family:loratadine-tehranchemie-60",
  "family:salbutamol-kharazmi-120": "family:salbutamol-daroupakhsh-120",
  "family:salbutamol-emad-120": "family:salbutamol-daroupakhsh-120",
  "family:flixotide-armad-mdi-125": "family:flutizox-jaber-mdi-50"
};
for (const visual of published.entries as Visual[]) {
  if (products.has(visual.productKey) && visual.clinicalApprovalGranted === false) photos.set(visual.productKey,{visual,representative:false});
}
for (const visual of representatives.entries as Visual[]) {
  if (visual.displayScope === 'general_reference' || visual.clinicalApprovalGranted !== false || visual.labelTextVerified !== false) continue;
  if (products.has(visual.productKey) && !photos.has(visual.productKey)) photos.set(visual.productKey,{visual,representative:true});
  const source = products.get(visual.productKey);
  for (const key of visual.representedProductKeys ?? []) {
    const target = products.get(key);
    const a = source?.reportedIdentity;
    const b = target?.reportedIdentity;
    if (familyPins[key] !== visual.productKey || !target || directKeys.has(key) || photos.has(key) || source?.group !== 'medicine' || target.group !== 'medicine' || !a?.active || !a.form || a.active !== b?.active || a.form !== b?.form) continue;
    photos.set(key,{visual,representative:true});
  }
}
for (const [key,product] of products) {
  if (photos.has(key)) continue;
  const [origin,...parts] = key.split(':');
  if (origin !== 'base' && origin !== 'family') continue;
  const visual = publishedPackageVisualFor(origin,parts.join(':'));
  if (visual) photos.set(key,{visual:{...visual,category:product.group},representative:visual.productKey !== key});
}
// NAN AL110 has an additional explicit image-inventory pin, not a clinical identity claim.
const nan = published.entries.find(v=>v.productKey==='family:nan-expertpro-lf' && v.sha256==='9d74080eccf53ca83fd9c3c89cd733e91bc3d59de2fde42921bb0d914ed6b7d6' && v.visualKind==='reference_reconstruction' && v.publicationAuthorizedOn==='2026-12-14' && v.clinicalApprovalGranted===false);
if (nan && products.has('base:nan-al110') && !directKeys.has('base:nan-al110') && !photos.has('base:nan-al110')) photos.set('base:nan-al110',{visual:nan,representative:true});

export function findPublicAtlasProduct(key: string) {
  const visual = photos.get(key);
  const product = products.get(key);
  if (!visual || !product) return undefined;
  return {...visual, product, key};
}
// A known different strength must never appear as the selected product photo.
export const ATLAS_DIFFERENT_STRENGTH_PHOTO_NOTICE = 'عکس دقیق این غلظت ثبت نشده است؛ تصویر غلظت دیگری نمایش داده نمی‌شود.';
// Match only recorded commercial names and manufacturers; unknown values fail closed.
function sameMedicineBrand(a: AtlasProduct | undefined, b: AtlasProduct | undefined) {
  if (!a || !b) return false;
  const normalize = (value: string | null | undefined) => normalizePackageSearch(value ?? '').trim();
  const makerA = normalize(a.reportedIdentity?.manufacturer || a.company);
  const makerB = normalize(b.reportedIdentity?.manufacturer || b.company);
  const brandA = normalize(a.name.split(' — ')[0]);
  const brandB = normalize(b.name.split(' — ')[0]);
  const identityMatches = (['active', 'form', 'strength'] as const).every(field => {
    const left = normalize(a.reportedIdentity?.[field]);
    const right = normalize(b.reportedIdentity?.[field]);
    return !!left && !!right && left === right;
  });
  return !!makerA && !!makerB && !!brandA && !!brandB && makerA === makerB && brandA === brandB && identityMatches;
}
export function atlasProductPhotoState(key: string) {
  const entry = findPublicAtlasProduct(key);
  if (!entry) return { kind: 'missing' } as const;
  if (entry.representative && entry.product.group === 'medicine') {
    const target = normalizePackageSearch(entry.product.reportedIdentity?.strength ?? '').replace(/\s/g, '');
    const sourceKey = entry.visual.sourceProductKey ?? entry.visual.productKey;
    const sourceProduct = products.get(sourceKey);
    const source = normalizePackageSearch(sourceProduct?.reportedIdentity?.strength ?? products.get(entry.visual.productKey)?.reportedIdentity?.strength ?? '').replace(/\s/g, '');
    // This is a conservative presentation check, not a clinical comparison or conversion.
    if (/\d/.test(target) && /\d/.test(source) && target !== source) return { kind: 'different-strength' } as const;
    if (sourceKey !== key && !sameMedicineBrand(entry.product, sourceProduct)) return { kind: 'missing' } as const;
  }
  return { kind: 'available', entry } as const;
}
export const publicAtlasProducts = [...products.values()];
export function findActiveAtlasProduct(key: string) { return products.get(key); }
export function searchPublicAtlasProducts(query: string, category?: string) {
  if (!query.trim()) return publicAtlasProducts.filter(product => !category || product.group === category);
  const matches = createPackageSearchMatcher(query);
  return publicAtlasProducts.filter(product => {
    if (category && product.group !== category) return false;
    const identity = product.reportedIdentity;
    // Keep typed quantities on this catalog record, never on a family photo alias.
    const fields = [identity?.strength, identity?.pack].filter((value): value is string => !!value?.trim());
    const searchText = [product.name, product.key.replace(/[:_0-9-]/g, ' '),
      ...Object.values(identity ?? {}).filter(Boolean)].join(' ');
    return matches(searchText, fields.length ? fields : [product.name]);
  });
}
export function atlasQuestionDraft(topic?: string): string {
  if (!topic?.startsWith('atlas:')) return '';
  const product = products.get(topic.slice(6));
  if (!product) return '';
  return ('پرسش درباره محصول اطلس: '+product.name+'\nغلظت و شکل روی بسته واقعی: \nپرسش من: ').slice(0,350);
}
