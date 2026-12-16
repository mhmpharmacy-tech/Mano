import { normalizePersian } from './persianNormalizer.ts';
// Shared browser/server allowlist. Gallery availability alone is not a clinical
// approval. Only published, individually identified medicine references qualify.
export type CarePhotoOption={key:string;name:string;sha256:string;path:string;kind:string;identity:{active:string;form:string;strength:string;pack:string;manufacturer:string}};
export type CarePhotoBinding={key:string;sha256:string};
const obj=(x:unknown):Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x)?x as Record<string,unknown>:{};
const str=(x:unknown):x is string=>typeof x==='string'&&x.trim().length>0;
const allowed=new Set(['photographic_reference','manufacturer_visual','package_reference']);
export function buildCarePhotoOptions(published:unknown,catalog:unknown,scope:unknown,review:unknown):CarePhotoOption[]{
  const p=obj(published),c=obj(catalog),s=obj(scope),r=obj(review);
  if(!Array.isArray(p.entries)||!Array.isArray(c.items)||!Array.isArray(s.excludedKeys)||!Array.isArray(r.identityConflicts))return [];
  const blocked=new Set([...s.excludedKeys,...r.identityConflicts.map(obj).filter(x=>x.status==='unresolved').map(x=>x.key)]);
  const items=new Map(c.items.map(obj).map(x=>[x.key,x]));
  const photos=p.entries.map(obj),counts=new Map<unknown,number>();
  for(const x of photos)counts.set(x.productKey,(counts.get(x.productKey)??0)+1);
  const out:CarePhotoOption[]=[];
  for(const x of photos){
    const i=items.get(x.productKey),id=obj(i?.reportedIdentity);
    if(!i||!str(x.productKey)||counts.get(x.productKey)!==1||blocked.has(x.productKey)||
      i.group!=='medicine'||x.category!=='medicine'||i.sourceStatus==='conflict'||i.name!==x.name||
      !str(x.name)||x.name.length>120||!str(x.visualKind)||!allowed.has(x.visualKind)||
      !str(x.sha256)||!/^[a-f0-9]{64}$/.test(x.sha256)||!str(x.path)||
      !['webp','jpg','png'].some(ext=>x.path==='/assets/images/published-products/'+String(x.sha256)+'.'+ext)||
      !str(id.active)||!str(id.form)||!str(id.strength)||id.strength.length>100||!str(id.pack)||!str(id.manufacturer))continue;
    out.push({key:x.productKey,name:x.name,sha256:x.sha256,path:x.path,kind:x.visualKind,
      identity:{active:id.active,form:id.form,strength:id.strength,pack:id.pack,manufacturer:id.manufacturer}});
  }
  return out.sort((a,b)=>a.key.localeCompare(b.key));
}
export function findCarePhoto(options:CarePhotoOption[],binding:unknown,medicine:string,strength:string):CarePhotoOption|undefined{
  const b=obj(binding);
  if(!str(b.key)||!str(b.sha256))return undefined;
  return options.find(x=>x.key===b.key&&x.sha256===b.sha256&&x.name===medicine&&x.identity.strength===strength);
}

/** Discovery only: filtering never authorizes a product or binds a photo. */
export function filterCarePhotoOptions(options:CarePhotoOption[],query:string):CarePhotoOption[]{
  const normalized=normalizePersian(query).replace(/٫/g,'.');
  if(!normalized)return query.trim()?[]:options;
  const tokens=normalized.split(' ');
  return options.filter(x=>{
    const text=normalizePersian([x.name,x.identity.active,x.identity.manufacturer,x.identity.form,x.identity.strength,x.identity.pack].join(' ')).replace(/٫/g,'.');
    return tokens.every(token=>text.includes(token));
  });
}
