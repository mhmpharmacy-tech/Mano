import registry from '../data/clinical-rules/fever-rule-review.json';

// This release deliberately has no executable thresholds or approval path.
// A later evaluator requires independently reviewed, frozen evidence and rollout authorization.
export const CLINICAL_RULE_NOTICE_FA = 'قواعد بالینی دوز و تداخل هنوز فعال نشده‌اند؛ اطلاعات ثبت‌شده نیازمند بررسی داروساز است.';
const requiredIds = ["acet-single","acet-24h","ibu-single","ibu-24h","age-indication","duplicate-ingredient","alternation","contraindications"];
export function validateDraftRuleRegistry(input: unknown): boolean {
  if (!input || typeof input !== 'object') return false;
  const r = input as typeof registry;
  if (r.schemaVersion !== 1 || r.releaseMode !== 'REVIEW_ONLY' || typeof r.revision !== 'string' || !r.revision || !Array.isArray(r.rules) || !r.sources || typeof r.sources !== 'object' || r.rules.length !== requiredIds.length) return false;
  const ids = new Set(r.rules.map(x => x?.id));
  return ids.size === requiredIds.length && requiredIds.every(id => ids.has(id)) && r.rules.every(rule =>
    !!rule && rule.status === 'NEEDS_CLINICAL_REVIEW' && rule.thresholds === null && rule.frozenEvidenceHash === null && rule.localIranLabel === null && rule.reviewDue === null && Array.isArray(rule.reviewers) && rule.reviewers.length === 0 &&
    Array.isArray(rule.requiredInputs) && rule.requiredInputs.length > 0 && rule.requiredInputs.every(x => typeof x === 'string' && x.trim()) &&
    Array.isArray(rule.sourceIds) && rule.sourceIds.length > 0 && rule.sourceIds.every(id => Object.hasOwn(r.sources,id)) &&
    typeof rule.titleFa === 'string' && !!rule.titleFa.trim() && ['acetaminophen','ibuprofen','both'].includes(rule.ingredient)
  ) && Object.values(r.sources).every(source => !!source && typeof source.publisher === 'string' && typeof source.locator === 'string' && typeof source.url === 'string' && /^https:\/\//.test(source.url) && typeof source.retrievedOn === 'string');
}
export function clinicalRuleReviewStatus(input: unknown = registry): { mode: 'REVIEW_ONLY' | 'INVALID_REGISTRY'; pendingCount: number | null; activeCount: 0; noticeFa: string } {
  const valid = validateDraftRuleRegistry(input);
  return {mode:valid?'REVIEW_ONLY':'INVALID_REGISTRY',pendingCount:valid?requiredIds.length:null,activeCount:0,noticeFa:valid?CLINICAL_RULE_NOTICE_FA:'رجیستر قواعد بالینی قابل اعتبارسنجی نیست؛ قواعد فعال نیستند و بررسی داروساز لازم است.'};
}
