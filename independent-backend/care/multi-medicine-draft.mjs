import { validateCardReview } from './card-review.mjs';

// Selective recovery of PR #387 for the current synthetic care pilot.
// This module validates an in-memory draft only. It never writes, issues or sends a card.
// Photo and reminder bindings require separate integration and are deliberately rejected.
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const bounded=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!value.includes('\0');
const normal=value=>value.normalize('NFKC').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim().toLowerCase();

export function validateMultiMedicineDraft(input){
  if(!exact(input,['items','combinedReviewed','combinedNote'])||
    !Array.isArray(input.items)||input.items.length<2||input.items.length>8||
    input.combinedReviewed!==true||!bounded(input.combinedNote,600))return {status:'incomplete'};
  const items=[],seen=new Set();
  for(const [index,item] of input.items.entries()){
    if(!exact(item,['medicine','strength','instructions','followUp','attested','review'])||
       !bounded(item.medicine,120)||!bounded(item.strength,100)||!bounded(item.instructions,1500)||
       !bounded(item.followUp,120)||item.attested!==true)return {status:'incomplete-item',index};
    const review=validateCardReview(item.review);
    if(review.status!=='recordable')return {status:review.status,index};
    const medicine=item.medicine.trim(),strength=item.strength.trim();
    const key=normal(medicine)+'\0'+normal(strength);
    if(seen.has(key))return {status:'duplicate-item',index};
    seen.add(key);
    items.push({medicine,strength,instructions:item.instructions.trim(),followUp:item.followUp.trim()});
  }
  const combined=items.map((item,index)=>
    'داروی '+(index+1)+': '+item.medicine+'\nغلظت: '+item.strength+'\n'+item.instructions+'\nپیگیری: '+item.followUp
  ).join('\n\n');
  if(combined.length>1500)return {status:'legacy-limit'};
  // No assertion of clinical correctness or absence of ingredient overlap.
  return {status:'recordable-draft',count:items.length,issuable:false};
}
