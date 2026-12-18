import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
// An exported Git snapshot or a trusted build orchestrator may report its source SHA.
// This is reported identity, not cryptographic attestation.
export function resolveCheckoutCommit(gitCommit, suppliedCommit, archiveCommit) {
  const valid = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
  if (suppliedCommit !== undefined && !valid(suppliedCommit)) throw Error('Invalid MANO_BUILD_SOURCE_SHA');
  if (gitCommit != null && !valid(gitCommit)) throw Error('Invalid Git checkout SHA');
  if (gitCommit && suppliedCommit && gitCommit !== suppliedCommit) throw Error('Build source SHA conflicts with Git checkout');
  if (archiveCommit != null && !valid(archiveCommit)) throw Error('Invalid Git archive SHA');
  const candidates = [gitCommit, suppliedCommit, archiveCommit].filter(value => value != null);
  if (new Set(candidates).size > 1) throw Error('Build source SHA conflicts with Git archive');
  return candidates[0] ?? null;
}
export function parseArchiveCommit(contents) {
  if (contents == null || contents.trim() === '$Format:%H$') return null;
  const sha = contents.trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw Error('Invalid Git archive SHA');
  return sha;
}
export function createReleaseMarker({indexBytes,registryBytes,checkoutCommit,buildDirectory,careReview=false}) {
  if (!['dist','dist-care-review'].includes(buildDirectory)) throw Error('Unknown build directory');
  if (typeof careReview!=='boolean') throw Error('Invalid care review status');
  const registry=JSON.parse(registryBytes.toString('utf8'));
  if (!Array.isArray(registry.entries)) throw Error('Missing normalized display registry');
  const rows=registry.entries.filter(row=>row.displayAllowed===true);
  if (!rows.length) throw Error('No normalized display entries');
  return {schemaVersion:1,buildKind:careReview||buildDirectory==='dist-care-review'?'care-review':'public',
    checkoutCommit:typeof checkoutCommit==='string'&&/^[0-9a-f]{40}$/.test(checkoutCommit)?checkoutCommit:null,
    indexSha256:digest(indexBytes),displayRegistrySha256:digest(registryBytes),displayAssetCount:rows.length};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const buildDirectory=process.env.MANO_CARE_BUILD_OUT_DIR??'dist';
  if (!['dist','dist-care-review'].includes(buildDirectory)) throw Error('Unknown build directory');
  const root=new URL('../',import.meta.url);
  const output=new URL(buildDirectory+'/',root);
  let checkoutCommit=null;
  try { checkoutCommit=execFileSync('git',['rev-parse','--verify','HEAD'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:3000}).trim(); } catch { /* A filtered source archive may not contain Git metadata. */ }
  let archiveContents;
  try { archiveContents=await readFile(new URL('./release-source-commit.txt',import.meta.url),'utf8'); }
  catch (error) { if (error.code!=='ENOENT') throw error; }
  checkoutCommit=resolveCheckoutCommit(checkoutCommit,process.env.MANO_BUILD_SOURCE_SHA,parseArchiveCommit(archiveContents));
  const careReview=process.env.MANO_CARE_LIARA_REVIEW==='true';
  const marker=createReleaseMarker({careReview,indexBytes:await readFile(new URL('index.html',output)),
    registryBytes:await readFile(new URL('src/data/catalog-review/normalized-display-photos.json',root)),checkoutCommit,buildDirectory});
  await writeFile(new URL('mano-release.json',output),JSON.stringify(marker)+'\n');
  console.log('Wrote '+buildDirectory+'/mano-release.json; checkout commit is informational, not deployment authorization.');
}
