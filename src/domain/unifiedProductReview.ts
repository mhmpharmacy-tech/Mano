import exactPhotoReferences from '../data/catalog-review/family-reference-photos.json';
import ownerScope from '../data/clinical-rules/owner-catalog-scope-v71.json';
import data from '../data/clinical-rules/unified-product-review.json';
import base from '../data/clinical-rules/iran-product-evidence.json';
import { validReviewGroup, baseReportedIdentity } from './iranProductEvidence.ts';
import family from '../data/clinical-rules/family-care-intake.json';
import {ingredientReviewFor} from './ingredientClinicalReview.ts';
import {readIdentityConflictKeys} from './identityConflictGate.ts';
type CatalogRow = typeof data.items[number];
type ReportedIdentity = Record<keyof NonNullable<CatalogRow['reportedIdentity']>, string | null>;
export type UnifiedProduct = Omit<CatalogRow, 'reportedIdentity' | 'duplicateCandidates'> & {
 reportedIdentity: ReportedIdentity | null;
 duplicateCandidates: string[];
};
export const unifiedProductReview: Omit<typeof data, 'items'> & {items: UnifiedProduct[]} = data;
const ownerExcludedKeys = new Set<string>(ownerScope.excludedKeys);
const ownerDisplayNames: Readonly<Record<string,string>> = ownerScope.displayNames;
export const isOwnerCatalogVisible = (key:string):boolean => !ownerExcludedKeys.has(key);
export function ownerCatalogDisplayProduct(p:UnifiedProduct):UnifiedProduct { const name=ownerDisplayNames[p.key]; return name ? {...p,name} : p; }
export function ownerCatalogVisibleProducts(rows:readonly UnifiedProduct[]):UnifiedProduct[] { return rows.filter(p=>isOwnerCatalogVisible(p.key)).map(ownerCatalogDisplayProduct); }

export const normalizeProductSearch=(s:string)=>s.normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[۰-۹]/g,x=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(x))).replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/[ـ\u200c\u200d]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
export const sourceStatusLabels:Record<string,string>={pending:'منبع بررسی نشده',manufacturer_reference:'مرجع سازنده؛ اولیه',retail_reference:'مرجع فروشگاهی؛ اولیه',conflict:'تعارض منبع',market_reference:'مرجع بازار؛ اولیه'};
const baseGroups:Record<string,string>={multivitamin:'supplement',iron:'supplement',zinc:'supplement',vitamin_ad:'supplement',probiotics:'supplement',omega3:'supplement',calcium_growth:'appetite_growth',sleep:'supplement',baby_care:'skin_care',infant_formula:'formula'};

function sameReportedIdentity(actual:unknown,expected:ReportedIdentity|null):boolean{
 if(expected===null)return actual===null;
 if(!actual||typeof actual!=='object'||Array.isArray(actual))return false;
 const a=actual as Record<string,unknown>;
 return Object.keys(a).length===Object.keys(expected).length&&Object.entries(expected).every(([k,v])=>Object.hasOwn(a,k)&&a[k]===v);
}

