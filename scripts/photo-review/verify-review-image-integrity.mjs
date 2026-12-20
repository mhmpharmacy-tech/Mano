import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const MAX_ASSET = 32 * 1024 * 1024;
const MAX_MANIFEST = 64 * 1024;
const SHA256 = /^[a-f0-9]{64}$/;
const SAFE_FILE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(?:webp|jpe?g|png)$/i;
const ascii = (bytes, a, b) => bytes.toString('ascii', a, b);

function fileStat(path) {
  try { return lstatSync(path); } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

// Header/byte validation only, not a decoder or a clinical/visual approval.
export function inspectWebp(bytes) {
  if (bytes.length < 20 || ascii(bytes, 0, 4) !== 'RIFF' || ascii(bytes, 8, 12) !== 'WEBP')
    return { status: 'invalid_webp' };
  const declaredBytes = bytes.readUInt32LE(4) + 8;
  if (declaredBytes !== bytes.length) return { status: 'riff_length_mismatch', declaredBytes };
  let dimensions = null;
  let frames = 0;
  let lossless = false;
  let animated = false;
  for (let off = 12; off < bytes.length;) {
    if (off + 8 > bytes.length) return { status: 'truncated_chunk' };
    const kind = ascii(bytes, off, off + 4), size = bytes.readUInt32LE(off + 4);
    const start = off + 8, end = start + size, next = end + (size % 2);
    if (end > bytes.length || next > bytes.length) return { status: 'truncated_chunk' };
    if (kind === 'VP8L') {
      if (size < 5 || bytes[start] !== 0x2f) return { status: 'invalid_vp8l' };
      const bits = bytes.readUInt32LE(start + 1);
      if ((bits >>> 29) !== 0) return { status: 'invalid_vp8l' };
      dimensions = [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
      lossless = true; frames++;
    } else if (kind === 'VP8 ') {
      if (size < 10) return { status: 'invalid_vp8' };
      frames++;
    } else if (kind === 'ANIM' || kind === 'ANMF') {
      animated = true;
    }
    off = next;
  }
  if (frames !== 1 && !animated) return { status: 'invalid_frame_count' };
  return { status: 'ok', lossless, dimensions, animated };
}

function checkFile(directory, role, name, hash) {
  const row = { role, file: typeof name === 'string' ? name : null };
  if (typeof name !== 'string' || name.length > 200 || !SAFE_FILE.test(name) ||
      (role === 'derivative' && !name.toLowerCase().endsWith('.webp')))
    return { ...row, status: 'invalid_filename' };
  if (typeof hash !== 'string' || !SHA256.test(hash)) return { ...row, status: 'invalid_manifest_hash' };
  const f = join(directory, name), st = fileStat(f);
  if (!st) return { ...row, status: 'missing' };
  if (!st.isFile() || st.isSymbolicLink() || st.size > MAX_ASSET)
    return { ...row, status: 'unsafe_file_or_size' };
  const bytes = readFileSync(f);
  row.bytes = bytes.length;
  row.sha256 = createHash('sha256').update(bytes).digest('hex');
  if (name.toLowerCase().endsWith('.webp')) {
    const header = inspectWebp(bytes);
    if (header.status !== 'ok') return { ...row, ...header };
    if (role === 'derivative' && (!header.lossless || header.animated ||
        header.dimensions?.[0] !== 1600 || header.dimensions?.[1] !== 1600))
      return { ...row, ...header, status: 'invalid_derivative_format' };
  } else if (name.toLowerCase().endsWith('.png')) {
    if (bytes.length < 20 || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a')
      return { ...row, status: 'invalid_png' };
  } else if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8 || bytes.lastIndexOf(Buffer.from([0xff, 0xd9])) < 2) {
    return { ...row, status: 'invalid_jpeg' };
  }
  return { ...row, status: row.sha256 === hash ? 'ok' : 'sha256_mismatch' };
}

export function auditReviewImages(root, { strictMissing = false } = {}) {
  const rows = [];
  if (!fileStat(root)?.isDirectory()) return { ok:false, rows:[{ role:'root',status:'missing_or_unsafe_root' }] };
  for (const dir of readdirSync(root, { withFileTypes: true }).sort((a,b)=>a.name.localeCompare(b.name))) {
    const pack = dir.name;
    if (dir.isSymbolicLink()) { rows.push({ pack, role:'manifest', status:'unsafe_path' }); continue; }
    if (!dir.isDirectory()) continue;
    const directory = join(root, pack), file = join(directory, 'provenance.json'), meta = fileStat(file);
    if (!meta?.isFile() || meta.isSymbolicLink() || meta.size > MAX_MANIFEST) {
      rows.push({ pack, role:'manifest', status:'missing_or_unsafe_manifest' }); continue;
    }
    let p;
    try {
      p = JSON.parse(readFileSync(file, 'utf8'));
      if (!p || typeof p !== 'object' || Array.isArray(p)) throw Error('object required');
    } catch { rows.push({ pack, role:'manifest', status:'invalid_manifest' }); continue; }
    rows.push({ pack, ...checkFile(directory, 'source', p.sourceFile ?? p.originalFile, p.sourceSha256 ?? p.originalSha256) });
    rows.push({ pack, ...checkFile(directory, 'derivative', p.normalizedFile ?? p.derivative, p.normalizedSha256) });
  }
  const ok = rows.length > 0 && rows.every(r => r.status === 'ok' ||
    (!strictMissing && r.role === 'derivative' && r.status === 'missing'));
  return { ok, integrityOnly:true, rows };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const root = args.find(a => !a.startsWith('--')) ?? 'docs/review/assets';
  const report = auditReviewImages(root, { strictMissing:args.includes('--strict-missing') });
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = Number(!report.ok);
}
