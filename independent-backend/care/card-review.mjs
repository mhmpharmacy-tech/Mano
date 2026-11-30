import {checkLiquidConsistency} from './liquid-consistency.mjs';

const checks=['patientReviewed','productReviewed','regimenReviewed','riskReviewed'];
const fields=['mode','source',...checks,'liquid'];
// This records pharmacist attestations, not verified clinical facts.
export function validateCardReview(input) {
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==fields.length||
    !fields.every(k=>Object.hasOwn(input,k))||!checks.every(k=>input[k]===true)||
    typeof input.source!=='string'||input.source.length>300||input.source.trim().length<3||input.source.includes('\0')||
    !['liquid','other'].includes(input.mode)) return {status:'incomplete'};
  if(input.mode==='other'&&input.liquid!==null) return {status:'incomplete'};
  if(input.mode==='liquid'&&checkLiquidConsistency(input.liquid).status!=='consistent') return {status:'liquid-mismatch'};
  return {status:'recordable',review:{version:'review-v1',mode:input.mode,source:input.source.trim(),
    ...Object.fromEntries(checks.map(k=>[k,true])),liquid:input.mode==='liquid'?Object.fromEntries(
      ['weightKg','labelMg','labelMl','enteredMg','enteredMl'].map(k=>[k,input.liquid[k]])):null}};
}
