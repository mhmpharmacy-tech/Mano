// Secondary-source discovery only: candidates are never verified products.
import {readFileSync} from 'node:fs';
import {loadIntake,validateIntake} from './intake.mjs';
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const validText=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=160;
const pos=x=>Number.isSafeInteger(x)&&x>0;
const invalid=()=>{throw Error('Invalid research-only Iranian candidate inventory');};
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
function sourceUrl(x){
  try {const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&
    ['pillix.ir','www.daroosazi.com','dr-koja.ir'].includes(u.hostname)&&u.pathname!=='/';}
  catch{return false;}
}
export function validateIranCandidates(data,intake=loadIntake()){
  validateIntake(intake);
  if(!exact(data,['schemaVersion','release','candidates'])||data.schemaVersion!==1||
    data.release!=='research-only'||!Array.isArray(data.candidates)||data.candidates.length>5000)invalid();
  const ingredients=new Set(intake.ingredients.map(x=>x.id)),ids=new Set(),identities=new Set();
  for(const r of data.candidates){
    if(!exact(r,['id','ingredientId','reportedNameFa','reportedCompanyFa','market','route','form','strength','reportedPackMl','irc','officialLabelUrl','source','status'])||
      typeof r.id!=='string'||!/^candidate-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.id)||ids.has(r.id)||
      !ingredients.has(r.ingredientId)||!validText(r.reportedNameFa)||!validText(r.reportedCompanyFa)||
      r.market!=='IR'||r.route!=='oral'||!['oral-drops-solution','syrup','suspension'].includes(r.form)||
      !exact(r.strength,['amount','amountUnit','per','perUnit'])||!pos(r.strength.amount)||!pos(r.strength.per)||
      r.strength.amountUnit!=='mg'||r.strength.perUnit!=='mL'||!(r.reportedPackMl===null||pos(r.reportedPackMl))||
      r.irc!==null||r.officialLabelUrl!==null||r.status!=='pending-official-verification'||
      !exact(r.source,['kind','url','retrievedOn'])||r.source.kind!=='secondary-directory'||!sourceUrl(r.source.url)||!date(r.source.retrievedOn))invalid();
    // Preserve distinct dosage forms and package sizes. Only exact duplicates rejected; never infer equivalence.
    const key=JSON.stringify([r.ingredientId,r.reportedNameFa,r.reportedCompanyFa,r.form,r.strength.amount,r.strength.per,r.reportedPackMl]);
    if(identities.has(key))invalid();
    ids.add(r.id);identities.add(key);
  }
  return data;
}
export function loadIranCandidates(){
  return validateIranCandidates(JSON.parse(readFileSync(new URL('./iran-candidates.json',import.meta.url),'utf8')));
}
// Exact research ID only, no automatic fuzzy brand/strength substitution.
export function findResearchCandidate(data,id){
  validateIranCandidates(data);
  if(typeof id!=='string')return null;
  const row=data.candidates.find(r=>r.id===id);
  return row?{candidate:structuredClone(row),clinicalUse:'blocked'}:null;
}
