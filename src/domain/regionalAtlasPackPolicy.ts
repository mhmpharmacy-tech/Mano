import flixotideTurkey from '../data/catalog-review/20261220-flixotide-turkey-reference.json';
import iramox from '../data/catalog-review/20261220-iramox-250-export-reference.json';
import regional from '../data/catalog-review/atlas-regional-pack-references.json';
import type { AtlasIdentity } from './atlasComparison.ts';

const foreignPaths = new Set([iramox.displayPath, flixotideTurkey.displayPath, ...regional.entries.map(entry => entry.displayPath)]);
const foreignHashes = new Set([iramox.sourceSha256, iramox.displaySha256, flixotideTurkey.sourceSha256, flixotideTurkey.displaySha256,
  ...regional.entries.flatMap(entry => [entry.sourceSha256, entry.displaySha256])]);
export function isRegionalAtlasAsset(path?: string, sha256?: string): boolean {
  return (typeof path === 'string' && foreignPaths.has(path)) ||
    (typeof sha256 === 'string' && foreignHashes.has(sha256));
}

type ExactPhoto = {representative: boolean; visual: {productKey: string; path?: string; sha256?: string; identityConflictReferenceOnly?: boolean}};
type Match = Record<'active'|'form'|'strength'|'pack', string> & {manufacturer?: string};

export function canShowRegionalAtlasReference(key: string, identity: AtlasIdentity | null | undefined, expected: Match, currentPhoto?: ExactPhoto): boolean {
  if (!identity || !(['active','form','strength','pack'] as const).every(field => typeof expected[field] === 'string' && expected[field] !== '' && identity[field] === expected[field])) return false;
  if (expected.manufacturer !== undefined && expected.manufacturer !== identity.manufacturer) return false;
  if (currentPhoto && !currentPhoto.representative && currentPhoto.visual.productKey === key &&
      currentPhoto.visual.path && !currentPhoto.visual.identityConflictReferenceOnly &&
      !isRegionalAtlasAsset(currentPhoto.visual.path, currentPhoto.visual.sha256)) return false;
  return true;
}
