import { normalizePersian } from './persianNormalizer.ts';

export interface IntakeProduct {
  id: string;
  nameFa: string;
}

export function filterIntakeProducts(products: IntakeProduct[], query: string): IntakeProduct[] {
  const normalized = normalizePersian(query);
  return products.filter(p => normalizePersian(p.nameFa + ' ' + p.id).includes(normalized));
}
