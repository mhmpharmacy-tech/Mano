import manifest from '../data/clinical-rules/neonatal-drops-review.json';
export function dropsReviewData(raw:unknown=manifest){
 if(!raw||typeof raw!=='object')return null;
 const d=raw as typeof manifest;
 if(d.schemaVersion!==1||d.mode!=='REVIEW_ONLY'||typeof d.revision!=='string'||!d.revision||!Array.isArray(d.reviewers)||d.reviewers.length!==0||!Array.isArray(d.sources)||!Array.isArray(d.entries)||d.entries.length!==5)return null;
 if(!d.sources.every(s=>s&&typeof s.id==='string'&&typeof s.title==='string'&&typeof s.url==='string'&&s.url.startsWith('https://')))return null;
 const ids=new Set(d.sources.map(s=>s.id));const entryIds=new Set(d.entries.map(e=>e?.id));
 if(ids.size!==d.sources.length||entryIds.size!==5||!['d3','ad','iron','probiotic','simethicone'].every(id=>entryIds.has(id)))return null;
 return d.entries.every(e=>e&&e.status==='NEEDS_CLINICAL_REVIEW'&&[e.titleFa,e.unitFa,e.reviewFa].every(s=>typeof s==='string'&&!!s.trim())&&Array.isArray(e.sourceIds)&&e.sourceIds.length>0&&e.sourceIds.every(id=>ids.has(id)))?d:null;
}
const numeric=(raw:string)=>{const s=raw.trim().replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/٫/g,'.');if(!/^\d+(?:\.\d+)?$/.test(s))return null;const v=Number(s);return Number.isFinite(v)&&v>0&&v<=Number.MAX_SAFE_INTEGER?v:null;};
// Documentation-only arithmetic. No defaults, no dose or whole-drop rounding.
export function theoreticalDropCount(i:{product:string;device:string;source:string;confirmed:boolean;volumeMl:string;dropsPerMl:string}):number|null{
 if(!i.confirmed||![i.product,i.device,i.source].every(s=>s.trim()))return null;
 const ml=numeric(i.volumeMl),factor=numeric(i.dropsPerMl);
 if(ml===null||factor===null)return null;
 const n=ml*factor;return Number.isFinite(n)&&n>0&&n<=Number.MAX_SAFE_INTEGER?n:null;
}
