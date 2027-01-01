import { clomazolDisplayPath } from './clomazolDisplay.ts';
import upgrades from '../data/catalog-review/approved-packshot-upgrades.json';
import registry from '../data/catalog-review/normalized-display-photos.json';
type Row={sourcePath:string;sourceSha256:string;displayPath:string;displaySha256:string;displayAllowed:boolean;sourceFlags?:string[]};
const rows=(registry.entries as Row[]).filter(r=>r.displayAllowed&&/^\/assets\/images\/normalized-display\/[a-f0-9]{64}\.webp$/.test(r.displayPath));
const display=new Map(rows.map(r=>[r.sourcePath,r]));
const lowResolutionPaths = new Set(rows
  .filter(row => row.sourceFlags?.includes('inspect_low_resolution'))
  .flatMap(row => [row.sourcePath, row.displayPath]));

// A later, separately licensed image must never replace a shared or changed source.
const replacements = new Map<string,string>();
if (upgrades.schemaVersion === 1 && upgrades.scope === 'display_only') {
  for (const asset of upgrades.entries) {
    // Product identity is checked against the full registry in CI; Vite omits productKeys.
    const row = display.get(asset.sourcePath);
    if (!row?.displayAllowed ||
        row.sourceSha256 !== asset.sourceSha256 || !row.sourceFlags?.includes('inspect_low_resolution') ||
        asset.rights !== 'owner_attested_republication' || asset.clinicalApprovalGranted !== false ||
        asset.labelTextVerified !== false || !/^[a-f0-9]{64}$/.test(asset.displaySha256) ||
        asset.displayPath !== '/assets/images/packshot-upgrades/' + asset.displaySha256 + '.webp') continue;
    replacements.set(row.sourcePath, asset.displayPath);
  }
}
export function packshotZoomPath(path:string,sourceSha256?:string):string {
  if (sourceSha256 !== undefined && display.get(path)?.sourceSha256 !== sourceSha256) return path;
  return replacements.get(path) ?? path;
}
export function isLowResolutionPackshot(path: string): boolean {
  return lowResolutionPaths.has(path);
}

/** Presentation only; source URL and all clinical/identity bindings remain untouched. */
export function normalizedPackshotPath(path:string,sourceSha256?:string):string{
  const r=display.get(path);
  if(!r || (sourceSha256 !== undefined && r.sourceSha256!==sourceSha256))return path;
  return replacements.get(path) ?? r.displayPath;
}

/** Retry only the same unflagged, registered source, and only after its derivative fails. */
export function recoverPackshotImage(image: Pick<HTMLImageElement,'getAttribute'|'src'>,path:string,sourceSha256?:string):boolean {
  const row=display.get(path);
  if(!row || row.sourceFlags?.length!==0 || !/^\/assets\/images\/[a-z0-9/_-]+\.(?:webp|png|jpe?g)$/i.test(path) ||
    path===row.displayPath || normalizedPackshotPath(path,sourceSha256)!==row.displayPath ||
    image.getAttribute('src')!==row.displayPath)return false;
  image.src=path;
  return true;
}

/** Reconstructed package artwork is for visual reference only. */
export function isReconstructedPackshot(path:string):boolean {
  return upgrades.entries.some(asset => 'visualKind' in asset && asset.visualKind === 'reference_reconstruction' && asset.displayPath === path);
}

/** Owner-accepted artwork retains its provenance in the registry without a warning caption. */
export function packshotNotice(displayPath:string):string | null {
  return isReconstructedPackshot(displayPath) || displayPath === clomazolDisplayPath
    ? null
    : 'متن برچسبِ روی تصویر قابل استناد نیست.';
}

/** Public package copy omits the production method; source records retain it. */
export function publicPackshotCopy(value: string): string {
  return value
    .replace(/بازسازی[‌ ]شده/g, 'نمایش‌داده‌شده')
    .replace(/بازسازی تصویری/g, 'تصویر مرجع')
    .replace(/بازسازی مرجع/g, 'تصویر مرجع')
    .replace(/بازسازی/g, 'تصویر مرجع');
}
