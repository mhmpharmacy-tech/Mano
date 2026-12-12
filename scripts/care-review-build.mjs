import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

// Liara's build hooks cannot read runtime environment variables. A separate
// explicitly built review bundle may coexist with the unchanged public bundle.
// Never create a marker at runtime or accept an unmarked bundle.
export function resolveReviewBuild(base = root) {
  for (const directory of ['dist-care-review', 'dist']) {
    const dist = join(base, directory);
    let marker;
    try {
      marker = readFileSync(join(dist, '.mano-care-review.json'), 'utf8');
    } catch (error) {
      if (error?.code === 'ENOENT') continue;
      throw new Error('CARE_BUILD_INVALID');
    }
    try {
      const parsed = JSON.parse(marker);
      if (parsed.mode !== 'private-care-review' || parsed.version !== 1 ||
          !statSync(join(dist, 'index.html')).isFile()) throw new Error();
    } catch {
      throw new Error('CARE_BUILD_INVALID');
    }
    return dist;
  }
  throw new Error('CARE_BUILD_MISSING');
}

// Do not log raw database errors, paths, URLs, credentials or user inputs.
export function safeCareStartupCode(error) {
  const known = new Map([
    ['CARE_BUILD_MISSING', 'CARE_BUILD_MISSING'],
    ['CARE_BUILD_INVALID', 'CARE_BUILD_INVALID'],
    ['Private review configuration required', 'CARE_CONFIG'],
    ['ORIGIN', 'CARE_ORIGIN'],
    ['Invalid URL', 'CARE_CONFIG_URL'],
    ['Standard HTTPS origin required', 'CARE_ORIGIN'],
    ['Exact trusted proxy addresses required', 'CARE_PROXY'],
    ['Invalid application port', 'CARE_PORT'],
    ['Invalid care database or role', 'CARE_DB_ROLE_OR_URL'],
    ['Invalid care database transport', 'CARE_DB_TRANSPORT'],
    ['Unencrypted care database transport not explicitly authorized for this private host', 'CARE_DB_TRANSPORT'],
    ['The server does not support SSL connections', 'CARE_DB_TLS_UNSUPPORTED'],
    ['Care database transport, schema or runtime grants are unsuitable', 'CARE_DB_SCHEMA_OR_GRANTS'],
  ]);
  if (known.has(error?.message)) return known.get(error.message);
  if (['28P01','28000'].includes(error?.code)) return 'CARE_DB_AUTH';
  if (['ENOTFOUND','ECONNREFUSED','ETIMEDOUT','EAI_AGAIN','ECONNRESET'].includes(error?.code)) return 'CARE_DB_NETWORK';
  if (['42P01','42703','42501'].includes(error?.code)) return 'CARE_DB_SCHEMA_OR_GRANTS';
  return 'CARE_INITIALIZATION_FAILED';
}
