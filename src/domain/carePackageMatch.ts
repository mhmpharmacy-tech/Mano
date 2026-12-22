import { compareAtlasField } from './atlasComparison.ts';

export type CareMatchFields = { medicine: string; strength: string; form?: string; manufacturer?: string; pack?: string };
export function compareCarePackage(expected: CareMatchFields, observed: CareMatchFields) {
  const keys = (['medicine', 'strength', 'form', 'manufacturer', 'pack'] as const).filter(key => key === 'medicine' || key === 'strength' || Boolean(expected[key]));
  const rows = keys.map(key => ({ key, status: compareAtlasField(expected[key], observed[key]) }));
  const outcome = rows.some(row => row.status === 'different_text') ? 'review_difference'
    : rows.some(row => row.status === 'unknown') ? 'incomplete'
    : 'same_text_only';
  return { rows, outcome };
}
