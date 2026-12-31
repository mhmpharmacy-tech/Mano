import {composeCareInstructions} from '../../src/domain/careHandover.ts';
import {checkLiquidConsistency} from './liquid-consistency.mjs';
import {validateOralSyringe} from '../../src/domain/oralSyringe.ts';
import {validateCarePatientSnapshot,tehranDate} from '../../src/domain/carePatientSnapshot.ts';

const checks=['patientReviewed','productReviewed','regimenReviewed','riskReviewed'];
const fields=['mode','source',...checks,'liquid'];
// This records pharmacist attestations, not verified clinical facts.
export function validateCardReview(input) {
  const hasSnapshot=input&&Object.hasOwn(input,'patientSnapshot');
  const hasSyringe=input&&Object.hasOwn(input,'oralSyringe');
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==fields.length+(hasSnapshot?1:0)+(hasSyringe?1:0)||
    !fields.every(k=>Object.hasOwn(input,k))||!checks.every(k=>input[k]===true)||
    typeof input.source!=='string'||input.source.length>300||input.source.trim().length<3||input.source.includes('\0')||
    !['liquid','other'].includes(input.mode)) return {status:'incomplete'};
  if(input.mode==='other'&&input.liquid!==null) return {status:'incomplete'};
  if(input.mode==='liquid'&&checkLiquidConsistency(input.liquid).status!=='consistent') return {status:'liquid-mismatch'};
  const snapshot=hasSnapshot?validateCarePatientSnapshot(input.patientSnapshot,tehranDate(new Date()),input.mode==='liquid'?input.liquid.weightKg:undefined):null;
  if(hasSnapshot&&!snapshot)return {status:'incomplete'};
  const syringe=hasSyringe&&input.mode==='liquid'?validateOralSyringe(input.oralSyringe,input.liquid.enteredMl):null;
  if(hasSyringe&&!syringe)return {status:'incomplete'};
  return {status:'recordable',review:{...(syringe?{oralSyringe:syringe}:{}),...(snapshot?{patientSnapshot:snapshot}:{}),version:'review-v1',mode:input.mode,source:input.source.trim(),
    ...Object.fromEntries(checks.map(k=>[k,true])),liquid:input.mode==='liquid'?Object.fromEntries(
      ['weightKg','labelMg','labelMl','enteredMg','enteredMl'].map(k=>[k,input.liquid[k]])):null}};
}

// The same formatter used by the pharmacist's browser must produce the exact
// issued liquid instruction. Do not infer a dose or silently repair a mismatch.
export function reviewedInstructionsMatch(review,instructions){
  if(typeof instructions!=='string'||!instructions.trim())return false;
  if(review?.mode==='other')return true;
  if(review?.mode!=='liquid'||!review.liquid)return false;
  const {enteredMg,enteredMl}=review.liquid;
  const index=instructions.indexOf('\n');
  if(index<0)return false;
  const directions=instructions.slice(index+1);
  // Use the same authoring guard for duplicate per-administration volume in free text.
  if(directions.split(/\r?\n/).some(line=>line.trimStart().startsWith('مقدار هر نوبت:')))return false;
  return composeCareInstructions('liquid',directions,enteredMg,enteredMl)===instructions;
}
