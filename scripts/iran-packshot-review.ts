import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { readIranVisualReviews, type IranVisualDecision } from './iran-visual-review.ts';
import { readIdentityConflictKeys } from '../src/domain/identityConflictGate.ts';
import catalog from '../src/data/clinical-rules/unified-product-review.json';
import scope from '../src/data/clinical-rules/owner-catalog-scope-v71.json';
import exclusions from '../src/data/catalog-review/photo-exclusions.json';

const flags = {
  photoApproved: false, clinicalApproved: false, labelVerified: false,
  runtimeImported: false, productionDisplayAllowed: false,
} as const;
const fields = ['productKey', 'sha256', 'file', 'width', 'height'] as const;
type Pin = { productKey: string; sha256: string; file: string; width: number; height: number };
export type IranReference = Pin & typeof flags & { origin: 'iran_package_reference'; visualMatchApproved: boolean; visualKind: IranVisualDecision['visualKind']; noteFa: string };

function requireValid(valid: unknown, reason: string): asserts valid {
  if (!valid) throw new Error('Invalid private Iran references: ' + reason);
}

function exactFields(value: unknown, keys: readonly string[]): asserts value is Record<string, unknown> {
  requireValid(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k)), 'unexpected fields');
}

function closed(value: Record<string, unknown>) {
  return Object.keys(flags).every(key => value[key] === false);
}

// Called by Vite only for the private review. The offline importer checks decoded
// pixels. Re-check the exact bytes and pins here even for a hand-copied folder.
export function readIranReferences(root: string): IranReference[] {
  const folder = join(root, 'docs/review/packshots/20261212-iranprivate');
  const stat = lstatSync(folder, { throwIfNoEntry: false });
  if (!stat) return [];
  requireValid(stat.isDirectory() && realpathSync(folder) === folder, 'unsafe folder');
  const names = new Set(readdirSync(folder));
  const readFile = (name: string) => {
    const path = join(folder, name);
    requireValid(names.delete(name) && lstatSync(path).isFile(), 'missing or unsafe file');
    return readFileSync(path);
  };
  const manifest: unknown = JSON.parse(readFile('manifest.json').toString('utf8'));
  const pins: unknown = JSON.parse(readFileSync(join(root, 'src/data/catalog-review/iran-packshot-pins.json'), 'utf8'));
  exactFields(manifest, ['schemaVersion', 'mode', 'entries', ...Object.keys(flags)]);
  exactFields(pins, ['schemaVersion', 'entries']);
  requireValid(manifest.schemaVersion === 1 && manifest.mode === 'private_iran_reference_review_only' &&
    closed(manifest) && Array.isArray(manifest.entries) && pins.schemaVersion === 1 && Array.isArray(pins.entries), 'manifest');

  const conflicts = readIdentityConflictKeys(catalog.items);
  requireValid(conflicts, 'identity registry');
  const allowed = new Set(catalog.items.filter(p => p.sourceStatus !== 'conflict' && !conflicts.has(p.key) &&
    !scope.excludedKeys.includes(p.key) && !p.key.includes('recall')).map(p => p.key));
  const seen = new Set(exclusions.blocked.map(p => p.sha256));
  const byKey = new Map<string, Pin>();
  for (const pin of pins.entries) {
    exactFields(pin, fields);
    const { productKey, sha256, file, width, height } = pin;
    requireValid(typeof productKey === 'string' && allowed.has(productKey) && !byKey.has(productKey) &&
      typeof sha256 === 'string' && /^[a-f0-9]{64}$/.test(sha256) && !seen.has(sha256) &&
      typeof file === 'string' && /^[a-f0-9]{64}\.(jpg|jpeg|png|webp)$/.test(file) && file.startsWith(sha256) &&
      typeof width === 'number' && Number.isInteger(width) && width >= 250 && width <= 4096 &&
      typeof height === 'number' && Number.isInteger(height) && height >= 250 && height <= 4096, 'pin');
    seen.add(sha256);
    byKey.set(productKey, { productKey, sha256, file, width, height });
  }
  const decisions = readIranVisualReviews(root);
  const references: IranReference[] = [];
  for (const entry of manifest.entries) {
    exactFields(entry, [...fields, 'origin', ...Object.keys(flags)]);
    const pin = typeof entry.productKey === 'string' && byKey.get(entry.productKey);
    requireValid(pin && fields.every(key => entry[key] === pin[key]) &&
      entry.origin === 'iran_package_reference' && closed(entry), 'unmatched or unsafe entry');
    requireValid(createHash('sha256').update(readFile(pin.file)).digest('hex') === pin.sha256, 'checksum');
    const decision = decisions.get(pin.productKey);
    requireValid(decision?.sha256 === pin.sha256, 'visual decision does not match the bytes');
    references.push({ ...pin, origin: entry.origin, ...flags, visualMatchApproved: decision.visualMatchApproved, visualKind: decision.visualKind, noteFa: decision.noteFa });
  }
  requireValid(names.size === 0, 'unlisted files');
  return references;
}
