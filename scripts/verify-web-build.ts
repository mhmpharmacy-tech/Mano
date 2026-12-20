import { createHash } from 'node:crypto';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const outputDirectory = process.argv[2] ?? 'dist';
if (!['dist', 'dist-care-review'].includes(outputDirectory)) throw new Error('Invalid web build output directory');
const dist = path.resolve(outputDirectory);
const entries = ['index.html', 'preview/index.html', 'care/index.html', 'pharmacist/index.html'];
for (const entry of entries) {
  const html = await readFile(path.join(dist, entry), 'utf8');
  if (!/<html\b/i.test(html)) throw new Error(`Missing built HTML entry: ${entry}`);
  if (entry === 'index.html' && (html.includes('/src/main.tsx') || !/\/assets\/[^"']+\.js/.test(html))) {
    throw new Error('React root must reference the production bundle, not source files.');
  }
  for (const match of html.matchAll(/(src|href)=["']([^"'#]+)["']/g)) {
    const value = match[2];
    if (/^(?:https?:|data:|blob:|mailto:|tel:)/i.test(value)) continue;
    const url = new URL(value, `https://build.invalid/${entry}`);
    if (match[1] === 'href' && !/\.(?:js|css|png|jpe?g|webp|svg|ico|ttf|woff2?)$/i.test(url.pathname)) continue;
    const filename = path.resolve(dist, `.${decodeURIComponent(url.pathname)}`);
    if (!filename.startsWith(`${dist}${path.sep}`)) throw new Error(`Invalid built asset path in ${entry}`);
    if (!(await stat(filename)).isFile()) throw new Error(`Missing built asset referenced by ${entry}`);
  }
}

const mascot = await readFile(path.join(dist, 'assets/images/mano-orbit-transparent.png'));
if (mascot.length < 32 || mascot[25] !== 6) throw new Error('Mascot must be a true RGBA PNG');

// Verify the actual deployable bytes, not just the source tree or manifest.
const registryBytes = await readFile(new URL('../src/data/catalog-review/normalized-display-photos.json', import.meta.url));
const manifest = JSON.parse(registryBytes.toString('utf8')) as {
  entries: { displayAllowed: boolean; displayPath: string; displaySha256: string }[];
};
if (!Array.isArray(manifest.entries) || !manifest.entries.length) throw new Error('Missing normalized display registry');
const verifiedPaths = new Set<string>();
for (const row of manifest.entries) {
  if (row.displayAllowed !== true) continue;
  if (!/^\/assets\/images\/normalized-display\/[0-9a-f]{64}\.webp$/.test(row.displayPath) ||
      !/^[0-9a-f]{64}$/.test(row.displaySha256) || verifiedPaths.has(row.displayPath)) {
    throw new Error('Invalid or duplicate normalized display registry entry');
  }
  const filename = path.resolve(dist, '.' + row.displayPath);
  const bytes = await readFile(filename);
  if (createHash('sha256').update(bytes).digest('hex') !== row.displaySha256) {
    throw new Error('Built normalized display hash mismatch: ' + row.displayPath);
  }
  verifiedPaths.add(row.displayPath);
}
if (!verifiedPaths.size) throw new Error('No normalized display assets verified');
let careReview = false;
try {
  const reviewMarker = JSON.parse(await readFile(path.join(dist,'.mano-care-review.json'),'utf8'));
  if (reviewMarker.mode !== 'private-care-review' || reviewMarker.version !== 1) throw new Error('Invalid care review marker');
  careReview = true;
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}
if (outputDirectory === 'dist-care-review' && !careReview) throw new Error('Missing isolated care review marker');
const release = JSON.parse(await readFile(path.join(dist,'mano-release.json'),'utf8'));
if (release.schemaVersion !== 1 || release.buildKind !== (careReview?'care-review':'public') ||
    !(release.checkoutCommit === null || (typeof release.checkoutCommit==='string' && /^[0-9a-f]{40}$/.test(release.checkoutCommit))) ||
    release.indexSha256 !== createHash('sha256').update(await readFile(path.join(dist,'index.html'))).digest('hex') ||
    release.displayRegistrySha256 !== createHash('sha256').update(registryBytes).digest('hex') ||
    release.displayAssetCount !== verifiedPaths.size ||
    Object.keys(release).sort().join(',') !== ['buildKind','checkoutCommit','displayAssetCount','displayRegistrySha256','indexSha256','schemaVersion'].sort().join(',')) {
  throw new Error('Built release marker does not match verified build inputs');
}
console.log('Verified ' + verifiedPaths.size + ' normalized display assets in ' + outputDirectory);

const secretValues = ['GEMINI_API_KEY', 'MANO_GATEWAY_ACCESS_TOKEN']
  .map((name) => process.env[name]).filter((value): value is string => Boolean(value && value.length >= 16));
async function checkDirectory(directory: string): Promise<void> {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) await checkDirectory(filename);
    else if (/\.(?:js|css|html|map)$/.test(entry.name)) {
      const source = await readFile(filename, 'utf8');
      if (secretValues.some((secret) => source.includes(secret))) {
        throw new Error('A server-only credential was found in the built public files. Rebuild without exposure.');
      }
    }
  }
}
await checkDirectory(dist);
console.log('Verified React, preview, care and pharmacist entries, local asset references and configured server-secret exclusion. No deployment performed.');
