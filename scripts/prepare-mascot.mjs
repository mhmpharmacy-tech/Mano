import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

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
// Artist-reviewed local repair regions, in the 512px canonical source coordinate space.
// Restore only missing silver/teal material from the original render. Keep all existing
// fully opaque pixels unchanged; do not remove white highlights or fill the ring openings.
const restorationContours = [
  [[42,174], [41,151,58,115,87,90], [119,62,161,43,207,34], [251,25,299,33,313,49], [322,61,308,74,270,92], [151,122], [100,165], [82,181,64,191,52,190], [45,188,43,181,42,174]],
  [[132,382], [138,374,153,375,170,382], [194,391,215,404,242,419], [155,422], [145,412,136,400,132,382]],
];

function polygon(contour) {
  const points=[contour[0]];
  for(const segment of contour.slice(1)) {
    if(segment.length===2){points.push(segment);continue;}
    const [x0,y0]=points[points.length-1], [x1,y1,x2,y2,x3,y3]=segment;
    for(let i=1;i<=48;i++){
      const t=i/48,u=1-t;
      points.push([u*u*u*x0+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3,u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3]);
    }
  }
  return points;
}
function inside(x,y,points) {
  let yes=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i], [c,d]=points[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;
  }
  return yes;
}
export function restoreOrbitAlpha(source, original) {
  const img=PNG.sync.read(source), render=PNG.sync.read(original);
  if(img.width!==512||img.height!==512||render.width!==512||render.height!==512)throw Error('Orbit repair is specific to the reviewed 512px source pair');
  const {data}=img;
  for(const contour of restorationContours){
    const points=polygon(contour);
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    for(let y=Math.max(0,Math.floor(Math.min(...ys))-1);y<Math.min(512,Math.ceil(Math.max(...ys))+1);y++){
      for(let x=Math.max(0,Math.floor(Math.min(...xs))-1);x<Math.min(512,Math.ceil(Math.max(...xs))+1);x++){
        const i=(y*512+x)*4;
        if(data[i+3]===255)continue;
        let coverage=0;
        for(let sy=0;sy<4;sy++)for(let sx=0;sx<4;sx++)if(inside(x+(sx+.5)/4,y+(sy+.5)/4,points))coverage++;
        const a=data[i+3]/255,b=Math.max(a,coverage/16);
        if(b<=a)continue;
        // Alignment fitted to the original and already-opaque areas of the cutout.
        const ox=Math.min(511,Math.max(0,(x-19.9406)/.8863855)),oy=Math.min(511,Math.max(0,(y-30.4843)/.8867730));
        const lx=Math.floor(ox),ly=Math.floor(oy),rx=Math.min(511,lx+1),ry=Math.min(511,ly+1),tx=ox-lx,ty=oy-ly;
        for(let k=0;k<3;k++){
          const c=(1-ty)*((1-tx)*render.data[(ly*512+lx)*4+k]+tx*render.data[(ly*512+rx)*4+k])+ty*((1-tx)*render.data[(ry*512+lx)*4+k]+tx*render.data[(ry*512+rx)*4+k]);
          data[i+k]=Math.round((a*data[i+k]+(b-a)*c)/b);
        }
        data[i+3]=Math.round(255*b);
      }
    }
  }
  return transparentMascot(PNG.sync.write(img,{colorType:6}));
}

export function prepareMascot() {
  const source=new URL('../public/assets/images/img_mano_orbit_hero.png',import.meta.url);
  const android=new URL('../app/src/main/res/drawable/img_mano_orbit_hero.png',import.meta.url);
  const bytes=readFileSync(source);
  if(!bytes.equals(readFileSync(android))) throw Error('Web and Android mascot source mismatch');
  const original=readFileSync(new URL('../public/assets/images/img_mano_orbital_mascot.png',import.meta.url));
  const blobHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
  if(blobHash(bytes)!=='539f61fa44d7bac1f5819bc594dc72eeccee385a'||blobHash(original)!=='90c9fdbdd1e31ae248d3737810c79a4efeaa6d71')throw Error('Canonical mascot source changed; review its matte before building');
  const out=restoreOrbitAlpha(bytes,original);
  writeFileSync(new URL('../public/assets/images/mano-orbit-transparent.png',import.meta.url),out);
  console.log('Prepared orbital mascot PNG with true alpha and restored reflective cap and lower body.');
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) prepareMascot();
