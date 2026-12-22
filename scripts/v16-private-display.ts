import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import catalog from '../src/data/clinical-rules/unified-product-review.json';
import scope from '../src/data/clinical-rules/owner-catalog-scope-v71.json';
import exclusions from '../src/data/catalog-review/photo-exclusions.json';
import { readIdentityConflictKeys } from '../src/domain/identityConflictGate.ts';

export const v16Folder = '20261212-v16display';
const pin = 'b1d85f3648e446e3ec65d5668871b9030eb96b333551a642094d88cfeeb92af1';
const flags = ['photoApproved','labelVerified','clinicalApproved','runtimeImported','productionDisplayAllowed'] as const;
const digest = (raw: Uint8Array) => createHash('sha256').update(raw).digest('hex');
type Origin = 'v16_selected_private_reference' | 'v16_owner_approved_illustration';
export type V16Reference = { productKey: string; displayTitle: string; file: string; sha256: string; width: number; height: number; origin: Origin; photoApproved: false; labelVerified: false; clinicalApproved: false; runtimeImported: false; productionDisplayAllowed: false };
function requireValid(value:unknown, message:string):asserts value { if(!value)throw new Error('Invalid V16 private display: '+message); }
export function readV16Display(root:string):V16Reference[]{
 const folder=join(root,'docs/review/packshots',v16Folder);
 const stat=lstatSync(folder,{throwIfNoEntry:false});
 if(!stat)return [];
 requireValid(stat.isDirectory()&&realpathSync(folder)===folder,'unsafe folder');
 const files=new Set(readdirSync(folder));
 const read=(name:string)=>{const p=join(folder,name);requireValid(files.delete(name)&&lstatSync(p).isFile(),'missing or unsafe file');return readFileSync(p);};
 const raw=read('manifest.json');requireValid(digest(raw)===pin,'manifest checksum');
 const m=JSON.parse(raw.toString('utf8'));
 requireValid(m.schemaVersion===1&&m.mode==='v16_private_display_only'&&flags.every(f=>m[f]===false)&&Array.isArray(m.entries)&&m.entries.length===278,'manifest');
 const conflicts=readIdentityConflictKeys(catalog.items);requireValid(conflicts,'identity registry');
 const allowed=new Set(catalog.items.filter(p=>p.sourceStatus!=='conflict'&&!conflicts.has(p.key)&&!scope.excludedKeys.includes(p.key)&&!p.key.includes('recall')).map(p=>p.key));
 const blocked=new Set(exclusions.blocked.map(p=>p.sha256));
 const seen=new Set<string>(),keys=new Set<string>();
 const out:V16Reference[]=[];
 for(const r of m.entries){
  requireValid(typeof r.productKey==='string'&&!keys.has(r.productKey)&&!r.representativeFor&&flags.every(f=>r[f]===false)&&['v16_selected_private_reference','v16_owner_approved_illustration'].includes(r.origin),'entry');
  requireValid(typeof r.sha256==='string'&&/^[a-f0-9]{64}$/.test(r.sha256)&&!seen.has(r.sha256)&&typeof r.file==='string'&&new RegExp('^'+r.sha256+'\\.(jpg|png|webp)$').test(r.file)&&Number.isInteger(r.width)&&Number.isInteger(r.height)&&r.width>=250&&r.height>=250&&r.width<=4096&&r.height<=4096,'geometry or hash');
  keys.add(r.productKey);seen.add(r.sha256);
  requireValid(digest(read(r.file))===r.sha256,'image checksum');
  if(allowed.has(r.productKey)&&!blocked.has(r.sha256))out.push(r);
 }
 requireValid(files.size===0,'extra files');return out;
}
