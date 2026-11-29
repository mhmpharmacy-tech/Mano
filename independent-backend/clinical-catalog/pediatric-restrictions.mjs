// Research inventory only: age outside a label restriction NEVER indicates safety.
import {readFileSync} from 'node:fs';
import {loadIntake} from './intake.mjs';
import {loadEvidence,validateEvidence} from './evidence.mjs';
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const expected=new Map([
 ['dicyclomine-infant-label-restriction',['dicyclomine-hydrochloride','us-dicyclomine-hcl-10-5','dicyclomine-hydrochloride-infant',6]],
 ['promethazine-infant-label-restriction',['promethazine-hydrochloride','us-promethazine-hcl-625-5','promethazine-hydrochloride-infant',24]]
]);
export function validateRestrictions(d,evidence=loadEvidence(),intake=loadIntake()){
 validateEvidence(evidence,intake);
 const reject=()=>{throw Error('Invalid research-only age restriction');};
 if(!exact(d,['schemaVersion','release','restrictions'])||d.schemaVersion!==1||d.release!=='research-only'||!Array.isArray(d.restrictions)||d.restrictions.length!==expected.size)reject();
 const seen=new Set();
 for(const r of d.restrictions){
  if(!exact(r,['id','ingredientId','labelId','evidenceId','ageUnit','exclusiveUpperAge','classification','status'])||
   seen.has(r.id)||!expected.has(r.id)||r.ageUnit!=='months'||r.classification!=='label-contraindication'||r.status!=='awaiting-clinical-review')reject();
  const [ingredient,label,entry,age]=expected.get(r.id);
  const e=evidence.entries.find(x=>x.id===r.evidenceId),s=evidence.sources.find(x=>x.id===e?.sourceId);
  if(r.ingredientId!==ingredient||r.labelId!==label||r.evidenceId!==entry||r.exclusiveUpperAge!==age||
   e?.ingredientId!==ingredient||e.category!=='contraindication'||s?.kind!=='product-label'||s.labelId!==label)reject();
  seen.add(r.id);
 }
 return d;
}
export function loadRestrictions(){return validateRestrictions(JSON.parse(readFileSync(new URL('./pediatric-restrictions.json',import.meta.url),'utf8')));}
export function inspectResearchRestriction(labelId,ageMonths,data=loadRestrictions()){
 validateRestrictions(data);
 if(typeof labelId!=='string'||!Number.isSafeInteger(ageMonths)||ageMonths<0||ageMonths>215)return {clinicalUse:'blocked',finding:'invalid-input'};
 const row=data.restrictions.find(x=>x.labelId===labelId);
 return {clinicalUse:'blocked',finding:!row?'no-research-record':ageMonths<row.exclusiveUpperAge?'within-label-restriction':'outside-recorded-age-restriction-not-clearance'};
}
