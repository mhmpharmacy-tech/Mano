import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const pathPattern = /^\/assets\/images\/normalized-display\/[0-9a-f]{64}\.webp$/;
const hashPattern = /^[0-9a-f]{64}$/;
export function expectedDisplayEntries(manifest) {
  if (!Array.isArray(manifest?.entries)) throw Error('Missing display registry');
  const seen = new Set();
  const rows = [];
  for (const row of manifest.entries) {
    if (row?.displayAllowed !== true) continue;
    if (!pathPattern.test(row.displayPath) || !hashPattern.test(row.displaySha256) || seen.has(row.displayPath))
      throw Error('Invalid or duplicate display registry entry');
    seen.add(row.displayPath);
    rows.push({ path: row.displayPath, sha256: row.displaySha256 });
  }
  if (!rows.length) throw Error('No approved-for-display paths');
  return rows.sort((a,b) => a.path.localeCompare(b.path));
}

export async function verifyLiveNormalizedDisplay(manifest, fetcher = fetch) {
  const rows = expectedDisplayEntries(manifest);
  const results = [];
  async function check(row) {
    try {
      const response = await fetcher('https://manokid.com' + row.path, {
        method:'GET', redirect:'error', credentials:'omit',
        headers:{'cache-control':'no-cache'}, signal:AbortSignal.timeout(12000),
      });
      if (response.status !== 200 || !/^image\/webp(?:\s*;|$)/i.test(response.headers.get('content-type') || '')) {
        await response.body?.cancel();
        return {...row, ok:false, reason:'HTTP '+response.status+' or non-WebP MIME'};
      }
      const hash = createHash('sha256');
      let size = 0;
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > 16 * 1024 * 1024) return {...row,ok:false,reason:'Response exceeds size limit'};
        hash.update(chunk);
      }
      return {...row,ok:size>0 && hash.digest('hex')===row.sha256,reason:'Byte comparison'};
    } catch {
      return {...row,ok:false,reason:'Request or verification failed'};
    }
  }
  // Avoid hundreds of requests against an obviously stale deployment.
  const sentinels = rows.slice(0,3);
  for (const row of sentinels) results.push(await check(row));
  if (results.every(r=>r.ok)) {
    let next = sentinels.length;
    await Promise.all(Array.from({length:3},async()=>{
      while (next < rows.length) { const i=next++; results.push(await check(rows[i])); }
    }));
  }
  const failed = results.filter(r=>!r.ok);
  return {expected:rows.length, checked:results.length, passed:results.length-failed.length,
    failed, skipped:rows.length-results.length, ok:failed.length===0 && results.length===rows.length};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const manifest = JSON.parse(await readFile(process.env.MANO_EXPECTED_REGISTRY || new URL('../src/data/catalog-review/normalized-display-photos.json',import.meta.url),'utf8'));
  const report = await verifyLiveNormalizedDisplay(manifest);
  console.log('Expected '+report.expected+'; checked '+report.checked+'; byte matches '+report.passed+'; failed '+report.failed.length+'; skipped '+report.skipped);
  for (const item of report.failed) console.log('FAIL '+item.path+' '+item.reason);
  console.log('This checks catalog asset bytes, not exact deployed application commit or clinical approval.');
  process.exitCode = report.ok ? 0 : 1;
}
