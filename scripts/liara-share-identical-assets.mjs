import { readdir, lstat, readFile, link, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Keep every path and byte intact while sharing identical build copies on disk.
// Fail closed on mismatches and leave unsupported filesystems unchanged.
export async function shareBuildAssets(root) {
  const publicRoot = path.join(root, 'public');
  const distRoot = path.join(root, 'dist');
  const careRoot = path.join(root, 'dist-care-review');
  const counts = { linked: 0, bytes: 0 };
  async function walk(dir, relative = '') {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const rel = path.join(relative, entry.name);
      const source = path.join(publicRoot, rel);
      if (entry.isDirectory()) { await walk(source, rel); continue; }
      if (!entry.isFile()) continue;
      const canonical = path.join(distRoot, rel);
      let canonicalStat;
      try { canonicalStat = await lstat(canonical); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
      if (!canonicalStat.isFile()) continue;
      for (const target of [source, path.join(careRoot, rel)]) {
        let stat;
        try { stat = await lstat(target); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
        if (!stat.isFile() || stat.size !== canonicalStat.size || stat.ino === canonicalStat.ino && stat.dev === canonicalStat.dev) continue;
        if (!(await readFile(canonical)).equals(await readFile(target))) continue;
        const temporary = target + '.mano-link-' + process.pid;
        try {
          await link(canonical, temporary);
          await rename(temporary, target);
          counts.linked++;
          counts.bytes += stat.size;
        } catch (e) {
          await unlink(temporary).catch(() => {});
          if (!['EXDEV','EPERM','EOPNOTSUPP','ENOTSUP','EACCES'].includes(e.code)) throw e;
        }
      }
    }
  }
  await walk(publicRoot);
  return counts;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await shareBuildAssets(process.cwd());
  console.log('MANO identical build assets shared:', JSON.stringify(result));
}
