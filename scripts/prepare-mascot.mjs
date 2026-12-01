import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { pathToFileURL } from 'node:url';

// Only the edge-connected pale backdrop is removed. Never globally key out white:
// the silver-white shell and highlights are part of the MANO identity.
export function transparentMascot(source) {
  const img = PNG.sync.read(source);
  const { width: w, height: h, data } = img;
  if (w < 16 || h < 16 || w * h > 16_000_000) throw Error('Unexpected mascot dimensions');
  const corners = [0, w - 1, (h - 1) * w, w * h - 1];
  if (corners.some(i => data[i * 4 + 3] !== 0)) {
    const samples = corners.map(i => [...data.subarray(i * 4, i * 4 + 3)]).filter(rgb => Math.min(...rgb) >= 175 && Math.max(...rgb) - Math.min(...rgb) <= 55);
    if (!samples.length) throw Error('Mascot has no pale backdrop; manual alpha matte required');
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0, tail = 0;
    const offer = (i) => {
      if (visited[i]) return;
      visited[i] = 1;
      const p = i * 4;
      const rgb = [data[p], data[p+1], data[p+2]];
      const pale = Math.min(...rgb) >= 175 && Math.max(...rgb) - Math.min(...rgb) <= 55;
      const close = samples.some(s => Math.max(...rgb.map((v,k) => Math.abs(v-s[k]))) <= 30);
      if (data[p+3] === 0 || (pale && close)) queue[tail++] = i;
    };
    for(let x=0;x<w;x++){offer(x);offer((h-1)*w+x);}
    for(let y=0;y<h;y++){offer(y*w);offer(y*w+w-1);}
    while(head<tail){
      const i=queue[head++],x=i%w,y=Math.floor(i/w);
      data[i*4+3]=0;
      if(x>0)offer(i-1);if(x+1<w)offer(i+1);
      if(y>0)offer(i-w);if(y+1<h)offer(i+w);
    }
  }
  let transparent=0, opaque=0;
  for(let i=3;i<data.length;i+=4){if(data[i]===0)transparent++;else if(data[i]===255)opaque++;}
  // Fail rather than publish an opaque square or an erased character.
  if(corners.some(i=>data[i*4+3]!==0)||transparent<w*h*0.02||opaque<w*h*0.08) throw Error('Mascot alpha validation failed; inspect source artwork');
  return PNG.sync.write(img,{colorType:6});
}
export function prepareMascot() {
  const source=new URL('../public/assets/images/img_mano_orbit_hero.png',import.meta.url);
  const android=new URL('../app/src/main/res/drawable/img_mano_orbit_hero.png',import.meta.url);
  const bytes=readFileSync(source);
  if(!bytes.equals(readFileSync(android))) throw Error('Web and Android mascot source mismatch');
  const out=transparentMascot(bytes);
  writeFileSync(new URL('../public/assets/images/mano-orbit-transparent.png',import.meta.url),out);
  console.log('Prepared orbital mascot PNG with true alpha, preserving the original source.');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) prepareMascot();
