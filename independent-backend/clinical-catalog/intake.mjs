// Quarantined research inventory. Not a prescribing or product selection service.
import {readFileSync} from 'node:fs';
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const id=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=240;
const strings=x=>Array.isArray(x)&&x.every(text)&&new Set(x).size===x.length;
// Preserve decimal strengths as printed on a label; never round to an integer.
const positiveLabelAmount=x=>typeof x==='number'&&x>0&&x<=999999&&/^(?:0|[1-9]\d{0,5})(?:\.\d{1,3})?$/.test(String(x));
const fail=()=>{throw Error('Invalid or unauthorized catalog intake');};
const unique=(rows,key)=>new Set(rows.map(x=>x[key])).size===rows.length;
export function validateIntake(d){
  if(!exact(d,['schemaVersion','release','topics','ingredients','labelExamples','iranProducts','clinicalRules'])||
    d.schemaVersion!==1||d.release!=='intake-only'||
    ![d.topics,d.ingredients,d.labelExamples,d.iranProducts,d.clinicalRules].every(Array.isArray)||
    d.iranProducts.length||d.clinicalRules.length)fail();
  if(!d.ingredients.every(x=>exact(x,['id','genericEn','genericFa','synonyms'])&&id(x.id)&&text(x.genericEn)&&text(x.genericFa)&&strings(x.synonyms))||!unique(d.ingredients,'id'))fail();
  const known=new Set(d.ingredients.map(x=>x.id));
  if(!d.topics.every(x=>exact(x,['legacySlug','kind','ingredientIds','legacySourceIds','status'])&&id(x.legacySlug)&&
    ['ingredient','topic','mixture'].includes(x.kind)&&x.status==='unreviewed'&&strings(x.ingredientIds)&&
    x.ingredientIds.every(y=>known.has(y))&&strings(x.legacySourceIds)&&x.legacySourceIds.length>0&&
    (x.kind==='ingredient'?x.ingredientIds.length===1:x.ingredientIds.length===0))||!unique(d.topics,'legacySlug'))fail();
  if(!d.labelExamples.every(x=>exact(x,['id','ingredientId','market','route','form','strength','evidence','status'])&&
    id(x.id)&&known.has(x.ingredientId)&&x.market==='US'&&x.route==='oral'&&['suspension','solution','powder-for-suspension'].includes(x.form)&&
    x.status==='external-reference-only'&&exact(x.strength,['amount','amountUnit','per','perUnit'])&&
    positiveLabelAmount(x.strength.amount)&&positiveLabelAmount(x.strength.per)&&
    x.strength.amountUnit==='mg'&&x.strength.perUnit==='mL'&&exact(x.evidence,['kind','url','checkedOn'])&&
    x.evidence.kind==='label'&&typeof x.evidence.url==='string'&&
    /^https:\/\/dailymed\.nlm\.nih\.gov\/dailymed\/drugInfo\.cfm\?setid=[a-f0-9-]{36}$/.test(x.evidence.url)&&
    typeof x.evidence.checkedOn==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.evidence.checkedOn)&&
    Number.isFinite(Date.parse(x.evidence.checkedOn))&&new Date(x.evidence.checkedOn).toISOString().slice(0,10)===x.evidence.checkedOn)||
    !unique(d.labelExamples,'id')||!unique(d.labelExamples.map(x=>x.evidence),'url'))fail();
  return d;
}
export function loadIntake(){
  return validateIntake(JSON.parse(readFileSync(new URL('./intake.json',import.meta.url),'utf8')));
}
// Fail closed even when caller submits an existing ingredient or foreign label ID.
// There is intentionally no clinical activation pathway in this schema.
export function resolveClinicalProduct(intake,productId){
  validateIntake(intake);
  return {status:'blocked',reason:'NO_REVIEWED_IRAN_PRODUCT_OR_CLINICAL_RULE'};
}
