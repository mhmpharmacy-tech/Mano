import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const origin='https://manokid.com';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const hex=(value,length)=>typeof value==='string' && value.length===length && /^[0-9a-f]+$/.test(value);
const keys=['schemaVersion','buildKind','checkoutCommit','indexSha256','displayRegistrySha256','displayAssetCount'];
async function getBytes(fetcher,path,mime,limit) {
  const r=await fetcher(origin+path,{method:'GET',credentials:'omit',redirect:'error',headers:{'cache-control':'no-cache'},signal:AbortSignal.timeout(12000)});
  if(r.status!==200 || !mime.test(r.headers.get('content-type')||'')) {
    await r.body?.cancel();
    return {status:r.status,bytes:null};
  }
  const chunks=[]; let total=0;
  for await(const chunk of r.body) {
    total+=chunk.length;
    if(total>limit) throw Error('Response too large');
    chunks.push(chunk);
  }
  return {status:r.status,bytes:Buffer.concat(chunks)};
}
export async function verifyLiveRelease(registryBytes,fetcher=fetch) {
  const registry=JSON.parse(registryBytes.toString('utf8'));
  if(!Array.isArray(registry.entries)) throw Error('Invalid expected registry');
  const expectedCount=registry.entries.filter(x=>x.displayAllowed===true).length;
  if(!expectedCount) throw Error('No expected display assets');
  let markerResult;
  try { markerResult=await getBytes(fetcher,'/mano-release.json',/^application\/json(?:\s*;|$)/i,4096); }
  catch { return {ok:false,reason:'marker-request-failed'}; }
  if(!markerResult.bytes)return {ok:false,reason:'marker-unavailable',httpStatus:markerResult.status};
  let v;
  try {v=JSON.parse(markerResult.bytes.toString('utf8'));}catch{return {ok:false,reason:'marker-invalid'};}
  if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||!keys.every(k=>Object.hasOwn(v,k))||
    v.schemaVersion!==1||!['public','care-review'].includes(v.buildKind)||!(v.checkoutCommit===null||hex(v.checkoutCommit,40))||
    !hex(v.indexSha256,64)||!hex(v.displayRegistrySha256,64)||!Number.isSafeInteger(v.displayAssetCount)||v.displayAssetCount<1)
      return {ok:false,reason:'marker-invalid'};
  const registryMatches=v.displayRegistrySha256===hash(registryBytes)&&v.displayAssetCount===expectedCount;
  let indexMatches=false;
  try {const index=await getBytes(fetcher,'/',/^text\/html(?:\s*;|$)/i,2*1024*1024);indexMatches=!!index.bytes&&hash(index.bytes)===v.indexSha256;}catch{/* fail closed */}
  const consistencyMatches=registryMatches&&indexMatches;
  const publicBuildMatches=v.buildKind==='public';
  const checkoutCommitReported=v.checkoutCommit!==null;
  return {ok:consistencyMatches&&publicBuildMatches&&checkoutCommitReported,
    reason:!registryMatches?'registry-mismatch':!indexMatches?'index-mismatch':!publicBuildMatches?'not-public-build':!checkoutCommitReported?'checkout-commit-unreported':'matched',
    consistencyMatches,publicBuildMatches,checkoutCommitReported,
    registryMatches,indexMatches,checkoutCommit:v.checkoutCommit,buildKind:v.buildKind,expectedCount,reportedCount:v.displayAssetCount};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const registryBytes=await readFile(new URL('../src/data/catalog-review/normalized-display-photos.json',import.meta.url));
  const report=await verifyLiveRelease(registryBytes);
  console.log(JSON.stringify(report));
  console.log('Public build kind and a reported checkout commit are required in addition to marker/index consistency. A reported commit is not independent proof of the exact application commit, signer or clinical readiness.');
  process.exitCode=report.ok?0:1;
}
