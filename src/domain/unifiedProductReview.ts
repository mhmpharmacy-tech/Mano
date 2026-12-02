import data from '../data/clinical-rules/unified-product-review.json';
import base from '../data/clinical-rules/iran-product-evidence.json';
import family from '../data/clinical-rules/family-care-intake.json';
export type UnifiedProduct=typeof data.items[number];
export const unifiedProductReview=data;
export const normalizeProductSearch=(s:string)=>s.normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹]/g,x=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(x))).replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/[ـ\u200c\u200d]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
export const sourceStatusLabels:Record<string,string>={pending:'منبع بررسی نشده',manufacturer_reference:'مرجع سازنده؛ اولیه',retail_reference:'مرجع فروشگاهی؛ اولیه',conflict:'تعارض منبع',market_reference:'مرجع بازار؛ اولیه'};
const baseGroups:Record<string,string>={multivitamin:'supplement',iron:'supplement',zinc:'supplement',vitamin_ad:'supplement',probiotics:'supplement',omega3:'supplement',calcium_growth:'appetite_growth',sleep:'supplement',baby_care:'skin_care',infant_formula:'formula'};
export function validateUnifiedProductReview(input:unknown=data):boolean{
 if(!input||typeof input!=='object')return false;
 const d=input as typeof data;
 if(d.schemaVersion!==1||d.mode!=='review_only'||d.sourceRevisions?.base!==base.revision||d.sourceRevisions?.family!==family.revision||!Array.isArray(d.items)||d.items.length!==base.products.length+family.products.length)return false;
 const keys=new Set<string>();
 for(const x of d.items){
  if(!x||typeof x.name!=='string'||typeof x.id!=='string'||typeof x.key!=='string'||!['base','family'].includes(x.origin)||x.key!==x.origin+':'+x.id||keys.has(x.key)||!Object.hasOwn(data.groups,x.group)||!Object.hasOwn(sourceStatusLabels,x.sourceStatus)||x.identityStatus!=='needs_exact_irc_match'||x.irc!==null||x.gtin!==null||x.clinicalApproved!==false||x.labelVerified!==false||x.photoApproved!==false||x.stock!=='unknown'||!Array.isArray(x.sources)||!Array.isArray(x.ingredients)||!Array.isArray(x.duplicateCandidates))return false;
  if(x.origin==='base'){
   const p=base.products.find(p=>p.id===x.id);
   if(!p||!Object.hasOwn(baseGroups,p.categoryId)||x.group!==baseGroups[p.categoryId]||x.drugGroup!==null||x.reportedIdentity!==null||x.name!==p.nameFa||x.company!==p.manufacturer||x.pack!==p.pack||x.sourceCategory!==p.categoryId||x.sourceStatus!==p.status||x.photoReference!==p.photoReference||x.note!==p.note||JSON.stringify(x.sources)!==JSON.stringify(p.sources)||JSON.stringify(x.ingredients)!==JSON.stringify(p.ingredients))return false;
  }else{
   const p=family.products.find(p=>p.id===x.id);
   if(!p||JSON.stringify(x.reportedIdentity)!==JSON.stringify(p.reportedIdentity)||x.name!==p.name||x.company!==p.brand||x.pack!==null||x.ingredients.length!==0||x.sourceCategory!==p.category||x.group!==p.category||x.sourceStatus!=='market_reference'||x.drugGroup!==p.drugGroup||x.photoReference!==(p.photoReference?.page??null)||x.note!==(p.photoReference?.note??null)||JSON.stringify(x.sources)!==JSON.stringify([p.source]))return false;
  }
  keys.add(x.key);
 }
 return d.items.every(x=>JSON.stringify([...x.duplicateCandidates].sort())===JSON.stringify(d.items.filter(y=>y.key!==x.key&&(normalizeProductSearch(y.name)===normalizeProductSearch(x.name)||y.id===x.id||(['base:kharazmi-calcicare','family:kharazmi-calcicare-200'].includes(x.key)&&['base:kharazmi-calcicare','family:kharazmi-calcicare-200'].includes(y.key)))).map(y=>y.key).sort()));
}
const registryValid = validateUnifiedProductReview();
export const reviewGapLabels:Record<string,string>={all:'همه',missing_source:'بدون مرجع محصول',missing_photo:'بدون مرجع عکس',missing_pack:'مقدار بسته نامشخص',missing_manufacturer:'تولیدکننده صریحاً ثبت نشده',medicine_identity:'مشخصات دارویی ناقص',duplicate:'نام یا شناسه مشابه'};
const present=(v:unknown):boolean=>typeof v==='string'&&v.trim().length>0;
export function matchesReviewGap(p:UnifiedProduct,gap:string):boolean{
 switch(gap){
  case 'all':return true;
  case 'missing_source':return p.sources.length===0;
  case 'missing_photo':return !present(p.photoReference);
  case 'missing_pack':return !present(p.reportedIdentity?.pack)&&!present(p.pack);
  case 'missing_manufacturer':return !present(p.reportedIdentity?.manufacturer);
  case 'medicine_identity':return p.group==='medicine'&&[p.reportedIdentity?.active,p.reportedIdentity?.strength,p.reportedIdentity?.form].some(v=>!present(v));
  case 'duplicate':return p.duplicateCandidates.length>0;
  default:return false;
 }
}
export function searchUnifiedProducts(query:string,group:string,status:string,photo:string,gap='all'):UnifiedProduct[]{
 if(!registryValid)return [];
 const terms=normalizeProductSearch(query).split(' ').filter(Boolean);
 return data.items.filter(x=>{
  const identity=x.reportedIdentity;
  const haystack=normalizeProductSearch([x.name,x.company,x.id,x.pack,...x.ingredients,identity?.active,identity?.strength,identity?.form,identity?.pack,identity?.manufacturer,identity?.authorizationHolder].filter(v=>typeof v==='string').join(' '));
  return (group==='all'||group===x.group)&&(status==='all'||status===x.sourceStatus)&&(photo==='all'||(photo==='linked'&&x.photoReference!==null)||(photo==='missing'&&x.photoReference===null))&&matchesReviewGap(x,gap)&&terms.every(term=>haystack.includes(term));
 });
}
// Comparison is an identity/evidence comparison only; never rank or substitute products.
export function compareUnifiedProducts(keys:string[]):UnifiedProduct[]|null{
 if(!registryValid||keys.length!==2||keys[0]===keys[1])return null;
 const x=data.items.find(p=>p.key===keys[0]),y=data.items.find(p=>p.key===keys[1]);
 return x&&y&&x.group===y.group&&x.sourceCategory===y.sourceCategory&&x.drugGroup===y.drugGroup &&
  !['formula','special_formula','special_nutrition'].includes(x.group)&&
  (x.group!=='medicine'||(x.reportedIdentity?.active && x.reportedIdentity.active===y.reportedIdentity?.active))&&
  (x.group!=='medicine'||(x.reportedIdentity?.form?.trim()&&x.reportedIdentity.form===y.reportedIdentity?.form))?[x,y]:null;
}
