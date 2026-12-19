import {useState} from 'react';
import {tehranDate} from '../domain/carePatientSnapshot.ts';

const checks=[
  ['patientReviewed','سن فعلی، وزن مرتبط و وضعیت کودک را بررسی کردم.'],
  ['productReviewed','نام ماده، شکل، قدرت و برچسب فرآورده را تطبیق دادم.'],
  ['regimenReviewed','اندیکاسیون، مقدار هر نوبت، فاصله، سقف و مدت مصرف را بررسی کردم.'],
  ['riskReviewed','حساسیت‌ها، تداخل‌ها، منع مصرف و نیاز به ارجاع را بررسی کردم.'],
] as const;
const liquid=[
  ['weightKg','وزن اندازه‌گیری‌شده (kg)'],['labelMg','مقدار روی برچسب (mg)'],
  ['labelMl','حجم متناظر روی برچسب (mL)'],['enteredMg','مقدار هر نوبت (mg)'],['enteredMl','حجم همان نوبت (mL)'],
] as const;

export function PrivateCardReview({syringeRevision=0}:{syringeRevision?:number}={}) {
  const [mode,setMode]=useState('');
  const [snapshot,setSnapshot]=useState(false);
  const [syringe,setSyringe]=useState(false);
  const [confirmedRevision,setConfirmedRevision]=useState<number|null>(null);
  const syringeConfirmed=confirmedRevision===syringeRevision;
  const setSyringeConfirmed=(confirmed:boolean)=>setConfirmedRevision(confirmed?syringeRevision:null);
  const today=tehranDate(new Date());
  return <fieldset className="space-y-3 rounded-xl border p-3" onChange={e=>{if(e.target instanceof HTMLInputElement && ['review_labelMg','review_labelMl','review_enteredMg','review_enteredMl','care_syringeCapacity','care_syringeStep'].includes(e.target.name))setSyringeConfirmed(false);}}> 
    <legend className="font-bold">بازبینی پیش از صدور</legend>
    <p className="text-sm">ثبت بازبینی داروساز؛ مانو صحت بالینی دوز یا اعتبار منبع را تأیید نمی‌کند.</p>
    <label className="block text-sm">شکل دارو
      <select required name="reviewMode" value={mode} onChange={e=>{setMode(e.target.value);setSyringe(false);setSyringeConfirmed(false);}} className="block w-full rounded-lg border bg-transparent p-2">
        <option value="">انتخاب کنید</option><option value="liquid">داروی مایع با غلظت mg/mL</option><option value="other">سایر اشکال یا واحدها (بررسی دستی)</option>
      </select>
    </label>
    {mode==='liquid' && <div className="space-y-2">
      <p className="text-sm">مقدار هر نوبت از همین ورودی‌ها در متن کارت و برچسب نمایش داده می‌شود. سامانه فقط سازگاری عددی mg و mL را می‌سنجد.</p>
      {liquid.map(([name,label])=><label key={name} className="block text-sm">{label}
        <input required name={'review_'+name} type="text" inputMode="decimal" maxLength={10} dir="ltr" className="block w-full rounded-lg border bg-transparent p-2"/>
      </label>)}
    </div>}
    {mode==='liquid' && <fieldset className="space-y-2 rounded-xl border p-3" data-testid="oral-syringe-fields">
      <legend className="font-bold">راهنمای سرنگ خوراکی (اختیاری)</legend>
      <label className="block text-sm"><input type="checkbox" name="care_syringeEnabled" checked={syringe} onChange={e=>{setSyringe(e.target.checked);setSyringeConfirmed(false);}}/> ثبت درجه‌بندی سرنگ خوراکی تحویل‌شده</label>
      {syringe&&<>
        <label className="block text-sm">ظرفیت واقعی (mL)<input name="care_syringeCapacity" className="mano-input" required inputMode="decimal" maxLength={10} dir="ltr"/></label>
        <label className="block text-sm">فاصله دو خط متوالی (mL)<input name="care_syringeStep" className="mano-input" required inputMode="decimal" maxLength={10} dir="ltr"/></label>
        <label className="block text-sm"><input type="checkbox" name="care_syringeConfirmed" required checked={syringeConfirmed} onChange={e=>setSyringeConfirmed(e.target.checked)}/> دارو خوراکی است؛ سرنگ بدون سوزن با درجه‌بندی یکنواخت از صفر و حجم هر نوبت را روی وسیله واقعی بررسی کردم.</label>
        <p className="text-xs">برای قطره‌چکان، وسیله متفاوت، ظرفیت نامتناسب یا حجمی بین دو درجه این راهنما را فعال نکنید. نسخه فعلی راهنمای تصویری فقط تا ۱۰ میلی‌لیتر پشتیبانی می‌کند. در موارد دیگر دستور نوشتاری بدون راهنمای تصویری ثبت شود؛ دوز را برای تطبیق با تصویر تغییر ندهید.</p>
      </>}
    </fieldset>}
    <fieldset className="space-y-2 rounded-xl border p-3" data-testid="patient-snapshot-fields">
      <legend className="font-bold">مشخصات کودک هنگام بازبینی (اختیاری)</legend>
      <label className="block text-sm"><input type="checkbox" name="care_snapshotEnabled" checked={snapshot} onChange={e=>setSnapshot(e.target.checked)}/> ثبت سن و وزن بررسی‌شده در کارت خانواده</label>
      {snapshot&&<>
        <p className="text-xs leading-6">فقط مشخصات همین کودک را پس از تطبیق ثبت کنید. تاریخ‌ها میلادی هستند؛ این اطلاعات در کارت صادرشده ثابت می‌مانند و مبنای محاسبه خودکار دوز نیستند.</p>
        <label className="block text-sm">سن بررسی‌شده (ماه)<input className="mano-input" name="care_ageMonths" required inputMode="numeric" maxLength={3}/></label>
        <label className="block text-sm">تاریخ بررسی سن<input className="mano-input" type="date" name="care_ageDate" required max={today} dir="ltr"/></label>
        {mode==='liquid'?<p className="text-sm">وزن از ورودی همین بازبینی داروی مایع ثبت می‌شود.</p>:<label className="block text-sm">وزن اندازه‌گیری‌شده (کیلوگرم)<input className="mano-input" name="care_weightKg" required inputMode="decimal" maxLength={10} dir="ltr"/></label>}
        <label className="block text-sm">تاریخ اندازه‌گیری وزن<input className="mano-input" type="date" name="care_weightDate" required max={today} dir="ltr"/></label>
      </>}
    </fieldset>
    <label className="block text-sm">مرجع بررسی (عنوان و نسخه/تاریخ یا شناسه)
      <input name="reviewSource" required minLength={3} maxLength={300} className="block w-full rounded-lg border bg-transparent p-2"/>
    </label>
    {checks.map(([name,label])=><label key={name} className="block text-sm"><input required name={name} type="checkbox"/> {label}</label>)}
  </fieldset>;
}
