export type CarePatientSnapshot = { ageMonths:number; weightGrams:number; weightDate:string; ageDate:string };
const ascii=(value:string)=>value.replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/٫/g,'.');
export function snapshotWeightGrams(raw:unknown):number|null{
  if(typeof raw!=='string'||raw.length>10)return null;
  const s=ascii(raw.trim());
  if(!/^(?:0|[1-9][0-9]{0,2})(?:\.[0-9]{1,3})?$/.test(s))return null;
  const [whole,part='']=s.split('.');
  const grams=Number(whole)*1000+Number(part.padEnd(3,'0'));
  return grams>=1&&grams<=300000?grams:null;
}
export function tehranDate(now:Date):string{
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value??'').join('-');
}
function dateValid(value:unknown,today:string):value is string{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||value>today)return false;
  const ms=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value;
}
export function validateCarePatientSnapshot(value:unknown,today:string,liquidWeight?:unknown):CarePatientSnapshot|null{
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const x=value as Record<string,unknown>;
  if(Object.keys(x).length!==4||!['ageMonths','weightGrams','weightDate','ageDate'].every(k=>Object.hasOwn(x,k)))return null;
  const {ageMonths,weightGrams,weightDate,ageDate}=x;
  if(typeof ageMonths!=='number'||!Number.isInteger(ageMonths)||ageMonths<0||ageMonths>215||
    typeof weightGrams!=='number'||!Number.isInteger(weightGrams)||weightGrams<1||weightGrams>300000||
    !dateValid(weightDate,today)||!dateValid(ageDate,today))return null;
  if(liquidWeight!==undefined&&snapshotWeightGrams(liquidWeight)!==weightGrams)return null;
  return {ageMonths,weightGrams,weightDate,ageDate};
}
export function selectedPatientSnapshot(body:Record<string,unknown>):CarePatientSnapshot|undefined{
  if(body.care_snapshotEnabled!=='on')return;
  const age=typeof body.care_ageMonths==='string'?ascii(body.care_ageMonths.trim()):'';
  const liquid=body.reviewMode==='liquid';
  const weight=snapshotWeightGrams(liquid?body.review_weightKg:body.care_weightKg);
  const x=validateCarePatientSnapshot({ageMonths:/^\d{1,3}$/.test(age)?Number(age):-1,weightGrams:weight,weightDate:body.care_weightDate,ageDate:body.care_ageDate},tehranDate(new Date()),liquid?body.review_weightKg:undefined);
  if(!x)throw Error('سن، وزن و تاریخ اندازه‌گیری معتبر را برای همین کودک ثبت کنید.');
  return x;
}
export const snapshotFormKeys=['care_snapshotEnabled','care_ageMonths','care_weightKg','care_weightDate','care_ageDate'];
