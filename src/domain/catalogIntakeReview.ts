import { normalizePersian } from './persianNormalizer.ts';

export interface IntakeProduct {
  id: string;
  nameFa: string;
}

export type FormulaSubFilter =
  | 'ALL'
  | 'STAGE_1_0_6M'
  | 'STAGE_2_6_12M'
  | 'STAGE_3_12M_PLUS'
  | 'SPECIALTY_REFLUX_COMFORT'
  | 'SPECIALTY_ALLERGY_LF_SOY';

export interface FormulaSubFilterOption {
  id: FormulaSubFilter;
  labelFa: string;
}

export const FORMULA_SUB_FILTERS: readonly FormulaSubFilterOption[] = [
  { id: 'ALL', labelFa: 'همه شیرخشک‌ها' },
  { id: 'STAGE_1_0_6M', labelFa: 'پایه ۱ (۰ تا ۶ ماه)' },
  { id: 'STAGE_2_6_12M', labelFa: 'پایه ۲ (۶ تا ۱۲ ماه)' },
  { id: 'STAGE_3_12M_PLUS', labelFa: 'پایه ۳ (بالای ۱ سال)' },
  { id: 'SPECIALTY_REFLUX_COMFORT', labelFa: 'ضدرییفلاکس و کامفورت' },
  { id: 'SPECIALTY_ALLERGY_LF_SOY', labelFa: 'کم‌آلرژی، بدون لاکتوز و سویا' },
] as const;

export interface IntakeFormulaClassification {
  tags: readonly Exclude<FormulaSubFilter, 'ALL'>[];
  badgeFa: string;
}

export function classifyIntakeFormula(product: IntakeProduct): IntakeFormulaClassification {
  const id = product.id.toLowerCase();
  const tags: Exclude<FormulaSubFilter, 'ALL'>[] = [];
  const badges: string[] = [];

  if (/(^|-)1$/.test(id) || id.endsWith('-1') || id === 'guigoz-1') {
    tags.push('STAGE_1_0_6M');
    badges.push('۰ تا ۶ ماه');
  } else if (/(^|-)2$/.test(id) || id.endsWith('-2')) {
    tags.push('STAGE_2_6_12M');
    badges.push('۶ تا ۱۲ ماه');
  } else if (/(^|-)3$/.test(id) || id.endsWith('-3')) {
    tags.push('STAGE_3_12M_PLUS');
    badges.push('بالای ۱ سال');
  }

  if (id.includes('-ar') || id.includes('comfort')) {
    tags.push('SPECIALTY_REFLUX_COMFORT');
    badges.push(id.includes('-ar') ? 'آنتی‌رفلاکس (تخصصی)' : 'کولیک و هضم ملایم');
  }

  if (id.includes('pepti') || id.includes('-ha-') || id.includes('al110') || id.includes('-lf') || id.includes('soy')) {
    tags.push('SPECIALTY_ALLERGY_LF_SOY');
    if (id.includes('pepti') || id.includes('-ha-')) {
      badges.push('پروتئین هیدرولیزشده / حساسیت');
    } else if (id.includes('al110') || id.includes('-lf')) {
      badges.push('بدون لاکتوز (تخصصی)');
    } else if (id.includes('soy')) {
      badges.push('پایه سویا (تخصصی)');
    }
  }

  return {
    tags,
    badgeFa: badges.join(' · ') || 'نیازمند بررسی تخصصی',
  };
}

export function filterIntakeProducts(
  products: IntakeProduct[],
  query: string,
  formulaFilter: FormulaSubFilter = 'ALL',
): IntakeProduct[] {
  const normalized = normalizePersian(query);
  return products.filter((p) => {
    const queryOk = normalizePersian(p.nameFa + ' ' + p.id).includes(normalized);
    if (!queryOk) return false;
    if (formulaFilter === 'ALL') return true;
    return classifyIntakeFormula(p).tags.includes(formulaFilter);
  });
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
