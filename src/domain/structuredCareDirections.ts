// Explicit pharmacist choices recovered from PR #387. No clinical defaults.
export const careInstructionOptions={
  form:['شربت','سوسپانسیون','قطره','قرص','کپسول','شیاف','اسپری','کرم یا پماد','ساشه','سایر'],
  route:['خوراکی','موضعی','چشمی','گوشی','بینی','استنشاقی','مقعدی','سایر'],
  frequency:['روزی یک بار','روزی دو بار','روزی سه بار','روزی چهار بار','هر ۶ ساعت','هر ۸ ساعت','هر ۱۲ ساعت','در صورت نیاز','طبق برنامه اختصاصی'],
  food:['پیش از غذا','همراه غذا','پس از غذا','با معده خالی','بدون محدودیت نسبت به غذا','دستور اختصاصی','نامرتبط با شکل مصرف']
};
export const careInstructionLabels={form:'شکل دارویی',route:'مسیر مصرف',frequency:'دفعات مصرف',food:'ارتباط با غذا'};
export const careInstructionNotes=[['duration','مدت مصرف / تاریخ پایان',100],['interaction','فاصله با لبنیات و سایر داروها',160],['preparation','روش تهیه',200],['storage','شرایط نگهداری و اعتبار پس از باز کردن یا تهیه',160]] as const;
export function structuredCareDirections(body:Record<string,unknown>):string|null{
  const raw=body.instructions;
  if(typeof raw!=='string'||raw.includes('\0')||!raw.trim())return null;
  if(body.structuredCareEnabled!=='on')return raw;
  const lines:string[]=[];
  for(const key of Object.keys(careInstructionOptions) as (keyof typeof careInstructionOptions)[]){
    const value=body['structuredCare_'+key];
    if(typeof value!=='string'||!careInstructionOptions[key].includes(value))return null;
    lines.push(careInstructionLabels[key]+': '+value);
  }
  for(const [key,label,max] of careInstructionNotes){
    const value=body['structuredCare_'+key];
    if(value===undefined||value==='')continue;
    if(typeof value!=='string'||value.includes('\0')||/[\r\n]/.test(value)||value.length>max)return null;
    if(value.trim())lines.push(label+': '+value.trim());
  }
  // Reject duplicate structured headings rather than silently overriding a
  // pharmacist's explicit free-text directions. Never generate a dose.
  const text=raw.trim();
  if(text.split(/\r?\n/).some(line=>[...Object.values(careInstructionLabels),...careInstructionNotes.map(n=>n[1])].some(label=>line.trimStart().startsWith(label+':'))))return null;
  const result=lines.join('\n')+'\n'+text;
  return result.length<=1500?result:null;
}
export function clearStructuredCareFields(body:Record<string,unknown>){
  delete body.structuredCareEnabled;
  for(const key of Object.keys(body))if(key.startsWith('structuredCare_'))delete body[key];
}
