import type { AtlasIdentity } from './atlasComparison.ts';

type CompositionEvidence = { ingredients: string[] };
type CatalogFacts = {
  ingredients?: string[];
  pack?: string | null;
  company?: string | null;
  sources?: string[];
};
const cleanText = (value?: string | null) => value?.trim() || null;
const cleanList = (values?: string[]) => values?.filter(value => typeof value === 'string' && value.trim().length > 0) ?? [];

/** Keep reported catalog facts separate from verified label or clinical data. */
export function atlasReportedFacts(identity: AtlasIdentity | null | undefined, evidence?: CompositionEvidence, catalog?: CatalogFacts) {
  const evidenceIngredients = cleanList(evidence?.ingredients);
  const catalogIngredients = cleanList(catalog?.ingredients);
  return {
    active: cleanText(identity?.active),
    form: cleanText(identity?.form),
    strength: cleanText(identity?.strength),
    pack: cleanText(identity?.pack) ?? cleanText(catalog?.pack),
    company: cleanText(identity?.manufacturer) ?? cleanText(catalog?.company),
    ingredients: evidenceIngredients.length ? evidenceIngredients : catalogIngredients,
    ingredientOrigin: evidenceIngredients.length ? 'composition' as const : 'catalog' as const,
    sources: cleanList(catalog?.sources).filter(url => /^https:\/\//i.test(url)),
  };
}
