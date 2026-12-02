import registry from '../data/clinical-rules/ingredient-clinical-review.json';
import type {UnifiedProduct} from './unifiedProductReview.ts';
export const ingredientReviewRegistry=registry;
export function ingredientReviewFor(p:UnifiedProduct){
 if(registry.schemaVersion!==1||registry.mode!=='ingredient_reference_review_only'||(p.group!=='medicine'&&p.group!=='cough'&&p.group!=='supplement')||!p.reportedIdentity?.active||!p.reportedIdentity?.form||p.clinicalApproved!==false||p.labelVerified!==false)return null;
 const matches=registry.profiles.filter(r=>r.productKeys.includes(p.key));
 if(matches.length!==1)return null;
 const r=matches[0];
 if(r.status!=='NEEDS_CLINICAL_REVIEW'||r.labelVerified!==false||r.clinicalApproved!==false||r.dose!==null||r.active!==p.reportedIdentity.active||!r.forms.some(f=>f===p.reportedIdentity?.form))return null;
 return r;
}
