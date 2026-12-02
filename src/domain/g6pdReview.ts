import manifest from '../data/clinical-rules/g6pd-review.json';
export const G6PD_UNKNOWN_FA = 'طبقه‌بندی در این مجموعه یافت نشد؛ به معنی بی‌خطر بودن نیست.';
const sourceUrl = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10281211/';
export function validateG6pdReview(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as typeof manifest;
  return r.schemaVersion === 1 && r.mode === 'REVIEW_ONLY' && typeof r.revision === 'string' && !!r.revision &&
    r.source?.url === sourceUrl && r.source?.doi === '10.1002/cpt.2735' &&
    Array.isArray(r.reviewers) && r.reviewers.length === 0 && r.frozenEvidenceHash === null &&
    Array.isArray(r.limitationsFa) && r.limitationsFa.length >= 5 && r.limitationsFa.every(x=>typeof x==='string'&&!!x.trim()) &&
    Array.isArray(r.entries) && r.entries.length > 0 && r.entries.every(e=>!!e && typeof e.ingredient==='string' && !!e.ingredient.trim() && typeof e.fa==='string' && !!e.fa.trim() && ['HIGH','MEDIUM','LOW_TO_NO'].includes(e.risk) && ['STRONG','MODERATE','OPTIONAL'].includes(e.strength) && e.status==='NEEDS_CLINICAL_REVIEW') &&
    new Set(r.entries.map(e=>e.ingredient)).size===r.entries.length && new Set(r.entries.map(e=>e.fa)).size===r.entries.length;
}
export function g6pdReviewData(raw: unknown = manifest) { return validateG6pdReview(raw) ? raw as typeof manifest : null; }
const normalize = (q:string)=>q.trim().toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,' ');
export function findG6pdReviewIngredient(query:string, raw:unknown=manifest) {
  const data=g6pdReviewData(raw);
  const q=normalize(query);
  if (!data || !q) return null;
  return data.entries.find(e=>normalize(e.ingredient)===q || normalize(e.fa)===q) ?? null;
}
