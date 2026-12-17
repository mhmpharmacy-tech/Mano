import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
// Archive builds may receive a source SHA from the trusted build orchestrator.
// This is reported identity, not cryptographic attestation.
export function resolveCheckoutCommit(gitCommit, suppliedCommit) {
  const valid = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
  if (suppliedCommit !== undefined && !valid(suppliedCommit)) throw Error('Invalid MANO_BUILD_SOURCE_SHA');
  if (gitCommit != null && !valid(gitCommit)) throw Error('Invalid Git checkout SHA');
  if (gitCommit && suppliedCommit && gitCommit !== suppliedCommit) throw Error('Build source SHA conflicts with Git checkout');
  return gitCommit ?? suppliedCommit ?? null;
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
  checkoutCommit=resolveCheckoutCommit(checkoutCommit,process.env.MANO_BUILD_SOURCE_SHA);
  const careReview=process.env.MANO_CARE_LIARA_REVIEW==='true';
  const marker=createReleaseMarker({careReview,indexBytes:await readFile(new URL('index.html',output)),
    registryBytes:await readFile(new URL('src/data/catalog-review/normalized-display-photos.json',root)),checkoutCommit,buildDirectory});
  await writeFile(new URL('mano-release.json',output),JSON.stringify(marker)+'\n');
  console.log('Wrote '+buildDirectory+'/mano-release.json; checkout commit is informational, not deployment authorization.');
}
