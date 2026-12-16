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

// Review-only consistency gate for a future care-card attestation. The
// pharmacist supplies BOTH counts and the exact label reference; no dose
// is generated, no universal factor is assumed, and no rounding is allowed.
export type DocumentedDropEquivalent = {
 productKey:string; device:string; source:string; confirmed:true;
 referenceDrops:string; referenceMl:string; reviewedDrops:string; reviewedMl:string;
};
const exactDecimal=(value:unknown,integerOnly=false):bigint|null=>{
 if(typeof value!=='string'||value.length>16)return null;
 const s=value.trim().replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/٫/g,'.');
 if(!(integerOnly?/^(?:0|[1-9][0-9]{0,5})$/:/^(?:0|[1-9][0-9]{0,5})(?:\.[0-9]{1,3})?$/).test(s))return null;
 const [whole,fraction='']=s.split('.');
 const n=BigInt(whole)*1000n+BigInt(fraction.padEnd(3,'0'));
 return n>0n?n:null;
};
const boundedText=(value:unknown,max:number):value is string=>typeof value==='string'&&value.length<=max&&value.trim().length>0&&!value.includes('\0');
export function validateDocumentedDropEquivalent(raw:unknown,expectedProductKey:unknown,issuedMl:unknown):DocumentedDropEquivalent|null{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const v=raw as Record<string,unknown>;
 const keys=['productKey','device','source','confirmed','referenceDrops','referenceMl','reviewedDrops','reviewedMl'];
 if(Object.keys(v).length!==keys.length||!keys.every(k=>Object.hasOwn(v,k))||v.confirmed!==true||
   !boundedText(v.productKey,160)||v.productKey!==expectedProductKey||
   !boundedText(v.device,160)||!boundedText(v.source,300))return null;
 const refDrops=exactDecimal(v.referenceDrops,true),refMl=exactDecimal(v.referenceMl);
 const drops=exactDecimal(v.reviewedDrops,true),ml=exactDecimal(v.reviewedMl),issued=exactDecimal(issuedMl);
 if(refDrops===null||refMl===null||drops===null||ml===null||issued===null||
   ml!==issued||drops*refMl!==refDrops*ml)return null;
 // This only confirms arithmetic consistency of the provided attestation.
 // It cannot establish label authenticity, clinical suitability or device accuracy.
 return {productKey:v.productKey,device:v.device.trim(),source:v.source.trim(),confirmed:true,
   referenceDrops:v.referenceDrops as string,referenceMl:v.referenceMl as string,
   reviewedDrops:v.reviewedDrops as string,reviewedMl:v.reviewedMl as string};
}
