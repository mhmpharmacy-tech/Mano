// Explicit case-level check-in date, never inferred from medication or symptoms.
export function bindFollowupSchedule(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==2||
    !Object.hasOwn(input,'days')||!Object.hasOwn(input,'confirmed')||input.confirmed!==true||
    !Number.isInteger(input.days)||input.days<1||input.days>30)return null;
  return {version:'followup-v1',days:input.days};
}
