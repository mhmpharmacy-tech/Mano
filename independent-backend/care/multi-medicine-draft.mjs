import { bindFollowupSchedule } from './followup-schedule.mjs';
import { bindCareReminder } from './care-reminder-plan.mjs';
import { bindCareCardPhoto } from './card-photo.mjs';
import { validateCardReview } from './card-review.mjs';

// Selective recovery of PR #387 for the current synthetic care pilot.
// Pure validation/serialization only; persistence is handled by the case transaction.
// Photos and explicit daily reminder plans are optional and independently validated.
const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
const bounded=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!value.includes('\0');
const normal=value=>value.normalize('NFKC').replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776)).replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim().toLowerCase();

// Match the existing client handover format to prevent inconsistent liquid
// amounts between the reviewed arithmetic and the public instructions.
function displayAmount(raw){
  return raw.replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776))
    .replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632)).replace(/٫/g,'.')
    .replace(/\./g,'٫').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}
export function prepareMultiMedicineCard(input){
  const hasSchedule=input&&Object.hasOwn(input,'followupSchedule');
  if(!exact(input,['items','combinedReviewed','combinedNote',...(hasSchedule?['followupSchedule']:[])])||
    !Array.isArray(input.items)||input.items.length<2||input.items.length>8||
    input.combinedReviewed!==true||!bounded(input.combinedNote,600))return {status:'incomplete'};
  const followupSchedule=hasSchedule?bindFollowupSchedule(input.followupSchedule):null;
  if(hasSchedule&&!followupSchedule)return {status:'followup-schedule-invalid'};
  const items=[],seen=new Set();
  for(const [index,item] of input.items.entries()){
    const hasPhoto=item&&Object.hasOwn(item,'photo');
    const hasReminder=item&&Object.hasOwn(item,'reminder');
    if(!exact(item,['medicine','strength','instructions','followUp','attested','review',...(hasPhoto?['photo']:[]),...(hasReminder?['reminder']:[])])||
       !bounded(item.medicine,120)||!bounded(item.strength,100)||!bounded(item.instructions,1500)||
       !bounded(item.followUp,120)||item.attested!==true)return {status:'incomplete-item',index};
    const review=validateCardReview(item.review);
    if(review.status!=='recordable')return {status:review.status,index};
    const medicine=item.medicine.trim(),strength=item.strength.trim();
    const key=normal(medicine)+'\0'+normal(strength);
    if(seen.has(key))return {status:'duplicate-item',index};
    seen.add(key);
    const instructions=item.instructions.trim();
    if(review.review.mode==='liquid'){
      const {enteredMg,enteredMl}=review.review.liquid;
      const prefix='مقدار هر نوبت: '+displayAmount(enteredMl)+' میلی‌لیتر (معادل '+displayAmount(enteredMg)+' میلی‌گرم)\n';
      if(!instructions.startsWith(prefix)||!instructions.slice(prefix.length).trim())return {status:'instruction-mismatch',index};
    }
    const photo=hasPhoto?bindCareCardPhoto(item.photo,medicine,strength):null;
    if(hasPhoto&&!photo)return {status:'photo-mismatch',index};
    const reminder=hasReminder?bindCareReminder(item.reminder,instructions):null;
    if(hasReminder&&!reminder)return {status:'reminder-mismatch',index};
    const fullInstructions=reminder?instructions+'\n'+reminder.text:instructions;
    if(fullInstructions.length>1500)return {status:'legacy-limit',index};
    items.push({medicine,strength,instructions:fullInstructions,followUp:item.followUp.trim(),attested:true,review:review.review,...(photo?{photo}:{}),...(reminder?{reminder:reminder.plan}:{})});
  }
  const combined=items.map((item,index)=>
    'داروی '+(index+1)+': '+item.medicine+'\nغلظت: '+item.strength+'\n'+item.instructions+'\nپیگیری: '+item.followUp
  ).join('\n\n');
  if(combined.length>1500)return {status:'legacy-limit'};
  // No assertion of clinical correctness or absence of ingredient overlap.
  return {status:'recordable-card',count:items.length,card:{
    medicine:'کارت مراقبت چنددارویی — '+items.length+' دارو',
    strength:'غلظت هر دارو در دستور اختصاصی آن آمده است.',
    instructions:combined,followUp:'پیگیری هر دارو در متن کارت آمده است.',
    review:{version:'review-v1',mode:'other',source:'Multi-medicine: individual sources recorded in multiMedicine.items',
      patientReviewed:true,productReviewed:true,regimenReviewed:true,riskReviewed:true,liquid:null,
      ...(followupSchedule?{followupSchedule}:{}),
      multiMedicine:{version:'multi-medicine-v1',items,combinedReviewed:true,combinedNote:input.combinedNote.trim()}}
  }};
}
export function validateMultiMedicineDraft(input,issuanceEnabled=false){
  const prepared=prepareMultiMedicineCard(input);
  return prepared.status==='recordable-card'
    ?{status:'recordable-draft',count:prepared.count,issuable:issuanceEnabled===true}
    :prepared;
}
