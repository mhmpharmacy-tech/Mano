import { normalizePersian } from './persianNormalizer.ts';

export interface IntakeProduct {
  id: string;
  nameFa: string;
}

export function filterIntakeProducts(products: IntakeProduct[], query: string): IntakeProduct[] {
  const normalized = normalizePersian(query);
  return products.filter(p => normalizePersian(p.nameFa + ' ' + p.id).includes(normalized));
}

export interface IntakeCategory {
  id: string;
  titleFa: string;
  products: IntakeProduct[];
}
export type IntakeSearchResult = IntakeProduct & { categoryId: string; categoryTitleFa: string };

export function searchIntakeCatalog(categories: IntakeCategory[], categoryId: string, query: string): IntakeSearchResult[] {
  return categories
    .filter(c => categoryId === 'all' || c.id === categoryId)
    .flatMap(c => filterIntakeProducts(c.products, query).map(p => ({
      ...p, categoryId: c.id, categoryTitleFa: c.titleFa,
    })));
}
