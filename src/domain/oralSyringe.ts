// Integer microlitres preserve the exact reviewed volume. No rounding,
// dose calculation, device selection or multi-fill instructions.
export type OralSyringe = {capacityUl:number;stepUl:number;confirmed:true};
export function exactVolumeUl(raw:unknown):number|null{
  if(typeof raw!=='string'||raw.length>10)return null;
  const s=raw.replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/٫/g,'.');
  if(!/^(?:0|[1-9][0-9]{0,2})(?:\.[0-9]{1,3})?$/.test(s))return null;
  const [whole,part='']=s.split('.');
  const ul=Number(whole)*1000+Number(part.padEnd(3,'0'));
  return ul>0?ul:null;
}
export function validateOralSyringe(value:unknown,reviewedMl:unknown):OralSyringe|null{
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const x=value as Record<string,unknown>;
  if(Object.keys(x).length!==3||x.confirmed!==true)return null;
  const {capacityUl,stepUl}=x;
  const dose=exactVolumeUl(reviewedMl);
  if(typeof capacityUl!=='number'||typeof stepUl!=='number'||!Number.isInteger(capacityUl)||!Number.isInteger(stepUl)||
    capacityUl<100||capacityUl>60000||stepUl<10||capacityUl%stepUl!==0||capacityUl/stepUl<2||capacityUl/stepUl>50||
    dose===null||dose>capacityUl||dose%stepUl!==0)return null;
  return {capacityUl,stepUl,confirmed:true};
}
export function selectedOralSyringe(body:Record<string,unknown>):OralSyringe|undefined{
  if(body.care_syringeEnabled!=='on')return;
  const device=body.reviewMode==='liquid'?validateOralSyringe({
    capacityUl:exactVolumeUl(body.care_syringeCapacity),stepUl:exactVolumeUl(body.care_syringeStep),confirmed:body.care_syringeConfirmed==='on'
  },body.review_enteredMl):null;
  if(!device)throw Error('حجم تأییدشده باید دقیقاً با یکی از درجات سرنگ خوراکی واقعی تطبیق داشته باشد. در غیر این صورت راهنمای تصویری را غیرفعال کنید.');
  return device;
}
export const syringeFormKeys=['care_syringeEnabled','care_syringeCapacity','care_syringeStep','care_syringeConfirmed'];