export function validateUnifiedProductReview(input:unknown=data):boolean{
 if(!input||typeof input!=='object')return false;
 const d=input as typeof data;
 if(d.schemaVersion!==1||d.mode!=='review_only'||d.sourceRevisions?.base!==base.revision||d.sourceRevisions?.family!==family.revision||!Array.isArray(d.items)||d.items.length!==base.products.length+family.products.length)return false;
 const keys=new Set<string>();
 for(const x of d.items){
  if(!x||typeof x.name!=='string'||typeof x.id!=='string'||typeof x.key!=='string'||!['base','family'].includes(x.origin)||x.key!==x.origin+':'+x.id||keys.has(x.key)||!Object.hasOwn(data.groups,x.group)||!Object.hasOwn(sourceStatusLabels,x.sourceStatus)||x.identityStatus!=='needs_exact_irc_match'||x.irc!==null||x.gtin!==null||x.clinicalApproved!==false||x.labelVerified!==false||x.photoApproved!==false||x.stock!=='unknown'||!Array.isArray(x.sources)||!Array.isArray(x.ingredients)||!Array.isArray(x.duplicateCandidates))return false;
  if(x.origin==='base'){
   const p=base.products.find(p=>p.id===x.id);
   if(!p||!Object.hasOwn(baseGroups,p.categoryId))return false;
   if(!validReviewGroup(p.categoryId,p.reviewGroup))return false;
   const reported=baseReportedIdentity(p);
   if(!reported.valid)return false;
   if(x.group!==(p.reviewGroup??baseGroups[p.categoryId])||x.drugGroup!==null||!sameReportedIdentity(x.reportedIdentity,reported.identity)||x.name!==p.nameFa||x.company!==p.manufacturer||x.pack!==p.pack||x.sourceCategory!==p.categoryId||x.sourceStatus!==p.status||x.photoReference!==p.photoReference||x.note!==p.note||JSON.stringify(x.sources)!==JSON.stringify(p.sources)||JSON.stringify(x.ingredients)!==JSON.stringify(p.ingredients))return false;
  }else{
   const p=family.products.find(p=>p.id===x.id);
   if(!p||JSON.stringify(x.reportedIdentity)!==JSON.stringify(p.reportedIdentity)||x.name!==p.name||x.company!==p.brand||x.pack!==null||x.ingredients.length!==0||x.sourceCategory!==p.category||x.group!==p.category||x.sourceStatus!=='market_reference'||x.drugGroup!==p.drugGroup||x.photoReference!==(p.photoReference?.page??null)||x.note!==(p.photoReference?.note??null)||JSON.stringify(x.sources)!==JSON.stringify([p.source]))return false;
  }
  keys.add(x.key);
 }
 // Index aliases once. Repeated normalization of every pair blocked mobile startup.
 const byAlias = new Map<string, string[]>();
 const aliases = (x: UnifiedProduct) => {
  const values = ['id:'+x.id, 'name:'+normalizeProductSearch(x.name)];
  if (['base:kharazmi-calcicare','family:kharazmi-calcicare-200'].includes(x.key)) values.push('review:calcicare');
  return values;
 };
 for (const x of d.items) {
  for (const alias of aliases(x)) {
   const group = byAlias.get(alias);
   if (group) group.push(x.key);
   else byAlias.set(alias, [x.key]);
  }
 }
 return d.items.every(x => {
  const expected = new Set(aliases(x).flatMap(alias => byAlias.get(alias) ?? []));
  expected.delete(x.key);
  return x.duplicateCandidates.length === expected.size &&
   x.duplicateCandidates.every(key => expected.delete(key));
 });
}
const registryValid = validateUnifiedProductReview();
export const reviewGapLabels:Record<string,string>={all:'همه',missing_source:'بدون مرجع محصول',missing_photo:'بدون مرجع عکس',missing_pack:'مقدار بسته نامشخص',missing_manufacturer:'تولیدکننده صریحاً ثبت نشده',medicine_identity:'مشخصات دارویی ناقص',clinical_unlinked:'فاقد اتصال علمی ماده مؤثره',linked_missing_strength:'دارای مرجع علمی؛ غلظت ثبت نشده',duplicate:'نام یا شناسه مشابه'};
const present=(v:unknown):boolean=>typeof v==='string'&&v.trim().length>0;
export function matchesReviewGap(p:UnifiedProduct,gap:string):boolean{
 switch(gap){
  case 'all':return true;
  case 'missing_source':return p.sources.length===0;
  case 'missing_photo':return !present(p.photoReference);
  case 'missing_pack':return !present(p.reportedIdentity?.pack)&&!present(p.pack);
  case 'missing_manufacturer':return !present(p.reportedIdentity?.manufacturer);
  case 'medicine_identity':return p.group==='medicine'&&[p.reportedIdentity?.active,p.reportedIdentity?.strength,p.reportedIdentity?.form].some(v=>!present(v));
  case 'clinical_unlinked':return ['medicine','supplement','cough'].includes(p.group)&&ingredientReviewFor(p)===null;
  case 'linked_missing_strength':return !present(p.reportedIdentity?.strength)&&ingredientReviewFor(p)!==null;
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
 const conflicts=readIdentityConflictKeys(data.items);
 if(!registryValid||!conflicts||keys.length!==2||keys[0]===keys[1]||keys.some(k=>conflicts.has(k)))return null;
 const x=data.items.find(p=>p.key===keys[0]),y=data.items.find(p=>p.key===keys[1]);
 return x&&y&&x.sourceStatus!=='conflict'&&y.sourceStatus!=='conflict'&&x.group===y.group&&x.sourceCategory===y.sourceCategory&&x.drugGroup===y.drugGroup &&
  !['formula','special_formula','special_nutrition'].includes(x.group)&&
  (x.group!=='medicine'||(x.reportedIdentity?.active && x.reportedIdentity.active===y.reportedIdentity?.active))&&
  (x.group!=='medicine'||(x.reportedIdentity?.form?.trim()&&x.reportedIdentity.form===y.reportedIdentity?.form))?[x,y]:null;
}


// Merge display roles for the same source without losing independent evidence.
export function productEvidenceLinks(sources: readonly string[], photo?: string|null, manufacturer?: string|null) {
 const links = new Map<string,{url:string;roles:string[]}>();
 function add(url:string|null|undefined,role:string){
  if(!url || !url.startsWith('https://'))return;
  const key=url.trim().split('#')[0].replace(/\/+$/,'');
  const existing=links.get(key);
  if(existing){if(!existing.roles.includes(role))existing.roles.push(role);}
  else links.set(key,{url,roles:[role]});
 }
 sources.forEach(s=>add(s,'مرجع محصول'));
 add(photo,'مرجع عکس (تأیید نشده)');
 add(manufacturer,'اطلاعات سازنده');
 return [...links.values()];
}

/** Related market records only; never evidence of therapeutic interchangeability. */
export function relatedReportedMedicineBrands(p:UnifiedProduct, rows:readonly UnifiedProduct[]=unifiedProductReview.items):UnifiedProduct[]{
 const i=p.reportedIdentity;
 const conflicts=readIdentityConflictKeys(data.items);
 if(!conflicts||conflicts.has(p.key)||p.group!=='medicine'||p.sourceStatus==='conflict'||!p.company?.trim()||!i?.active?.trim()||!i.strength?.trim()||!i.form?.trim())return [];
 return rows.filter(q=>q.key!==p.key&&!conflicts.has(q.key)&&q.group==='medicine'&&q.sourceStatus!=='conflict'&&!!q.company?.trim()&&q.company!==p.company&&q.reportedIdentity?.active===i.active&&q.reportedIdentity?.strength===i.strength&&q.reportedIdentity?.form===i.form);
}

// Internal formulation inventory only. Equal reported fields are not proof of therapeutic equivalence.
export function medicineFormulationGroups(rows:readonly UnifiedProduct[], extraConflicts:ReadonlySet<string>=new Set()){
 const known=readIdentityConflictKeys(data.items);
 const conflicts=new Set([...(known??[]),...extraConflicts]);
 const groups=new Map<string,{key:string;active:string;form:string;strength:string;members:UnifiedProduct[]}>();
 if(!known)return [];
 const special=/فورت|پلاس|گات|forte|plus|\bgut\b|retard|آهسته|extended/i;
 for(const p of rows){
  if(p.group!=='medicine')continue;
  const i=p.reportedIdentity;
  if(!i?.active?.trim()||!i.form?.trim()||!i.strength?.trim())continue;
  const separate=p.sourceStatus==='conflict'||conflicts.has(p.key)||special.test(p.name);
  const key=JSON.stringify([i.active,i.form,i.strength,separate?p.key:null]);
  const g=groups.get(key)??{key,active:i.active,form:i.form,strength:i.strength,members:[]};
  g.members.push(p);groups.set(key,g);
 }
 return [...groups.values()].map(g=>({...g,verifiedBrands:g.members.filter(p=>p.labelVerified===true&&p.sourceStatus!=='conflict'&&!conflicts.has(p.key)&&!!p.reportedIdentity?.manufacturer?.trim())}));
}

// Display-only aggregation of exact formulation groups; never infer equivalence across strengths.
export function compactMedicineCards(rows:readonly UnifiedProduct[],extraConflicts:ReadonlySet<string>=new Set()){
 const groups=medicineFormulationGroups(rows,extraConflicts);
 const cards=new Map<string,{key:string;title:string;active:string;form:string;strengths:typeof groups;additionalStrengths:typeof ownerScope.compactCatalogPolicy.additionalStrengthEvidence}>();
 for(const g of groups){
  const separate=JSON.parse(g.key)[3]!==null;
  const key=JSON.stringify([g.active,g.form,separate?g.key:null]);
  const alias=ownerScope.compactCatalogPolicy.displayAlias.find(a=>a.active===g.active&&a.form===g.form);
  const card=cards.get(key)??{key,title:alias?.label??g.active+' ('+g.form+')',active:g.active,form:g.form,strengths:[],additionalStrengths:[]};
  card.strengths.push(g);cards.set(key,card);
  if(!separate)card.additionalStrengths=ownerScope.compactCatalogPolicy.additionalStrengthEvidence.filter(e=>e.active===g.active&&e.form===g.form&&!card.strengths.some(s=>s.strength===e.strength));
 }
 return [...cards.values()];
}
export function reportedBrandLabels(members:readonly UnifiedProduct[]):string[]{return [...new Set(members.map(p=>p.name.split(/ — |،/)[0].trim()).filter(Boolean))];}

// Explicitly corroborated duplicate retail records share one display card, never one clinical identity.
// Evidence: docs/review/catalog-photo-discovery/20261208-v106-calcicare-dedup.json.
function calcicareDisplayPair(rows:readonly UnifiedProduct[],conflicts:ReadonlySet<string>):UnifiedProduct[] {
 const a=rows.find(p=>p.key==='base:kharazmi-calcicare'),b=rows.find(p=>p.key==='family:kharazmi-calcicare-200');
 if(!a||!b||[a,b].some(p=>p.group!=='supplement'||p.sourceStatus==='conflict'||conflicts.has(p.key)))return [];
 const i=b.reportedIdentity;
 if(a.company!=='داروسازی خوارزمی'||a.pack!=='200 mL'||b.company!=='خوارزمی'||i?.pack!=='200 میلی‌لیتر'||i.form!=='سوسپانسیون خوراکی'||i.active!=='کلسیم + منیزیم + زینک + ویتامین D3'||JSON.stringify(a.ingredients)!==JSON.stringify(['کلسیم','منیزیم','روی','ویتامین D3'])||!a.duplicateCandidates.includes(b.key)||!b.duplicateCandidates.includes(a.key))return [];
 return [b,a];
}
// Every visible record belongs to exactly one display entry. Other non-drugs and incomplete identities remain independent.
export type CompactCatalogEntry = {kind:'medicine';key:string;card:ReturnType<typeof compactMedicineCards>[number]}|{kind:'individual';key:string;product:UnifiedProduct;members:UnifiedProduct[]};
export function compactCatalogEntries(rows:readonly UnifiedProduct[],extraConflicts:ReadonlySet<string>=new Set()):CompactCatalogEntry[]{
 const visible=ownerCatalogVisibleProducts(rows);
 const cards=compactMedicineCards(visible,extraConflicts);
 const byMember=new Map<string,typeof cards[number]>();
 for(const c of cards)for(const g of c.strengths)for(const p of g.members)byMember.set(p.key,c);
 const seen=new Set<string>();const entries:CompactCatalogEntry[]=[];
 const pair=calcicareDisplayPair(visible,extraConflicts);
 for(const p of visible){const c=byMember.get(p.key);if(c){if(!seen.has(c.key)){seen.add(c.key);entries.push({kind:'medicine',key:'medicine:'+c.key,card:c});}}else if(pair.some(m=>m.key===p.key)){const key='individual:'+pair[0].key;if(!seen.has(key)){seen.add(key);entries.push({kind:'individual',key,product:pair[0],members:pair});}}else entries.push({kind:'individual',key:'individual:'+p.key,product:p,members:[p]});}
 return entries;
}

// Only an exact, owner-attested reference can occupy the compact card's photo slot.
// Preview decisions are intentionally not treated as file approvals.
export function compactCardRepresentative(entry:CompactCatalogEntry):UnifiedProduct|undefined{
 if(entry.kind!=='medicine')return undefined;
 const members=entry.card.strengths.flatMap(g=>g.members);
 const exact=members.filter(p=>p.origin==='family'&&exactPhotoReferences.entries.some(e=>e.category===p.sourceCategory&&e.id===p.id&&e.scope==='exact_product_reference_only'&&e.reusePermission==='owner_attested'&&!e.photoApproved&&!e.labelVerified&&!e.clinicalApproved));
 const preferred=ownerScope.compactCatalogPolicy.preferredRepresentativeKeys;
 return exact.find(p=>preferred.includes(p.key))??exact[0];
}

/** Clinical linkage counts for the owner-visible internal desk only, never approval counts. */
export function ownerScopedClinicalCoverage() {
 if(!registryValid)return null;
 const rows=unifiedProductReview.items;
 const visible=ownerCatalogVisibleProducts(rows);
 const eligible=rows.filter(p=>['medicine','supplement','cough'].includes(p.group));
 const active=eligible.filter(p=>isOwnerCatalogVisible(p.key));
 const excluded=eligible.filter(p=>!isOwnerCatalogVisible(p.key));
 const linked=active.filter(p=>ingredientReviewFor(p)!==null).length;
 const excludedLinked=excluded.filter(p=>ingredientReviewFor(p)!==null).length;
 return {sourceRecords:rows.length,visibleRecords:visible.length,excludedRecords:rows.length-visible.length,eligible:active.length,linked,pending:active.length-linked,excludedLinked,excludedPending:excluded.length-excludedLinked};
}
