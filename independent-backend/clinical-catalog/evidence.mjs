import {readFileSync} from 'node:fs';
import {loadIntake,validateIntake} from './intake.mjs';
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const text=(x,max=240)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=max;
const id=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const bad=()=>{throw Error('Invalid or promoted research evidence');};
const aapPaths={
 acetaminophen:'/English/safety-prevention/at-home/medication-safety/Pages/Acetaminophen-for-Fever-and-Pain.aspx',
 ibuprofen:'/English/safety-prevention/at-home/medication-safety/Pages/Ibuprofen-for-Fever-and-Pain.aspx'
};
export function validateEvidence(d,intake=loadIntake()){
 validateIntake(intake);
 if(!exact(d,['schemaVersion','release','sources','entries'])||d.schemaVersion!==1||d.release!=='research-only'||
   !Array.isArray(d.sources)||!Array.isArray(d.entries)||d.sources.length>5000||d.entries.length>20000)bad();
 const known=new Set(intake.ingredients.map(x=>x.id)),labels=new Map(intake.labelExamples.map(x=>[x.id,x])),sources=new Map(),urls=new Set();
 for(const s of d.sources){
   if(!exact(s,['id','kind','issuer','url','updatedOn','checkedOn','labelId','ingredientId','market'])||
     !id(s.id)||sources.has(s.id)||!known.has(s.ingredientId)||!text(s.issuer)||!text(s.url,600)||urls.has(s.url)||
     !date(s.updatedOn)||!date(s.checkedOn)||s.updatedOn>s.checkedOn||s.market!=='US')bad();
   if(s.kind==='product-label'){
     const l=labels.get(s.labelId);
     if(!l||l.ingredientId!==s.ingredientId||l.evidence.url!==s.url||l.evidence.checkedOn!==s.checkedOn)bad();
   }else if(s.kind==='parent-guidance'){
     if(s.labelId!==null||!aapPaths[s.ingredientId]||s.url!=='https://www.healthychildren.org'+aapPaths[s.ingredientId])bad();
   }else bad();
   sources.set(s.id,s);urls.add(s.url);
 }
 const ids=new Set();
 for(const e of d.entries){
   if(!exact(e,['id','sourceId','ingredientId','category','locator','summaryFa','status','review'])||
     !id(e.id)||ids.has(e.id)||!sources.has(e.sourceId)||sources.get(e.sourceId).ingredientId!==e.ingredientId||
     !['interaction','precaution','contraindication','adverse-effect','age-guidance','administration','class','indication','renal-hepatic','pregnancy-lactation'].includes(e.category)||
     !text(e.locator)||!text(e.summaryFa,600)||e.status!=='awaiting-clinical-review'||e.review!==null)bad();
   if(sources.get(e.sourceId).kind==='parent-guidance'&&!['age-guidance','administration'].includes(e.category))bad();
   ids.add(e.id);
 }
 return d;
}
export function loadEvidence(){return validateEvidence(JSON.parse(readFileSync(new URL('./evidence.json',import.meta.url),'utf8')));}
export const monographSections=Object.freeze(['class','mechanism','onset','half-life','indications','formulations','pediatric-dosing','adult-dosing','max-dose','renal-hepatic','pregnancy-lactation','contraindications','adverse-effects','interactions-monitoring','administration-counseling']);
export function researchCoverage(ingredientId,data=loadEvidence(),intake=loadIntake()){
 validateEvidence(data,intake);
 if(!intake.ingredients.some(x=>x.id===ingredientId))return null;
 const entries=data.entries.filter(x=>x.ingredientId===ingredientId);
 const sources=data.sources.filter(x=>x.ingredientId===ingredientId);
 const categories=new Set(entries.map(x=>x.category));
 const present={'class':['class'],'indications':['indication'],'renal-hepatic':['renal-hepatic'],'pregnancy-lactation':['pregnancy-lactation'],'contraindications':['contraindication','precaution'],'adverse-effects':['adverse-effect'],'interactions-monitoring':['interaction'],'administration-counseling':['administration']};
 return {ingredientId,sourceCount:sources.length,entryCount:entries.length,clinicalUse:'blocked',
 sections:monographSections.map(section=>({section,status:section==='formulations'&&sources.some(x=>x.kind==='product-label')||
 (present[section]||[]).some(x=>categories.has(x))?'partial-research':'not-extracted'}))};
}
