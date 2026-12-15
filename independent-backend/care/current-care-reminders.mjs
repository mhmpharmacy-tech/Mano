// Foreground reminder checks only. Uses fresh authenticated workspace and server time.
const tehran=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function currentCareReminderCount(cases,now=new Date()){
  if(!Array.isArray(cases)||!Number.isFinite(now.getTime()))return 0;
  const parts=Object.fromEntries(tehran.formatToParts(now).map(p=>[p.type,p.value]));
  const today=parts.year+'-'+parts.month+'-'+parts.day, minute=Number(parts.hour)*60+Number(parts.minute);
  let count=0;
  for(const entry of cases){
    if(!entry||entry.withdrawn||entry.recall||!entry.card)continue;
    const card=entry.card;
    if(!Number.isFinite(Date.parse(card.issuedAt))||Date.parse(card.issuedAt)>now.getTime())continue;
    const items=Array.isArray(card.items)?card.items:[card];
    for(const item of items){
      const p=item?.reminder;
      if(p?.version!=='daily-check-v1'||p.zone!=='Asia/Tehran'||typeof p.startDate!=='string'||typeof p.endDate!=='string'||
        today<p.startDate||today>p.endDate||!Array.isArray(p.times)||p.times.length<1||p.times.length>4||
        new Set(p.times).size!==p.times.length||p.times.some(t=>typeof t!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))continue;
      if(p.times.some(t=>{const [h,m]=t.split(':').map(Number);const due=Date.parse(today+'T'+t+':00+03:30');return due>=Date.parse(card.issuedAt)&&minute>=h*60+m&&minute<h*60+m+10;}))count++;
    }
  }
  return count;
}
