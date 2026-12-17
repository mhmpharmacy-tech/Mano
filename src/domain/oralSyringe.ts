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
// Conservative display eligibility, not device selection or a clinical dosing limit.
// NCPDP metric dosing guidance (2021), table 1:
// https://academic.oup.com/ajhp/article/78/7/578/6153722
// This first schematic supports only doses up to 10 mL. Larger doses retain
// their issued written instructions; no automatic device advice or rounding.
export function schematicCapacityLimitUl(doseUl:number):number|null{
  if(!Number.isInteger(doseUl)||doseUl<=0||doseUl>10000)return null;
  return doseUl<=1000?1000:doseUl<=5000?5000:10000;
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
  const limit=schematicCapacityLimitUl(dose);
  if(limit===null||capacityUl>limit)return null;
  return {capacityUl,stepUl,confirmed:true};
}
// In physical coordinate space (independent of RTL), zero is at the outlet
// and increasing volumes extend toward the plunger. The tick is not a plunger position.
export function oralSyringeScaleLayout(device:unknown,reviewedMl:unknown){
  const scale=validateOralSyringe(device,reviewedMl),dose=exactVolumeUl(reviewedMl);
  if(!scale||dose===null)return null;
  const n=scale.capacityUl/scale.stepUl,target=dose/scale.stepUl;
  const ticks=Array.from({length:n+1},(_,i)=>({volumeUl:i*scale.stepUl,x:36+248*i/n,selected:i===target}));
  return {scale,ticks,targetX:ticks[target].x};
}
export function selectedOralSyringe(body:Record<string,unknown>):OralSyringe|undefined{
  if(body.care_syringeEnabled!=='on')return;
  const device=body.reviewMode==='liquid'?validateOralSyringe({
    capacityUl:exactVolumeUl(body.care_syringeCapacity),stepUl:exactVolumeUl(body.care_syringeStep),confirmed:body.care_syringeConfirmed==='on'
  },body.review_enteredMl):null;
  if(!device)throw Error('حجم تأییدشده باید دقیقاً با یکی از درجات سرنگ خوراکی واقعی و ظرفیت متناسب در محدوده پشتیبانی راهنما تطبیق داشته باشد. در غیر این صورت فقط راهنمای تصویری را غیرفعال کنید؛ مقدار ثبت‌شده دارو تغییر نمی‌کند.');
  return device;
}
export const syringeFormKeys=['care_syringeEnabled','care_syringeCapacity','care_syringeStep','care_syringeConfirmed'];
