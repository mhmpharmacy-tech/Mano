import { validateCardReview } from './card-review.mjs';
import { bindCareCardPhoto } from './card-photo.mjs';
import { bindCareReminder } from './care-reminder-plan.mjs';

const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const bounded=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!value.includes('\0');
const normal=value=>value.normalize('NFKC').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim().toLowerCase();

// Explicit per-medicine review; production issuance remains gated.
// Each medicine has its own review and instructions; no first-item fallback.
// Exact duplicates are blocked. Ingredient overlap is NOT automatically ruled out.
export function validateMultiMedicineDraft(input){
  if(!exact(input,['items','combinedReviewed','combinedNote'])||
    !Array.isArray(input.items)||input.items.length<2||input.items.length>8||
    input.combinedReviewed!==true||!bounded(input.combinedNote,600))return {status:'incomplete'};
  const items=[],seen=new Set(),photoKeys=new Set();
  for(const [index,item] of input.items.entries()){
    const hasPhoto=Object.hasOwn(item??{},'photo'),hasReminder=Object.hasOwn(item??{},'reminder');
    if(!exact(item,['medicine','strength','instructions','followUp','attested','review',...(hasPhoto?['photo']:[]),...(hasReminder?['reminder']:[])])||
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
    const reminder=hasReminder?bindCareReminder(item.reminder,item.instructions):null;
    if(hasReminder&&!reminder)return {status:'reminder-invalid',index};
    const instructions=item.instructions.trim()+(reminder?'\n'+reminder.text:'');
    if(instructions.length>1500)return {status:'reminder-invalid',index};
    items.push({medicine,strength,instructions,followUp:item.followUp.trim(),
      attested:true,review:review.review,...(photo?{photo}:{}),...(reminder?{reminder:reminder.plan}:{})});
  }
  return {status:'recordable-draft',draft:{version:'multi-medicine-draft-v1',items,combinedReviewed:true,combinedNote:input.combinedNote.trim()}};
}

// A legacy reader must receive every instruction, not just the first medicine.
// The existing immutable cards table has a 1500-character instructions bound.
// Reject instead of truncating. The combined note is an internal review record;
// all family-directed instructions must be included in the individual items.
export function prepareMultiMedicineCard(input){
  const checked=validateMultiMedicineDraft(input);
  if(checked.status!=='recordable-draft')return checked;
  const draft=checked.draft;
  const publicItems=draft.items.map(({medicine,strength,instructions,followUp,photo,reminder})=>({
    medicine,strength,instructions,followUp,...(photo?{photo}:{}),...(reminder?{reminder}:{})
  }));
  const instructions=publicItems.map((item,index)=>
    'داروی '+(index+1)+': '+item.medicine+'\nغلظت: '+item.strength+'\n'+item.instructions+'\nپیگیری: '+item.followUp
  ).join('\n\n');
  if(instructions.length>1500)return {status:'legacy-limit'};
  const review={version:'review-v1',mode:'other',source:'Multi-medicine: individual sources recorded in multiMedicine.items',
    patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null,
    multiMedicine:{version:'multi-medicine-v1',items:draft.items,combinedReviewed:true,combinedNote:draft.combinedNote}};
  return {status:'recordable-card',card:{
    medicine:'کارت مراقبت چنددارویی — '+publicItems.length+' دارو',
    strength:'غلظت هر دارو در دستور اختصاصی آن آمده است.',
    instructions,followUp:'پیگیری هر دارو در متن کارت آمده است.',review,publicItems
  }};
}
