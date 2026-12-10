import registry from '../data/clinical-rules/catalog-storage-brand-review.json';
import {unifiedProductReview,type UnifiedProduct} from './unifiedProductReview.ts';
import {readIdentityConflictKeys} from './identityConflictGate.ts';
const special=/فورت|پلاس|گات|forte|plus|\bgut\b|retard|آهسته|extended/i;
export function reportedBrandGroup(p:UnifiedProduct, rows:readonly UnifiedProduct[]=unifiedProductReview.items):UnifiedProduct[]{
 const conflicts=readIdentityConflictKeys(unifiedProductReview.items);
 if(!conflicts)return [];
 const group=registry.brandGroups.find(g=>g.keys.includes(p.key));
 if(!group||group.keys[0]!==group.representativeKey||new Set(group.keys).size!==group.keys.length||group.keys.some(key=>conflicts.has(key)))return [];
 const i=p.reportedIdentity;
 if(!i?.active||!i.form||!i.strength)return [];
 const members=group.keys.map(key=>rows.find(row=>row.key===key));
 if(!members.every((q):q is UnifiedProduct=>!!q&&q.group==='medicine'&&q.sourceCategory==='medicine'&&q.sourceStatus!=='conflict'&&!!q.company&&!special.test(q.name)&&q.reportedIdentity?.active===i.active&&q.reportedIdentity?.form===i.form&&q.reportedIdentity?.strength===i.strength))return [];
 return new Set(members.map(q=>q.company)).size>1?members:[];
}
export function productStorageEvidence(key:string){
 if(registry.schemaVersion!==1||registry.mode!=='review_only')return undefined;
 const matches=registry.storage.filter(r=>r.key===key);
 if(matches.length!==1)return undefined;
 const r=matches[0];
 return r.before&&r.after&&r.discard&&r.sources.length&&r.sources.every(s=>s.startsWith('https://'))?r:undefined;
}

/** Unresolved source discrepancies are separate from the immutable intake. */
export function catalogIdentityConflict(key:string){
 if(registry.schemaVersion!==1||registry.mode!=='review_only')return undefined;
 const matches=registry.identityConflicts.filter(r=>r.key===key&&r.status==='unresolved'&&r.clinicalApproved===false&&r.reason.trim()&&r.sources.length>0&&r.sources.every(s=>s.startsWith('https://')));
 return matches[0];
}

/** Preparation instructions require exact product evidence, even when comparator storage is recorded. */
const preparationForms=new Set(["پودر تهیه سوسپانسیون خوراکی","پودر تهیه محلول خوراکی","گرانول خوراکی","گرانول انتریک کوتد خوراکی"]);
export function requiresPreparationStorageReview(p:UnifiedProduct):boolean{
 return p.group==='medicine'&&preparationForms.has(p.reportedIdentity?.form??'');
}
