export const REVIEW_NUTRIENTS = [["iron","آهن المنتال (mg)"],["zinc","زینک المنتال (mg)"],["vitD","ویتامین D (IU)"],["vitA","ویتامین A (µg RAE)"]] as const;
export type NutrientId = typeof REVIEW_NUTRIENTS[number][0];
export type LabelDraft = {product:string;labelRef:string;servingMl:string;priceToman:string;packMl:string;confirmed:boolean;amounts:Record<NutrientId,string>};
export const emptySupplementLabel = ():LabelDraft => ({product:'',labelRef:'',servingMl:'',priceToman:'',packMl:'',confirmed:false,amounts:{iron:'',zinc:'',vitD:'',vitA:''}});
function parse(raw:string,zero=false):number|null {
 const s=raw.trim().replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/٫/g,'.');
 if(!/^\d+(?:\.\d+)?$/.test(s))return null;
 const n=Number(s);return Number.isFinite(n)&&n<=Number.MAX_SAFE_INTEGER&&(zero?n>=0:n>0)?n:null;
}
function safe(n:number):number|null{return Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER?n:null;}
export function normalizeSupplementLabel(d:LabelDraft){
 const ml=parse(d.servingMl);
 if(!d.confirmed||!d.product.trim()||!d.labelRef.trim()||ml===null)return null;
 const amounts=Object.fromEntries(REVIEW_NUTRIENTS.map(([id])=>{const a=parse(d.amounts[id],true);return [id,a===null?null:safe(a/ml)];})) as Record<NutrientId,number|null>;
 const price=parse(d.priceToman),pack=parse(d.packMl);
 return {amounts,pricePerMl:price!==null&&pack!==null?safe(price/pack):null};
}
export function compareSupplementLabels(left:LabelDraft,right:LabelDraft){
 const a=normalizeSupplementLabel(left),b=normalizeSupplementLabel(right);
 if(!a||!b)return null;
 return {rows:REVIEW_NUTRIENTS.map(([id,label])=>{const x=a.amounts[id],y=b.amounts[id];return {id,label,left:x,right:y,overlap:x===null||y===null?'UNKNOWN':x>0&&y>0?'PRESENT':'NOT_DETECTED'} as const;}),leftPricePerMl:a.pricePerMl,rightPricePerMl:b.pricePerMl};
}
