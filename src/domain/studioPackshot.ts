import normalizedManifest from '../data/catalog-review/normalized-display-photos.json';
import publishedPhotos from '../data/catalog-review/published-product-photos.json';
import familyVisuals from '../data/catalog-review/family-representative-visuals.json';
import studioManifest from '../data/catalog-review/studio-packshots-manifest.json';

export type StudioPackshotEntry = {
  sourcePath: string;
  sourceSha256: string;
  studioPath: string;
  studioSha256: string;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  upscaled: boolean;
  bytes: number;
};

type StudioManifestShape = {
  schemaVersion: number;
  pipelineVersion: number;
  canvasSize: number;
  innerContentBox: number;
  backgroundHex: string;
  format: string;
  bySourcePath: Record<string, StudioPackshotEntry>;
};

const manifest = studioManifest as unknown as StudioManifestShape;
const canonicalSources = new Map(
  [...publishedPhotos.entries, ...familyVisuals.entries].map(row => [row.path, row.sha256]),
);
const normalizedBySource = new Map(normalizedManifest.entries.map(row => [row.sourcePath, row]));
const sha256Pattern = /^[0-9a-f]{64}$/;

export function resolveVerifiedNormalizedPackshot(sourcePath: string): string | undefined {
  const sha = canonicalSources.get(sourcePath);
  const row = normalizedBySource.get(sourcePath);
  if (!sha || !row || row.sourceSha256 !== sha || row.displayAllowed !== true
      || row.clinicalApprovalGranted !== false || row.width !== 1600 || row.height !== 1600
      || !sha256Pattern.test(row.displaySha256)
      || row.displayPath !== '/assets/images/normalized-display/' + sha + '.webp') return undefined;
  return row.displayPath;
}

/**
 * Resolves a verified canonical product image path to its deterministic
 * 800x800 pure-white (#FFFFFF) studio WebP derivative when registered.
 * Canonical SHA-256 audit checks continue to verify the underlying source files.
 */
export function resolveStudioPackshotPath(sourcePath: string | null | undefined): string | undefined {
  if (!sourcePath) return undefined;
  const entry = manifest.bySourcePath?.[sourcePath];
  const canonicalSha = canonicalSources.get(sourcePath);
  if (entry && (!canonicalSha || entry.sourceSha256 === canonicalSha)) return entry.studioPath;
  return resolveVerifiedNormalizedPackshot(sourcePath) ?? sourcePath;
}

export function resolveStudioPackshotMeta(sourcePath: string | null | undefined): StudioPackshotEntry | undefined {
  if (!sourcePath) return undefined;
  return manifest.bySourcePath?.[sourcePath];
}
