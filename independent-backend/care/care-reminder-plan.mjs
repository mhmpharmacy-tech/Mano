// Optional daily check-in plan; never infer times from dose or free-text frequency.
// Iran civil time is explicit; this v1 contract accepts current +03:30 dates only.
const daily=new Map([['روزی یک بار',1],['روزی دو بار',2],['روزی سه بار',3],['روزی چهار بار',4]]);
const date=s=>{
  if(typeof s!=='string'||!/^20[2-9][0-9]-\d{2}-\d{2}$/.test(s))return NaN;
  const n=Date.parse(s+'T00:00:00.000Z');
  return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:NaN;
};
export function bindCareReminder(input,instructions){
  if(!input||typeof input!=='object'||Array.isArray(input)||
    Object.keys(input).length!==5||!['zone','startDate','endDate','times','confirmed'].every(k=>Object.hasOwn(input,k))||
    input.zone!=='Asia/Tehran'||input.confirmed!==true||typeof instructions!=='string')return null;
  const frequencies=instructions.split('\n').filter(l=>l.startsWith('دفعات مصرف: '));
  if(frequencies.length!==1||/در\s*صورت\s*نیاز|حسب\s*نیاز|در\s*مواقع\s*نیاز|\bPRN\b|as needed/i.test(instructions))return null;
  const count=daily.get(frequencies[0].slice('دفعات مصرف: '.length));
  const start=date(input.startDate),end=date(input.endDate);
  if(!count||!Number.isFinite(start)||!Number.isFinite(end)||end<start||end-start>29*86400000||
    !Array.isArray(input.times)||input.times.length!==count||
    input.times.some(t=>typeof t!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||
    new Set(input.times).size!==count)return null;
  const times=[...input.times].sort();
  const plan={version:'daily-check-v1',zone:'Asia/Tehran',startDate:input.startDate,endDate:input.endDate,times};
  // Keep the entire explicit plan visible in legacy clients; never truncate.
  const text='زمان‌های بررسی نوبت طبق انتخاب داروساز (به وقت تهران؛ تاریخ میلادی): '+plan.startDate+' تا '+plan.endDate+'، ساعت '+times.join('، ')+'. یادآور جایگزین دستور مصرف نیست؛ نوبت گذشته را خودسرانه جبران نکنید.';
  return {plan,text};
}
