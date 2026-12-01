import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

// Import only the three explicit existing mappings. No clinical or photo approval is implied.
const sourceDir = process.argv[2];
if (!sourceDir) throw Error('Usage: npm run photos:import -- /path/to/extracted/MANO-product-assets');
const root = new URL('../', import.meta.url);
const review = JSON.parse(await readFile(new URL('docs/product-photo-review.json',root),'utf8'));
const expected = new Set(['var_iron_sideral','var_iron_ferrofort','var_iron_pediabest']);
const catalog = await readFile(new URL('src/data/iranianPediatricCatalog.ts',root),'utf8');
const staged = [];
for (const record of review.records.filter(r => expected.has(r.id))) {
  if (!/^\/assets\/images\/products\/[a-z0-9-]+\.webp$/.test(record.localPath)) throw Error('Invalid mapping '+record.id);
  const segment = catalog.split("id: '"+record.id+"'")[1]?.split('servingUnitFa')[0];
  if (!segment?.includes(record.localPath)) throw Error('Catalog mismatch '+record.id);
  const relative = 'public'+record.localPath;
  const from = resolve(sourceDir, relative);
  const size=(await stat(from)).size;
  if (size<32 || size>8*1024*1024) throw Error('Unexpected image size '+record.id);
  const bytes=await readFile(from);
  if (bytes.subarray(0,4).toString()!=='RIFF'||bytes.subarray(8,12).toString()!=='WEBP'||bytes.readUInt32LE(4)+8!==bytes.length) throw Error('Invalid WebP container '+record.id);
  const sha256=createHash('sha256').update(bytes).digest('hex');
  if (record.expectedImportSha256 !== sha256) throw Error('Image differs from prepared original-package import '+record.id);
  if (record.status==='approved' && record.approvedSha256!==sha256) throw Error('Approved image changed; revoke approval and review before replacing '+record.id);
  staged.push({id:record.id,relative,bytes,sha256});
}
if(staged.length!==expected.size)throw Error('Missing product mappings');
for(const item of staged){
  const destination=new URL(item.relative,root);
  await mkdir(new URL('.',destination),{recursive:true});
  await writeFile(destination,item.bytes);
  console.log(item.id,item.relative,item.sha256);
}
console.log('Imported three images. Review original packaging, permission and hashes before changing any approval status.');
