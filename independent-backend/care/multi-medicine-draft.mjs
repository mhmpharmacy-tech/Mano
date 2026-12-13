import { validateCardReview } from './card-review.mjs';
import { bindCareCardPhoto } from './card-photo.mjs';

const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const bounded=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!value.includes('\0');
const normal=value=>value.normalize('NFKC').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim().toLowerCase();

// Preparatory contract only. No existing issue endpoint accepts this format yet.
// Each medicine has its own review and instructions; no first-item fallback.
// Exact duplicates are blocked. Ingredient overlap is NOT automatically ruled out.
export function validateMultiMedicineDraft(input){
  if(!exact(input,['items','combinedReviewed','combinedNote'])||
    !Array.isArray(input.items)||input.items.length<2||input.items.length>8||
    input.combinedReviewed!==true||!bounded(input.combinedNote,600))return {status:'incomplete'};
  const items=[],seen=new Set(),photoKeys=new Set();
  for(const [index,item] of input.items.entries()){
    const hasPhoto=Object.hasOwn(item??{},'photo');
    if(!exact(item,['medicine','strength','instructions','followUp','attested','review',...(hasPhoto?['photo']:[])])||
       !bounded(item.medicine,120)||!bounded(item.strength,100)||!bounded(item.instructions,1500)||
       !bounded(item.followUp,120)||item.attested!==true)return {status:'incomplete-item',index};
    const review=validateCardReview(item.review);
    if(review.status!=='recordable')return {status:review.status,index};
    const medicine=item.medicine.trim(),strength=item.strength.trim();
    const key=normal(medicine)+'\0'+normal(strength);
    if(seen.has(key))return {status:'duplicate-item',index};
    seen.add(key);
    const photo=hasPhoto?bindCareCardPhoto(item.photo,medicine,strength):undefined;
    if(hasPhoto&&!photo)return {status:'photo-mismatch',index};
    if(photo&&photoKeys.has(photo.key))return {status:'duplicate-item',index};
    if(photo)photoKeys.add(photo.key);
    items.push({medicine,strength,instructions:item.instructions.trim(),followUp:item.followUp.trim(),
      attested:true,review:review.review,...(photo?{photo}:{})});
  }
  return {status:'recordable-draft',draft:{version:'multi-medicine-draft-v1',items,combinedReviewed:true,combinedNote:input.combinedNote.trim()}};
}
