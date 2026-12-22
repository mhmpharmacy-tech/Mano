import type { AtlasIdentity } from './atlasComparison.ts';

type CompositionEvidence = {
  ingredients: string[];
  reportedStrength?: string | null;
  pack?: string | null;
};

/** Keep source-reported facts separate from verified label or clinical data. */
export function atlasReportedFacts(identity: AtlasIdentity | null | undefined, evidence?: CompositionEvidence) {
  return {
    active: identity?.active || null,
    form: identity?.form || null,
    strength: identity?.strength || null,
    pack: identity?.pack || null,
    ingredients: evidence?.ingredients.filter(value => typeof value === 'string' && value.trim().length > 0) ?? [],
  };
}
