import { useState } from 'react';
const allowed=new Map([['روزی یک بار',1],['روزی دو بار',2],['روزی سه بار',3],['روزی چهار بار',4]]);
export type CareReminderSelection={zone:'Asia/Tehran';startDate:string;endDate:string;times:string[];confirmed:true};
export type CareReminderPlan={version:'daily-check-v1';zone:'Asia/Tehran';startDate:string;endDate:string;times:string[]};
export function CareReminderFields(){
  const [enabled,setEnabled]=useState(false);
  const [count,setCount]=useState(1);
  const [confirmed,setConfirmed]=useState(false);
  return <fieldset className="space-y-2 rounded-xl border p-3" data-testid="care-reminder-fields" onChange={e=>{
    if(!(e.target instanceof HTMLInputElement&&e.target.name==='care_reminderConfirmed'))setConfirmed(false);
  }}>
    <legend className="font-bold">برنامه یادآوری (اختیاری)</legend>
    <label className="block text-sm"><input type="checkbox" name="care_reminderEnabled" checked={enabled} onChange={e=>{setEnabled(e.target.checked);setConfirmed(false);}}/> تعیین ساعت‌های مشخص بررسی نوبت</label>
    {enabled&&<>
      <p className="text-xs leading-6">فقط برای مصرف ثابت روزانه؛ نه مصرف در صورت نیاز یا فاصله‌های اختصاصی. تاریخ‌ها میلادی و ساعت‌ها به وقت تهران هستند. پایان برنامه الزامی است. در متن دستور مصرف، یک خط مستقل مانند «دفعات مصرف: روزی دو بار» با تعداد صحیح وارد کنید. فعلاً نمایش داخل کارت است؛ اعلان دستگاه فعال نیست.</p>
      <label className="block text-sm">تاریخ شروع<input className="mano-input" type="date" name="care_reminderStart" required dir="ltr"/></label>
      <label className="block text-sm">آخرین روز برنامه<input className="mano-input" type="date" name="care_reminderEnd" required dir="ltr"/></label>
      <label className="block text-sm">تعداد ساعت‌های ثابت روزانه<select className="mano-input" value={count} onChange={e=>setCount(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>{n.toLocaleString('fa-IR')}</option>)}</select></label>
      {Array.from({length:count},(_,i)=><label key={i} className="block text-sm">ساعت {(i+1).toLocaleString('fa-IR')}<input className="mano-input" type="time" name={'care_reminderTime'+i} required dir="ltr"/></label>)}
      <label className="block text-sm"><input name="care_reminderConfirmed" type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> ساعت‌ها و بازه را با دستور واقعی همین دارو تطبیق دادم.</label>
    </>}
  </fieldset>;
}
export function selectedCareReminder(body:Record<string,unknown>):CareReminderSelection|undefined{
  if(body.care_reminderEnabled!=='on')return;
  const directions=String(body.instructions??'');
  const lines=directions.split('\n').filter(line=>line.startsWith('دفعات مصرف: '));
  const count=lines.length===1?allowed.get(lines[0].slice('دفعات مصرف: '.length)):undefined;
  const startDate=String(body.care_reminderStart??''),endDate=String(body.care_reminderEnd??'');
  const times=Array.from({length:4},(_,i)=>String(body['care_reminderTime'+i]??'')).filter(Boolean);
  if(!count||times.length!==count||new Set(times).size!==count||body.care_reminderConfirmed!=='on'||!startDate||!endDate||endDate<startDate||Date.parse(endDate)-Date.parse(startDate)>29*86400000||/در\s*صورت\s*نیاز|حسب\s*نیاز|در\s*مواقع\s*نیاز|\bPRN\b|as needed/i.test(directions))
    throw Error('برنامه یادآور باید با تعداد دفعات ثابت روزانه، تاریخ شروع و پایان و تأیید داروساز هماهنگ باشد.');
  return {zone:'Asia/Tehran',startDate,endDate,times,confirmed:true};
}
export function CareReminderDisplay({plan}:{plan?:CareReminderPlan}){
  if(plan?.version!=='daily-check-v1'||plan.zone!=='Asia/Tehran'||!Array.isArray(plan.times))return null;
  return <section className="rounded-xl border border-[var(--mano-hairline)] p-3 space-y-2" data-testid="care-reminder-plan">
    <h6 className="font-bold">زمان‌های بررسی نوبت دارو</h6>
    <p className="text-xs">از <bdi>{plan.startDate}</bdi> تا <bdi>{plan.endDate}</bdi> (میلادی، به وقت تهران)</p>
    <div className="flex flex-wrap gap-2">{plan.times.map(time=><span key={time} className="rounded-lg bg-[var(--mano-primary-soft)] px-3 py-1 font-bold" dir="ltr">{time}</span>)}</div>
    <p className="text-xs leading-6">فقط طبق دستور معتبر داروساز عمل کنید. این برنامه به معنی ثبت مصرف نیست. نوبت گذشته را خودسرانه جبران نکنید. اعلان دستگاه هنوز فعال نیست.</p>
  </section>;
}
