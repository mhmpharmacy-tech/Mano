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

/**
 * Resolves a verified canonical product image path to its deterministic
 * 800x800 pure-white (#FFFFFF) studio WebP derivative when registered.
 * Canonical SHA-256 audit checks continue to verify the underlying source files.
 */
export function resolveStudioPackshotPath(sourcePath: string | null | undefined): string | undefined {
  if (!sourcePath) return undefined;
  const entry = manifest.bySourcePath?.[sourcePath];
  return entry?.studioPath ?? sourcePath;
}

export function resolveStudioPackshotMeta(sourcePath: string | null | undefined): StudioPackshotEntry | undefined {
  if (!sourcePath) return undefined;
  return manifest.bySourcePath?.[sourcePath];
}
