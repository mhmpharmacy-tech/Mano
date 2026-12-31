/** Browse shelves only. Product group, clinical meaning and image identity
 * continue to come from the canonical catalog and image registries. */
const atlasCategoryLabels = {
  medicine: 'داروها', supplement: 'مکمل‌ها', formula: 'شیر خشک معمولی',
  special_formula: 'شیر خشک تخصصی', food: 'غذای کمکی', cough: 'محصولات سرفه',
  care_device: 'تجهیزات مراقبتی', skin_care: 'پوست', appetite_growth: 'رشد و اشتها', baby_cleanser: 'شوینده کودک',
  teething: 'دندان درآوردن', diaper_care: 'مراقبت پوشک', sun_care: 'ضد آفتاب',
  oral_care: 'دهان و دندان', colic_support: 'کولیک', special_nutrition: 'تغذیه تخصصی', feeding_device: 'وسایل تغذیه شیرخوار', oral_rehydration: 'جبران آب و املاح',
} as const;

export type AtlasCategory = keyof typeof atlasCategoryLabels;
export const ATLAS_CATEGORIES: Record<string, string> = atlasCategoryLabels;

export const ATLAS_CATEGORY_SHELVES = [
  { id: 'medicine-supplements', label: 'دارو و مکمل', examples: 'شربت، قطره، قرص', categories: ['medicine', 'supplement'] },
  { id: 'feeding-growth', label: 'تغذیه و رشد', examples: 'شیر خشک، غذای کمکی', categories: ['formula', 'special_formula', 'food', 'special_nutrition', 'appetite_growth', 'feeding_device'] },
  { id: 'skin-hygiene', label: 'پوست و بهداشت', examples: 'کرم، شوینده، ضد آفتاب', categories: ['skin_care', 'baby_cleanser', 'diaper_care', 'sun_care', 'oral_care', 'teething'] },
  { id: 'care-devices', label: 'تجهیزات مراقبتی', examples: 'دماسنج، سرنگ، قطره‌چکان', categories: ['care_device'] },
  { id: 'cough-colic', label: 'فرآورده‌های سرفه و گوارش', examples: 'سرفه، کولیک، جبران املاح', categories: ['cough', 'colic_support', 'oral_rehydration'] },
] satisfies ReadonlyArray<{ id: string; label: string; examples: string; categories: readonly string[] }>;

export function countAtlasCategories(products: readonly { group: string }[]) {
  const counts = new Map<string, number>();
  for (const { group } of products) counts.set(group, (counts.get(group) ?? 0) + 1);
  return counts;
}

/** A shelf is a browsing scope, not a product group or a clinical classification. */
export const atlasShelfToken = (id: string) => 'shelf:' + id;
export function atlasShelfForScope(scope: string) {
  return ATLAS_CATEGORY_SHELVES.find(shelf =>
    atlasShelfToken(shelf.id) === scope || shelf.categories.includes(scope));
}
export function atlasSelectedShelf(scope: string) {
  return ATLAS_CATEGORY_SHELVES.find(shelf => atlasShelfToken(shelf.id) === scope);
}
export function atlasLeafCategory(scope: string): AtlasCategory | undefined {
  return Object.hasOwn(ATLAS_CATEGORIES, scope) ? scope as AtlasCategory : undefined;
}
export function atlasScopeIncludes(scope: string, group: string): boolean {
  const shelf = atlasSelectedShelf(scope);
  if (shelf) return shelf.categories.includes(group);
  const leaf = atlasLeafCategory(scope);
  return !leaf || leaf === group;
}
