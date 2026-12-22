import {useState} from 'react';
export type FollowupSelection={days:number;confirmed:boolean};
export type FollowupSchedule={dueDate:string;status:'upcoming'|'due'|'overdue'|'reported'};
export function selectedFollowupSchedule(body:Record<string,unknown>):FollowupSelection|undefined{
  const value=String(body.followupScheduleDays??'');
  if(!value)return undefined;
  if(!/^([1-9]|[12][0-9]|30)$/.test(value)||body.followupScheduleConfirmed!=='on')throw Error('زمان پیگیری را بازبینی و تأیید کنید.');
  return {days:Number(value),confirmed:true};
}
export function FollowupScheduleFields({onChange}:{onChange?:(value:FollowupSelection|undefined)=>void}){
  const [days,setDays]=useState('');
  const [confirmed,setConfirmed]=useState(false);
  return <fieldset className="space-y-2 rounded-xl border p-3" data-testid="followup-schedule-fields">
    <legend className="font-bold">زمان پیگیری درمان (اختیاری)</legend>
    <label className="block text-sm">روز پیگیری پس از صدور کارت
      <select className="mano-input" name="followupScheduleDays" value={days} onChange={e=>{
        const value=e.target.value;setDays(value);setConfirmed(false);onChange?.(value?{days:Number(value),confirmed:false}:undefined);
      }}>
        <option value="">بدون زمان‌بندی</option>
        {Array.from({length:30},(_,i)=><option key={i+1} value={i+1}>{(i+1).toLocaleString('fa-IR')} روز بعد</option>)}
      </select>
    </label>
    {days&&<label className="block text-sm"><input type="checkbox" name="followupScheduleConfirmed" checked={confirmed} required onChange={e=>{
      setConfirmed(e.target.checked);onChange?.({days:Number(days),confirmed:e.target.checked});
    }}/> زمان پیگیری کل درمان را تأیید کردم.</label>}
    <p className="text-xs">این تاریخ برای بررسی وضعیت درمان است؛ زمان پایان دارو یا مجوز تأخیر در مراجعه نیست. در وضعیت فوری منتظر پیگیری نمانید.</p>
  </fieldset>;
}
const statuses:Record<FollowupSchedule['status'],string>={upcoming:'پیگیری برنامه‌ریزی‌شده',due:'موعد پیگیری امروز',overdue:'موعد گذشته؛ گزارش ثبت نشده',reported:'گزارش خانواده ثبت شده'};
export function FollowupScheduleDisplay({schedule,onReport}:{schedule?:FollowupSchedule;onReport?:()=>void}){
  if(!schedule||!Object.hasOwn(statuses,schedule.status)||!/^\d{4}-\d{2}-\d{2}$/.test(schedule.dueDate))return null;
  const date=new Date(schedule.dueDate+'T12:00:00+03:30');
  if(!Number.isFinite(date.getTime()))return null;
  const formatted=new Intl.DateTimeFormat('fa-IR',{dateStyle:'long',timeZone:'Asia/Tehran'}).format(date);
  return <section className="rounded-xl border p-3 space-y-2" data-testid="scheduled-followup">
    <h5 className="font-bold">{statuses[schedule.status]}</h5>
    <p className="text-sm">تاریخ پیگیری: {formatted}</p>
    <p className="text-xs">ثبت گزارش به معنی بهبود، بررسی داروساز یا پایان درمان نیست. در وضعیت فوری منتظر موعد نمانید.</p>
    {onReport&&<button type="button" className="mano-btn-outline" onClick={onReport}>ثبت پیگیری همین پرونده</button>}
  </section>;
}
