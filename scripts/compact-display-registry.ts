type DisplayRow = { sourcePath: string; sourceSha256: string; displayPath: string; displaySha256?: string; displayAllowed: boolean; sourceFlags?: string[] };
/** Browser-only projection. The canonical JSON on disk remains the audit and release authority. */
export function compactDisplayRegistry(registry: { entries: DisplayRow[] }): { entries: DisplayRow[] } {
  if (!Array.isArray(registry.entries)) throw new Error('Missing normalized display registry');
  return { entries: registry.entries.filter(row => row.displayAllowed && /^\/assets\/images\/normalized-display\/[a-f0-9]{64}\.webp$/.test(row.displayPath)).map(({sourcePath,sourceSha256,displayPath,displaySha256,displayAllowed,sourceFlags}) => ({sourcePath,sourceSha256,displayPath,displaySha256,displayAllowed,sourceFlags})) };
}
