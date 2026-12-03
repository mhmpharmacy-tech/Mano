import registry from '../data/clinical-rules/ingredient-clinical-review.json';
import type {UnifiedProduct} from './unifiedProductReview.ts';
export const ingredientReviewRegistry=registry;
export function ingredientReviewFor(p:UnifiedProduct){
 if(registry.schemaVersion!==1||registry.mode!=='ingredient_reference_review_only'||(p.group!=='medicine'&&p.group!=='cough'&&p.group!=='supplement')||!p.reportedIdentity?.active||!p.reportedIdentity?.form||p.clinicalApproved!==false||p.labelVerified!==false||!['manufacturer_reference','market_reference','retail_reference'].includes(p.sourceStatus))return null;
 const matches=registry.profiles.filter(r=>r.productKeys.includes(p.key));
 if(matches.length!==1)return null;
 const r=matches[0];
 if(r.status!=='NEEDS_CLINICAL_REVIEW'||r.labelVerified!==false||r.clinicalApproved!==false||r.dose!==null||r.active!==p.reportedIdentity.active||!r.forms.some(f=>f===p.reportedIdentity?.form))return null;
 return r;
}

/** Extract citation links from the legacy review-only reference fields.
 * Link availability does not establish clinical validation or publication approval.
 */
export function ingredientSourceLinks(source:string,sourceSection:string):string[]{
 const candidates=[source,...(sourceSection.match(/https:\/\/[^\s<>"'،؛]+/g)??[])];
 const links=new Set<string>();
 for(const raw of candidates){
  let value=raw.trim().replace(/[.,;]+$/,'');
  while(value.endsWith(')')&&(value.match(/\)/g)?.length??0)>(value.match(/\(/g)?.length??0))value=value.slice(0,-1);
  try{
   const url=new URL(value);
   if(url.protocol==='https:'&&url.hostname&&!url.username&&!url.password)links.add(value);
  }catch{ /* malformed links are not rendered */ }
 }
 return [...links];
}
