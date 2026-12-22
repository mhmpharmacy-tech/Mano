import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const gates = ['photoApproved', 'labelVerified', 'clinicalApproved', 'runtimeImported', 'productionDisplayAllowed'] as const;
export type IranVisualDecision = {
  productKey: string; sha256: string; visualMatchApproved: boolean;
  visualKind: 'photographic_reference' | 'manufacturer_visual' | 'held'; noteFa: string;
};
function requireValid(value: unknown, reason: string): asserts value {
  if (!value) throw new Error('MANO visual decision rejected because ' + reason);
}
function record(value: unknown): asserts value is Record<string, unknown> {
  requireValid(value && typeof value === 'object' && !Array.isArray(value), 'record');
}
function closed(value: Record<string, unknown>) {
  return gates.every(key => value[key] === false) && !Object.hasOwn(value, 'representativeFor');
}

// Validate the independent review even when the optional image archive is absent.
export function readIranVisualReviews(root: string): Map<string, IranVisualDecision> {
  const data = join(root, 'src/data/catalog-review');
  const pins: unknown = JSON.parse(readFileSync(join(data, 'iran-packshot-pins.json'), 'utf8'));
  const review: unknown = JSON.parse(readFileSync(join(data, 'iran-visual-decisions.json'), 'utf8'));
  record(pins); record(review);
  requireValid(pins.schemaVersion === 1 && Array.isArray(pins.entries), 'pins');
  requireValid(review.schemaVersion === 1 && review.mode === 'private_visual_review_only' && closed(review) &&
    review.criteriaSource === 'docs/catalog-package-photos.md' && typeof review.reviewedBy === 'string' &&
    review.reviewedBy.length > 0 && typeof review.reviewedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(review.reviewedOn) &&
    Array.isArray(review.criteria) && review.criteria.length > 0 && Array.isArray(review.entries), 'review scope');
  const pinMap = new Map<string, string>();
  for (const p of pins.entries) {
    record(p);
    requireValid(typeof p.productKey === 'string' && typeof p.sha256 === 'string' && /^[a-f0-9]{64}$/.test(p.sha256) &&
      !pinMap.has(p.productKey), 'duplicate or invalid pin');
    pinMap.set(p.productKey, p.sha256);
  }
  const decisions = new Map<string, IranVisualDecision>();
  const seenHashes = new Set<string>();
  for (const entry of review.entries) {
    record(entry);
    const { productKey, sha256, visualMatchApproved, visualKind, noteFa } = entry;
    requireValid(typeof productKey === 'string' && !productKey.includes('recall') && !decisions.has(productKey) &&
      typeof sha256 === 'string' && pinMap.get(productKey) === sha256 && !seenHashes.has(sha256) && closed(entry), 'exact member and hash');
    requireValid(typeof visualMatchApproved === 'boolean' &&
      ((visualMatchApproved && (visualKind === 'photographic_reference' || visualKind === 'manufacturer_visual')) ||
       (!visualMatchApproved && visualKind === 'held')) && typeof noteFa === 'string' && noteFa.trim().length > 0,
    'classification or decision');
    requireValid(typeof entry.sourcePage === 'string' && entry.sourcePage.startsWith('https://') &&
      typeof entry.sourceImage === 'string' && entry.sourceImage.startsWith('https://'), 'source evidence');
    seenHashes.add(sha256);
    decisions.set(productKey, { productKey, sha256, visualMatchApproved, visualKind, noteFa });
  }
  requireValid(decisions.size === pinMap.size, 'incomplete review');
  return decisions;
}
