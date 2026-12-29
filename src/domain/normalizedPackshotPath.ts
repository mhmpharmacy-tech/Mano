import registry from '../data/catalog-review/normalized-display-photos.json';
type Row={sourcePath:string;sourceSha256:string;displayPath:string;displaySha256:string;displayAllowed:boolean;sourceFlags?:string[]};
const rows=(registry.entries as Row[]).filter(r=>r.displayAllowed&&/^\/assets\/images\/normalized-display\/[a-f0-9]{64}\.webp$/.test(r.displayPath));
const display=new Map(rows.map(r=>[r.sourcePath,r]));
/** Presentation only; source URL and all clinical/identity bindings remain untouched. */
export function normalizedPackshotPath(path:string,sourceSha256?:string):string{
  const r=display.get(path);
  if(!r || (sourceSha256 && r.sourceSha256!==sourceSha256))return path;
  return r.displayPath;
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

export function packshotSizes(path:string) {
  const digest=display.get(path)?.displaySha256;
  return digest && /^[a-f0-9]{64}$/.test(digest)
    ? [320,640].map(width=>`/assets/thumb-v1/${width}/${digest}.webp ${width}w`).join(', ')
    : undefined;
}
