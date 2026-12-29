import sharp from 'sharp';
import {mkdir, readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

export async function buildPackshotSizes(root) {
  const registry = JSON.parse(await readFile('src/data/catalog-review/normalized-display-photos.json','utf8'));
  const paths = new Map(registry.entries.filter(row => row.displayAllowed).map(row => [row.displaySha256,row.displayPath]));
  for (const width of [320,640]) await mkdir(root+'/assets/thumb-v1/'+width,{recursive:true});
  const queue = [...paths];
  async function worker() {
    while (queue.length) {
      const [digest,path]=queue.pop();
      const name=/^\/assets\/images\/normalized-display\/([a-f0-9]{64})\.webp$/.exec(path)?.[1];
      if (!name) throw Error('Invalid packshot path');
      const bytes=await readFile(root+path);
      if (createHash('sha256').update(bytes).digest('hex')!==digest) throw Error('Packshot mismatch '+name);
      for (const width of [320,640]) {
        await sharp(bytes).resize(width,width,{fit:'contain',background:'#fff'}).webp({lossless:true,effort:1})
          .toFile(root+'/assets/thumb-v1/'+width+'/'+digest+'.webp');
      }
    }
  }
  await Promise.all(Array.from({length:4},worker));
  console.log('Responsive package images:',paths.size);
}
